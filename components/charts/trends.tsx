"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { CategoryIcon } from "@/components/categories/category-icon";
import { Panel, Segments } from "@/components/charts/panel";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePeriodEntries } from "@/hooks/use-month-entries";
import type { MonthSummary } from "@/lib/calc";
import { CATEGORY_TYPE_META, SPENDING_TYPES } from "@/lib/category-types";
import {
  addMonthsToKey,
  formatMonthLabel,
  formatMonthName,
  formatMonthShort,
  monthRelation,
  type ISODate,
  type MonthKey,
} from "@/lib/dates";
import { formatPercent } from "@/lib/money";
import { lastMonths, periodMonths } from "@/lib/period";
import {
  averagePerDay,
  categoryChanges,
  fromFirstUse,
  highestSpendWeekday,
  monthlyTrend,
  type CategoryChange,
  type MonthTrend,
} from "@/lib/trends";
import { cn } from "@/lib/utils";
import type { Category, Expense } from "@/types";

const TrendChart = dynamic(() => import("@/components/charts/trend-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-64 rounded-xl lg:h-80" />,
});

const LENGTHS = [
  { value: "6", label: "6 months" },
  { value: "12", label: "12 months" },
] as const;

const WEEKDAYS = [
  "Sundays",
  "Mondays",
  "Tuesdays",
  "Wednesdays",
  "Thursdays",
  "Fridays",
  "Saturdays",
];

/** The longer view, under this month's charts: how months compare and what is changing. */
export function Trends({
  month,
  today,
  categories,
  summary,
  expenses,
  previousExpenses,
}: {
  month: MonthKey;
  today: ISODate;
  categories: Category[];
  /** Of the month on screen. */
  summary: MonthSummary;
  expenses: Expense[];
  /** The month before; null while loading. */
  previousExpenses: Expense[] | null;
}) {
  const [length, setLength] = useState<"6" | "12">("6");
  const period = useMemo(() => lastMonths(month, Number(length)), [month, length]);
  const entries = usePeriodEntries(period);
  const trend = useMemo(
    () =>
      fromFirstUse(
        monthlyTrend(entries.expenses, entries.incomes, categories, periodMonths(period)),
      ),
    [entries.expenses, entries.incomes, categories, period],
  );
  const weekday = useMemo(
    () =>
      highestSpendWeekday(
        entries.expenses,
        categories,
        period.from,
        today < period.to ? today : period.to,
      ),
    [entries.expenses, categories, period, today],
  );
  const changes = useMemo(
    () =>
      previousExpenses && categoryChanges({ expenses, previousExpenses, categories, month, today }),
    [expenses, previousExpenses, categories, month, today],
  );

  // A brand new account: the charts above already say what to do.
  if (!entries.loading && !entries.error && trend.length === 0) return null;

  const relation = monthRelation(month, today);
  const previousName = formatMonthName(addMonthsToKey(month, -1), "long");
  const perDay = averagePerDay(summary.totalSpent, month, today);

  return (
    <div className="mt-4 tiles animate-rise grid-cols-1 lg:grid-cols-2">
      <Panel
        title="Month by month"
        className="lg:col-span-2"
        action={
          <Segments label="How far back" options={LENGTHS} value={length} onChange={setLength} />
        }
      >
        {entries.loading ? (
          <Skeleton className="h-[34rem] rounded-xl" aria-busy="true" aria-label="Loading months" />
        ) : entries.error ? (
          <p role="alert" className="text-sm text-muted-foreground">
            We couldn&apos;t load your earlier months. Your entries are safe.{" "}
            <Button variant="link" className="h-auto p-0" onClick={() => window.location.reload()}>
              Try again
            </Button>
          </p>
        ) : (
          <>
            <TrendChart trend={trend} />
            <MonthTable trend={trend} thisMonth={today.slice(0, 7)} />
          </>
        )}
      </Panel>

      <Panel title={`Compared with ${previousName}`}>
        {changes === null ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : relation === "future" ? (
          <p className="text-sm text-muted-foreground">This month hasn&apos;t started yet.</p>
        ) : previousExpenses?.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing was added for {previousName}, so there&apos;s nothing to compare with yet.
          </p>
        ) : changes.more.length + changes.less.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            About the same in every category, give or take ₹100.
          </p>
        ) : (
          <>
            {relation === "current" ? (
              <p className="-mt-2 mb-4 text-sm text-muted-foreground">
                Counted up to the same day, to be fair.
              </p>
            ) : null}
            <div className="flex flex-col gap-6">
              <Changes title="You spent more on" changes={changes.more} word="more" />
              <Changes title="You spent less on" changes={changes.less} word="less" />
            </div>
          </>
        )}
      </Panel>

      <Panel title="Day to day">
        <dl className="flex flex-col gap-6">
          {perDay === null ? null : (
            <div>
              <dt className="text-sm text-muted-foreground">
                {relation === "current" ? "You spend, on average" : "You spent, on average"}
              </dt>
              <dd className="num mt-1 text-[15px]">
                <span className="text-2xl font-semibold tracking-[-0.02em]">
                  <Amount value={perDay} />
                </span>{" "}
                a day in {formatMonthLabel(month)}, bills included
              </dd>
            </div>
          )}
          <div>
            <dt className="text-sm text-muted-foreground">Your biggest spending day</dt>
            <dd className="num mt-1 text-[15px]">
              {entries.loading ? (
                <Skeleton className="h-8 w-48 rounded-lg" />
              ) : weekday ? (
                <>
                  <span className="text-2xl font-semibold tracking-[-0.02em]">
                    {WEEKDAYS[weekday.weekday]}
                  </span>
                  <span className="mt-1 block">
                    About <Amount value={weekday.average} /> each time. A usual day is{" "}
                    <Amount value={weekday.usual} />.
                  </span>
                </>
              ) : (
                "We can tell after four weeks of entries."
              )}
            </dd>
            {weekday ? (
              <dd className="mt-1 text-[13px] text-muted-foreground">
                From the last {length} months, without bills and savings.
              </dd>
            ) : null}
          </div>
        </dl>
      </Panel>
    </div>
  );
}

