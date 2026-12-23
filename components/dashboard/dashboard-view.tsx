"use client";

import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ChartPie,
  Eye,
  EyeOff,
  PiggyBank,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { BillsReminder } from "@/components/dashboard/bills-reminder";
import { EntryRow } from "@/components/entries/entry-row";
import { EmptyMonth, MonthError } from "@/components/entries/month-states";
import { PageHeader } from "@/components/layout/page-header";
import { PlanLines } from "@/components/plan/plan-line";
import { TipList } from "@/components/plan/tip-list";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { Amount } from "@/components/ui/amount";
import { AnimatedAmount } from "@/components/ui/animated-amount";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAddSalary } from "@/hooks/use-add-salary";
import { useAmounts } from "@/hooks/use-amounts";
import { useSession } from "@/hooks/use-auth";
import { useHrefWithMonth, useMonth } from "@/hooks/use-month";
import { usePlan } from "@/hooks/use-plan";
import type { MonthSummary } from "@/lib/calc";
import { dayLabel, formatMonthName, greeting, monthRange, type MonthRelation } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** Home answers three things: what's left, am I doing okay, and what should I do next. */
export function DashboardView() {
  const { profile } = useSession();
  const { month, today, relation } = useMonth();
  const withMonth = useHrefWithMonth();
  const { billExpenses, entries, categoryById, bills, loading, error, summary, plan, tips } =
    usePlan();
  /** Advice and targets sit side by side; with only one of them there is a single column. */
  const split = relation === "current" && plan !== null;
  const firstName = profile.displayName.split(" ")[0];

  return (
    <>
      <PageHeader title={`${greeting()}${firstName ? `, ${firstName}` : ""}`} />
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <MonthError />
      ) : entries.length === 0 ? (
        <EmptyMonth />
      ) : (
        <div className="flex animate-rise flex-col gap-4">
          <MoneyLeft
            summary={summary}
            relation={relation}
            monthName={formatMonthName(month, "long")}
          />
          <div
            className={cn(
              "tiles grid-cols-1",
              split && "lg:grid-cols-2 lg:grid-rows-[1fr_auto_auto]",
            )}
          >
            {relation === "current" ? (
              <Tile title="For you">
                <div className="flex flex-col gap-5">
                  <BillsReminder bills={bills} expenses={billExpenses} today={today} />
                  <TipList tips={tips.slice(0, 2)} />
                </div>
              </Tile>
            ) : null}
            {plan ? (
              <Tile
                title="Your targets"
                className={split ? "lg:row-span-2" : undefined}
                action={<TileLink href={withMonth("/budgets")}>See or change</TileLink>}
              >
                <PlanLines plan={plan} />
              </Tile>
            ) : null}
            <Tile
              title="Latest"
              flush
              className={split ? "lg:col-span-2" : undefined}
              action={<TileLink href={withMonth("/transactions")}>See all</TileLink>}
            >
              <ul className="lg:grid lg:grid-cols-3">
                {entries.slice(0, 3).map((entry) => (
                  <EntryRow
                    key={`${entry.kind}-${entry.id}`}
                    entry={entry}
                    categoryById={categoryById}
                    paymentMethods={profile.paymentMethods}
                    dateLabel={dayLabel(entry.date, today)}
                  />
                ))}
              </ul>
            </Tile>
            <Link
              href={withMonth("/insights")}
              className={cn(
                split && "lg:col-start-1 lg:row-start-2",
                "flex items-center gap-3 bg-card px-5 py-4 text-[15px] font-semibold transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset sm:px-6",
              )}
            >
              <ChartPie className="size-5 text-muted-foreground" aria-hidden />
              <span className="flex-1">See charts</span>
              <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

function TileLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Button asChild variant="link" className="h-auto gap-1 p-0 has-[>svg]:px-0">
      <Link href={href}>
        {children}
        <ArrowRight aria-hidden />
      </Link>
    </Button>
  );
}

