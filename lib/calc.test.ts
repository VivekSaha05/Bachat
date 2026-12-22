import { describe, expect, it } from "vitest";
import {
  applyMonthBudgets,
  balanceByDay,
  billCycle,
  billPayDate,
  billsDueNextMonth,
  billStatuses,
  billsToRemind,
  budgetStatus,
  budgetsToCopy,
  budgetTotals,
  moneyOutByDay,
  nextBillCycle,
  categoriesToWatch,
  check503020,
  safeToSpendPerDay,
  savingsGoal,
  spendingByDay,
  spendingPace,
  summarizeCategories,
  summarizeMonth,
  topSpending,
} from "@/lib/calc";
import { colorForType, type CategoryType } from "@/lib/category-types";
import type { Category, RecurringBill } from "@/types";

function category(id: string, type: CategoryType, monthlyBudget: number | null = null): Category {
  return {
    id,
    name: id,
    type,
    monthlyBudget,
    icon: "package",
    color: colorForType(type),
    order: 0,
    archived: false,
    isDefault: true,
  };
}
const spend = (categoryId: string, amount: number, paymentMethod = "upi") => ({
  categoryId,
  amount,
  paymentMethod,
});

const categories = [
  category("rent", "mandatory", 2000000),
  category("groceries", "needs", 500000),
  category("eating-out", "lifestyle", 300000),
  category("shopping", "lifestyle"),
  category("savings", "savings", 1000000),
];
const today = "2026-12-22";
const month = "2026-12";

describe("summarizeMonth", () => {
  const summary = summarizeMonth({
    incomes: [{ amount: 8000000 }, { amount: 2000000 }],
    expenses: [
      spend("rent", 2000000, "net-banking"),
      spend("groceries", 400000),
      spend("eating-out", 330000, "credit-card"),
      spend("shopping", 270050, "credit-card"),
      spend("savings", 1500000),
    ],
    categories,
    month,
    today,
  });

  it("keeps savings out of spending", () => {
    expect(summary.totalIncome).toBe(10000000);
    expect(summary.saved).toBe(1500000);
    expect(summary.totalSpent).toBe(3000050);
    expect(summary.moneyLeft).toBe(10000000 - 3000050 - 1500000);
  });

  it("works out shares of income", () => {
    expect(summary.spentPct).toBeCloseTo(0.300005);
    expect(summary.savedPct).toBe(0.15);
    expect(summary.byType.mandatory).toEqual({ amount: 2000000, pctOfIncome: 0.2 });
    expect(summary.byType.needs).toEqual({ amount: 400000, pctOfIncome: 0.04 });
    expect(summary.byType.lifestyle.amount).toBe(600050);
    expect(summary.byType.savings.amount).toBe(1500000);
  });

  it("adds up card spend and finds the biggest spend", () => {
    expect(summary.creditCardSpend).toBe(600050);
    expect(summary.biggestSpend?.category.id).toBe("rent");
  });

  it("spreads what's left over the remaining days", () => {
    expect(summary.safeToSpend).toEqual({ perDay: Math.floor(5499950 / 10), daysLeft: 10 });
  });

  it("never picks savings as the biggest spend", () => {
    const only = summarizeMonth({
      incomes: [],
      expenses: [spend("savings", 100)],
      categories,
      month,
      today,
    });
    expect(only.biggestSpend).toBeNull();
    expect(only.totalSpent).toBe(0);
  });

  it("handles an empty month and zero income", () => {
    const empty = summarizeMonth({ incomes: [], expenses: [], categories, month, today });
    expect(empty).toMatchObject({
      totalIncome: 0,
      moneyLeft: 0,
      spentPct: null,
      savedPct: null,
      biggestSpend: null,
      rule503020: null,
    });
    const noIncome = summarizeMonth({
      incomes: [],
      expenses: [spend("rent", 500)],
      categories,
      month,
      today,
    });
    expect(noIncome.moneyLeft).toBe(-500);
    expect(noIncome.spentPct).toBeNull();
    expect(noIncome.byType.mandatory.pctOfIncome).toBeNull();
    expect(noIncome.safeToSpend).toEqual({ perDay: 0, daysLeft: 10 });
  });

  it("still counts expenses whose category is missing", () => {
    const s = summarizeMonth({
      incomes: [{ amount: 1000 }],
      expenses: [spend("gone", 300)],
      categories,
      month,
      today,
    });
    expect(s.totalSpent).toBe(300);
    expect(s.byType.lifestyle.amount).toBe(300);
    expect(s.moneyLeft).toBe(700);
  });
});

