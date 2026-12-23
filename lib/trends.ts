/** Longer views for Charts: month by month, what changed since last month, and daily habits. */
import { totalIncome, totalsByType } from "@/lib/calc";
import { SPENDING_TYPES, type CategoryType } from "@/lib/category-types";
import {
  addMonthsToKey,
  dayOfWeek,
  daysBetween,
  daysInMonthKey,
  daysInRange,
  monthRelation,
  type ISODate,
  type MonthKey,
} from "@/lib/dates";
import { sumPaise, type Paise } from "@/lib/money";
import type { Category, Expense, Income } from "@/types";

type TypedCategory = Pick<Category, "id" | "type">;

export interface MonthTrend {
  month: MonthKey;
  received: Paise;
  byType: Record<CategoryType, Paise>;
  /** Savings left out, as everywhere. */
  spent: Paise;
  saved: Paise;
  /** Negative = overspent. */
  left: Paise;
  /** The part of the income that wasn't spent; null without income. */
  keptPct: number | null;
}

/** One line per month, in the order given. */
export function monthlyTrend(
  expenses: readonly Pick<Expense, "amount" | "categoryId" | "month">[],
  incomes: readonly Pick<Income, "amount" | "month">[],
  categories: readonly TypedCategory[],
  months: readonly MonthKey[],
): MonthTrend[] {
  const expensesIn = Map.groupBy(expenses, (e) => e.month);
  const incomesIn = Map.groupBy(incomes, (i) => i.month);
  return months.map((month) => {
    const byType = totalsByType(expensesIn.get(month) ?? [], categories);
    const received = totalIncome(incomesIn.get(month) ?? []);
    const spent = sumPaise(SPENDING_TYPES.map((type) => byType[type]));
    return {
      month,
      received,
      byType,
      spent,
      saved: byType.savings,
      left: received - spent - byType.savings,
      keptPct: received > 0 ? (received - spent) / received : null,
    };
  });
}

/** Leaves out the months before someone started, so a new account isn't mostly empty space. */
export function fromFirstUse(trend: readonly MonthTrend[]): MonthTrend[] {
  const first = trend.findIndex((t) => t.received + t.spent + t.saved > 0);
  return first === -1 ? [] : trend.slice(first);
}

export interface CategoryChange<C> {
  category: C;
  now: Paise;
  before: Paise;
  /** now − before */
  difference: Paise;
}

/** Smaller changes than this are noise. */
const WORTH_MENTIONING: Paise = 100_00;

/**
 * Spending categories that changed most since the month before, biggest first. While the month is
 * running, the one before is counted up to the same day. Savings are left out.
 */
export function categoryChanges<C extends TypedCategory>({
  expenses,
  previousExpenses,
  categories,
  month,
  today,
  limit = 4,
}: {
  expenses: readonly Pick<Expense, "amount" | "categoryId">[];
  previousExpenses: readonly Pick<Expense, "amount" | "categoryId" | "date">[];
  categories: readonly C[];
  month: MonthKey;
  today: ISODate;
  limit?: number;
}): { more: CategoryChange<C>[]; less: CategoryChange<C>[] } {
  const until =
    monthRelation(month, today) === "current"
      ? `${addMonthsToKey(month, -1)}-${today.slice(8, 10)}`
      : null;
  const comparable = previousExpenses.filter((e) => until === null || e.date <= until);
  const totalIn = (list: readonly Pick<Expense, "amount" | "categoryId">[]) => {
    const totals = new Map<string, Paise>();
    for (const e of list) totals.set(e.categoryId, (totals.get(e.categoryId) ?? 0) + e.amount);
    return totals;
  };
  const [nowIn, beforeIn] = [totalIn(expenses), totalIn(comparable)];
  const changes = categories
    .filter((c) => c.type !== "savings")
    .map((category) => {
      const now = nowIn.get(category.id) ?? 0;
      const before = beforeIn.get(category.id) ?? 0;
      return { category, now, before, difference: now - before };
    })
    .filter((c) => Math.abs(c.difference) >= WORTH_MENTIONING)
    .sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference));
  return {
    more: changes.filter((c) => c.difference > 0).slice(0, limit),
    less: changes.filter((c) => c.difference < 0).slice(0, limit),
  };
}

/** Spending spread over the days so far (or all days of a finished month). null before it starts. */
export function averagePerDay(spent: Paise, month: MonthKey, today: ISODate): Paise | null {
  const relation = monthRelation(month, today);
  if (relation === "future") return null;
  const days = relation === "current" ? Number(today.slice(8, 10)) : daysInMonthKey(month);
  return Math.round(spent / days);
}

/** Fewer days than this say more about one weekend than about a habit. */
const DAYS_FOR_A_HABIT = 28;

/**
 * The day of the week with the highest average spending from `from` to `to`. Bills are left out
 * (rent would always win) and so are savings. null when there is too little to go on.
 */
export function highestSpendWeekday(
  expenses: readonly Pick<Expense, "amount" | "categoryId" | "date">[],
  categories: readonly TypedCategory[],
  from: ISODate,
  to: ISODate,
): { weekday: number; average: Paise; usual: Paise } | null {
  const typeOf = new Map(categories.map((c) => [c.id, c.type]));
  const daily = expenses.filter((e) => {
    const type = typeOf.get(e.categoryId) ?? "lifestyle";
    return type !== "mandatory" && type !== "savings" && e.date >= from && e.date <= to;
  });
  const first = daily.reduce((min, e) => (e.date < min ? e.date : min), to);
  if (daily.length === 0 || daysBetween(first, to) + 1 < DAYS_FOR_A_HABIT) return null;
  const [totals, counts] = [new Array<Paise>(7).fill(0), new Array<number>(7).fill(0)];
  const add = (list: number[], day: number, amount: number) => {
    list[day] = (list[day] ?? 0) + amount;
  };
  const days = daysInRange(first, to);
  for (const day of days) add(counts, dayOfWeek(day), 1);
  for (const e of daily) add(totals, dayOfWeek(e.date), e.amount);
  const averages = totals.map((total, day) => Math.round(total / (counts[day] ?? 1)));
  const average = Math.max(...averages);
  return {
    weekday: averages.indexOf(average),
    average,
    usual: Math.round(sumPaise(totals) / days.length),
  };
}
