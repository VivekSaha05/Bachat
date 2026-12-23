"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Pencil, X } from "lucide-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { CategoryIcon } from "@/components/categories/category-icon";
import { StatusPill } from "@/components/dashboard/status-pill";
import { AmountInput } from "@/components/forms/amount-input";
import { Amount, AmountText } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { useAmounts } from "@/hooks/use-amounts";
import type { BudgetStatus, CategorySummary } from "@/lib/calc";
import { paiseToInput } from "@/lib/money";
import { budgetFormSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import type { Paise } from "@/types";

const FILL: Record<BudgetStatus, string> = {
  none: "bg-muted-foreground/40",
  onTrack: "bg-brand",
  nearLimit: "bg-warning-fill",
  over: "bg-danger-fill",
  goalMet: "bg-success-fill",
  belowGoal: "bg-warning-fill",
};

function remainingText(
  { status, remaining }: CategorySummary,
  format: (paise: Paise) => string,
): string {
  const amount = format(Math.abs(remaining ?? 0));
  switch (status) {
    case "none":
      return "No limit set";
    case "over":
      return `${amount} over`;
    case "belowGoal":
      return `${amount} to go`;
    case "goalMet":
      return remaining === 0 ? "Right on your goal" : `${amount} more than your goal`;
    default:
      return `${amount} left`;
  }
}

export function BudgetRow({
  summary,
  onSave,
}: {
  summary: CategorySummary;
  onSave: (amount: Paise | null) => void;
}) {
  const { formatINR, formatINREntry } = useAmounts();
  const [editing, setEditing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { category, spent, budget, usedPct, status } = summary;
  const savings = category.type === "savings";
  const word = savings ? "goal" : "limit";
  const close = () => {
    setEditing(false);
    // Back to where the keyboard was, once the button exists again.
    requestAnimationFrame(() => trigger.current?.focus());
  };

  return (
    <li className="flex min-w-0 gap-3.5 bg-card px-5 py-3.5 sm:px-6">
      <CategoryIcon icon={category.icon} />
      <div className="min-w-0 flex-1">
        <div className="flex min-h-6 items-center justify-between gap-2">
          <h3 className="min-w-0 truncate text-[15px] font-medium">{category.name}</h3>
          {status === "nearLimit" || status === "over" ? <StatusPill status={status} /> : null}
        </div>
        {editing ? (
          <BudgetEditor
            label={`${savings ? "Goal" : "Limit"} for ${category.name}`}
            initial={budget}
            onCancel={close}
            onSave={(amount) => {
              if (amount !== budget) onSave(amount);
              close();
            }}
          />
        ) : (
          <>
            {budget !== null ? (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div
                  className={cn("h-full origin-left animate-grow-x rounded-full", FILL[status])}
                  style={{ width: `${Math.min(1, usedPct ?? 0) * 100}%` }}
                />
              </div>
            ) : null}
            <div className="num mt-1 flex flex-wrap items-center justify-between gap-x-3 text-sm">
              <span className={cn("text-muted-foreground", status === "over" && "text-danger")}>
                <AmountText>{remainingText(summary, formatINREntry)}</AmountText>
              </span>
              <span className="flex items-center text-muted-foreground">
                <span className="font-semibold text-foreground">
                  <Amount value={spent} />
                </span>
                <span className="mx-1">/</span>
                <button
                  ref={trigger}
                  type="button"
                  onClick={() => setEditing(true)}
                  aria-label={
                    budget === null
                      ? `Set a ${word} for ${category.name}`
                      : `${category.name} ${word}: ${formatINR(budget)}. Change it`
                  }
                  className="-mr-2 flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-link transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 md:min-h-9"
                >
                  {budget === null ? `Set ${word}` : <Amount value={budget} />}
                  <Pencil className="size-3.5" aria-hidden />
                </button>
              </span>
            </div>
          </>
        )}
      </div>
    </li>
  );
}

function BudgetEditor({
  label,
  initial,
  onSave,
  onCancel,
}: {
  label: string;
  initial: Paise | null;
  onSave: (amount: Paise | null) => void;
  onCancel: () => void;
}) {
  const form = useForm({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: { amount: paiseToInput(initial) },
  });
  const error = form.formState.errors.amount;
  return (
    <form
      noValidate
      className="mt-2"
      onSubmit={form.handleSubmit(({ amount }) => onSave(amount))}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
      }}
    >
      <div className="flex gap-2">
        <AmountInput
          className="min-w-0 flex-1"
          aria-label={label}
          aria-invalid={!!error}
          aria-describedby="budget-hint"
          placeholder="No limit"
          autoFocus
          onFocus={(event) => event.target.select()}
          {...form.register("amount")}
        />
        <Button type="submit" size="icon" className="size-11 md:size-10" aria-label="Save">
          <Check />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="size-11 md:size-10"
          aria-label="Cancel"
          onClick={onCancel}
        >
          <X />
        </Button>
      </div>
      <div id="budget-hint" className="mt-1.5 text-[13px] text-muted-foreground">
        {error ? <FieldError errors={[error]} /> : "For this month only. Leave empty for none."}
      </div>
    </form>
  );
}
