/**
 * Date helpers. The app's calendar is Asia/Kolkata. Dates are stored as plain
 * "YYYY-MM-DD" strings and months as "YYYY-MM", so they never shift with the
 * viewer's timezone. Only `todayISO()` looks at the clock; everything else is pure
 * calendar arithmetic on those strings.
 */
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  getDaysInMonth,
  isValid,
  parse,
} from "date-fns";

export const APP_TIME_ZONE = "Asia/Kolkata";

/** "2026-12-21" */
export type ISODate = string;
/** "2026-12" */
export type MonthKey = string;

const ISO_DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

const kolkataParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  return d <= getDaysInMonth(new Date(y, m - 1, 1));
}

export function isMonthKey(value: unknown): value is MonthKey {
  return typeof value === "string" && MONTH_KEY.test(value);
}

/** Today's date in India, whatever timezone the device is in. */
export function todayISO(now: Date = new Date()): ISODate {
  const parts = kolkataParts.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function currentMonthKey(now: Date = new Date()): MonthKey {
  return monthKeyOf(todayISO(now));
}

export function monthKeyOf(date: ISODate): MonthKey {
  return date.slice(0, 7);
}

/** Local-midnight Date for formatting and calendar maths (never for storage). */
export function isoToDate(date: ISODate): Date {
  const d = parse(date, "yyyy-MM-dd", new Date(2000, 0, 1));
  if (!isValid(d)) throw new RangeError(`Invalid date: ${date}`);
  return d;
}

export function dateToISO(date: Date): ISODate {
  return format(date, "yyyy-MM-dd");
}

function monthToDate(month: MonthKey): Date {
  const d = parse(month, "yyyy-MM", new Date(2000, 0, 1));
  if (!isValid(d)) throw new RangeError(`Invalid month: ${month}`);
  return d;
}

const kolkataHour = new Intl.DateTimeFormat("en-GB", {
  timeZone: APP_TIME_ZONE,
  hour: "2-digit",
  hourCycle: "h23",
});

/** "Good morning" / "Good afternoon" / "Good evening", by the time in India. */
export function greeting(now: Date = new Date()): string {
  const hour = Number(kolkataHour.format(now));
  if (hour >= 4 && hour < 12) return "Good morning";
  return hour >= 12 && hour < 17 ? "Good afternoon" : "Good evening";
}

/** "21 Dec 2026" */
export function formatDate(date: ISODate): string {
  return format(isoToDate(date), "d MMM yyyy");
}

/** "21 Dec" */
export function formatDayMonth(date: ISODate): string {
  return format(isoToDate(date), "d MMM");
}

/** "December 2026" */
export function formatMonthLabel(month: MonthKey): string {
  return format(monthToDate(month), "MMMM yyyy");
}

/** "Dec 2026" */
export function formatMonthShort(month: MonthKey): string {
  return format(monthToDate(month), "MMM yyyy");
}

/** "Dec" */
export function formatMonthName(month: MonthKey, style: "short" | "long" = "short"): string {
  return format(monthToDate(month), style === "short" ? "MMM" : "MMMM");
}

export function addMonthsToKey(month: MonthKey, amount: number): MonthKey {
  return format(addMonths(monthToDate(month), amount), "yyyy-MM");
}

export function addDaysToISO(date: ISODate, amount: number): ISODate {
  return dateToISO(addDays(isoToDate(date), amount));
}

export function yesterdayISO(today: ISODate): ISODate {
  return addDaysToISO(today, -1);
}

export function daysInMonthKey(month: MonthKey): number {
  return getDaysInMonth(monthToDate(month));
}

export function monthRange(month: MonthKey): { start: ISODate; end: ISODate } {
  return {
    start: `${month}-01`,
    end: `${month}-${String(daysInMonthKey(month)).padStart(2, "0")}`,
  };
}

export type MonthRelation = "past" | "current" | "future";

export function monthRelation(month: MonthKey, today: ISODate): MonthRelation {
  const current = monthKeyOf(today);
  if (month === current) return "current";
  return month < current ? "past" : "future";
}

/**
 * Days left to spend in the month, counting today.
 * Current month → remaining days including today; future month → all of its days; past → 0.
 */
export function daysRemainingInMonth(month: MonthKey, today: ISODate): number {
  const relation = monthRelation(month, today);
  if (relation === "past") return 0;
  const total = daysInMonthKey(month);
  if (relation === "future") return total;
  const day = Number(today.slice(8, 10));
  return total - day + 1;
}

/** "Today", "Yesterday", "Sat, 19 Dec", or "Sat, 19 Dec 2025" for another year. */
export function dayLabel(date: ISODate, today: ISODate): string {
  if (date === today) return "Today";
  if (date === yesterdayISO(today)) return "Yesterday";
  const pattern = date.slice(0, 4) === today.slice(0, 4) ? "EEE, d MMM" : "EEE, d MMM yyyy";
  return format(isoToDate(date), pattern);
}

/** The `count` months ending at (and including) `end`, oldest first. */
export function lastNMonths(end: MonthKey, count: number): MonthKey[] {
  return Array.from({ length: count }, (_, i) => addMonthsToKey(end, i - (count - 1)));
}

/** Every month from `first` to `last`, both included. Empty when `last` comes first. */
export function monthsInRange(first: MonthKey, last: MonthKey): MonthKey[] {
  const months: MonthKey[] = [];
  for (let month = first; month <= last; month = addMonthsToKey(month, 1)) months.push(month);
  return months;
}

/** Every day from `from` to `to`, both included. */
export function daysInRange(from: ISODate, to: ISODate): ISODate[] {
  return Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) =>
    addDaysToISO(from, i),
  );
}

/** Whole days from one date to another: the 1st to the 3rd is 2. */
export function daysBetween(from: ISODate, to: ISODate): number {
  return differenceInCalendarDays(isoToDate(to), isoToDate(from));
}

/** 0 = Sunday … 6 = Saturday, for a stored date (no timezone involved). */
export function dayOfWeek(date: ISODate): number {
  return isoToDate(date).getDay();
}

/** The week around `today`, starting on Sunday (0) or Monday (1). */
export function weekRange(today: ISODate, weekStartsOn: 0 | 1): { start: ISODate; end: ISODate } {
  const start = addDaysToISO(today, -((dayOfWeek(today) - weekStartsOn + 7) % 7));
  return { start, end: addDaysToISO(start, 6) };
}

/** "Due today", "Due tomorrow", "Due on 28 Dec", "Was due on 5 Dec" */
export function dueLabel(dueDate: ISODate, today: ISODate): string {
  if (dueDate === today) return "Due today";
  if (dueDate === addDaysToISO(today, 1)) return "Due tomorrow";
  return `${dueDate < today ? "Was due" : "Due"} on ${formatDayMonth(dueDate)}`;
}

/** Clamp a bill's due day (1–31) to the month: due day 31 in February → 28/29. */
export function dueDateInMonth(month: MonthKey, dueDay: number): ISODate {
  const day = Math.min(Math.max(1, Math.trunc(dueDay)), daysInMonthKey(month));
  return `${month}-${String(day).padStart(2, "0")}`;
}
