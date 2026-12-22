"use client";

import {
  ArrowRight,
  ChartPie,
  CircleAlert,
  CircleCheck,
  Plus,
  ShoppingBag,
  Target,
  TriangleAlert,
  Trophy,
  Wallet,
  Waves,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { CategoryIcon } from "@/components/categories/category-icon";
import { MoneyFlow } from "@/components/dashboard/money-flow";
import { Sparkline } from "@/components/dashboard/sparkline";
import { StatusPill } from "@/components/dashboard/status-pill";
import { EntryRow } from "@/components/entries/entry-row";
import { EmptyMonth, MonthError } from "@/components/entries/month-states";
import { PageHeader } from "@/components/layout/page-header";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { AnimatedAmount } from "@/components/ui/animated-amount";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { useHrefWithMonth, useMonth } from "@/hooks/use-month";
import { useExpenses, useMonthEntries } from "@/hooks/use-month-entries";
import {
  balanceByDay,
  categoriesToWatch,
  runningTotals,
  savingsGoal,
  spendingByDay,
  spendingPace,
  summarizeMonth,
  topSpending,
  type CategorySummary,
  type MonthSummary,
  type SpendingPace,
} from "@/lib/calc";
import { CATEGORY_COLOR_CLASSES } from "@/lib/category-types";
import {
  addMonthsToKey,
  dayLabel,
  formatMonthLabel,
  formatMonthName,
  greeting,
  type MonthKey,
  type MonthRelation,
} from "@/lib/dates";
import { SAVINGS_CATEGORY_ID } from "@/lib/defaults";
import { formatINR, formatINREntry, formatPercent } from "@/lib/money";
import { cn } from "@/lib/utils";

// The chart library is large; load it after the numbers are on screen.
const SpendingDonut = dynamic(() => import("@/components/dashboard/spending-donut"), {
  ssr: false,
  loading: () => <Skeleton className="mx-auto size-[184px] rounded-full sm:mx-0" />,
});

const PaceChart = dynamic(() => import("@/components/dashboard/pace-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-60 rounded-xl" />,
});

/** Cards ease in one after another. */
const RISE = "animate-rise";

export function DashboardView() {
  const { profile } = useSession();
  const { month, today, relation } = useMonth();
  const withMonth = useHrefWithMonth();
  const data = useMonthEntries(month);
  const { expenses, incomes, categories, entries, categoryById } = data;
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
  const balance = useMemo(() => balanceByDay(expenses, incomes, month), [expenses, incomes, month]);
  const spentSoFar = useMemo(
    () => runningTotals(spendingByDay(expenses, categories, month)),
    [expenses, categories, month],
  );
  /** Trends stop at today while the month is running. */
  const lastDay = relation === "current" ? Number(today.slice(8, 10)) : balance.length;
  const firstName = profile.displayName.split(" ")[0];

  return (
    <>
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ""}! 👋`}
        description={`Here\u2019s your money in ${formatMonthLabel(month)}`}
      />
      {data.loading ? (
        <DashboardSkeleton />
      ) : data.error ? (
        <MonthError />
      ) : entries.length === 0 ? (
        <EmptyMonth />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <BalanceCard
            summary={summary}
            relation={relation}
            monthName={formatMonthName(month, "long")}
            trend={balance.slice(0, lastDay)}
          />
          <SpentCard
            summary={summary}
            pace={pace}
            relation={relation}
            previousName={formatMonthName(addMonthsToKey(month, -1), "long")}
            trend={spentSoFar.slice(0, lastDay)}
          />
          <SplitStrip summary={summary} />
          <Overview pace={pace} month={month} relation={relation} />
          <WhereItWent key={month} summary={summary} />
          <Panel
            title="Recent transactions"
            className="lg:col-span-7"
            delay={240}
            flush
            action={
              <Button asChild variant="link" className="h-auto gap-1 p-0 has-[>svg]:px-0">
                <Link href={withMonth("/transactions")}>
                  See all<span className="sr-only"> transactions</span>
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
            }
          >
            <ul className="divide-y">
              {entries.slice(0, 5).map((entry) => (
                <EntryRow
                  key={`${entry.kind}-${entry.id}`}
                  entry={entry}
                  categoryById={categoryById}
                  paymentMethods={profile.paymentMethods}
                  dateLabel={dayLabel(entry.date, today)}
                />
              ))}
            </ul>
          </Panel>
          <Panel title="Top categories" className="lg:col-span-5" delay={280}>
            <TopCategories summaries={summary.categories} />
          </Panel>
          <Panel title="Watch out" className="lg:col-span-12" delay={320}>
            <WatchOut summaries={summary.categories} />
          </Panel>
          <SavingsBanner summary={summary} />
        </div>
      )}
    </>
  );
}

const CARD = "min-w-0 rounded-2xl border bg-card shadow-card";

function Panel({
  title,
  action,
  className,
  delay,
  flush = false,
  children,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  delay: number;
  /** Let rows run to the card's edges. */
  flush?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(CARD, "pt-4 sm:pt-5", flush ? "pb-1" : "px-4 pb-5 sm:px-5", className, RISE)}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div
        className={cn(
          "mb-3 flex min-h-9 items-center justify-between gap-3",
          flush && "px-4 sm:px-5",
        )}
      >
        <h2 className="font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A headline number with its icon, one line of context and its trend along the bottom. */
function HeadlineCard({
  title,
  value,
  icon,
  tile,
  danger = false,
  color,
  trend,
  children,
}: {
  title: string;
  value: number;
  icon: ReactNode;
  tile: string;
  danger?: boolean;
  color: string;
  trend: readonly number[];
  children: ReactNode;
}) {
  return (
    <section className={cn(CARD, "flex flex-col overflow-hidden lg:col-span-6", RISE)}>
      <div className="flex gap-4 px-4 pt-5 sm:px-6 sm:pt-6">
        <span
          aria-hidden
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-2xl text-white sm:size-14 [&_svg]:size-6 sm:[&_svg]:size-7",
            tile,
          )}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
          <p
            className={cn(
              "num mt-0.5 text-[2rem] leading-tight font-extrabold tracking-tight sm:text-4xl",
              danger && "text-danger",
            )}
          >
            <AnimatedAmount value={value} />
          </p>
          <p className="num mt-1.5 text-sm text-muted-foreground">{children}</p>
        </div>
      </div>
      <div className="mt-auto pt-4">
        <Sparkline values={trend} color={color} />
      </div>
    </section>
  );
}

function BalanceCard({
  summary,
  relation,
  monthName,
  trend,
}: {
  summary: MonthSummary;
  relation: MonthRelation;
  monthName: string;
  trend: readonly number[];
}) {
  const { moneyLeft, safeToSpend } = summary;
  const overspent = moneyLeft < 0;
  const left = relation === "current" ? "Money left this month" : `Money left in ${monthName}`;
  return (
    <HeadlineCard
      title={overspent ? "Overspent" : left}
      value={moneyLeft}
      danger={overspent}
      icon={<Wallet />}
      tile="bg-cat-blue"
      color="var(--cat-blue)"
      trend={trend}
    >
      {safeToSpend ? (
        <>
          <span className="font-bold text-foreground">{formatINR(safeToSpend.perDay)}</span> safe to
          spend per day{" "}
          <span className="whitespace-nowrap">
            · {safeToSpend.daysLeft} {safeToSpend.daysLeft === 1 ? "day" : "days"}{" "}
            {relation === "future" ? "in the month" : "left"}
          </span>
        </>
      ) : (
        "Month closed"
      )}
    </HeadlineCard>
  );
}

function SpentCard({
  summary,
  pace,
  relation,
  previousName,
  trend,
}: {
  summary: MonthSummary;
  pace: SpendingPace | null;
  relation: MonthRelation;
  previousName: string;
  trend: readonly number[];
}) {
  const change =
    pace && pace.difference !== null && pace.previous > 0 && relation !== "future"
      ? pace.difference / pace.previous
      : null;
  return (
    <HeadlineCard
      title={relation === "current" ? "Spent this month" : "Spent"}
      value={summary.totalSpent}
      icon={<ShoppingBag />}
      tile="bg-danger-fill"
      color="var(--expense)"
      trend={trend}
    >
      {change !== null ? (
        <>
          <span className={cn("font-bold", change > 0 ? "text-warning" : "text-success")}>
            {change > 0 ? "↑" : "↓"} {formatPercent(Math.abs(change))}
          </span>{" "}
          {relation === "current" ? "vs this day last month" : `vs ${previousName}`}
        </>
      ) : summary.spentPct !== null ? (
        `${formatPercent(summary.spentPct)} of your income`
      ) : (
        "No income added yet"
      )}
    </HeadlineCard>
  );
}

/** Income, savings and card bill in one quiet row, over a thin bar of where the income stands. */
function SplitStrip({ summary }: { summary: MonthSummary }) {
  const { totalIncome, totalSpent, saved, moneyLeft, spentPct, savedPct } = summary;
  const whole = Math.max(totalIncome, totalSpent + saved);
  const width = (part: number) => `${whole > 0 ? (part / whole) * 100 : 0}%`;
  const stats = [
    { label: "Income", value: totalIncome, dot: "bg-muted-foreground/40" },
    { label: "Saved", value: saved, dot: "bg-cat-violet" },
    { label: "Credit card bill", value: summary.creditCardSpend, dot: null },
  ];
  return (
    <section
      aria-label="Income, savings and card bill"
      className={cn(CARD, "p-4 sm:p-5 lg:col-span-12", RISE)}
      style={{ animationDelay: "80ms" }}
    >
      <dl className="grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="min-w-0">
            <dt className="truncate text-[13px] text-muted-foreground">{s.label}</dt>
            <dd className="num mt-0.5 truncate text-lg font-bold sm:text-xl">
              <AnimatedAmount value={s.value} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="flex h-full origin-left animate-grow-x gap-0.5">
          <span
            className={cn("rounded-full", moneyLeft < 0 ? "bg-danger-fill" : "bg-primary")}
            style={{ width: width(totalSpent) }}
          />
          <span className="rounded-full bg-cat-violet" style={{ width: width(saved) }} />
        </div>
      </div>
      <p className="num mt-2 text-[13px] text-muted-foreground">
        {spentPct !== null && savedPct !== null
          ? `You've spent ${formatPercent(spentPct)} and saved ${formatPercent(savedPct)} of your income`
          : "Add your income to see how much of it you spend"}
      </p>
    </section>
  );
}

