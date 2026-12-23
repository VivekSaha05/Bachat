"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { ChoiceChip } from "@/components/entries/choice-chip";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { PrivateInput } from "@/components/forms/private-input";
import { Amount } from "@/components/ui/amount";
import { paiseToInput, type Paise } from "@/lib/money";
import {
  convertTargets,
  PLAN_HINTS,
  PLAN_IDS,
  PLAN_LABELS,
  suggestedTargets,
  targetAmount,
  unplanned,
  type PlanId,
  type PlanTargets,
} from "@/lib/plan";
import { parseTarget, planFormSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";

type FormInput = z.input<typeof planFormSchema>;

const toText = (value: number, unit: PlanTargets["unit"]) =>
  unit === "rupees" ? paiseToInput(value) : String(value);

function toForm(targets: PlanTargets): FormInput {
  const text = (id: PlanId) => toText(targets[id], targets.unit);
  return {
    unit: targets.unit,
    needs: text("needs"),
    wants: text("wants"),
    sip: text("sip"),
    emergency: text("emergency"),
    other: text("other"),
  };
}

/** What's typed so far; anything unreadable counts as 0 until it's fixed. */
function readForm(form: FormInput): PlanTargets {
  const read = (id: PlanId) => parseTarget(form[id], form.unit) ?? 0;
  return {
    unit: form.unit,
    needs: read("needs"),
    wants: read("wants"),
    sip: read("sip"),
    emergency: read("emergency"),
    other: read("other"),
  };
}

const UNITS = [
  { value: "percent", label: "In %" },
  { value: "rupees", label: "In ₹" },
] as const;

/** Set all five targets together, so it's always clear whether they fit the income. */
export function TargetsForm({
  base,
  saved,
  submitLabel,
  onSubmit,
  actions,
  reveal = false,
}: {
  base: Paise;
  saved: PlanTargets | null;
  submitLabel: string;
  /** null = go back to the suggested plan; undefined = nothing was changed. */
  onSubmit: (targets: PlanTargets | null | undefined) => Promise<void> | void;
  actions: ReactNode;
  /** Show amounts even while they are hidden: they just typed this income. */
  reveal?: boolean;
}) {
  const suggested = suggestedTargets(base);
  const form = useForm<FormInput, unknown, z.output<typeof planFormSchema>>({
    resolver: zodResolver(planFormSchema),
    defaultValues: toForm(saved ?? suggested),
  });
  const { errors, isSubmitting } = form.formState;
  const values = useWatch({ control: form.control }) as FormInput;
  const targets = readForm(values);
  const left = unplanned(targets, base);
  const same = (a: PlanTargets, b: PlanTargets) =>
    a.unit === b.unit && PLAN_IDS.every((id) => a[id] === b[id]);
  const isSuggested = same(targets, suggested);
  const amounts = (n: Paise) => (
    <>
      <Amount value={Math.abs(n)} reveal={reveal} /> ({Math.round((Math.abs(n) / base) * 1000) / 10}
      %)
    </>
  );

  const changeUnit = (unit: PlanTargets["unit"]) => {
    // Read before the form switches over, or "20" percent would be taken for 20 rupees.
    const current = readForm({ ...form.getValues(), unit: targets.unit });
    form.reset(toForm(convertTargets(current, unit, base)), { keepDefaultValues: true });
  };
  /** One tap to make room: less for wants, which is the easiest to change. */
  const wantsToSpare = left < 0 && targetAmount(targets, "wants", base) >= -left;
  const takeFromWants = () => {
    const wants =
      targets.unit === "rupees"
        ? targets.wants + left
        : 100 - (targets.needs + targets.sip + targets.emergency + targets.other);
    form.setValue("wants", toText(Math.max(0, Math.round(wants * 10) / 10), targets.unit), {
      shouldValidate: true,
    });
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={form.handleSubmit(async (next) => {
        if (unplanned(next, base) < 0) return;
        const before = saved ?? suggested;
        await onSubmit(same(next, before) ? undefined : same(next, suggested) ? null : next);
      })}
    >
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Set targets in">
        {UNITS.map((u) => (
          <ChoiceChip
            key={u.value}
            name="unit"
            value={u.value}
            checked={values.unit === u.value}
            onChange={() => changeUnit(u.value)}
          >
            {u.label}
          </ChoiceChip>
        ))}
      </div>

      <ul className="divide-y rounded-2xl border bg-card">
        {PLAN_IDS.map((id) => {
          const amount = targetAmount(targets, id, base);
          const error = errors[id];
          return (
            <li key={id} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <label htmlFor={`target-${id}`} className="min-w-0 flex-1">
                  <span className="block font-semibold">{PLAN_LABELS[id]}</span>
                  <span className="block text-[13px] leading-snug text-muted-foreground">
                    {PLAN_HINTS[id]}
                  </span>
                </label>
                <div className={cn("shrink-0", targets.unit === "rupees" ? "w-34" : "w-28")}>
                  <div className="relative">
                    {targets.unit === "rupees" ? (
                      <span
                        aria-hidden
                        className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                      >
                        ₹
                      </span>
                    ) : null}
                    <PrivateInput
                      isPrivate={targets.unit === "rupees" && !reveal}
                      starsClassName="right-3"
                      placeholder="0"
                      id={`target-${id}`}
                      inputMode="decimal"
                      autoComplete="off"
                      className={cn(
                        "num text-right font-semibold",
                        targets.unit === "percent" ? "pr-8" : "pl-7",
                      )}
                      aria-invalid={!!error}
                      aria-describedby={`target-${id}-hint`}
                      onFocus={(event) => event.target.select()}
                      {...form.register(id)}
                    />
                    {targets.unit === "percent" ? (
                      <span
                        aria-hidden
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
                      >
                        %
                      </span>
                    ) : null}
                  </div>
                  <p
                    id={`target-${id}-hint`}
                    className="num mt-1 text-right text-[13px] text-muted-foreground"
                  >
                    {targets.unit === "percent" ? (
                      <Amount value={amount} reveal={reveal} />
                    ) : (
                      `${Math.round((amount / base) * 1000) / 10}%`
                    )}
                  </p>
                </div>
              </div>
              <FieldError errors={[error]} />
            </li>
          );
        })}
      </ul>

      <div
        role="status"
        className={cn(
          "num rounded-xl px-4 py-3 text-[15px]",
          left < 0 ? "bg-danger-soft" : "bg-muted",
        )}
      >
        {left < 0 ? (
          <>
            <p className="font-semibold text-danger">
              That&apos;s {amounts(left)} more than your income
            </p>
            <p className="mt-0.5">Lower one of the targets to make it fit.</p>
            {wantsToSpare ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-2.5"
                onClick={takeFromWants}
              >
                Take it from Wants
              </Button>
            ) : null}
          </>
        ) : left > 0 ? (
          <p>{amounts(left)} of your income has no plan yet.</p>
        ) : (
          <p>
            All of your <Amount value={base} reveal={reveal} /> has a plan.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Button type="submit" size="lg" disabled={left < 0 || isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {submitLabel}
        </Button>
        {isSuggested ? null : (
          <Button
            type="button"
            variant="ghost"
            onClick={() => form.reset(toForm(suggested), { keepDefaultValues: true })}
          >
            Use the suggested plan
          </Button>
        )}
        {actions}
      </div>
    </form>
  );
}