describe("safeToSpendPerDay", () => {
  it("is closed for a past month", () => {
    expect(safeToSpendPerDay(100000, "2026-11", today)).toBeNull();
  });
  it("uses every day of a future month", () => {
    expect(safeToSpendPerDay(2800, "2027-02", today)).toEqual({ perDay: 100, daysLeft: 28 });
  });
  it("counts today on the last day", () => {
    expect(safeToSpendPerDay(5000, month, "2026-12-31")).toEqual({ perDay: 5000, daysLeft: 1 });
  });
  it("is zero, not negative, when overspent", () => {
    expect(safeToSpendPerDay(-5000, month, today)?.perDay).toBe(0);
  });
  it("rounds down to whole paise", () => {
    expect(safeToSpendPerDay(1009, month, today)?.perDay).toBe(100);
  });
});

describe("budgetStatus", () => {
  it.each([
    ["needs", 7999, 10000, "onTrack"],
    ["mandatory", 10000, 10000, "onTrack"],
    ["mandatory", 10001, 10000, "over"],
    ["needs", 8000, 10000, "nearLimit"],
    ["needs", 10000, 10000, "nearLimit"],
    ["needs", 10001, 10000, "over"],
    ["needs", 0, 10000, "onTrack"],
    ["needs", 5000, null, "none"],
    ["savings", 9999, 10000, "belowGoal"],
    ["savings", 10000, 10000, "goalMet"],
    ["savings", 20000, 10000, "goalMet"],
    ["savings", 20000, null, "none"],
  ] as const)("%s: %i of %s is %s", (type, spent, budget, expected) => {
    expect(budgetStatus(type, spent, budget)).toBe(expected);
  });
});

describe("category lists", () => {
  const summaries = summarizeCategories(
    [
      spend("rent", 2000000),
      spend("groceries", 450000),
      spend("eating-out", 300000),
      spend("eating-out", 30000),
      spend("shopping", 10),
      spend("savings", 9000000),
    ],
    categories,
  );

  it("works out spent, remaining and used", () => {
    const eatingOut = summaries.find((s) => s.category.id === "eating-out");
    expect(eatingOut).toMatchObject({ spent: 330000, remaining: -30000, status: "over" });
    expect(eatingOut?.usedPct).toBeCloseTo(1.1);
    expect(summaries.find((s) => s.category.id === "shopping")).toMatchObject({
      remaining: null,
      usedPct: null,
      status: "none",
    });
  });

  it("ranks spending without savings", () => {
    expect(topSpending(summaries, 3).map((s) => s.category.id)).toEqual([
      "rent",
      "groceries",
      "eating-out",
    ]);
  });

  it("lists over-budget first, then the closest to the limit", () => {
    // Rent is fully used, but a paid bill is nothing to warn about.
    expect(categoriesToWatch(summaries).map((s) => s.category.id)).toEqual([
      "eating-out",
      "groceries",
    ]);
  });
});

