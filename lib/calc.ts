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
  dueDateInMonth,
  monthKeyOf,
  monthRelation,
  todayISO,
  weekRange,
  type ISODate,
  type MonthKey,
} from "@/lib/dates";
import { CREDIT_CARD_METHOD_ID } from "@/lib/defaults";
import { sumPaise, type Paise } from "@/lib/money";
import type { Category, Expense, Income, MonthBudget, RecurringBill } from "@/types";

type ExpenseLike = Pick<Expense, "amount" | "categoryId" | "paymentMethod">;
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

export function creditCardSpend(expenses: readonly ExpenseLike[]): Paise {
  return sumPaise(
    expenses.filter((e) => e.paymentMethod === CREDIT_CARD_METHOD_ID).map((e) => e.amount),
  );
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
  creditCardSpend: Paise;
  categories: CategorySummary[];
  biggestSpend: CategorySummary | null;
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
    creditCardSpend: creditCardSpend(expenses),
    categories: summaries,
    biggestSpend: topSpending(summaries, 1)[0] ?? null,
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

/**
 * Money left at the end of each day: income so far − everything out so far, savings included.
 * A salary paid at the end of the month before is there from day 1.
 */
export function balanceByDay(
  expenses: readonly Pick<Expense, "amount" | "date">[],
  incomes: readonly Pick<Income, "amount" | "date">[],
  month: MonthKey,
): Paise[] {
  const change = new Array<Paise>(daysInMonthKey(month)).fill(0);
  const add = (date: ISODate, amount: Paise) => {
    if (!date.startsWith(month)) return;
    const index = Number(date.slice(8, 10)) - 1;
    change[index] = (change[index] ?? 0) + amount;
  };
  const start = `${month}-01`;
  for (const i of incomes) add(i.date < start ? start : i.date, i.amount);
  for (const e of expenses) add(e.date, -e.amount);
  return runningTotals(change);
}

/** All savings goals together; null when no savings category has one. */
export function savingsGoal(
  summaries: readonly CategorySummary[],
): { goal: Paise; saved: Paise; pct: number; remaining: Paise } | null {
  const withGoal = summaries.filter(
    (s) => s.category.type === "savings" && !s.category.archived && s.budget !== null,
  );
  const goal = sumPaise(withGoal.map((s) => s.budget ?? 0));
  if (goal <= 0) return null;
  const saved = sumPaise(withGoal.map((s) => s.spent));
  return { goal, saved, pct: saved / goal, remaining: Math.max(0, goal - saved) };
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

// ---------- bills ----------

type PaidExpense = Pick<Expense, "id" | "date" | "amount" | "categoryId"> & { note?: string };

/** One round of a bill: when it comes, when it's due, and which payments count for it. */
export interface BillCycle {
  /** The day the bill comes, when that is known. */
  billDate: ISODate | null;
  dueDate: ISODate;
  /** A payment from this day on... */
  from: ISODate;
  /** ...and before this day pays it. */
  until: ISODate;
}

export interface BillStatus extends BillCycle {
  bill: RecurringBill;
  state: "paid" | "due" | "overdue";
  /** The expense that paid it. */
  expense: PaidExpense | null;
}

type BillDays = Pick<RecurringBill, "billDay" | "dueDay">;

/**
 * The round of a bill that is due in `dueMonth`. A bill that comes on the 15th and is due on the 5th
 * came the month before, and any payment until the next bill counts. Without a bill day, it's
 * simply a payment in the month it's due.
 */
export function billCycle({ billDay, dueDay }: BillDays, dueMonth: MonthKey): BillCycle {
  const dueDate = dueDateInMonth(dueMonth, dueDay);
  if (billDay === null) {
    const nextMonth = addMonthsToKey(dueMonth, 1);
    return { billDate: null, dueDate, from: `${dueMonth}-01`, until: `${nextMonth}-01` };
  }
  const comesIn = dueDay > billDay ? dueMonth : addMonthsToKey(dueMonth, -1);
  const billDate = dueDateInMonth(comesIn, billDay);
  const until = dueDateInMonth(addMonthsToKey(comesIn, 1), billDay);
  return { billDate, dueDate, from: billDate, until };
}

/** The round that is due next, counting today. */
export function nextBillCycle(days: BillDays, today: ISODate): BillCycle {
  const cycle = billCycle(days, monthKeyOf(today));
  return cycle.dueDate >= today ? cycle : billCycle(days, addMonthsToKey(monthKeyOf(today), 1));
}

/** The day to fill in for "Mark as paid": today if that counts for this round, else its due day. */
export function billPayDate({ from, until, dueDate }: BillCycle, today: ISODate): ISODate {
  return today >= from && today < until ? today : dueDate;
}

/** With several bills in one category (two cards), the one an expense's note names, if any. */
function billNamedIn(expense: PaidExpense, sharing: readonly RecurringBill[]): string | null {
  const note = expense.note?.toLowerCase() ?? "";
  const named = sharing.filter((b) => note.includes(b.name.toLowerCase()));
  return named.sort((a, b) => b.name.length - a.name.length)[0]?.id ?? null;
}

/**
 * Bills due from the month before `month` to two months after, matched with the expenses that paid
 * them: same category, within the round. Each bill needs its own expense: the one that names it,
 * then the closest amount. `expenses` should include the months either side of `month`.
 */
function matchBills(
  bills: readonly RecurringBill[],
  expenses: readonly PaidExpense[],
  month: MonthKey,
  today: ISODate,
): BillStatus[] {
  const active = bills.filter((b) => b.active);
  const cycles = [-1, 0, 1, 2].flatMap((offset) =>
    active.map((bill) => ({ bill, ...billCycle(bill, addMonthsToKey(month, offset)) })),
  );
  const pairs = expenses
    .flatMap((expense) => {
      const sharing = active.filter((b) => b.categoryId === expense.categoryId);
      const named = billNamedIn(expense, sharing);
      return cycles
        .filter(
          ({ bill, from, until }) =>
            bill.categoryId === expense.categoryId &&
            expense.date >= from &&
            expense.date < until &&
            (named === null || named === bill.id),
        )
        .map((cycle) => ({
          cycle,
          expense,
          named: named !== null,
          gap: Math.abs(expense.amount - cycle.bill.expectedAmount),
        }));
    })
    .sort(
      (a, b) =>
        Number(b.named) - Number(a.named) ||
        a.gap - b.gap ||
        a.cycle.dueDate.localeCompare(b.cycle.dueDate),
    );
  const paidBy = new Map<BillCycle, PaidExpense>();
  const used = new Set<string>();
  for (const { cycle, expense } of pairs) {
    if (paidBy.has(cycle) || used.has(expense.id)) continue;
    paidBy.set(cycle, expense);
    used.add(expense.id);
  }

  return cycles
    .map((cycle): BillStatus => {
      const expense = paidBy.get(cycle) ?? null;
      const state = expense ? "paid" : cycle.dueDate < today ? "overdue" : "due";
      return { ...cycle, state, expense };
    })
    .filter(({ bill, billDate, dueDate, state }) => {
      if (state === "paid" || bill.createdAt === null) return true;
      const added = todayISO(bill.createdAt);
      // Not the rounds from before it was added, unless they were still to be paid.
      return dueDate >= added || monthKeyOf(billDate ?? dueDate) >= monthKeyOf(added);
    })
    .sort(
      (a, b) =>
        Number(a.state === "paid") - Number(b.state === "paid") ||
        a.dueDate.localeCompare(b.dueDate) ||
        a.bill.name.localeCompare(b.bill.name),
    );
}

/** The month's checklist: every bill due in it. Paused bills are left out. */
export function billStatuses(
  bills: readonly RecurringBill[],
  expenses: readonly PaidExpense[],
  month: MonthKey,
  today: ISODate,
): BillStatus[] {
  return matchBills(bills, expenses, month, today).filter((s) => monthKeyOf(s.dueDate) === month);
}

/** Bills that come in this month but are due in the next one. */
export function billsDueNextMonth(
  bills: readonly RecurringBill[],
  expenses: readonly PaidExpense[],
  month: MonthKey,
  today: ISODate,
): BillStatus[] {
  return matchBills(bills, expenses, month, today).filter(
    (s) => s.billDate !== null && monthKeyOf(s.billDate) === month && monthKeyOf(s.dueDate) > month,
  );
}

/** Unpaid bills to mention today: already late this month, or due before the week ends. */
export function billsToRemind(
  bills: readonly RecurringBill[],
  expenses: readonly PaidExpense[],
  today: ISODate,
  weekStartsOn: 0 | 1,
): { overdue: BillStatus[]; dueThisWeek: BillStatus[] } {
  const month = monthKeyOf(today);
  const { end } = weekRange(today, weekStartsOn);
  const statuses = billStatuses(bills, expenses, month, today);
  // The last week of a month can run into the next one.
  if (monthKeyOf(end) !== month) {
    statuses.push(...billStatuses(bills, expenses, monthKeyOf(end), today));
  }
  return {
    overdue: statuses.filter((s) => s.state === "overdue"),
    dueThisWeek: statuses.filter((s) => s.state === "due" && s.dueDate <= end),
  };
}
