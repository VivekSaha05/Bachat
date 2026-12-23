"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { DateField } from "@/components/entries/date-field";
import { AmountInput } from "@/components/forms/amount-input";
import { StepHeading } from "@/components/onboarding/step-heading";
import { PaydayPicker } from "@/components/settings/payday-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { useSession } from "@/hooks/use-auth";
import { formatMonthName, monthKeyOf, todayISO, type ISODate } from "@/lib/dates";
import { addIncome, updateIncome } from "@/lib/firestore/incomes";
import { updateSettings } from "@/lib/firestore/profile";
import { saved } from "@/lib/mock/mode";
import { formatINR, paiseToInput, parseAmountToPaise } from "@/lib/money";
import { incomeMonth, salaryDateFor, type Payday } from "@/lib/payday";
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
  const { uid, profile } = useSession();
  const today = todayISO();
  const thisMonth = monthKeyOf(today);
  const [payday, setPayday] = useState<Payday>(profile.settings.payday);
  /** The day this month's salary arrived, or today if that day is still to come. */
  const arrival = (when: Payday): ISODate => {
    const usual = salaryDateFor(thisMonth, when);
    return usual <= today ? usual : today;
  };

  const form = useForm({
    resolver: zodResolver(salaryStepSchema),
    defaultValues: {
      salary: paiseToInput(initialSalary),
      addAsIncome: true,
      date: arrival(payday),
    },
  });
  const { errors, isSubmitting } = form.formState;
  const [typed, addAsIncome, date] = useWatch({
    control: form.control,
    name: ["salary", "addAsIncome", "date"],
  });
  const preview = typed ? parseAmountToPaise(typed) : null;

  const onSubmit = form.handleSubmit(async ({ salary, addAsIncome, date }) => {
    if (salary === null) {
      onDone(null, incomeId);
      return;
    }
    try {
      await updateSettings(uid, {
        monthlySalaryDefault: salary,
        ...(payday === profile.settings.payday ? {} : { payday }),
      });
      let id = incomeId;
      if (addAsIncome) {
        const income = {
          date,
          // They told us it is for this month, so that wins over their usual payday.
          month: incomeMonth(date, "salary", payday, thisMonth),
          amount: salary,
          source: "salary" as const,
          note: "",
        };
        if (id) await updateIncome(uid, id, income);
        else {
          const created = addIncome(uid, income);
          id = created.id;
          await saved(created.committed);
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
          reveal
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

      <div className="mt-5">
        <PaydayPicker
          value={payday}
          onChange={(next) => {
            setPayday(next);
            form.setValue("date", arrival(next));
          }}
        />
      </div>

      <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-4 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
          {...form.register("addAsIncome")}
        />
        <span>
          <span className="font-medium">
            I already got my salary for {formatMonthName(thisMonth, "long")}
          </span>
          <span className="mt-0.5 block text-muted-foreground">
            We&apos;ll add it, so you can see what&apos;s left straight away.
          </span>
        </span>
      </label>

      {addAsIncome ? (
        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-medium">Which day did it arrive?</legend>
          <DateField
            value={date}
            today={today}
            weekStartsOn={profile.settings.weekStartsOn}
            payday={arrival(payday)}
            onChange={(next) => form.setValue("date", next)}
          />
        </fieldset>
      ) : null}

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