function Changes({
  title,
  changes,
  word,
}: {
  title: string;
  changes: CategoryChange<Category>[];
  word: "more" | "less";
}) {
  if (changes.length === 0) return null;
  return (
    <div>
      <h3 className="mb-3 text-[13px] text-muted-foreground">{title}</h3>
      <ul className="flex flex-col gap-3.5">
        {changes.map(({ category, now, before, difference }) => (
          <li key={category.id} className="flex items-center gap-3">
            <CategoryIcon icon={category.icon} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{category.name}</p>
              <p className="num text-[13px] text-muted-foreground">
                <Amount value={now} />, was <Amount value={before} />
              </p>
            </div>
            <p className="num shrink-0 text-sm font-semibold">
              <Amount value={Math.abs(difference)} /> {word}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Every number behind the chart, newest month first. Scrolls sideways on a phone. */
function MonthTable({ trend, thisMonth }: { trend: MonthTrend[]; thisMonth: MonthKey }) {
  const money = (value: number, className?: string) => (
    <td className={cn("py-2.5 pl-5 text-right whitespace-nowrap", className)}>
      <Amount value={value} />
    </td>
  );
  return (
    <div
      role="region"
      aria-label="Month by month, as a table"
      tabIndex={0}
      className="-mx-5 mt-5 overflow-x-auto rounded px-5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset sm:-mx-6 sm:px-6"
    >
      <table className="num w-full text-sm">
        <thead>
          <tr className="border-b text-[13px] text-muted-foreground [&>th]:pb-2 [&>th]:pl-5 [&>th]:text-right [&>th]:font-normal [&>th]:whitespace-nowrap [&>th:first-child]:pl-0 [&>th:first-child]:text-left">
            <th scope="col">Month</th>
            <th scope="col">Received</th>
            {SPENDING_TYPES.map((type) => (
              <th key={type} scope="col">
                {CATEGORY_TYPE_META[type].label}
              </th>
            ))}
            <th scope="col">Spent</th>
            <th scope="col">Saved</th>
            <th scope="col">Left</th>
            <th scope="col">Not spent</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {trend.toReversed().map((t) => (
            <tr key={t.month}>
              <th scope="row" className="py-2.5 text-left font-semibold whitespace-nowrap">
                {formatMonthShort(t.month)}
                {t.month === thisMonth ? (
                  <span className="font-normal text-muted-foreground"> so far</span>
                ) : null}
              </th>
              {money(t.received)}
              {SPENDING_TYPES.map((type) => (
                <td
                  key={type}
                  className="py-2.5 pl-5 text-right whitespace-nowrap text-muted-foreground"
                >
                  <Amount value={t.byType[type]} />
                </td>
              ))}
              {money(t.spent, "font-semibold")}
              {money(t.saved, "font-semibold")}
              {money(t.left, t.left < 0 ? "text-danger" : undefined)}
              <td className="py-2.5 pl-5 text-right">{formatPercent(t.keptPct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
