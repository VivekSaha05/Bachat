"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Lightbulb, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { CategoryIcon } from "@/components/categories/category-icon";
import { AmountInput } from "@/components/forms/amount-input";
import { StepHeading } from "@/components/onboarding/step-heading";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { useCategories } from "@/hooks/use-categories";
import { ONBOARDING_BUDGET_CATEGORY_IDS } from "@/lib/defaults";
import { setCategoryBudgets } from "@/lib/firestore/categories";
import { formatINR, paiseToInput } from "@/lib/money";
import { optionalAmountInputSchema } from "@/lib/schemas";
import type { Category, Paise } from "@/types";

const budgetsSchema = z.object({ budgets: z.record(z.string(), optionalAmountInputSchema) });

interface StepProps {
  salary: Paise | null;
  onBack: () => void;
  onDone: () => void;
}

export function BudgetsStep(props: StepProps) {
  const { categories, loading } = useCategories();
  const picks = ONBOARDING_BUDGET_CATEGORY_IDS.flatMap((id) => {
    const category = categories.find((c) => c.id === id && !c.archived);
    return category ? [category] : [];
  });

  return (
    <div>
      <StepHeading
        title="Set a few monthly limits"
        description="Optional. We'll tell you when you're getting close. For savings, it's a goal to reach instead."
      />
      {props.salary ? <RuleOfThumb salary={props.salary} /> : null}
      {loading ? (
        <>
          <BudgetsSkeleton />
          {/* Back and Skip must work even if categories are slow to load (e.g. offline). */}
          <StepActions submitDisabled onBack={props.onBack} onSkip={props.onDone} />
        </>
      ) : (
        <BudgetsForm {...props} categories={picks} />
      )}
    </div>
  );
}

function StepActions({
  pending = false,
  submitDisabled = false,
  onBack,
  onSkip,
}: {
  pending?: boolean;
  submitDisabled?: boolean;
  onBack: () => void;
  onSkip: () => void;
}) {
  return (
    <div className="mt-8 flex flex-col gap-2">
      <Button type="submit" size="lg" disabled={pending || submitDisabled}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
        Continue
      </Button>
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button type="button" variant="ghost" onClick={onSkip}>
          Skip for now
        </Button>
      </div>
    </div>
  );
}

function RuleOfThumb({ salary }: { salary: Paise }) {
  return (
    <div className="mb-5 flex gap-3 rounded-xl bg-muted p-4 text-sm leading-relaxed">
      <Lightbulb className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <p>
        <span className="font-medium">A common guide (50/30/20):</span> on {formatINR(salary)}, keep
        bills and needs under{" "}
        <span className="num font-medium">{formatINR(Math.round(salary * 0.5))}</span>, lifestyle
        under <span className="num font-medium">{formatINR(Math.round(salary * 0.3))}</span>, and
        save at least <span className="num font-medium">{formatINR(Math.round(salary * 0.2))}</span>
        .
      </p>
    </div>
  );
}

function BudgetsSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-16 rounded-xl" />
      ))}
    </div>
  );
}

function BudgetsForm({ categories, onBack, onDone }: StepProps & { categories: Category[] }) {
  const { uid } = useSession();
  const form = useForm({
    resolver: zodResolver(budgetsSchema),
    defaultValues: {
      budgets: Object.fromEntries(categories.map((c) => [c.id, paiseToInput(c.monthlyBudget)])),
    },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ budgets }) => {
    const changed = Object.fromEntries(
      categories
        .filter((c) => (budgets[c.id] ?? null) !== c.monthlyBudget)
        .map((c) => [c.id, budgets[c.id] ?? null]),
    );
    try {
      await setCategoryBudgets(uid, changed);
      onDone();
    } catch {
      toast.error("Couldn't save your budgets. Check your connection and try again.");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <ul className="divide-y rounded-2xl border bg-card">
        {categories.map((category) => {
          const error = errors.budgets?.[category.id];
          const inputId = `budget-${category.id}`;
          return (
            <li key={category.id} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <CategoryIcon icon={category.icon} color={category.color} size="sm" />
                <label htmlFor={inputId} className="min-w-0 flex-1 cursor-pointer">
                  <span className="block truncate text-sm font-medium">{category.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {category.type === "savings" ? "Monthly goal" : "Monthly limit"}
                  </span>
                </label>
                <AmountInput
                  id={inputId}
                  className="w-32 shrink-0"
                  placeholder={category.type === "savings" ? "No goal" : "No limit"}
                  aria-invalid={!!error}
                  aria-describedby={error ? `${inputId}-error` : undefined}
                  {...form.register(`budgets.${category.id}`)}
                />
              </div>
              {error ? (
                <FieldError id={`${inputId}-error`} className="mt-2" errors={[error]} />
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">
        You can set limits for every category later, on the Budgets page.
      </p>

      <StepActions pending={isSubmitting} onBack={onBack} onSkip={onDone} />
    </form>
  );
}
