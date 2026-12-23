import { describe, expect, it } from "vitest";
import {
  averagePerDay,
  categoryChanges,
  fromFirstUse,
  highestSpendWeekday,
  monthlyTrend,
} from "@/lib/trends";

const categories = [
  { id: "rent", type: "mandatory" },
  { id: "food", type: "needs" },
  { id: "fun", type: "lifestyle" },
  { id: "sip", type: "savings" },
] as const;
const spend = (date: string, categoryId: string, amount: number) => ({
  date,
  month: date.slice(0, 7),
  categoryId,
  amount,
});

describe("monthlyTrend", () => {
  const months = ["2026-10", "2026-11", "2026-12"];
  const trend = monthlyTrend(
    [
      spend("2026-11-01", "rent", 300),
      spend("2026-11-09", "food", 100),
      spend("2026-11-10", "sip", 200),
      spend("2026-12-02", "fun", 50),
    ],
    // Paid at the end of October, for November.
    [{ month: "2026-11", amount: 1000 }],
    categories,
    months,
  );

  it("adds up each month, with savings apart from spending", () => {
    expect(trend[1]).toEqual({
      month: "2026-11",
      received: 1000,
      byType: { mandatory: 300, needs: 100, lifestyle: 0, savings: 200 },
      spent: 400,
      saved: 200,
      left: 400,
      keptPct: 0.6,
    });
  });
  it("has no share to show without income, and can go below zero", () => {
    expect(trend[2]).toMatchObject({ left: -50, keptPct: null });
  });
  it("starts at the first month that was used", () => {
    expect(fromFirstUse(trend).map((t) => t.month)).toEqual(["2026-11", "2026-12"]);
    expect(fromFirstUse(monthlyTrend([], [], categories, months))).toEqual([]);
  });
});

describe("categoryChanges", () => {
  const previousExpenses = [
    spend("2026-11-01", "rent", 1_000_000),
    spend("2026-11-05", "food", 50_000),
    spend("2026-11-28", "food", 90_000),
    spend("2026-11-06", "fun", 80_000),
    spend("2026-11-06", "sip", 500_000),
  ];
  const expenses = [spend("2026-12-01", "rent", 1_005_000), spend("2026-12-04", "food", 70_000)];
  const ids = (list: { category: { id: string }; difference: number }[]) =>
    list.map((c) => [c.category.id, c.difference]);

  it("counts a running month against the same days of the one before", () => {
    const { more, less } = categoryChanges({
      expenses,
      previousExpenses,
      categories,
      month: "2026-12",
      today: "2026-12-10",
    });
    // Rent moved by less than ₹100, savings aren't spending.
    expect(ids(more)).toEqual([["food", 20_000]]);
    expect(ids(less)).toEqual([["fun", -80_000]]);
  });
  it("counts all of a finished month", () => {
    const { more, less } = categoryChanges({
      expenses,
      previousExpenses,
      categories,
      month: "2026-12",
      today: "2027-01-05",
    });
    expect(more).toEqual([]);
    expect(ids(less)).toEqual([
      ["fun", -80_000],
      ["food", -70_000],
    ]);
  });
  it("includes the whole month before on the 31st", () => {
    const { less } = categoryChanges({
      expenses: [],
      previousExpenses: [spend("2026-11-30", "fun", 20_000)],
      categories,
      month: "2026-12",
      today: "2026-12-31",
    });
    expect(ids(less)).toEqual([["fun", -20_000]]);
  });
});

it("averages over the days so far", () => {
  expect(averagePerDay(1000, "2026-12", "2026-12-10")).toBe(100);
  expect(averagePerDay(3000, "2026-11", "2026-12-10")).toBe(100);
  expect(averagePerDay(0, "2027-01", "2026-12-10")).toBeNull();
});

describe("highestSpendWeekday", () => {
  // Four weeks: 1 Nov 2026 is a Sunday.
  const saturdays = ["2026-11-07", "2026-11-14", "2026-11-21", "2026-11-28"];
  const expenses = [
    spend("2026-11-01", "food", 700),
    ...saturdays.map((d) => spend(d, "fun", 1000)),
    spend("2026-11-02", "rent", 99_999),
    spend("2026-11-03", "sip", 99_999),
  ];
  it("finds the day, leaving out bills and savings", () => {
    expect(highestSpendWeekday(expenses, categories, "2026-11-01", "2026-11-28")).toEqual({
      weekday: 6,
      average: 1000,
      usual: Math.round(4700 / 28),
    });
  });
  it("needs four weeks, counted from the first expense", () => {
    expect(highestSpendWeekday(expenses, categories, "2026-11-01", "2026-11-27")).toBeNull();
    expect(
      highestSpendWeekday(expenses.slice(1), categories, "2026-06-01", "2026-11-28"),
    ).toBeNull();
    expect(highestSpendWeekday([], categories, "2026-01-01", "2026-11-28")).toBeNull();
  });
});