function Tile({
  title,
  action,
  flush = false,
  className,
  children,
}: {
  title: string;
  action?: ReactNode;
  /** Let rows run to the edges. */
  flush?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "min-w-0 bg-card pt-5 sm:pt-6",
        flush ? "pb-2" : "px-5 pb-6 sm:px-6",
        className,
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between gap-3",
          flush ? "mb-1.5 px-5 sm:px-6" : "mb-4",
        )}
      >
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** The one number people open the app for, how it came about, and the three ways to change it. */
function MoneyLeft({
  summary,
  relation,
  monthName,
}: {
  summary: MonthSummary;
  relation: MonthRelation;
  monthName: string;
}) {
  const { hidden, toggle } = useAmounts();
  const { moneyLeft, safeToSpend, totalIncome, totalSpent, saved } = summary;
  const overspent = moneyLeft < 0;
  const total = Math.max(totalIncome, totalSpent + saved, 1);
  const parts = [
    { label: "Received", value: totalIncome, dot: null },
    { label: "Spent", value: totalSpent, dot: "bg-hero-foreground" },
    { label: "Saved", value: saved, dot: "bg-hero-accent" },
  ];
  return (
    <section className="rounded-2xl border border-transparent bg-hero p-5 text-hero-foreground shadow-card sm:p-7 dark:border-border">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-14">
        <div className="min-w-0">
          <div className="-my-2 flex items-center gap-1">
            <h2 className="text-[15px] text-hero-muted">
              {overspent
                ? "Overspent"
                : relation === "past"
                  ? `Left over in ${monthName}`
                  : "Money left"}
            </h2>
            <button
              type="button"
              onClick={toggle}
              aria-pressed={hidden}
              aria-label="Hide amounts"
              title={hidden ? "Show amounts" : "Hide amounts"}
              className="flex size-11 items-center justify-center rounded-full text-hero-muted transition-colors duration-150 outline-none hover:text-hero-foreground focus-visible:ring-[3px] focus-visible:ring-hero-accent [&_svg]:size-5"
            >
              {hidden ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            </button>
          </div>
          <p
            className={cn(
              "mt-1 text-[2.75rem] leading-tight font-semibold tracking-[-0.045em] sm:text-6xl",
              overspent && "text-hero-danger",
            )}
          >
            <AnimatedAmount value={moneyLeft} />
          </p>
          {safeToSpend && !overspent ? (
            <p className="num mt-1.5 text-[15px] text-hero-muted">
              About{" "}
              <span className="font-semibold text-hero-foreground">
                <Amount value={safeToSpend.perDay} /> a day
              </span>{" "}
              for {safeToSpend.daysLeft} {safeToSpend.daysLeft === 1 ? "day" : "days"}
            </p>
          ) : null}
        </div>
        <div className="min-w-0">
          <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-white/15" aria-hidden>
            <span
              className="bg-hero-foreground"
              style={{ width: `${(totalSpent / total) * 100}%` }}
            />
            <span className="bg-hero-accent" style={{ width: `${(saved / total) * 100}%` }} />
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3">
            {parts.map((p) => (
              <div key={p.label} className="min-w-0">
                <dt className="flex items-center gap-1.5 text-sm text-hero-muted">
                  {p.dot ? <span aria-hidden className={cn("size-2 rounded-full", p.dot)} /> : null}
                  {p.label}
                </dt>
                <dd className="num mt-0.5 truncate font-semibold sm:text-lg">
                  <Amount value={p.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <AddButtons />
    </section>
  );
}

const ADD = [
  { kind: "expense", label: "I spent", icon: ArrowUpRight },
  { kind: "saving", label: "I saved", icon: PiggyBank },
  { kind: "income", label: "I received", icon: ArrowDownLeft },
] as const;

/** The three things anyone ever does here, in words. */
function AddButtons() {
  const quickAdd = useQuickAdd();
  const addSalary = useAddSalary();
  const { month, relation } = useMonth();
  // Adding while looking at another month should land in that month.
  const { start, end } = monthRange(month);
  const date = relation === "current" ? undefined : relation === "past" ? end : start;
  return (
    <div className="mt-6 grid grid-cols-3 gap-2 sm:mt-7 sm:gap-3">
      {ADD.map(({ kind, label, icon: Icon }) => (
        <button
          key={kind}
          type="button"
          onClick={() =>
            kind === "income" && relation !== "current"
              ? addSalary()
              : quickAdd.open({ kind, date })
          }
          className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-white/10 px-2 py-3 text-[15px] font-semibold transition-colors duration-150 outline-none hover:bg-white/16 focus-visible:ring-[3px] focus-visible:ring-hero-accent sm:h-12 sm:flex-row sm:gap-2 sm:py-0"
        >
          <Icon className="size-[18px] text-hero-muted" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading your month">
      <Skeleton className="h-72 rounded-2xl sm:h-64" />
      <Skeleton className="h-[34rem] rounded-2xl" />
    </div>
  );
}
