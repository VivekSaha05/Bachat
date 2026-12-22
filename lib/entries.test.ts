import { describe, expect, it } from "vitest";
import { filterEntries, groupByDay, mergeEntries, NO_FILTERS } from "@/lib/entries";
import type { Category, Expense, Income } from "@/types";

const expense = (id: string, date: string, amount: number, extra: Partial<Expense> = {}) => ({
  id,
  date,
  month: date.slice(0, 7),
  amount,
  categoryId: "groceries",
  paymentMethod: "upi",
  note: "",
  createdAt: null,
  updatedAt: null,
  ...extra,
});
const income: Income = {
  id: "pay",
  date: "2026-12-01",
  month: "2026-12",
  amount: 5000,
  source: "salary",
  note: "",
  createdAt: null,
  updatedAt: null,
};
const categories = new Map<string, Category>([
  [
    "groceries",
    {
      id: "groceries",
      name: "Groceries",
      type: "needs",
      monthlyBudget: null,
      icon: "package",
      color: "blue",
      order: 0,
      archived: false,
      isDefault: true,
    },
  ],
]);

const entries = mergeEntries(
  [
    expense("old", "2026-12-01", 100, { createdAt: new Date(1000) }),
    expense("late", "2026-12-03", 300, { createdAt: new Date(3000), note: "Milk" }),
    expense("early", "2026-12-03", 200, { createdAt: new Date(2000), paymentMethod: "cash" }),
  ],
  [income],
);
const ids = (list: { id: string }[]) => list.map((e) => e.id);
const filter = (f: Partial<typeof NO_FILTERS>) =>
  ids(filterEntries(entries, { ...NO_FILTERS, ...f }, categories));

describe("mergeEntries", () => {
  it("puts the newest first", () => {
    expect(ids(entries)).toEqual(["late", "early", "old", "pay"]);
  });
});

describe("filterEntries", () => {
  it("searches category names, sources and notes", () => {
    expect(filter({ search: " milk " })).toEqual(["late"]);
    expect(filter({ search: "GROC" })).toEqual(["late", "early", "old"]);
    expect(filter({ search: "salary" })).toEqual(["pay"]);
  });
  it("filters by type, category, payment method and amount", () => {
    expect(filter({ kind: "income" })).toEqual(["pay"]);
    expect(filter({ categoryId: "groceries" })).toEqual(["late", "early", "old"]);
    expect(filter({ paymentMethod: "cash" })).toEqual(["early"]);
    expect(filter({ min: 200, max: 300 })).toEqual(["late", "early"]);
    expect(filter({ kind: "income", categoryId: "groceries" })).toEqual([]);
  });
});

describe("groupByDay", () => {
  it("keeps the order and totals each day", () => {
    expect(
      groupByDay(entries).map(({ date, moneyIn, moneyOut }) => ({ date, moneyIn, moneyOut })),
    ).toEqual([
      { date: "2026-12-03", moneyIn: 0, moneyOut: 500 },
      { date: "2026-12-01", moneyIn: 5000, moneyOut: 100 },
    ]);
  });
});