function SavingsBanner({ summary }: { summary: MonthSummary }) {
  const quickAdd = useQuickAdd();
  const { relation } = useMonth();
  const goal = savingsGoal(summary.categories);
  const done = goal !== null && goal.remaining === 0;
  const title = !goal
    ? summary.saved > 0
      ? `You've put away ${formatINR(summary.saved)}`
      : "Put a little away"
    : done
      ? "You reached your savings goal!"
      : `${formatINREntry(goal.remaining)} to go to your savings goal`;
  const text = goal
    ? `${formatINR(goal.saved)} saved of ${formatINR(goal.goal)}`
    : "Even a small amount each month adds up.";

  return (
    <section
      className={cn(
        "flex items-center gap-4 rounded-2xl bg-[#1b5fd0] p-4 text-white sm:gap-5 sm:p-5 lg:col-span-12",
        RISE,
      )}
      style={{ animationDelay: "360ms" }}
    >
      {done ? (
        <Trophy className="size-9 shrink-0 sm:size-11" strokeWidth={1.75} aria-hidden />
      ) : (
        <Target className="size-9 shrink-0 sm:size-11" strokeWidth={1.75} aria-hidden />
      )}
      <div className="num min-w-0 flex-1">
        <h2 className="font-bold">{title}</h2>
        <p className="mt-0.5 text-sm text-white/90">{text}</p>
        {goal ? (
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25" aria-hidden>
            <div
              className="h-full origin-left animate-grow-x rounded-full bg-[#42d7f5]"
              style={{ width: `${Math.min(1, goal.pct) * 100}%` }}
            />
          </div>
        ) : null}
      </div>
      {relation === "current" ? (
        <button
          type="button"
          aria-label="Add to savings"
          onClick={() => quickAdd.open({ kind: "expense", categoryId: SAVINGS_CATEGORY_ID })}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#0b1228] transition-colors duration-150 outline-none hover:bg-[#172442] focus-visible:ring-[3px] focus-visible:ring-white/70"
        >
          <Plus className="size-5" aria-hidden />
        </button>
      ) : null}
    </section>
  );
}

