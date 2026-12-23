"use client";

import { Copy, Shapes } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BudgetRow } from "@/components/budgets/budget-row";
import { GoalsView } from "@/components/goals/goals-view";
import { MonthError } from "@/components/entries/month-states";
import { MyPlan } from "@/components/plan/my-plan";
import { PageHeader } from "@/components/layout/page-header";
import { Amount, AmountText } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAmounts } from "@/hooks/use-amounts";
import { useSession } from "@/hooks/use-auth";
import { useCategories } from "@/hooks/use-categories";
import { useHrefWithMonth, useMonth } from "@/hooks/use-month";
import { useMonthBudgets } from "@/hooks/use-month-entries";
import { usePlan } from "@/hooks/use-plan";
import { applyMonthBudgets, budgetsToCopy, budgetTotals, type CategorySummary } from "@/lib/calc";
import { CATEGORY_TYPE_META, SPENDING_TYPES } from "@/lib/category-types";
import { addMonthsToKey, formatMonthName } from "@/lib/dates";
import { setMonthBudgets } from "@/lib/firestore/budgets";
import { setCategoryBudgets } from "@/lib/firestore/categories";
import { formatPercent, sumPaise } from "@/lib/money";
import { suggestedBudgets, type Plan } from "@/lib/plan";
import { cn } from "@/lib/utils";
import { reportWrite } from "@/lib/report-write";
import type { Paise } from "@/types";

const VIEWS = [
  { value: "plan", label: "My plan" },
  { value: "limits", label: "Limits" },
  { value: "goals", label: "Goals" },
] as const;