describe("check503020", () => {
  it("passes exactly on the limits", () => {
    const check = check503020(1000, { mandatory: 300, needs: 200, lifestyle: 300, savings: 200 });
    expect(check).toEqual({
      needs: { pct: 0.5, pass: true },
      lifestyle: { pct: 0.3, pass: true },
      savings: { pct: 0.2, pass: true },
    });
  });
  it("warns one paisa past them", () => {
    const check = check503020(1000, { mandatory: 301, needs: 200, lifestyle: 301, savings: 199 });
    expect([check?.needs.pass, check?.lifestyle.pass, check?.savings.pass]).toEqual([
      false,
      false,
      false,
    ]);
  });
  it("has nothing to check without income", () => {
    expect(check503020(0, { mandatory: 1, needs: 1, lifestyle: 1, savings: 1 })).toBeNull();
  });
});

describe("spending over time", () => {
  const on = (date: string, amount: number, categoryId = "groceries") => ({
    date,
    amount,
    categoryId,
  });
  const expenses = [
    on("2026-12-01", 100),
    on("2026-12-01", 50),
    on("2026-12-22", 200),
    on("2026-12-30", 999),
    on("2026-12-02", 7000, "savings"),
  ];
  const previousExpenses = [on("2026-11-05", 400), on("2026-11-30", 1000)];

  it("adds up each day without savings", () => {
    const days = spendingByDay(expenses, categories, month);
    expect(days).toHaveLength(31);
    expect([days[0], days[1], days[21], days[29]]).toEqual([150, 0, 200, 999]);
  });

  it("compares with the same day last month", () => {
    const pace = spendingPace({ expenses, previousExpenses, categories, month, today });
    expect(pace).toMatchObject({ day: 22, current: 350, previous: 400, difference: -50 });
    expect(pace.points).toHaveLength(31);
    expect(pace.points[21]).toEqual({ day: 22, current: 350, previous: 400 });
    expect(pace.points[22]).toEqual({ day: 23, current: null, previous: 400 });
    expect(pace.points[30]).toEqual({ day: 31, current: null, previous: null });
  });

  it("compares whole months once a month is over", () => {
    const pace = spendingPace({
      expenses: previousExpenses,
      previousExpenses: [on("2026-10-31", 600)],
      categories,
      month: "2026-11",
      today,
    });
    expect(pace).toMatchObject({ day: 30, current: 1400, previous: 600, difference: 800 });
  });

  it("has no comparison when last month is empty", () => {
    const pace = spendingPace({ expenses, previousExpenses: [], categories, month, today });
    expect(pace.difference).toBeNull();
    expect(pace.points[0]?.previous).toBeNull();
  });

  it("only draws the days this month has when there is nothing to compare", () => {
    const february = { expenses: [], previousExpenses: [], categories, month: "2027-02", today };
    expect(spendingPace(february).points).toHaveLength(28);
  });
});

describe("moneyOutByDay", () => {
  it("keeps every rupee, bills and savings included, on its own day", () => {
    const kinds = [
      category("rent", "mandatory"),
      category("food", "needs"),
      category("sip", "savings"),
    ];
    const out = (date: string, categoryId: string, amount: number) => ({
      date,
      categoryId,
      amount,
    });
    const days = moneyOutByDay(
      [
        out("2026-12-01", "food", 300),
        out("2026-12-06", "rent", 6000),
        out("2026-12-06", "sip", 5000),
        out("2026-12-06", "food", 200),
        out("2026-12-31", "deleted-category", 50),
        out("2026-11-30", "food", 999),
      ],
      kinds,
      month,
    );
    expect(days).toHaveLength(31);
    expect(days[0]).toEqual({ mandatory: 0, needs: 300, lifestyle: 0, savings: 0 });
    expect(days[5]).toEqual({ mandatory: 6000, needs: 200, lifestyle: 0, savings: 5000 });
    expect(days[30]?.lifestyle).toBe(50);
    expect(days.flatMap((d) => Object.values(d)).reduce((a, b) => a + b, 0)).toBe(11550);
  });
});

