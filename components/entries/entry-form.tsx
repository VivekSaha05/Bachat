"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { CategoryIcon } from "@/components/categories/category-icon";
import { CategoryPicker } from "@/components/entries/category-picker";
import { ChoiceChip } from "@/components/entries/choice-chip";
import { DateField } from "@/components/entries/date-field";
import { AmountInput } from "@/components/forms/amount-input";
import type { QuickAddPrefill } from "@/components/quick-add/types";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/hooks/use-auth";
import { useAmounts } from "@/hooks/use-amounts";
import { useCategories } from "@/hooks/use-categories";
import { useEntryActions, type EntryInput } from "@/hooks/use-entry-actions";
import { useGoals } from "@/hooks/use-goals";
import { hasTouchKeyboard } from "@/hooks/use-keyboard-fit";
import { useExpenses } from "@/hooks/use-month-entries";
import {
  addMonthsToKey,
  formatMonthName,
  monthKeyOf,
  todayISO,
  type ISODate,
  type MonthKey,
} from "@/lib/dates";
import {
  CREDIT_CARD_BILL_CATEGORY_ID,
  INCOME_SOURCE_META,
  INCOME_SOURCES,
  SAVINGS_CATEGORY_ID,
  type PaymentMethod,
} from "@/lib/defaults";
import { countCategoryUse, type Entry } from "@/lib/entries";
import { goalProgress } from "@/lib/goals";
import { readLastPaymentMethod, saveLastPaymentMethod } from "@/lib/last-payment-method";
import { paiseToInput, parseAmountToPaise } from "@/lib/money";
import { incomeMonth, recentPayday, salaryMonths } from "@/lib/payday";
import { entryFormSchema } from "@/lib/schemas";

/** Direct focus: form.setFocus does nothing right after a reset, until fields re-register. */
const focusAmount = () => document.getElementById("entry-amount")?.focus();

const KINDS = [
  { value: "expense", label: "Spent" },
  { value: "saving", label: "Saved" },
  { value: "income", label: "Received" },
] as const;

type FormInput = z.input<typeof entryFormSchema>;
type FormOutput = z.output<typeof entryFormSchema>;

function initialValues(
  entry: Entry | null,
  prefill: QuickAddPrefill,
  paymentMethod: string,
  today: ISODate,
): FormInput {
  const blank: FormInput = {
    kind: prefill.kind ?? "expense",
    amount: paiseToInput(prefill.amount),
    categoryId: prefill.categoryId ?? (prefill.kind === "saving" ? SAVINGS_CATEGORY_ID : ""),
    paymentMethod,
    source: "salary",
    goalId: prefill.goalId ?? "",
    date: prefill.date ?? today,
    note: prefill.note ?? "",
  };
  if (!entry) return blank;
  const shared = {
    ...blank,
    kind: entry.kind,
    amount: paiseToInput(entry.amount),
    date: entry.date,
    note: entry.note,
  };
  return entry.kind === "income"
    ? { ...shared, source: entry.source }
    : {
        ...shared,
        categoryId: entry.categoryId,
        paymentMethod: entry.paymentMethod,
        goalId: entry.goalId ?? "",
      };
}

function toEntryInput(v: FormOutput, month: MonthKey, isSaving: boolean): EntryInput {
  const shared = { date: v.date, amount: v.amount, note: v.note };
  return v.kind === "income"
    ? { ...shared, kind: "income", source: v.source, month }
    : {
        ...shared,
        kind: "expense",
        categoryId: v.categoryId ?? "",
        paymentMethod: v.paymentMethod,
        // Money that isn't put away can't fill a goal.
        goalId: (isSaving && v.goalId) || null,
      };
}