const VIEWS = [
  { value: "ring", label: "Ring", icon: <ChartPie aria-hidden /> },
  { value: "flow", label: "Flow", icon: <Waves aria-hidden /> },
] as const;

function WhereItWent({ summary }: { summary: MonthSummary }) {
  const [view, setView] = useState<"flow" | "ring">("ring");
  const hasSpending = summary.totalSpent + summary.saved > 0;
  return (
    <Panel
      title="Where your money went"
      delay={200}
      className="lg:col-span-5"
      action={
        hasSpending ? (
          <div className="flex rounded-xl bg-muted p-0.5" role="group" aria-label="Chart style">
            {VIEWS.map((v) => (
              <button
                key={v.value}
                type="button"
                aria-pressed={view === v.value}
                onClick={() => setView(v.value)}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-[0.6rem] px-2.5 text-[13px] font-medium transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4",
                  view === v.value
                    ? "bg-card text-foreground shadow-card dark:bg-accent"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {v.icon}
                <span className="sr-only">{v.label}</span>
              </button>
            ))}
          </div>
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
    <Panel title="Monthly overview" className="lg:col-span-7" delay={160}>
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

function TopCategories({ summaries }: { summaries: CategorySummary[] }) {
  const top = topSpending(summaries);
  const highest = top[0]?.spent ?? 0;
  if (highest === 0) {
    return <p className="text-sm text-muted-foreground">No spending yet this month.</p>;
  }
  return (
    <ul className="flex flex-col gap-4">
      {top.map(({ category, spent, status }) => (
        <li key={category.id} className="flex items-center gap-3">
          <CategoryIcon icon={category.icon} color={category.color} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate font-medium">{category.name}</span>
              <StatusPill status={status} />
              <span className="num shrink-0 font-bold">{formatINR(spent)}</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-muted" aria-hidden>
              <div
                className={cn(
                  "h-full origin-left animate-grow-x rounded-full",
                  CATEGORY_COLOR_CLASSES[category.color].bg,
                )}
                style={{ width: `${Math.max(2, (spent / highest) * 100)}%` }}
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function watchMessage({ category, remaining, budget }: CategorySummary): string {
  const left = remaining ?? 0;
  if (left < 0) return `${category.name} is ${formatINREntry(-left)} over budget`;
  const limit = formatINR(budget ?? 0);
  if (left === 0) return `${category.name} has used all of its ${limit} budget`;
  return `${category.name} has ${formatINREntry(left)} left of its ${limit} budget`;
}

function WatchOut({ summaries }: { summaries: CategorySummary[] }) {
  const watch = categoriesToWatch(summaries);
  if (watch.length === 0) {
    const hasBudgets = summaries.some((s) => s.category.type !== "savings" && s.budget !== null);
    return (
      <div className="flex gap-3 rounded-xl bg-success-soft px-3.5 py-3">
        <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
        <div>
          <p className="font-medium">All good this month</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {hasBudgets
              ? "Every category is within its budget."
              : "Once a category has a budget, we'll warn you here before you go over."}
          </p>
        </div>
      </div>
    );
  }
  return (
    <ul className="grid gap-2 lg:grid-cols-2">
      {watch.map((s) => {
        const over = s.status === "over";
        return (
          <li
            key={s.category.id}
            className={cn(
              "num flex gap-3 rounded-xl px-3.5 py-3 text-[15px]",
              over ? "bg-danger-soft" : "bg-warning-soft",
            )}
          >
            {over ? (
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden />
            ) : (
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
            )}
            <span className={cn("min-w-0", over && "font-medium text-danger")}>
              {watchMessage(s)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading your month">
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}
