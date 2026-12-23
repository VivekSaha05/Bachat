"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { AmountInput } from "@/components/forms/amount-input";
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
import { nextBillCycle } from "@/lib/bills";
import { formatDayMonth, todayISO } from "@/lib/dates";
import { addBill, updateBill } from "@/lib/firestore/bills";
import { paiseToInput } from "@/lib/money";
import { reportWrite } from "@/lib/report-write";
import { billFormSchema } from "@/lib/schemas";
import type { Category, RecurringBill } from "@/types";

export function BillForm({
  bill,
  categories,
  onClose,
}: {
  /** null when adding. */
  bill: RecurringBill | null;
  categories: readonly Category[];
  onClose: () => void;
}) {
  const { uid } = useSession();
  const choices = categories.filter((c) => !c.archived || c.id === bill?.categoryId);
  const form = useForm<z.input<typeof billFormSchema>, unknown, z.output<typeof billFormSchema>>({
    resolver: zodResolver(billFormSchema),
    defaultValues: {
      name: bill?.name ?? "",
      categoryId: bill?.categoryId ?? "",
      expectedAmount: paiseToInput(bill?.expectedAmount),
      billDay: bill?.billDay ? String(bill.billDay) : "",
      dueDay: bill ? String(bill.dueDay) : "",
    },
  });
  const { errors, dirtyFields } = form.formState;
  const [billDay, dueDay] = useWatch({ control: form.control, name: ["billDay", "dueDay"] });
  const example = describeDays(billDay, dueDay);

  /** Until they type a name (and budget-sized amount) themselves, follow the category. */
  const followCategory = (id: string) => {
    const category = choices.find((c) => c.id === id);
    if (!category || bill) return;
    if (!dirtyFields.name) form.setValue("name", category.name);
    if (!dirtyFields.expectedAmount && category.monthlyBudget !== null) {
      form.setValue("expectedAmount", paiseToInput(category.monthlyBudget));
    }
  };

  const onSubmit = form.handleSubmit((values) => {
    if (bill) {
      reportWrite(
        updateBill(uid, bill.id, { ...values, active: bill.active }),
        "Couldn't save that bill",
      );
      toast.success("Bill saved");
    } else {
      reportWrite(addBill(uid, { ...values, active: true }), "Couldn't add that bill");
      toast.success(`${values.name} added to your bills`);
    }
    onClose();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <FormDrawerBody>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="bill-category">Category</FieldLabel>
          <Controller
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(id) => {
                  field.onChange(id);
                  if (errors.categoryId) void form.trigger("categoryId");
                  followCategory(id);
                }}
              >
                <SelectTrigger
                  ref={field.ref}
                  id="bill-category"
                  className="w-full data-[size=default]:h-11"
                  aria-invalid={!!errors.categoryId}
                  aria-describedby="bill-category-hint"
                >
                  <SelectValue placeholder="Pick a category" />
                </SelectTrigger>
                <SelectContent position="popper" className="max-h-72">
                  {choices.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="min-h-10">
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldDescription id="bill-category-hint">
            An expense in this category marks the bill as paid.
          </FieldDescription>
          <FieldError errors={[errors.categoryId]} />
        </div>

        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="bill-name">Name</FieldLabel>
          <Input
            id="bill-name"
            autoComplete="off"
            maxLength={60}
            placeholder="e.g. Home WiFi"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "bill-name-error" : undefined}
            {...form.register("name")}
          />
          <FieldError id="bill-name-error" errors={[errors.name]} />
        </div>

        <div className="flex min-w-0 flex-col gap-2">
          <FieldLabel htmlFor="bill-amount">Usual amount</FieldLabel>
          <AmountInput
            id="bill-amount"
            placeholder="0"
            aria-invalid={!!errors.expectedAmount}
            aria-describedby={errors.expectedAmount ? "bill-amount-error" : undefined}
            {...form.register("expectedAmount")}
          />
          <FieldError id="bill-amount-error" errors={[errors.expectedAmount]} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex min-w-0 flex-col gap-2">
            <FieldLabel htmlFor="bill-comes" className="gap-1 whitespace-nowrap">
              Bill comes on <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Input
              id="bill-comes"
              inputMode="numeric"
              autoComplete="off"
              maxLength={2}
              placeholder="e.g. 15"
              className="num"
              aria-invalid={!!errors.billDay}
              aria-describedby={errors.billDay ? "bill-comes-error" : "bill-day-hint"}
              {...form.register("billDay")}
            />
            <FieldError id="bill-comes-error" errors={[errors.billDay]} />
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <FieldLabel htmlFor="bill-day">Due on</FieldLabel>
            <Input
              id="bill-day"
              inputMode="numeric"
              autoComplete="off"
              maxLength={2}
              placeholder="e.g. 5"
              className="num"
              aria-invalid={!!errors.dueDay}
              aria-describedby={errors.dueDay ? "bill-day-error" : "bill-day-hint"}
              {...form.register("dueDay")}
            />
            <FieldError id="bill-day-error" errors={[errors.dueDay]} />
          </div>
        </div>
        <FieldDescription id="bill-day-hint" className="num -mt-3" aria-live="polite">
          {example ??
            "For a credit card, add the day the bill comes. If it's due before that day, we'll use the next month."}
        </FieldDescription>
      </FormDrawerBody>
      <FormDrawerFooter>
        <Button type="button" variant="outline" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="lg">
          {bill ? "Save changes" : "Add bill"}
        </Button>
      </FormDrawerFooter>
    </form>
  );
}

/** The two days as real dates, so it's clear which month the due date falls in. */
function describeDays(billDay: string, dueDay: string): string | null {
  const days = billFormSchema.pick({ billDay: true, dueDay: true }).safeParse({ billDay, dueDay });
  if (!days.success) return null;
  const { billDate, dueDate } = nextBillCycle(days.data, todayISO());
  if (billDate === null) return `Next due on ${formatDayMonth(dueDate)}, then every month.`;
  const when = billDate.slice(0, 7) === dueDate.slice(0, 7) ? "the same month" : "the next month";
  return `Due ${when}: the bill of ${formatDayMonth(billDate)} is due on ${formatDayMonth(dueDate)}.`;
}
