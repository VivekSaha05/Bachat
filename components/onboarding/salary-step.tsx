"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { AmountInput } from "@/components/forms/amount-input";
import { StepHeading } from "@/components/onboarding/step-heading";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { useSession } from "@/hooks/use-auth";
import { formatMonthLabel, monthKeyOf, todayISO } from "@/lib/dates";
import { addIncome, updateIncome } from "@/lib/firestore/incomes";
import { updateSettings } from "@/lib/firestore/profile";
import { formatINR, paiseToInput, parseAmountToPaise } from "@/lib/money";
import { salaryStepSchema } from "@/lib/schemas";
import type { Paise } from "@/types";

export function SalaryStep({
  greetingName,
  initialSalary,
  incomeId,
  onDone,
}: {
  greetingName: string | undefined;
  initialSalary: Paise | null;
  incomeId: string | null;
  onDone: (salary: Paise | null, incomeId: string | null) => void;
}) {
  const { uid } = useSession();
  const today = todayISO();
  const monthLabel = formatMonthLabel(monthKeyOf(today));

  const form = useForm({
    resolver: zodResolver(salaryStepSchema),
    defaultValues: { salary: paiseToInput(initialSalary), addAsIncome: true },
  });
  const { errors, isSubmitting } = form.formState;
  const typed = useWatch({ control: form.control, name: "salary" });
  const preview = typed ? parseAmountToPaise(typed) : null;

  const onSubmit = form.handleSubmit(async ({ salary, addAsIncome }) => {
    if (salary === null) {
      onDone(null, incomeId);
      return;
    }
    try {
      await updateSettings(uid, { monthlySalaryDefault: salary });
      let id = incomeId;
      if (addAsIncome) {
        const income = { date: today, amount: salary, source: "salary" as const, note: "" };
        if (id) await updateIncome(uid, id, income);
        else {
          const created = addIncome(uid, income);
          id = created.id;
          await created.committed;
        }
      }
      onDone(salary, id);
    } catch {
      toast.error("Couldn't save your salary. Check your connection and try again.");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <StepHeading
        title={
          greetingName
            ? `Hi ${greetingName}! What's your monthly salary?`
            : "What's your monthly salary?"
        }
        description="Use your take-home pay — what actually lands in your bank account. You can change it anytime."
      />

      <Field data-invalid={!!errors.salary}>
        <FieldLabel htmlFor="salary" className="sr-only">
          Monthly salary in rupees
        </FieldLabel>
        <AmountInput
          id="salary"
          variant="hero"
          placeholder="0"
          autoFocus
          aria-invalid={!!errors.salary}
          aria-describedby={errors.salary ? "salary-error" : "salary-preview"}
          {...form.register("salary")}
        />
        {errors.salary ? (
          <FieldError id="salary-error" errors={[errors.salary]} />
        ) : (
          <FieldDescription id="salary-preview" className="num min-h-5">
            {preview ? `${formatINR(preview)} a month` : " "}
          </FieldDescription>
        )}
      </Field>

      <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-4 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
          {...form.register("addAsIncome")}
        />
        <span>
          <span className="font-medium">Add it as my {monthLabel} salary</span>
          <span className="mt-0.5 block text-muted-foreground">
            So your dashboard has something to work with straight away.
          </span>
        </span>
      </label>

      <div className="mt-8 flex flex-col gap-2">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
          Continue
        </Button>
        <Button type="button" variant="ghost" onClick={() => onDone(initialSalary, incomeId)}>
          Skip for now
        </Button>
      </div>
    </form>
  );
}
