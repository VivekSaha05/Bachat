/**
 * Every dashboard and budget formula, as pure functions on integer paise.
 * Savings are money put away, not spending: they are always counted separately.
 */
import type { CategoryType, SpendingType } from "@/lib/category-types";
import { SPENDING_TYPES } from "@/lib/category-types";
import {
  addMonthsToKey,
  daysInMonthKey,
  daysRemainingInMonth,
  monthRelation,
  type ISODate,
  type MonthKey,
} from "@/lib/dates";
import { sumPaise, type Paise } from "@/lib/money";
import type { Category, Expense, Income, MonthBudget } from "@/types";

type ExpenseLike = Pick<Expense, "amount" | "categoryId">;
type IncomeLike = Pick<Income, "amount">;

/**
 * An expense whose category can't be found still counts as spending, as lifestyle
 * (the type of "Other / Misc"), so the totals always add up.
 */
const UNKNOWN_CATEGORY_TYPE: SpendingType = "lifestyle";

/** part ÷ whole, or null when there is nothing to compare with. */
export function ratio(part: Paise, whole: Paise): number | null {
  return whole > 0 ? part / whole : null;
}

export function totalIncome(incomes: readonly IncomeLike[]): Paise {
  return sumPaise(incomes.map((i) => i.amount));
}

export function totalsByType(
  expenses: readonly ExpenseLike[],
  categories: readonly Pick<Category, "id" | "type">[],
): Record<CategoryType, Paise> {
  const typeOf = new Map(categories.map((c) => [c.id, c.type]));
  const totals: Record<CategoryType, Paise> = { mandatory: 0, needs: 0, lifestyle: 0, savings: 0 };
  for (const e of expenses) totals[typeOf.get(e.categoryId) ?? UNKNOWN_CATEGORY_TYPE] += e.amount;
  return totals;
}

/**
 * What can be spent each day without going over. Whole paise, rounded down.
 * null = the month is over ("Month closed").
 */
export function safeToSpendPerDay(
  moneyLeft: Paise,
  month: MonthKey,
  today: ISODate,
): { perDay: Paise; daysLeft: number } | null {
  if (monthRelation(month, today) === "past") return null;
  const daysLeft = daysRemainingInMonth(month, today);
  return { perDay: Math.floor(Math.max(0, moneyLeft) / daysLeft), daysLeft };
}

export type BudgetStatus = "none" | "onTrack" | "nearLimit" | "over" | "goalMet" | "belowGoal";

/** Compared in whole paise, so exactly 80% and exactly 100% land on the right side. */
export function budgetStatus(type: CategoryType, spent: Paise, budget: Paise | null): BudgetStatus {
  if (budget === null || budget <= 0) return "none";
  if (type === "savings") return spent >= budget ? "goalMet" : "belowGoal";
  if (spent > budget) return "over";
  // A paid bill always uses up its budget; that is nothing to warn about.
  if (type === "mandatory") return "onTrack";
  return spent * 100 >= budget * 80 ? "nearLimit" : "onTrack";
}

export interface CategorySummary {
  category: Category;
  spent: Paise;
  budget: Paise | null;
  /** budget − spent; null without a budget. */
  remaining: Paise | null;
  usedPct: number | null;
  status: BudgetStatus;
}

/** One summary per category, in the order given. */
export function summarizeCategories(
  expenses: readonly ExpenseLike[],
  categories: readonly Category[],
): CategorySummary[] {
  const spentBy = new Map<string, Paise>();
  for (const e of expenses) {
    spentBy.set(e.categoryId, (spentBy.get(e.categoryId) ?? 0) + e.amount);
  }
  return categories.map((category) => {
    const spent = spentBy.get(category.id) ?? 0;
    const budget = category.monthlyBudget;
    return {
      category,
      spent,
      budget,
      remaining: budget === null ? null : budget - spent,
      usedPct: budget === null ? null : ratio(spent, budget),
      status: budgetStatus(category.type, spent, budget),
    };
  });
}

/** Spending categories with money in them, highest first. Savings are left out. */
export function topSpending(summaries: readonly CategorySummary[], limit = 5): CategorySummary[] {
  return summaries
    .filter((s) => s.category.type !== "savings" && s.spent > 0)
    .sort((a, b) => b.spent - a.spent)
    .slice(0, limit);
}

