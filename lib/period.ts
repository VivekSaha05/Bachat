/**
 * The stretch of time History shows: a month, the last few months, a quarter, a financial year
 * (April to March, as in India) or any dates. Everything is worked out from the month on screen.
 */
import { totalIncome, totalsByType } from "@/lib/calc";
import type { CategoryType } from "@/lib/category-types";
import { SPENDING_TYPES } from "@/lib/category-types";
import {
  addDaysToISO,
  addMonthsToKey,
  daysBetween,
  dueDateInMonth,
  formatDate,
  formatDayMonth,
  formatMonthLabel,
  formatMonthName,
  formatMonthShort,
  monthKeyOf,
  monthRange,
  monthsInRange,
  type ISODate,
  type MonthKey,
} from "@/lib/dates";
import { sumPaise, type Paise } from "@/lib/money";
import type { Category, Expense, Income } from "@/types";

export const PERIOD_IDS = [
  "month",
  "last3",
  "last6",
  "last9",
  "q1",
  "q2",
  "q3",
  "q4",
  "fy",
  "custom",
] as const;
export type PeriodId = (typeof PERIOD_IDS)[number];

export interface DateRange {
  from: ISODate;
  to: ISODate;
}

/**
 * Both ends included. Whole months count entries by the month they belong to, so a month-end salary
 * lands in the month it's for, like everywhere else. Picked dates go by the day money moved.
 */
export interface Period extends DateRange {
  by: "month" | "date";
}

/** April of the financial year a month falls in. */
export function financialYearStart(month: MonthKey): MonthKey {
  const year = Number(month.slice(0, 4));
  return `${month.slice(5) >= "04" ? year : year - 1}-04`;
}

/** "FY 2026-27" */
export function financialYearLabel(month: MonthKey): string {
  const year = Number(financialYearStart(month).slice(0, 4));
  return `FY ${year}-${String((year + 1) % 100).padStart(2, "0")}`;
}

function wholeMonths(first: MonthKey, count: number): Period {
  return {
    from: monthRange(first).start,
    to: monthRange(addMonthsToKey(first, count - 1)).end,
    by: "month",
  };
}

/** The `count` months ending with `month`. */
export const lastMonths = (month: MonthKey, count: number): Period =>
  wholeMonths(addMonthsToKey(month, 1 - count), count);

export function periodFor(id: PeriodId, month: MonthKey, custom: DateRange): Period {
  const year = financialYearStart(month);
  switch (id) {
    case "month":
      return wholeMonths(month, 1);
    case "last3":
      return lastMonths(month, 3);
    case "last6":
      return lastMonths(month, 6);
    case "last9":
      return lastMonths(month, 9);
    case "q1":
      return wholeMonths(year, 3);
    case "q2":
      return wholeMonths(addMonthsToKey(year, 3), 3);
    case "q3":
      return wholeMonths(addMonthsToKey(year, 6), 3);
    case "q4":
      return wholeMonths(addMonthsToKey(year, 9), 3);
    case "fy":
      return wholeMonths(year, 12);
    case "custom":
      return { ...custom, by: "date" };
  }
}

export function periodMonths({ from, to }: DateRange): MonthKey[] {
  return monthsInRange(monthKeyOf(from), monthKeyOf(to));
}

/** The same length of time, right before. */
export function previousPeriod(period: Period): Period {
  if (period.by === "month") {
    const count = periodMonths(period).length;
    return wholeMonths(addMonthsToKey(monthKeyOf(period.from), -count), count);
  }
  const length = daysBetween(period.from, period.to) + 1;
  return {
    from: addDaysToISO(period.from, -length),
    to: addDaysToISO(period.from, -1),
    by: "date",
  };
}

/**
 * While a period is still running, the day to stop at in the one before, so 2 months aren't
 * compared with 3. null when it's over (compare all of it) or hasn't started.
 */
export function comparableUntil(period: Period, today: ISODate): ISODate | null {
  if (today < period.from || today >= period.to) return null;
  if (period.by === "month") {
    const count = periodMonths(period).length;
    return dueDateInMonth(addMonthsToKey(monthKeyOf(today), -count), Number(today.slice(8, 10)));
  }
  return addDaysToISO(today, -(daysBetween(period.from, period.to) + 1));
}

export function inPeriod(entry: Pick<Expense, "date" | "month">, period: Period): boolean {
  return period.by === "month"
    ? entry.month >= monthKeyOf(period.from) && entry.month <= monthKeyOf(period.to)
    : entry.date >= period.from && entry.date <= period.to;
}

/** "October 2026", "Oct to Dec 2026", "Dec 2026 to Feb 2027", "10 Nov to 15 Dec 2026" */
export function periodLabel({ from, to, by }: Period): string {
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  if (by === "date") {
    if (from === to) return formatDate(from);
    return `${sameYear ? formatDayMonth(from) : formatDate(from)} to ${formatDate(to)}`;
  }
  const [first, last] = [monthKeyOf(from), monthKeyOf(to)];
  if (first === last) return formatMonthLabel(first);
  return `${sameYear ? formatMonthName(first) : formatMonthShort(first)} to ${formatMonthShort(last)}`;
}

export interface PeriodTotals {
  received: Paise;
  /** Savings left out, as everywhere. */
  spent: Paise;
  saved: Paise;
  byType: Record<CategoryType, Paise>;
}

export function periodTotals(
  expenses: readonly Pick<Expense, "amount" | "categoryId" | "paymentMethod">[],
  incomes: readonly Pick<Income, "amount">[],
  categories: readonly Pick<Category, "id" | "type">[],
): PeriodTotals {
  const byType = totalsByType(expenses, categories);
  return {
    received: totalIncome(incomes),
    spent: sumPaise(SPENDING_TYPES.map((type) => byType[type])),
    saved: byType.savings,
    byType,
  };
}
