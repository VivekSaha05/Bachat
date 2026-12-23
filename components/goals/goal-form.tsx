"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { ChoiceChip } from "@/components/entries/choice-chip";
import { AmountInput } from "@/components/forms/amount-input";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { FormDrawerBody, FormDrawerFooter } from "@/components/ui/form-drawer";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSession } from "@/hooks/use-auth";
import {
  addMonthsToKey,
  formatMonthLabel,
  formatMonthName,
  monthKeyOf,
  monthsInRange,
  todayISO,
} from "@/lib/dates";
import { OTHER_SAVINGS_CATEGORY_ID } from "@/lib/defaults";
import { addGoal, updateGoal } from "@/lib/firestore/goals";
import { perMonth } from "@/lib/goals";
import { paiseToInput, parseAmountToPaise } from "@/lib/money";
import { reportWrite } from "@/lib/report-write";
import { goalFormSchema } from "@/lib/schemas";
import type { Category, Goal } from "@/types";

const LENGTHS = [
  { months: 3, label: "3 months" },
  { months: 6, label: "6 months" },
  { months: 9, label: "9 months" },
  { months: 12, label: "1 year" },
];
/** How far ahead a goal can end. */
const MAX_MONTHS = 60;

export function GoalForm({
  goal,
  categories,
  onClose,
}: {
  /** null when adding. */
  goal: Goal | null;
  /** The savings categories. */
  categories: readonly Category[];
  onClose: () => void;
}) {
  const { uid } = useSession();
  const thisMonth = monthKeyOf(todayISO());
  const choices = categories.filter((c) => !c.archived || c.id === goal?.categoryId);
  const usual = choices.find((c) => c.id === OTHER_SAVINGS_CATEGORY_ID) ?? choices[0];
  const form = useForm<z.input<typeof goalFormSchema>, unknown, z.output<typeof goalFormSchema>>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: {
      name: goal?.name ?? "",
      targetAmount: paiseToInput(goal?.targetAmount),
      startingAmount: goal?.startingAmount ? paiseToInput(goal.startingAmount) : "",
      startMonth: goal?.startMonth ?? thisMonth,
      endMonth: goal?.endMonth ?? addMonthsToKey(thisMonth, 2),
      categoryId: goal?.categoryId ?? usual?.id ?? "",
    },
  });
  const { errors, dirtyFields } = form.formState;
  const [target, starting, startMonth, endMonth] = useWatch({
    control: form.control,
    name: ["targetAmount", "startingAmount", "startMonth", "endMonth"],
  });
  const count = monthsInRange(startMonth, endMonth).length;
  const toSave = (parseAmountToPaise(target) ?? 0) - (parseAmountToPaise(starting) ?? 0);
  // An old goal can be given more time, so the list always reaches past today.
  const lastChoice = startMonth > thisMonth ? startMonth : thisMonth;
  const endChoices = monthsInRange(startMonth, addMonthsToKey(lastChoice, MAX_MONTHS - 1));

  const setLength = (months: number) =>
    form.setValue("endMonth", addMonthsToKey(startMonth, months - 1), { shouldValidate: true });

  const onSubmit = form.handleSubmit((values) => {
    if (goal) {
      reportWrite(updateGoal(uid, goal.id, values), "Couldn't save that goal");
      toast.success("Goal saved");
    } else {
      reportWrite(addGoal(uid, values), "Couldn't add that goal");
      toast.success(`${values.name} is ready. Put in your first amount`);
    }
    onClose();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <FormDrawerBody>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="goal-name">What are you saving for?</FieldLabel>
          <Input
            id="goal-name"
            autoComplete="off"
            maxLength={60}
            placeholder="e.g. Goa trip"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "goal-name-error" : undefined}
            {...form.register("name")}
          />
          <FieldError id="goal-name-error" errors={[errors.name]} />
        </div>

        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="goal-target">How much do you need?</FieldLabel>
          <AmountInput
            id="goal-target"
            placeholder="e.g. 50,000"
            aria-invalid={!!errors.targetAmount}
            aria-describedby={errors.targetAmount ? "goal-target-error" : undefined}
            {...form.register("targetAmount")}
          />
          <FieldError id="goal-target-error" errors={[errors.targetAmount]} />
        </div>

        {goal ? null : (
          <fieldset className="flex min-w-0 flex-col">
            <legend className="mb-2 text-sm font-medium">When do you start?</legend>
            <div className="grid grid-cols-2 gap-2">
              {[thisMonth, addMonthsToKey(thisMonth, 1)].map((month) => (
                <ChoiceChip
                  key={month}
                  name="goal-start"
                  value={month}
                  checked={startMonth === month}
                  onChange={() => {
                    form.setValue("startMonth", month);
                    form.setValue("endMonth", addMonthsToKey(month, count - 1));
                  }}
                >
                  {formatMonthName(month, "long")}
                </ChoiceChip>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="flex min-w-0 flex-col">
          <legend className="mb-2 text-sm font-medium">How long do you want to take?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LENGTHS.map(({ months, label }) => (
              <ChoiceChip
                key={months}
                name="goal-length"
                value={months}
                checked={count === months}
                onChange={() => setLength(months)}
              >
                {label}
              </ChoiceChip>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <FieldLabel htmlFor="goal-end" className="shrink-0 font-normal text-muted-foreground">
              or by the end of
            </FieldLabel>
            <Controller
              control={form.control}
              name="endMonth"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    ref={field.ref}
                    id="goal-end"
                    className="num min-w-0 flex-1 data-[size=default]:h-11"
                    aria-invalid={!!errors.endMonth}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" className="max-h-72">
                    {endChoices.map((month) => (
                      <SelectItem key={month} value={month} className="num min-h-10">
                        {formatMonthLabel(month)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <FieldError errors={[errors.endMonth]} />
        </fieldset>

        <p role="status" className="num rounded-xl bg-muted px-4 py-3 text-[15px]">
          {toSave > 0 ? (
            <>
              <span className="font-semibold">
                <Amount value={perMonth(toSave, count)} reveal={!!dirtyFields.targetAmount} /> a
                month
              </span>{" "}
              {count === 1 ? "for 1 month" : `for ${count} months`}, until the end of{" "}
              {formatMonthLabel(endMonth)}.
            </>
          ) : (
            "Add the amount to see how much to put in each month."
          )}
        </p>

        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="goal-starting">
            Already saved <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <AmountInput
            id="goal-starting"
            placeholder="0"
            aria-invalid={!!errors.startingAmount}
            aria-describedby={errors.startingAmount ? "goal-starting-error" : "goal-starting-hint"}
            {...form.register("startingAmount")}
          />
          {errors.startingAmount ? (
            <FieldError id="goal-starting-error" errors={[errors.startingAmount]} />
          ) : (
            <FieldDescription id="goal-starting-hint">
              Money you have for this before today. It isn&apos;t added to this month.
            </FieldDescription>
          )}
        </div>

        {choices.length > 1 ? (
          <fieldset className="flex min-w-0 flex-col">
            <legend className="mb-2 text-sm font-medium">Where will you keep it?</legend>
            <div className="flex flex-wrap gap-2">
              {choices.map((c) => (
                <ChoiceChip key={c.id} value={c.id} {...form.register("categoryId")}>
                  {c.name}
                </ChoiceChip>
              ))}
            </div>
            <FieldError errors={[errors.categoryId]} />
          </fieldset>
        ) : null}
      </FormDrawerBody>
      <FormDrawerFooter>
        <Button type="button" variant="outline" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="lg">
          {goal ? "Save changes" : "Add goal"}
        </Button>
      </FormDrawerFooter>
    </form>
  );
}