/** Spending categories over or near their limit: over first (by how much), then closest to it. */
export function categoriesToWatch(summaries: readonly CategorySummary[]): CategorySummary[] {
  const over = summaries.filter((s) => s.status === "over");
  const near = summaries.filter((s) => s.status === "nearLimit");
  return [
    ...over.sort((a, b) => (a.remaining ?? 0) - (b.remaining ?? 0)),
    ...near.sort((a, b) => (b.usedPct ?? 0) - (a.usedPct ?? 0)),
  ];
}

export interface RuleCheck {
  pct: number;
  pass: boolean;
}

/** 50/30/20 check against income; null when there is no income to compare with. */
export function check503020(
  income: Paise,
  byType: Record<CategoryType, Paise>,
): { needs: RuleCheck; lifestyle: RuleCheck; savings: RuleCheck } | null {
  if (income <= 0) return null;
  const essentials = byType.mandatory + byType.needs;
  return {
    needs: { pct: essentials / income, pass: essentials * 100 <= income * 50 },
    lifestyle: { pct: byType.lifestyle / income, pass: byType.lifestyle * 100 <= income * 30 },
    savings: { pct: byType.savings / income, pass: byType.savings * 100 >= income * 20 },
  };
}

export interface MonthSummary {
  totalIncome: Paise;
  totalSpent: Paise;
  saved: Paise;
  /** Negative = overspent. */
  moneyLeft: Paise;
  spentPct: number | null;
  savedPct: number | null;
  byType: Record<CategoryType, { amount: Paise; pctOfIncome: number | null }>;
  safeToSpend: ReturnType<typeof safeToSpendPerDay>;
  categories: CategorySummary[];
  rule503020: ReturnType<typeof check503020>;
}

export function summarizeMonth({
  expenses,
  incomes,
  categories,
  month,
  today,
}: {
  expenses: readonly ExpenseLike[];
  incomes: readonly IncomeLike[];
  categories: readonly Category[];
  month: MonthKey;
  today: ISODate;
}): MonthSummary {
  const income = totalIncome(incomes);
  const totals = totalsByType(expenses, categories);
  const saved = totals.savings;
  const totalSpent = sumPaise(SPENDING_TYPES.map((type) => totals[type]));
  const moneyLeft = income - totalSpent - saved;
  const summaries = summarizeCategories(expenses, categories);
  const typeTotal = (type: CategoryType) => ({
    amount: totals[type],
    pctOfIncome: ratio(totals[type], income),
  });
  return {
    totalIncome: income,
    totalSpent,
    saved,
    moneyLeft,
    spentPct: ratio(totalSpent, income),
    savedPct: ratio(saved, income),
    byType: {
      mandatory: typeTotal("mandatory"),
      needs: typeTotal("needs"),
      lifestyle: typeTotal("lifestyle"),
      savings: typeTotal("savings"),
    },
    safeToSpend: safeToSpendPerDay(moneyLeft, month, today),
    categories: summaries,
    rule503020: check503020(income, totals),
  };
}

type DatedExpense = Pick<Expense, "amount" | "categoryId" | "date">;

/** Spending (savings left out) for each day of the month; index 0 is the 1st. */
export function spendingByDay(
  expenses: readonly DatedExpense[],
  categories: readonly Pick<Category, "id" | "type">[],
  month: MonthKey,
): Paise[] {
  const savings = new Set(categories.filter((c) => c.type === "savings").map((c) => c.id));
  const days = new Array<Paise>(daysInMonthKey(month)).fill(0);
  for (const e of expenses) {
    if (savings.has(e.categoryId) || !e.date.startsWith(month)) continue;
    const index = Number(e.date.slice(8, 10)) - 1;
    days[index] = (days[index] ?? 0) + e.amount;
  }
  return days;
}

/** Everything that went out on each day of the month, split by type; index 0 is the 1st. */
export function moneyOutByDay(
  expenses: readonly DatedExpense[],
  categories: readonly Pick<Category, "id" | "type">[],
  month: MonthKey,
): Record<CategoryType, Paise>[] {
  const typeOf = new Map(categories.map((c) => [c.id, c.type]));
  const days = Array.from({ length: daysInMonthKey(month) }, (): Record<CategoryType, Paise> => ({
    mandatory: 0,
    needs: 0,
    lifestyle: 0,
    savings: 0,
  }));
  for (const e of expenses) {
    const day = e.date.startsWith(month) ? days[Number(e.date.slice(8, 10)) - 1] : undefined;
    if (day) day[typeOf.get(e.categoryId) ?? UNKNOWN_CATEGORY_TYPE] += e.amount;
  }
  return days;
}