describe("balanceByDay", () => {
  it("runs income minus everything out, day by day", () => {
    const days = balanceByDay(
      [
        { date: "2026-12-02", amount: 300 },
        { date: "2026-12-31", amount: 900 },
        { date: "2026-11-30", amount: 5 },
      ],
      [{ date: "2026-12-01", amount: 1000 }],
      month,
    );
    expect(days).toHaveLength(31);
    expect([days[0], days[1], days[29], days[30]]).toEqual([1000, 700, 700, -200]);
  });
});

describe("a salary paid at the end of the month before", () => {
  const income = { date: "2026-11-30", amount: 1000 };
  it("is there from the first day", () => {
    expect(balanceByDay([{ date: "2026-12-02", amount: 300 }], [income], month)[0]).toBe(1000);
  });
});

describe("savingsGoal", () => {
  it("measures progress towards the goal", () => {
    expect(savingsGoal(summarizeCategories([spend("savings", 250000)], categories))).toEqual({
      goal: 1000000,
      saved: 250000,
      pct: 0.25,
      remaining: 750000,
    });
  });
  it("has nothing left to save once the goal is passed", () => {
    const goal = savingsGoal(summarizeCategories([spend("savings", 1500000)], categories));
    expect(goal).toMatchObject({ pct: 1.5, remaining: 0 });
  });
  it("is null without a goal, or when that category is archived", () => {
    const none = [category("savings", "savings")];
    const archived = [{ ...category("savings", "savings", 100), archived: true }];
    expect(savingsGoal(summarizeCategories([], none))).toBeNull();
    expect(savingsGoal(summarizeCategories([], archived))).toBeNull();
  });
});

describe("monthly budgets", () => {
  const usual = [
    category("groceries", "needs", 1000),
    category("rent", "mandatory", 5000),
    category("shopping", "lifestyle"),
    { ...category("old", "lifestyle", 300), archived: true },
  ];
  const amounts = (list: Category[]) => list.map((c) => c.monthlyBudget);

  it("uses the month's own budget, or the usual one", () => {
    const applied = applyMonthBudgets(usual, [
      { categoryId: "groceries", amount: 1500 },
      { categoryId: "rent", amount: null },
      { categoryId: "deleted", amount: 9 },
    ]);
    expect(amounts(applied)).toEqual([1500, null, null, 300]);
    expect(amounts(usual)).toEqual([1000, 5000, null, 300]);
  });

  it("copies only what differs, including cleared budgets, and skips archived ones", () => {
    const last = applyMonthBudgets(usual, [
      { categoryId: "groceries", amount: 1500 },
      { categoryId: "rent", amount: null },
      { categoryId: "old", amount: 1 },
    ]);
    expect(budgetsToCopy(usual, last)).toEqual({ groceries: 1500, rent: null });
    expect(budgetsToCopy(last, last)).toEqual({});
  });

  it("totals only spending categories that have a budget", () => {
    const summaries = summarizeCategories(
      [spend("groceries", 500), spend("shopping", 999), spend("savings", 700)],
      [...usual.slice(0, 3), category("savings", "savings", 800)],
    );
    expect(budgetTotals(summaries)).toEqual({ budget: 6000, spent: 500, usedPct: 500 / 6000 });
    expect(budgetTotals([]).usedPct).toBeNull();
  });
});

