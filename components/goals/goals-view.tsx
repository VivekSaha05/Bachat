"use client";

import { ChevronDown, CircleCheck, Ellipsis, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { MonthError } from "@/components/entries/month-states";
import { GoalBank } from "@/components/goals/goal-bank";
import { GoalForm } from "@/components/goals/goal-form";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { Amount, AmountText } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormDrawer } from "@/components/ui/form-drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { useAmounts } from "@/hooks/use-amounts";
import { useSession } from "@/hooks/use-auth";
import { useCategories } from "@/hooks/use-categories";
import { useGoals } from "@/hooks/use-goals";
import { formatDate, formatMonthLabel, formatMonthName, todayISO } from "@/lib/dates";
import { addGoal, deleteGoal } from "@/lib/firestore/goals";
import { goalProgress, type GoalProgress } from "@/lib/goals";
import { formatPercent } from "@/lib/money";
import { reportWrite } from "@/lib/report-write";
import { cn } from "@/lib/utils";
import type { Expense, Goal } from "@/types";

const months = (n: number) => `${n} ${n === 1 ? "month" : "months"}`;

/** Things to save up for. Each one is a small bank that fills as money goes in. */
export function GoalsView() {
  const { uid } = useSession();
  const { categories } = useCategories();
  const { goals, deposits, loading, error } = useGoals();
  const [form, setForm] = useState<{ session: number; goal: Goal | null }>({
    session: 0,
    goal: null,
  });
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Goal | null>(null);
  const today = todayISO();

  const openForm = (goal: Goal | null) => {
    setForm((prev) => ({ session: prev.session + 1, goal }));
    setFormOpen(true);
  };
  const remove = (goal: Goal) => {
    reportWrite(deleteGoal(uid, goal.id), "Couldn't delete that goal");
    toast(`${goal.name} deleted`, {
      action: {
        label: "Undo",
        onClick: () => reportWrite(addGoal(uid, goal, goal), "Couldn't put that goal back"),
      },
    });
  };

  const list = goals.map((goal) => {
    const put = deposits.get(goal.id) ?? [];
    return { goal, put, progress: goalProgress(goal, put, today) };
  });
  // Finished ones go to the end.
  const ordered = [
    ...list.filter((g) => g.progress.state !== "done"),
    ...list.filter((g) => g.progress.state === "done"),
  ];

  return (
    <>
      {loading ? (
        <Skeleton className="h-96 rounded-2xl" aria-busy="true" aria-label="Loading your goals" />
      ) : error ? (
        <MonthError />
      ) : goals.length === 0 ? (
        <section className="flex flex-col items-center surface px-6 py-12 text-center">
          <GoalBank months={6} pct={0.6} className="w-32" />
          <h2 className="mt-5 text-lg font-semibold">Save up for something</h2>
          <p className="mt-1 max-w-sm text-[15px] text-muted-foreground">
            A trip, a phone, or ₹1,00,000 by next year. Choose an amount and a date, and we&apos;ll
            tell you how much to put in each month.
          </p>
          <Button className="mt-6" onClick={() => openForm(null)}>
            <Plus aria-hidden /> Add your first goal
          </Button>
        </section>
      ) : (
        <>
          <ul className="tiles animate-rise grid-cols-1 lg:grid-cols-2 lg:[&>li:last-child:nth-child(odd)]:col-span-2">
            {ordered.map(({ goal, put, progress }) => (
              <GoalTile
                key={goal.id}
                goal={goal}
                deposits={put}
                progress={progress}
                categoryId={
                  categories.some((c) => c.id === goal.categoryId) ? goal.categoryId : undefined
                }
                onEdit={() => openForm(goal)}
                onDelete={() => setDeleting(goal)}
              />
            ))}
          </ul>
          <Button
            variant="outline"
            className="mt-4 w-full sm:w-auto"
            onClick={() => openForm(null)}
          >
            <Plus aria-hidden /> Add another goal
          </Button>
        </>
      )}

      <FormDrawer
        open={formOpen}
        onOpenChange={setFormOpen}
        title={form.goal ? "Edit goal" : "Add goal"}
        description="Name, amount and how long you want to take"
      >
        <GoalForm
          key={form.session}
          goal={form.goal}
          categories={categories.filter((c) => c.type === "savings")}
          onClose={() => setFormOpen(false)}
        />
      </FormDrawer>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title={<>Delete {deleting?.name}?</>}
        onConfirm={() => {
          if (deleting) remove(deleting);
        }}
      >
        The money you put in stays in your history as savings. Only the goal goes away.
      </ConfirmDialog>
    </>
  );
}

