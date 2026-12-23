"use client";

import { useMemo } from "react";
import { OutBars, Total, type OutBar } from "@/components/transactions/out-bars";
import { Amount } from "@/components/ui/amount";
import { Skeleton } from "@/components/ui/skeleton";
import { moneyOutByMonth, ratio, totalsByType } from "@/lib/calc";
import { CATEGORY_TYPE_META, SPENDING_TYPES } from "@/lib/category-types";
import {
  dayLabel,
  daysBetween,
  daysInRange,
  formatDayMonth,
  formatMonthLabel,
  formatMonthName,
  monthKeyOf,
  type ISODate,
} from "@/lib/dates";
import { formatPercent, type Paise } from "@/lib/money";
import { periodLabel, periodMonths, type Period, type PeriodTotals } from "@/lib/period";
import { cn } from "@/lib/utils";
import type { Category, Expense } from "@/types";

/** Up to this many days get a bar each; longer stretches get one for each month. */
const MAX_DAY_BARS = 45;

function barsFor(
  period: Period,
  expenses: readonly Expense[],
  categories: readonly Category[],
  today: ISODate,
): OutBar[] {
  if (period.by === "date" && daysBetween(period.from, period.to) < MAX_DAY_BARS) {
    return daysInRange(period.from, period.to).map((date, i) => ({
      key: date,
      label: i % 7 === 0 ? formatDayMonth(date) : "",
      title: dayLabel(date, today),
      byType: totalsByType(
        expenses.filter((e) => e.date === date),
        categories,
      ),
    }));
  }
  const months = periodMonths(period);
  const byMonth = moneyOutByMonth(expenses, categories, months);
  const every = Math.ceil(months.length / 12);
  return months.flatMap((month, i) => {
    const byType = byMonth[i];
    return byType
      ? [
          {
            key: month,
            label: i % every === 0 ? formatMonthName(month) : "",
            title: formatMonthLabel(month),
            byType,
          },
        ]
      : [];
  });
}

/** A longer stretch at a glance, next to the one before it. */
export function PeriodSummary({
  period,
  before,
  comparedUntil,
  totals,
  totalsBefore,
  expenses,
  categories,
  today,
  hasLateSalary,
  onPick,
}: {
  period: Period;
  before: Period;
  /** Set while the period is running: the day the one before is counted up to. */
  comparedUntil: ISODate | null;
  totals: PeriodTotals;
  /** null while loading. */
  totalsBefore: PeriodTotals | null;
  expenses: readonly Expense[];
  categories: readonly Category[];
  today: ISODate;
  /** Some income here counts in another month. */
  hasLateSalary: boolean;
  /** A day, or the first day of a month. */
  onPick: (key: string) => void;
}) {
  const bars = useMemo(
    () => barsFor(period, expenses, categories, today),
    [period, expenses, categories, today],
  );
  const byMonth = bars[0]?.key.length === 7;
  return (
    <div className="mb-4 tiles animate-rise grid-cols-1 lg:grid-cols-2">
      <section aria-labelledby="period-title" className="min-w-0 bg-card p-5 sm:p-6">
        <h2 id="period-title" className="num mb-4 font-semibold">
          {periodLabel(period)}
        </h2>
        <dl className="num grid grid-cols-3 gap-3">
          <Total label="Received" value={totals.received} />
          <Total label="Spent" value={totals.spent} />
          <Total label="Saved" value={totals.saved} />
        </dl>
        <OutBars
          bars={bars}
          caption={byMonth ? "Money out each month" : "Money out each day"}
          onPick={onPick}
        />
        {hasLateSalary ? (
          <p className="mt-4 text-[13px] text-muted-foreground">
            Picked dates go by the day money arrived, so a month-end salary shows on that day.
          </p>
        ) : null}
      </section>
      <section aria-labelledby="compare-title" className="min-w-0 bg-card p-5 sm:p-6">
        <h2 id="compare-title" className="font-semibold">
          Compared with before
        </h2>
        {totalsBefore ? (
          <Comparison
            now={totals}
            before={totalsBefore}
            beforeLabel={periodLabel(before)}
            comparedUntil={comparedUntil}
          />
        ) : (
          <Skeleton className="mt-4 h-56 rounded-xl" />
        )}
      </section>
    </div>
  );
}

function change(now: Paise, before: Paise): string {
  if (now === before) return "Same";
  const share = ratio(now - before, before);
  if (share === null) return "New";
  const percent = formatPercent(Math.abs(share));
  return percent === "0%" ? "Same" : `${percent} ${share > 0 ? "more" : "less"}`;
}

function Comparison({
  now,
  before,
  beforeLabel,
  comparedUntil,
}: {
  now: PeriodTotals;
  before: PeriodTotals;
  beforeLabel: string;
  comparedUntil: ISODate | null;
}) {
  if (before.received + before.spent + before.saved === 0) {
    return (
      <p className="num mt-1 text-[15px] text-muted-foreground">
        Nothing was added for {beforeLabel}, so there&apos;s nothing to compare with yet.
      </p>
    );
  }
  const rows = [
    { label: "Received", now: now.received, before: before.received, part: false },
    { label: "Spent", now: now.spent, before: before.spent, part: false },
    ...SPENDING_TYPES.map((type) => ({
      label: CATEGORY_TYPE_META[type].label,
      now: now.byType[type],
      before: before.byType[type],
      part: true,
    })),
    { label: "Saved", now: now.saved, before: before.saved, part: false },
  ].filter((row) => row.now > 0 || row.before > 0);

  return (
    <>
      <p className="num mt-1 text-sm text-muted-foreground">
        {beforeLabel}
        {comparedUntil ? `, counted up to ${formatDayMonth(comparedUntil)} to be fair` : ""}
      </p>
      <table className="num mt-3 w-full text-sm">
        <thead>
          <tr className="text-[13px] text-muted-foreground [&>th]:pb-1.5 [&>th]:font-normal">
            <th scope="col" className="text-left">
              <span className="sr-only">What</span>
            </th>
            <th scope="col" className="text-right">
              Before
            </th>
            <th scope="col" className="text-right">
              Now
            </th>
            <th scope="col" className="text-right">
              Change
            </th>
          </tr>
        </thead>
        <tbody className="divide-y border-t">
          {rows.map((row) => (
            <tr key={row.label} className="[&>td]:py-2.5 [&>td]:pl-2 [&>td]:text-right">
              <th
                scope="row"
                className={cn(
                  "py-2.5 text-left font-semibold",
                  row.part && "pl-3 font-normal text-muted-foreground",
                )}
              >
                {row.label}
              </th>
              <td className="text-muted-foreground">
                <Amount value={row.before} />
              </td>
              <td className={cn(!row.part && "font-semibold")}>
                <Amount value={row.now} />
              </td>
              <td className="text-[13px] whitespace-nowrap text-muted-foreground">
                {change(row.now, row.before)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export const firstDayIn = (key: string, dates: readonly ISODate[]) =>
  key.length === 7 ? dates.filter((date) => monthKeyOf(date) === key).at(-1) : key;