describe("bills", () => {
  const bill = (id: string, extra: Partial<RecurringBill> = {}): RecurringBill => ({
    id,
    name: id,
    categoryId: id,
    expectedAmount: 1000,
    billDay: null,
    dueDay: 5,
    active: true,
    createdAt: null,
    ...extra,
  });
  const paid = (id: string, categoryId: string, amount: number, date = "2026-12-04") => ({
    id,
    categoryId,
    amount,
    date,
  });
  const states = (list: ReturnType<typeof billStatuses>) => list.map((s) => [s.bill.id, s.state]);

  it("is paid, due or overdue, with unpaid bills first", () => {
    const list = billStatuses(
      [
        bill("rent"),
        bill("wifi", { dueDay: 10 }),
        bill("emi", { dueDay: 22 }),
        bill("gas", { dueDay: 31 }),
      ],
      [paid("e1", "rent", 1200)],
      month,
      today,
    );
    expect(states(list)).toEqual([
      ["wifi", "overdue"],
      ["emi", "due"],
      ["gas", "due"],
      ["rent", "paid"],
    ]);
    expect(list.at(-1)?.expense?.id).toBe("e1");
  });

  it("ignores payments from other months", () => {
    const list = billStatuses(
      [bill("rent")],
      [paid("e1", "rent", 1000, "2026-11-30")],
      month,
      today,
    );
    expect(states(list)).toEqual([["rent", "overdue"]]);
  });

  it("needs one expense for each bill in a shared category, closest amount first", () => {
    const phones = [
      bill("mine", { categoryId: "mobile", expectedAmount: 300 }),
      bill("home", { categoryId: "mobile", expectedAmount: 900 }),
    ];
    const one = billStatuses(phones, [paid("e1", "mobile", 850)], month, today);
    expect(states(one)).toEqual([
      ["mine", "overdue"],
      ["home", "paid"],
    ]);
    const both = billStatuses(
      phones,
      [paid("e1", "mobile", 850), paid("e2", "mobile", 299)],
      month,
      today,
    );
    expect(Object.fromEntries(both.map((s) => [s.bill.id, s.expense?.id]))).toEqual({
      home: "e1",
      mine: "e2",
    });
  });

  it("moves day 31 to the last day of a short month", () => {
    const [status] = billStatuses([bill("rent", { dueDay: 31 })], [], "2027-02", today);
    expect(status).toMatchObject({ dueDate: "2027-02-28", state: "due" });
  });

  it("leaves out paused bills and months before a bill was added", () => {
    const added = bill("rent", { createdAt: new Date("2026-12-10T00:00:00Z") });
    expect(billStatuses([bill("x", { active: false })], [], month, today)).toEqual([]);
    expect(billStatuses([added], [], "2026-11", today)).toEqual([]);
    expect(billStatuses([added], [], month, today)).toHaveLength(1);
    const earlier = [paid("e1", "rent", 1000, "2026-11-04")];
    expect(states(billStatuses([added], earlier, "2026-11", today))).toEqual([["rent", "paid"]]);
  });

  describe("two credit cards with their own billing days", () => {
    const CARD = "credit-card-bill";
    const cards = [
      bill("blue", { name: "Blue card", categoryId: CARD, billDay: 5, dueDay: 25 }),
      bill("gold", { name: "Gold card", categoryId: CARD, billDay: 15, dueDay: 5 }),
    ];
    const pay = (id: string, date: string, amount = 1000, note = "") => ({
      ...paid(id, CARD, amount, date),
      note,
    });
    const dates = (list: ReturnType<typeof billStatuses>) =>
      list.map((s) => [s.bill.id, s.billDate, s.dueDate, s.state]);

    it("puts a due day before the bill day in the next month", () => {
      expect(billStatuses(cards, [], month, today).map((s) => [s.bill.id, s.dueDate])).toEqual([
        ["gold", "2026-12-05"],
        ["blue", "2026-12-25"],
      ]);
      expect(dates(billsDueNextMonth(cards, [], month, today))).toEqual([
        ["gold", "2026-12-15", "2027-01-05", "due"],
      ]);
    });

    it("counts a payment in either month, until the next bill comes", () => {
      const state = (date: string) =>
        billsDueNextMonth([cards[1]!], [pay("e", date)], month, today)[0]?.state;
      expect(state("2026-12-14")).toBe("due"); // still the bill before
      expect(state("2026-12-15")).toBe("paid");
      expect(state("2027-01-05")).toBe("paid");
      expect(state("2027-01-14")).toBe("paid");
      expect(state("2027-01-15")).toBe("due"); // the bill after
    });

    it("shows the same bill the same way from both months", () => {
      const early = [pay("e", "2026-12-20", 1000, "Gold card")];
      expect(dates(billsDueNextMonth(cards, early, "2026-12", today))).toEqual(
        dates(billStatuses(cards, early, "2027-01", today)).filter(([id]) => id === "gold"),
      );
    });

    it("trusts the card named in the note over the amount", () => {
      const list = [
        ...billStatuses(cards, [pay("e", "2026-12-20", 1000, "Gold card")], month, today),
        ...billsDueNextMonth(cards, [pay("e", "2026-12-20", 1000, "Gold card")], month, today),
      ];
      expect(list.filter((s) => s.state === "paid").map((s) => [s.bill.id, s.dueDate])).toEqual([
        ["gold", "2027-01-05"],
      ]);
    });

    it("doesn't ask for a bill from before it was added, unless it is still to be paid", () => {
      const gold = (date: string) => [{ ...cards[1]!, createdAt: new Date(`${date}T06:00:00Z`) }];
      expect(billStatuses(gold("2026-12-23"), [], month, "2026-12-23")).toEqual([]);
      expect(billsDueNextMonth(gold("2026-12-23"), [], month, "2026-12-23")).toHaveLength(1);
      expect(billStatuses(gold("2026-12-02"), [], month, "2026-12-02")).toHaveLength(1);
    });

    it("reminds about a bill from last month that is due this week", () => {
      const { dueThisWeek } = billsToRemind([cards[1]!], [], "2027-01-04", 1);
      expect(dueThisWeek.map((s) => s.dueDate)).toEqual(["2027-01-05"]);
    });
  });

  it("works out rounds across years and short months", () => {
    expect(billCycle({ billDay: 15, dueDay: 5 }, "2027-01")).toEqual({
      billDate: "2026-12-15",
      dueDate: "2027-01-05",
      from: "2026-12-15",
      until: "2027-01-15",
    });
    expect(billCycle({ billDay: 31, dueDay: 20 }, "2027-03")).toMatchObject({
      billDate: "2027-02-28",
      dueDate: "2027-03-20",
      until: "2027-03-31",
    });
    expect(nextBillCycle({ billDay: 15, dueDay: 5 }, "2026-12-23").dueDate).toBe("2027-01-05");
    expect(nextBillCycle({ billDay: 5, dueDay: 25 }, "2026-12-23").dueDate).toBe("2026-12-25");
    expect(nextBillCycle({ billDay: null, dueDay: 23 }, "2026-12-23").dueDate).toBe("2026-12-23");
  });

  it("fills in today when paying, or the due day when today belongs to another round", () => {
    const gold = billCycle({ billDay: 15, dueDay: 5 }, "2027-01");
    expect(billPayDate(gold, "2026-12-23")).toBe("2026-12-23");
    expect(billPayDate(gold, "2027-01-20")).toBe("2027-01-05");
    const rent = billCycle({ billDay: null, dueDay: 1 }, "2026-12");
    expect(billPayDate(rent, "2026-12-23")).toBe("2026-12-23");
    expect(billPayDate(rent, "2027-01-02")).toBe("2026-12-01");
  });

  it("reminds about late bills and the rest of this week", () => {
    // Tuesday 22 Dec; the week ends on Sunday 27 Dec.
    const list = billsToRemind(
      [
        bill("late"),
        bill("sunday", { dueDay: 27 }),
        bill("monday", { dueDay: 28 }),
        bill("done", { dueDay: 23 }),
      ],
      [paid("e1", "done", 1000)],
      today,
      1,
    );
    expect(states(list.overdue)).toEqual([["late", "overdue"]]);
    expect(states(list.dueThisWeek)).toEqual([["sunday", "due"]]);
  });

  it("looks into next month when the week does", () => {
    const list = billsToRemind(
      [bill("rent", { dueDay: 2 })],
      [paid("e1", "rent", 1000)],
      "2026-12-30",
      1,
    );
    expect(list.dueThisWeek.map((s) => s.dueDate)).toEqual(["2027-01-02"]);
  });
});