/** Everything that went out in each of these months, split by type. */
export function moneyOutByMonth(
  expenses: readonly Pick<Expense, "amount" | "categoryId" | "month">[],
  categories: readonly Pick<Category, "id" | "type">[],
  months: readonly MonthKey[],
): Record<CategoryType, Paise>[] {
  return months.map((month) =>
    totalsByType(
      expenses.filter((e) => e.month === month),
      categories,
    ),
  );
}

/** [1, 2, 3] → [1, 3, 6] */
export function runningTotals(amounts: readonly Paise[]): Paise[] {
  let total = 0;
  return amounts.map((amount) => (total += amount));
}

export interface SpendingPace {
  /** Running totals. `current` stops at `day`; `previous` stops when that month ends. */
  points: { day: number; current: Paise | null; previous: Paise | null }[];
  /** Compared up to this day: today, or the last day of a month that isn't running. */
  day: number;
  current: Paise;
  previous: Paise;
  /** current − previous; null when there was no spending last month to compare with. */
  difference: Paise | null;
}

/** How fast money is going out, next to the month before. */
export function spendingPace({
  expenses,
  previousExpenses,
  categories,
  month,
  today,
}: {
  expenses: readonly DatedExpense[];
  previousExpenses: readonly DatedExpense[];
  categories: readonly Pick<Category, "id" | "type">[];
  month: MonthKey;
  today: ISODate;
}): SpendingPace {
  const current = runningTotals(spendingByDay(expenses, categories, month));
  const previous = runningTotals(
    spendingByDay(previousExpenses, categories, addMonthsToKey(month, -1)),
  );
  const isCurrent = monthRelation(month, today) === "current";
  const day = isCurrent ? Number(today.slice(8, 10)) : current.length;
  const currentTotal = current[day - 1] ?? 0;
  // A finished month is compared with the whole month before, whatever their lengths.
  const previousDay = isCurrent ? Math.min(day, previous.length) : previous.length;
  const previousTotal = previous[previousDay - 1] ?? 0;
  const hadSpending = (previous.at(-1) ?? 0) > 0;
  const length = hadSpending ? Math.max(current.length, previous.length) : current.length;

  return {
    points: Array.from({ length }, (_, i) => ({
      day: i + 1,
      current: i < day ? (current[i] ?? null) : null,
      previous: hadSpending ? (previous[i] ?? null) : null,
    })),
    day,
    current: currentTotal,
    previous: previousTotal,
    difference: hadSpending ? currentTotal - previousTotal : null,
  };
}

// ---------- monthly budgets ----------

/**
 * Categories with the budgets of one month: what was set for that month, or the
 * category's usual budget where nothing was. Every budget formula takes these.
 */
export function applyMonthBudgets(
  categories: readonly Category[],
  budgets: readonly Pick<MonthBudget, "categoryId" | "amount">[],
): Category[] {
  const set = new Map(budgets.map((b) => [b.categoryId, b.amount]));
  return categories.map((c) => {
    const amount = set.get(c.id);
    return amount === undefined ? c : { ...c, monthlyBudget: amount };
  });
}

/** What "Copy from last month" would change: category id → last month's budget. */
export function budgetsToCopy(
  thisMonth: readonly Category[],
  lastMonth: readonly Category[],
): Record<string, Paise | null> {
  const last = new Map(lastMonth.map((c) => [c.id, c.monthlyBudget]));
  return Object.fromEntries(
    thisMonth.flatMap((c) => {
      const before = last.get(c.id);
      return c.archived || before === undefined || before === c.monthlyBudget
        ? []
        : [[c.id, before]];
    }),
  );
}

/** Spending against budgets, counting only categories that have one. Savings are left out. */
export function budgetTotals(summaries: readonly CategorySummary[]): {
  budget: Paise;
  spent: Paise;
  usedPct: number | null;
} {
  const counted = summaries.filter((s) => s.category.type !== "savings" && s.budget !== null);
  const budget = sumPaise(counted.map((s) => s.budget ?? 0));
  const spent = sumPaise(counted.map((s) => s.spent));
  return { budget, spent, usedPct: ratio(spent, budget) };
}
