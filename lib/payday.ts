/**
 * Which month a salary pays for. Some people are paid on the first working day and live on it that
 * month; others are paid on the last working day and live on it the next month. An income keeps the
 * day it really arrived in `date`, and `month` says which month it counts in.
 */
import {
  addDaysToISO,
  addMonthsToKey,
  dayOfWeek,
  monthKeyOf,
  monthRange,
  type ISODate,
  type MonthKey,
} from "@/lib/dates";
import type { IncomeSource } from "@/lib/defaults";

export const PAYDAYS = ["start", "end"] as const;
/** "start" = paid as the month begins; "end" = paid at the end, for the month that follows. */
export type Payday = (typeof PAYDAYS)[number];

/** From this day on, a salary can be for the next month. firestore.rules checks the same day. */
export const LATE_SALARY_DAY = 20;

/** The nearest Monday to Friday, moving by `step` days. Bank holidays aren't known. */
function toWeekday(date: ISODate, step: 1 | -1): ISODate {
  let day = date;
  while (dayOfWeek(day) === 0 || dayOfWeek(day) === 6) day = addDaysToISO(day, step);
  return day;
}

export const firstWorkingDay = (month: MonthKey) => toWeekday(monthRange(month).start, 1);
export const lastWorkingDay = (month: MonthKey) => toWeekday(monthRange(month).end, -1);

/** The day the salary for `month` usually arrives. */
export function salaryDateFor(month: MonthKey, payday: Payday): ISODate {
  return payday === "end" ? lastWorkingDay(addMonthsToKey(month, -1)) : firstWorkingDay(month);
}

/** The months a salary that arrived on `date` can be for. */
export function salaryMonths(date: ISODate): MonthKey[] {
  const month = monthKeyOf(date);
  return Number(date.slice(8, 10)) >= LATE_SALARY_DAY ? [month, addMonthsToKey(month, 1)] : [month];
}

/**
 * The month an income counts in. Only a salary can be for the next month: `chosen` wins when it is
 * possible for that date, otherwise it follows when they are usually paid.
 */
export function incomeMonth(
  date: ISODate,
  source: IncomeSource,
  payday: Payday,
  chosen: MonthKey | null = null,
): MonthKey {
  const own = monthKeyOf(date);
  if (source !== "salary") return own;
  const options = salaryMonths(date);
  if (chosen !== null && options.includes(chosen)) return chosen;
  return payday === "end" ? (options.at(-1) ?? own) : own;
}

/** A one-tap day to offer when adding income: the latest payday, or today if it's still to come. */
export function recentPayday(today: ISODate, payday: Payday): ISODate {
  const month = monthKeyOf(today);
  if (payday === "start") {
    const first = firstWorkingDay(month);
    return first <= today ? first : today;
  }
  const last = lastWorkingDay(month);
  return last <= today ? last : lastWorkingDay(addMonthsToKey(month, -1));
}