/** What to do next, in one or two short sentences. */
function NextStep({ progress, goal }: { progress: GoalProgress; goal: Goal }) {
  const { formatINR } = useAmounts();
  const { state, thisMonth, monthsAfter, nextMonths, nextMonthsIfSkipped, remaining } = progress;
  const strong = (text: string) => (
    <span className="font-semibold text-foreground">
      <AmountText>{text}</AmountText>
    </span>
  );

  if (state === "done") {
    return (
      <p className="flex items-center gap-2 font-semibold text-success">
        <CircleCheck className="size-5 shrink-0" aria-hidden /> You did it. This goal is full.
      </p>
    );
  }
  if (state === "ended") {
    return (
      <p>
        Time is up, with {strong(formatINR(remaining))} to go. Give it more time, or put in the
        rest.
      </p>
    );
  }
  if (state === "upcoming") {
    return (
      <p>
        Starts in {formatMonthName(goal.startMonth, "long")}: {strong(formatINR(nextMonths))} a
        month for {months(monthsAfter)}.
      </p>
    );
  }
  if (thisMonth.left === 0) {
    return (
      <p>
        {strong("This month is done.")} {months(monthsAfter)} left, {strong(formatINR(nextMonths))}{" "}
        {monthsAfter === 1 ? "to put in" : "each month"}.
      </p>
    );
  }
  return (
    <p>
      Put in {strong(formatINR(thisMonth.left))}
      {thisMonth.put > 0 ? " more" : ""} this month
      <AmountText>
        {monthsAfter === 0
          ? " to finish."
          : thisMonth.put > 0
            ? `, or ${formatINR(nextMonthsIfSkipped)} ${monthsAfter === 1 ? "next month" : `a month for the next ${months(monthsAfter)}`}.`
            : `, then ${formatINR(nextMonths)} ${monthsAfter === 1 ? "next month" : `a month for ${months(monthsAfter)}`}.`}
      </AmountText>
    </p>
  );
}

function GoalTile({
  goal,
  deposits,
  progress,
  categoryId,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  deposits: readonly Expense[];
  progress: GoalProgress;
  /** Where new money goes; undefined when that category is gone. */
  categoryId: string | undefined;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const quickAdd = useQuickAdd();
  const [open, setOpen] = useState(false);
  const { saved, pct, state, behind } = progress;
  const done = state === "done";
  const history = [...deposits].sort((a, b) => b.date.localeCompare(a.date));
  const suggested =
    state === "active" ? progress.thisMonth.left : state === "ended" ? progress.remaining : 0;

  return (
    <li className="flex min-w-0 flex-col bg-card p-5 sm:p-6">
      <div className="flex items-start gap-4 sm:gap-6">
        <GoalBank months={progress.months.length} pct={pct} className="w-24 sm:w-32" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h2 className="min-w-0 font-semibold break-words">{goal.name}</h2>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-mt-2 -mr-3 shrink-0 text-muted-foreground"
                  aria-label={`More for ${goal.name}`}
                >
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem className="min-h-10" onSelect={onEdit}>
                  <Pencil /> Edit
                </DropdownMenuItem>
                <DropdownMenuItem className="min-h-10" variant="destructive" onSelect={onDelete}>
                  <Trash2 /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <p className="num mt-0.5 text-2xl font-semibold tracking-[-0.03em]">
            <Amount value={saved} />
          </p>
          <p className="num text-sm text-muted-foreground">
            of <Amount value={goal.targetAmount} />
          </p>
          <p className="num mt-1 text-sm text-muted-foreground">
            {formatPercent(done ? 1 : Math.min(0.99, pct))} · by {formatMonthLabel(goal.endMonth)}
          </p>
        </div>
      </div>

      <div className="num mt-4 text-[15px] text-muted-foreground">
        <NextStep progress={progress} goal={goal} />
        {behind ? (
          <p className="mt-1 text-sm text-warning">
            A little behind so far. These amounts still get you there on time.
          </p>
        ) : null}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        {done ? null : (
          <Button
            onClick={() =>
              quickAdd.open({
                kind: "saving",
                goalId: goal.id,
                categoryId,
                amount: suggested || undefined,
              })
            }
            aria-label={`Put money in ${goal.name}`}
          >
            <Plus aria-hidden /> Put money in
          </Button>
        )}
        {history.length > 0 ? (
          <Button
            variant="ghost"
            aria-expanded={open}
            aria-controls={`goal-${goal.id}-history`}
            onClick={() => setOpen(!open)}
          >
            {history.length === 1 ? "Put in once" : `Put in ${history.length} times`}
            <ChevronDown
              className={cn("transition-transform duration-150", open && "rotate-180")}
              aria-hidden
            />
          </Button>
        ) : null}
      </div>
      {open && history.length > 0 ? (
        <ul id={`goal-${goal.id}-history`} className="num mt-3 divide-y border-t">
          {history.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => quickAdd.edit({ ...entry, kind: "expense" })}
                className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-lg px-2 text-left text-[15px] transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="text-muted-foreground">{formatDate(entry.date)}</span>
                <span className="font-semibold">
                  <Amount value={entry.amount} exact />
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}