export function BudgetsView() {
  const { uid } = useSession();
  const { hidden, formatINR, formatINREntry } = useAmounts();
  const { month, relation } = useMonth();
  const withMonth = useHrefWithMonth();
  const lastMonth = addMonthsToKey(month, -1);
  const lastName = formatMonthName(lastMonth, "long");

  const { categories, loading, error, summary, plan, tips } = usePlan();
  const [view, setView] = useState<(typeof VIEWS)[number]["value"]>("plan");
  const [showAll, setShowAll] = useState(false);
  const { categories: usual } = useCategories();
  const setThisMonth = useMonthBudgets(month);
  const setLastMonth = useMonthBudgets(lastMonth);

  // Savings have targets in the plan; limits are for spending.
  const summaries = summary.categories.filter((s) => s.category.type !== "savings");
  // A limit cleared this month keeps its row, so it doesn't vanish under someone's finger.
  const touched = new Set(setThisMonth.items.map((b) => b.categoryId));
  const isListed = (s: CategorySummary) => s.budget !== null || touched.has(s.category.id);
  const withoutLimit = summaries.filter((s) => !isListed(s) && !s.category.archived).length;
  const copyable = useMemo(
    () =>
      budgetsToCopy(
        categories.filter((c) => c.type !== "savings"),
        applyMonthBudgets(usual, setLastMonth.items),
      ),
    [categories, usual, setLastMonth.items],
  );
  const changes = Object.keys(copyable).length;
  const canCopy = !setLastMonth.loading && !setLastMonth.error && !setThisMonth.error;

  /** Save, and offer to put back exactly what was stored before. */
  const save = (budgets: Record<string, Paise | null>, message: string) => {
    const stored = new Map(setThisMonth.items.map((b) => [b.categoryId, b.amount]));
    const before = Object.fromEntries(Object.keys(budgets).map((id) => [id, stored.get(id)]));
    reportWrite(setMonthBudgets(uid, month, budgets), "Couldn't save your limit");
    toast.success(message, {
      action: {
        label: "Undo",
        onClick: () =>
          reportWrite(setMonthBudgets(uid, month, before), "Couldn't undo that change"),
      },
    });
  };

  /** Fill in limits for someone who has none, for every month until they change them. */
  const fillSuggested = (plan: Plan) => {
    const known = new Set(categories.filter((c) => !c.archived).map((c) => c.id));
    const limits = Object.fromEntries(
      Object.entries(suggestedBudgets(plan)).filter(([id]) => known.has(id)),
    );
    const none = Object.fromEntries(Object.keys(limits).map((id) => [id, null]));
    reportWrite(setCategoryBudgets(uid, limits), "Couldn't save your limits");
    toast.success("Limits filled in. Tap any amount to change it.", {
      action: {
        label: "Undo",
        onClick: () => reportWrite(setCategoryBudgets(uid, none), "Couldn't undo that change"),
      },
    });
  };

  return (
    <>
      <PageHeader
        title="Plan"
        actions={
          view === "limits" ? (
            <Button asChild variant="outline">
              <Link href={withMonth("/budgets/categories")}>
                <Shapes aria-hidden /> Categories
              </Link>
            </Button>
          ) : null
        }
      />
      <div
        role="group"
        aria-label="What to show"
        className="mb-4 grid grid-cols-3 rounded-xl bg-foreground/[0.05] p-1 sm:inline-grid sm:w-96"
      >
        {VIEWS.map((v) => (
          <button
            key={v.value}
            type="button"
            aria-pressed={view === v.value}
            onClick={() => setView(v.value)}
            className={cn(
              "h-10 rounded-lg px-3 text-[15px] font-semibold transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              view === v.value
                ? "bg-card text-foreground shadow-card dark:bg-foreground/15"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
      {view === "goals" ? (
        <GoalsView />
      ) : loading ? (
        <BudgetsSkeleton />
      ) : error ? (
        <MonthError />
      ) : view === "plan" ? (
        <MyPlan plan={plan} tips={tips} isCurrent={relation === "current"} />
      ) : (
        <div className="tiles animate-rise grid-cols-1">
          <Overview
            summaries={summaries}
            onUseSuggested={plan ? () => fillSuggested(plan) : null}
          />
          {canCopy && changes > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-card px-5 py-4 sm:px-6">
              <p className="min-w-0 flex-1 basis-52 text-sm text-muted-foreground">
                {changes === 1
                  ? `1 limit was different in ${lastName}.`
                  : `${changes} limits were different in ${lastName}.`}
              </p>
              <Button
                variant="outline"
                onClick={() => save(copyable, `Limits copied from ${lastName}`)}
              >
                <Copy aria-hidden /> Copy from last month
              </Button>
            </div>
          ) : null}
          {SPENDING_TYPES.map((type) => {
            const group = summaries.filter(
              (s) => s.category.type === type && (isListed(s) || (showAll && !s.category.archived)),
            );
            if (group.length === 0) return null;
            const spent = sumPaise(group.map((s) => s.spent));
            const budget = sumPaise(group.map((s) => s.budget ?? 0));
            return (
              <section
                key={type}
                aria-labelledby={`budget-${type}`}
                className="min-w-0 bg-card pt-5"
              >
                <div className="mb-3 flex items-baseline justify-between gap-3 px-5 sm:px-6">
                  <h2 id={`budget-${type}`} className="font-semibold">
                    {CATEGORY_TYPE_META[type].label}
                  </h2>
                  <p className="num text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      <Amount value={spent} />
                    </span>
                    <AmountText>{budget > 0 ? ` of ${formatINR(budget)}` : " spent"}</AmountText>
                  </p>
                </div>
                <ul className="grid grid-cols-1 gap-px border-t bg-border lg:grid-cols-2 lg:[&>li:last-child:nth-child(odd)]:col-span-2">
                  {group.map((summary) => (
                    <BudgetRow
                      // A new month starts with the editor closed.
                      key={`${month}-${summary.category.id}`}
                      summary={summary}
                      onSave={(amount) =>
                        save(
                          { [summary.category.id]: amount },
                          amount === null
                            ? `${summary.category.name}: no limit this month`
                            : hidden
                              ? `${summary.category.name}: limit saved for ${formatMonthName(month, "long")}`
                              : `${summary.category.name}: ${formatINREntry(amount)} for ${formatMonthName(month, "long")}`,
                        )
                      }
                    />
                  ))}
                </ul>
              </section>
            );
          })}
          {withoutLimit > 0 ? (
            <div className="bg-card p-3 text-center">
              <Button variant="ghost" onClick={() => setShowAll(!showAll)}>
                {showAll
                  ? "Show only my limits"
                  : `Set a limit on ${withoutLimit === 1 ? "1 more category" : `${withoutLimit} more categories`}`}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}

function Overview({
  summaries,
  onUseSuggested,
}: {
  summaries: CategorySummary[];
  onUseSuggested: (() => void) | null;
}) {
  const { budget, spent, usedPct } = budgetTotals(summaries);
  if (usedPct === null) {
    return (
      <section className="bg-card px-5 py-10 text-center">
        <h2 className="font-semibold">No limits yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          A limit is the most you want to spend on something. We&apos;ll warn you before you go over
          it.
        </p>
        {onUseSuggested ? (
          <Button className="mt-5" onClick={onUseSuggested}>
            Fill in suggested limits
          </Button>
        ) : null}
      </section>
    );
  }
  const left = budget - spent;
  const over = left < 0;
  return (
    <section className="num bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <h2 className="text-[15px] text-muted-foreground">Used from your limits</h2>
          <p className="mt-0.5 text-3xl font-semibold tracking-[-0.03em]">
            <Amount value={spent} />{" "}
            <span className="text-base font-normal tracking-normal whitespace-nowrap text-muted-foreground">
              of <Amount value={budget} />
            </span>
          </p>
        </div>
        <p className="text-[15px] text-muted-foreground">
          {over ? (
            <span className="font-semibold text-danger">
              <Amount value={-left} exact /> over your limits
            </span>
          ) : (
            <>
              <span className="font-semibold text-foreground">
                <Amount value={left} exact />
              </span>{" "}
              left
            </>
          )}
          {" · "}
          {formatPercent(usedPct)} used
        </p>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className={cn(
            "h-full origin-left animate-grow-x rounded-full",
            over ? "bg-danger-fill" : "bg-brand",
          )}
          style={{ width: `${Math.min(1, usedPct) * 100}%` }}
        />
      </div>
    </section>
  );
}

function BudgetsSkeleton() {
  return (
    <Skeleton className="h-[36rem] rounded-2xl" aria-busy="true" aria-label="Loading your plan" />
  );
}
