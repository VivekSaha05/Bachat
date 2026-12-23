import { describe, expect, it } from "vitest";
import { billsDueNextMonth, billStatuses, billsToRemind } from "@/lib/bills";
import { addMonthsToKey, monthKeyOf } from "@/lib/dates";
import { DEFAULT_PAYMENT_METHODS, INCOME_SOURCES } from "@/lib/defaults";
import { goalProgress } from "@/lib/goals";
import { buildMockData, MOCK_MONTHS, MOCK_PAYMENT_METHODS } from "@/lib/mock/data";
import { inPeriod, periodFor, previousPeriod } from "@/lib/period";
import {
  categoryDocSchema,
  expenseDocSchema,
  goalDocSchema,
  incomeDocSchema,
  monthBudgetDocSchema,
  recurringBillDocSchema,
} from "@/lib/schemas";

describe.each(["2026-12-23", "2027-01-01", "2027-02-28", "2027-03-31"])(
  "mock data on %s",
  (today) => {
    const data = buildMockData(today);
    const expenses = Object.entries(data.expenses);

    it("matches the real document shapes", () => {
      const check = (docs: object, parse: (doc: unknown) => unknown) =>
        Object.values(docs).forEach((doc) => expect(() => parse(doc)).not.toThrow());
      check(data.categories, (d) => categoryDocSchema.parse(d));
      check(data.expenses, (d) => expenseDocSchema.parse(d));
      check(data.incomes, (d) => incomeDocSchema.parse(d));
      check(data.budgets, (d) => monthBudgetDocSchema.parse(d));
      check(data.recurringBills, (d) => recurringBillDocSchema.parse(d));
      check(data.goals, (d) => goalDocSchema.parse(d));
    });

    it("has income and spending in every month, none of it in the future", () => {
      for (let ago = 0; ago < MOCK_MONTHS; ago++) {
        const month = addMonthsToKey(monthKeyOf(today), -ago);
        expect(expenses.some(([, e]) => e.month === month)).toBe(true);
        expect(Object.values(data.incomes).some((i) => i.month === month)).toBe(true);
      }
      for (const [, e] of expenses) {
        expect(e.date <= today).toBe(true);
        expect(monthKeyOf(e.date)).toBe(e.month);
      }
    });

    it("only uses categories and payment methods that exist", () => {
      const methods = new Set(MOCK_PAYMENT_METHODS.map((m) => m.id));
      const used = [
        ...expenses.map(([, e]) => e.categoryId),
        ...Object.values(data.budgets).map((b) => b.categoryId),
        ...Object.values(data.recurringBills).map((b) => b.categoryId),
      ];
      expect(used.filter((id) => !data.categories[id])).toEqual([]);
      expect(expenses.filter(([, e]) => !methods.has(e.paymentMethod))).toEqual([]);
    });

    it("pays with a method they added themselves", () => {
      const own = MOCK_PAYMENT_METHODS.slice(DEFAULT_PAYMENT_METHODS.length);
      expect(own.map((m) => m.name)).toEqual(["Meal card"]);
      expect(expenses.some(([, e]) => e.paymentMethod === own[0]?.id)).toBe(true);
    });

    const bills = Object.entries(data.recurringBills).map(([id, b]) => ({
      ...recurringBillDocSchema.parse(b),
      id,
    }));
    const paid = expenses.map(([id, e]) => ({ ...expenseDocSchema.parse(e), id }));

    it("has a month-end salary for every month, dated the month before", () => {
      for (let ago = 0; ago < MOCK_MONTHS; ago++) {
        const month = addMonthsToKey(monthKeyOf(today), -ago);
        const salary = Object.values(data.incomes).find(
          (i) => i.source === "salary" && i.month === month,
        );
        expect(monthKeyOf(salary?.date ?? "")).toBe(addMonthsToKey(month, -1));
      }
    });

    it("has every bill paid in past months, by the right card", () => {
      for (let ago = 1; ago < MOCK_MONTHS; ago++) {
        const month = addMonthsToKey(monthKeyOf(today), -ago);
        const list = billStatuses(bills, paid, month, today);
        expect(list.filter((s) => s.state !== "paid").map((s) => s.bill.name)).toEqual([]);
        const cards = list.filter((s) => s.bill.categoryId === "credit-card-bill");
        expect(cards).toHaveLength(2);
        for (const c of cards) expect(c.expense).toMatchObject({ note: c.bill.name });
      }
    });

    it("has a card bill that is due next month", () => {
      const next = billsDueNextMonth(bills, paid, monthKeyOf(today), today);
      expect(next.map((s) => s.bill.name)).toEqual(["Gold card"]);
    });

    it("has a goal in every state", () => {
      expect(paid.filter((e) => e.goalId && !data.goals[e.goalId])).toEqual([]);
      const state = (id: string) =>
        goalProgress(
          goalDocSchema.parse(data.goals[id]),
          paid.filter((e) => e.goalId === id),
          today,
        ).state;
      expect(["safety-net", "goa", "phone", "bike", "home"].map(state)).toEqual([
        "active",
        "active",
        "done",
        "ended",
        "upcoming",
      ]);
    });

    it("has something in every month History can compare", () => {
      for (const id of ["last3", "last6", "last9", "fy"] as const) {
        const before = previousPeriod(periodFor(id, monthKeyOf(today), { from: today, to: today }));
        expect(paid.some((e) => inPeriod(e, before))).toBe(true);
      }
      const sources = new Set(Object.values(data.incomes).map((i) => i.source));
      expect([...INCOME_SOURCES].filter((source) => !sources.has(source))).toEqual([]);
    });

    it("always has a bill to remind about", () => {
      expect(billsToRemind(bills, paid, today, 1).dueThisWeek.length).toBeGreaterThan(0);
    });
  },
);
