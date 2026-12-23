"use client";

import { ChartPie, Waves } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { CategoryIcon } from "@/components/categories/category-icon";
import { MoneyFlow } from "@/components/charts/money-flow";
import { Panel, Segments } from "@/components/charts/panel";
import { Trends } from "@/components/charts/trends";
import { EmptyMonth, MonthError } from "@/components/entries/month-states";
import { PageHeader } from "@/components/layout/page-header";
import { Amount } from "@/components/ui/amount";
import { Skeleton } from "@/components/ui/skeleton";
import { useMonth } from "@/hooks/use-month";
import { useExpenses, useMonthEntries } from "@/hooks/use-month-entries";
import {
  spendingPace,
  summarizeMonth,
  topSpending,
  type CategorySummary,
  type MonthSummary,
  type SpendingPace,
} from "@/lib/calc";
import { addMonthsToKey, formatMonthName, type MonthKey, type MonthRelation } from "@/lib/dates";
import { formatPercent } from "@/lib/money";
import { cn } from "@/lib/utils";

// The chart library is large; load it after the numbers are on screen.
const SpendingDonut = dynamic(() => import("@/components/charts/spending-donut"), {
  ssr: false,
  loading: () => <Skeleton className="mx-auto size-[184px] rounded-full sm:mx-0" />,
});

const PaceChart = dynamic(() => import("@/components/charts/pace-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-60 rounded-xl" />,
});

/** The pictures behind the numbers. Home stays short; people come here when they're curious. */
export function ChartsView() {
  const { month, today, relation } = useMonth();
  const { expenses, incomes, categories, entries, loading, error } = useMonthEntries(month);
  const summary = useMemo(
    () => summarizeMonth({ expenses, incomes, categories, month, today }),
    [expenses, incomes, categories, month, today],
  );
  const lastMonth = useExpenses(addMonthsToKey(month, -1));
  const pace = useMemo(
    () =>
      lastMonth.loading
        ? null
        : spendingPace({
            expenses,
            previousExpenses: lastMonth.items,
            categories,
            month,
            today,
          }),
    [expenses, lastMonth, categories, month, today],
  );

  return (
    <>
      <PageHeader title="Charts" />
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2" aria-busy="true" aria-label="Loading charts">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : error ? (
        <MonthError />
      ) : (
        <>
          {entries.length === 0 ? (
            <EmptyMonth />
          ) : (
            <div className="tiles animate-rise grid-cols-1 lg:grid-cols-12">
              <WhereItWent key={month} summary={summary} />
              <Overview pace={pace} month={month} relation={relation} />
              <Panel title="Biggest spends" className="lg:col-span-12">
                <TopCategories summaries={summary.categories} />
              </Panel>
            </div>
          )}
          <Trends
            month={month}
            today={today}
            categories={categories}
            summary={summary}
            expenses={expenses}
            previousExpenses={lastMonth.loading || lastMonth.error ? null : lastMonth.items}
          />
        </>
      )}
    </>
  );
}

const VIEWS = [
  { value: "ring", label: "Ring", show: <ChartPie aria-hidden /> },
  { value: "flow", label: "Flow", show: <Waves aria-hidden /> },
] as const;

function WhereItWent({ summary }: { summary: MonthSummary }) {
  const [view, setView] = useState<"flow" | "ring">("ring");
  const hasSpending = summary.totalSpent + summary.saved > 0;
  return (
    <Panel
      title="Where your money went"
      className="lg:col-span-5"
      action={
        hasSpending ? (
          <Segments label="Chart style" options={VIEWS} value={view} onChange={setView} />
        ) : null
      }
    >
      {!hasSpending ? (
        <p className="text-sm text-muted-foreground">
          Add an expense to see where your money goes.
        </p>
      ) : view === "flow" ? (
        <MoneyFlow summary={summary} />
      ) : (
        <SpendingDonut summary={summary} />
      )}
    </Panel>
  );
}

function Overview({
  pace,
  month,
  relation,
}: {
  pace: SpendingPace | null;
  month: MonthKey;
  relation: MonthRelation;
}) {
  const previousMonth = addMonthsToKey(month, -1);
  return (
    <Panel
      title={relation === "current" ? "Spending so far" : "Spending over the month"}
      className="lg:col-span-7"
    >
      <PaceNote
        pace={pace}
        relation={relation}
        previousName={formatMonthName(previousMonth, "long")}
      />
      {pace && pace.current === 0 && (pace.difference === null || relation === "future") ? (
        <p className="text-sm text-muted-foreground">
          Your spending line starts with your first expense.
        </p>
      ) : pace ? (
        <PaceChart pace={pace} month={month} previousMonth={previousMonth} />
      ) : (
        <Skeleton className="h-64 rounded-xl" />
      )}
    </Panel>
  );
}

/** The chart in one sentence, for anyone who'd rather not read a chart. */
function PaceNote({
  pace,
  relation,
  previousName,
}: {
  pace: SpendingPace | null;
  relation: MonthRelation;
  previousName: string;
}) {
  if (!pace || pace.difference === null || pace.previous <= 0 || relation === "future") return null;
  const change = pace.difference / pace.previous;
  return (
    <p className="num mb-4 text-[15px]">
      You {relation === "current" ? "have spent" : "spent"}{" "}
      <span className={cn("font-semibold", change > 0 ? "text-warning" : "text-success")}>
        {formatPercent(Math.abs(change))} {change > 0 ? "more" : "less"}
      </span>{" "}
      than {relation === "current" ? `by this day in ${previousName}` : `in ${previousName}`}.
    </p>
  );
}

function TopCategories({ summaries }: { summaries: CategorySummary[] }) {
  const top = topSpending(summaries, 8);
  const highest = top[0]?.spent ?? 0;
  if (highest === 0) {
    return <p className="text-sm text-muted-foreground">No spending yet this month.</p>;
  }
  return (
    <ul className="grid grid-cols-1 gap-x-10 gap-y-4 lg:grid-cols-2">
      {top.map(({ category, spent }) => (
        <li key={category.id} className="flex items-center gap-3">
          <CategoryIcon icon={category.icon} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate font-medium">{category.name}</span>
              <span className="num shrink-0 font-semibold">
                <Amount value={spent} />
              </span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-muted" aria-hidden>
              <div
                className={cn("h-full origin-left animate-grow-x rounded-full bg-brand")}
                style={{ width: `${Math.max(2, (spent / highest) * 100)}%` }}
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