/** The one form for adding and editing expenses and income. Lives inside the Quick Add drawer. */
export function EntryForm({
  entry,
  prefill,
  onClose,
  onDelete,
}: {
  /** The entry being edited, or null when adding. */
  entry: Entry | null;
  prefill: QuickAddPrefill;
  onClose: () => void;
  onDelete: (entry: Entry) => void;
}) {
  const { uid, profile } = useSession();
  const actions = useEntryActions();
  const { hidden } = useAmounts();
  const [onTouch] = useState(hasTouchKeyboard);
  const today = todayISO();
  const thisMonth = monthKeyOf(today);

  const { categories, loading: categoriesLoading } = useCategories();
  const recent = useExpenses(thisMonth);
  const older = useExpenses(addMonthsToKey(thisMonth, -1));
  const useCounts = useMemo(
    () => countCategoryUse([...recent.items, ...older.items]),
    [recent.items, older.items],
  );
  const pickerLoading = categoriesLoading || recent.loading || older.loading;
  const currentCategoryId = entry?.kind === "expense" ? entry.categoryId : prefill.categoryId;
  // Archived categories stay out of the way unless this entry already uses one.
  const available = categories.filter((c) => !c.archived || c.id === currentCategoryId);
  const savingsCategories = available.filter((c) => c.type === "savings");

  const paymentMethods: PaymentMethod[] = [...profile.paymentMethods];
  if (entry?.kind === "expense" && !paymentMethods.some((m) => m.id === entry.paymentMethod)) {
    paymentMethods.push({ id: entry.paymentMethod, name: entry.paymentMethod });
  }

  const [startValues] = useState(() => {
    const last = readLastPaymentMethod(uid);
    const method = profile.paymentMethods.find((m) => m.id === last) ?? profile.paymentMethods[0];
    return initialValues(entry, prefill, method?.id ?? "", today);
  });
  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(entryFormSchema),
    defaultValues: startValues,
  });
  const { errors, dirtyFields } = form.formState;
  const [kind, date, amount, source, categoryId] = useWatch({
    control: form.control,
    name: ["kind", "date", "amount", "source", "categoryId"],
  });
  const isSavingIn = (id: string | null) => savingsCategories.some((c) => c.id === id);
  const { goals, deposits } = useGoals();
  /** Goals that still need money, and the one this entry is already for. */
  const openGoals = goals.filter(
    (goal) =>
      goal.id === startValues.goalId ||
      goalProgress(goal, deposits.get(goal.id) ?? [], today).state !== "done",
  );
  const typed = parseAmountToPaise(amount);
  const { payday } = profile.settings;
  /** Set when someone says which month a salary is for; otherwise it follows their payday. */
  const [chosenMonth, setChosenMonth] = useState<MonthKey | null>(
    entry?.kind === "income" ? entry.month : (prefill.month ?? null),
  );
  const monthChoices = kind === "income" && source === "salary" ? salaryMonths(date) : [];
  const countsIn = incomeMonth(date, source, payday, chosenMonth);
  // "Saved" has its own button, so savings stay out of the spending list (except when editing).
  const choices =
    kind === "saving"
      ? savingsCategories
      : available.filter((c) => entry || c.type !== "savings" || c.id === prefill.categoryId);

  /** Keep the category in step with what's being added. */
  const onKindChange = (next: string) => {
    form.setValue("categoryId", next === "saving" ? (savingsCategories[0]?.id ?? "") : "");
    form.clearErrors("categoryId");
  };

  /** A card-bill payment waiting for "Add anyway". */
  const [pending, setPending] = useState<{ values: FormOutput; another: boolean } | null>(null);

  const commit = (values: FormOutput, another: boolean) => {
    const input = toEntryInput(
      values,
      incomeMonth(values.date, values.source, payday, chosenMonth),
      isSavingIn(values.categoryId),
    );
    if (input.kind === "expense") saveLastPaymentMethod(uid, input.paymentMethod);
    if (entry) {
      actions.update(entry, input);
      onClose();
      return;
    }
    const title =
      input.kind === "income"
        ? INCOME_SOURCE_META[input.source].label
        : (goals.find((g) => g.id === input.goalId)?.name ??
          categories.find((c) => c.id === input.categoryId)?.name ??
          "Expense");
    // While the drawer stays open, keep the toast clear of its buttons.
    actions.add(input, title, another ? "top-center" : undefined);
    if (!another) {
      onClose();
      return;
    }
    form.reset({
      ...form.getValues(),
      amount: "",
      categoryId: values.kind === "saving" ? values.categoryId : "",
      note: "",
    });
    focusAmount();
  };

  // Already a card bill before this edit: no need to ask again.
  const wasCardBill =
    entry?.kind === "expense" && entry.categoryId === CREDIT_CARD_BILL_CATEGORY_ID;

  const submit = (another: boolean) =>
    form.handleSubmit((values) => {
      const newCardBill =
        values.kind === "expense" &&
        values.categoryId === CREDIT_CARD_BILL_CATEGORY_ID &&
        !wasCardBill;
      if (newCardBill && profile.settings.creditCardMode === "perPurchase") {
        setPending({ values, another });
      } else {
        commit(values, another);
      }
    });

  return (
    <>
      <form onSubmit={submit(false)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div
          data-drawer-fields
          // On phones, text starts where the "Spent" button does: beside the rounded corners of the
          // boxes, text on their very edge looks like it sticks out.
          className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-4 pt-1 pb-6 sm:px-6 pointer-coarse:px-4 pointer-coarse:[&_:is(legend,p,[data-slot=field-label],[data-slot=field-error])]:pl-1"
        >
          {entry ? null : (
            <div
              className="grid grid-cols-3 rounded-xl bg-foreground/[0.05] p-1"
              role="group"
              aria-label="What are you adding?"
            >
              {KINDS.map(({ value, label }) => (
                <ChoiceChip
                  key={value}
                  value={value}
                  className="border-transparent bg-transparent text-muted-foreground peer-checked:border-border peer-checked:bg-card peer-checked:text-foreground peer-checked:shadow-card peer-checked:peer-hover:bg-card dark:peer-checked:border-transparent dark:peer-checked:bg-foreground/15 dark:peer-checked:peer-hover:bg-foreground/15"
                  {...form.register("kind", { onChange: (e) => onKindChange(e.target.value) })}
                >
                  {label}
                </ChoiceChip>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <FieldLabel htmlFor="entry-amount" className="sr-only">
              Amount in rupees
            </FieldLabel>
            <AmountInput
              id="entry-amount"
              variant="hero"
              placeholder="0"
              // On a phone the keyboard would cover half the form before they have seen it.
              autoFocus={!entry && !onTouch}
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount ? "entry-amount-error" : undefined}
              {...form.register("amount")}
            />
            <FieldError id="entry-amount-error" errors={[errors.amount]} />
          </div>

          <Section
            title={
              kind === "income"
                ? "When did you get it?"
                : kind === "saving"
                  ? "When did you save it?"
                  : "When did you pay?"
            }
          >
            <DateField
              value={date}
              today={today}
              payday={kind === "income" ? recentPayday(today, payday) : undefined}
              weekStartsOn={profile.settings.weekStartsOn}
              onChange={(next) => {
                form.setValue("date", next, { shouldValidate: true });
                // A new entry follows their payday again; an existing one keeps its month if it can.
                if (!entry) setChosenMonth(null);
              }}
            />
            <FieldError errors={[errors.date]} />
          </Section>

          {monthChoices.length > 1 ? (
            <Section title="Which month is it for?">
              <div className="grid grid-cols-2 gap-2">
                {monthChoices.map((option) => (
                  <ChoiceChip
                    key={option}
                    name="salary-month"
                    value={option}
                    checked={countsIn === option}
                    onChange={() => setChosenMonth(option)}
                  >
                    {formatMonthName(option, "long")}
                  </ChoiceChip>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                Pick the month you&apos;ll spend it in.
              </p>
            </Section>
          ) : null}

          {kind === "income" ? (
            <Section title="Where is it from?">
              <div className="grid grid-cols-3 gap-2">
                {INCOME_SOURCES.map((source) => (
                  <ChoiceChip
                    key={source}
                    value={source}
                    className="flex-col gap-1.5 px-2 py-2.5 text-xs"
                    {...form.register("source")}
                  >
                    <CategoryIcon icon={INCOME_SOURCE_META[source].icon} size="sm" />
                    {INCOME_SOURCE_META[source].label}
                  </ChoiceChip>
                ))}
              </div>
            </Section>
          ) : (
            <>
              {kind === "saving" && savingsCategories.length === 1 ? (
                <p className="text-sm text-muted-foreground">
                  SIP, FD, gold, emergency fund: anything you put away. It isn&apos;t counted as
                  spending.
                </p>
              ) : (
                <Section title={kind === "saving" ? "Where did you save it?" : "What was it for?"}>
                  <FieldError id="entry-category-error" errors={[errors.categoryId]} />
                  {pickerLoading ? (
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-5" aria-hidden>
                      {Array.from({ length: 12 }, (_, i) => (
                        <Skeleton key={i} className="h-20 rounded-xl" />
                      ))}
                    </div>
                  ) : (
                    <CategoryPicker
                      key={kind}
                      categories={choices}
                      useCounts={useCounts}
                      selectedId={entry || prefill.categoryId ? startValues.categoryId : null}
                      field={form.register("categoryId")}
                      invalid={!!errors.categoryId}
                    />
                  )}
                </Section>
              )}
              {openGoals.length > 0 && (kind === "saving" || isSavingIn(categoryId)) ? (
                <Section title="Is it for a goal?">
                  <div className="flex flex-wrap gap-2">
                    <ChoiceChip value="" {...form.register("goalId")}>
                      No goal
                    </ChoiceChip>
                    {openGoals.map((goal) => (
                      <ChoiceChip
                        key={goal.id}
                        value={goal.id}
                        {...form.register("goalId", {
                          // It goes where that goal is kept, unless they change it after.
                          onChange: () => {
                            if (isSavingIn(goal.categoryId)) {
                              form.setValue("categoryId", goal.categoryId);
                            }
                          },
                        })}
                      >
                        {goal.name}
                      </ChoiceChip>
                    ))}
                  </div>
                </Section>
              ) : null}
              <Section title="Paid with">
                <div className="flex flex-wrap gap-2">
                  {paymentMethods.map((method) => (
                    <ChoiceChip
                      key={method.id}
                      value={method.id}
                      {...form.register("paymentMethod")}
                    >
                      {method.name}
                    </ChoiceChip>
                  ))}
                </div>
                <FieldError errors={[errors.paymentMethod]} />
              </Section>
            </>
          )}

          <div className="flex flex-col gap-2">
            <FieldLabel htmlFor="entry-note">
              Note <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Input
              id="entry-note"
              autoComplete="off"
              maxLength={200}
              placeholder={kind === "income" ? "e.g. December salary" : "e.g. Lunch with Priya"}
              aria-invalid={!!errors.note}
              aria-describedby={errors.note ? "entry-note-error" : undefined}
              {...form.register("note")}
            />
            <FieldError id="entry-note-error" errors={[errors.note]} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t bg-background px-4 pt-3 pb-[calc(0.75rem+max(0px,env(safe-area-inset-bottom)-var(--kb-covered,0px)))] sm:px-6 pointer-coarse:px-4">
          {entry ? (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="text-danger hover:text-danger"
              onClick={() => onDelete(entry)}
            >
              <Trash2 aria-hidden /> Delete
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="px-2"
              onClick={submit(true)}
            >
              Save & add another
            </Button>
          )}
          <Button type="submit" size="lg" className="num min-w-0">
            {entry ? (
              "Save changes"
            ) : typed && (!hidden || dirtyFields.amount) ? (
              <span>
                Save <Amount value={typed} exact reveal />
              </span>
            ) : (
              "Save"
            )}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        title="This may count twice"
        cancelLabel="Go back"
        confirmLabel="Add anyway"
        destructive={false}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          focusAmount();
        }}
        onConfirm={() => {
          if (pending) commit(pending.values, pending.another);
        }}
      >
        You already log card purchases — this will count twice. Add anyway?
      </ConfirmDialog>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className="mb-2 text-sm font-medium">{title}</legend>
      <div className="flex flex-col gap-2">{children}</div>
    </fieldset>
  );
}
