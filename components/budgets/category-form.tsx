"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { CategoryIcon } from "@/components/categories/category-icon";
import { ChoiceChip } from "@/components/entries/choice-chip";
import { AmountInput } from "@/components/forms/amount-input";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { FormDrawerBody, FormDrawerFooter } from "@/components/ui/form-drawer";
import { Input } from "@/components/ui/input";
import { useSession } from "@/hooks/use-auth";
import { useTouchKeyboard } from "@/hooks/use-keyboard-fit";
import { CATEGORY_TYPE_META, CATEGORY_TYPES } from "@/lib/category-types";
import {
  CREDIT_CARD_BILL_CATEGORY_ID,
  EMERGENCY_FUND_CATEGORY_ID,
  OTHER_SAVINGS_CATEGORY_ID,
  SAVINGS_CATEGORY_ID,
} from "@/lib/defaults";
import { addCategory, updateCategory } from "@/lib/firestore/categories";
import { CATEGORY_ICON_NAMES } from "@/lib/icons";
import { paiseToInput } from "@/lib/money";
import { reportWrite } from "@/lib/report-write";
import { categoryFormSchema } from "@/lib/schemas";
import type { Category } from "@/types";

/** The app relies on these: the double-count warning and the savings targets in the plan. */
export const FIXED_CATEGORY_IDS: readonly string[] = [
  CREDIT_CARD_BILL_CATEGORY_ID,
  SAVINGS_CATEGORY_ID,
  EMERGENCY_FUND_CATEGORY_ID,
  OTHER_SAVINGS_CATEGORY_ID,
];

export function CategoryForm({
  category,
  categories,
  onClose,
}: {
  /** null when adding. */
  category: Category | null;
  categories: readonly Category[];
  onClose: () => void;
}) {
  const { uid } = useSession();
  const onTouch = useTouchKeyboard();
  const form = useForm<
    z.input<typeof categoryFormSchema>,
    unknown,
    z.output<typeof categoryFormSchema>
  >({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: category?.name ?? "",
      type: category?.type ?? "lifestyle",
      icon: category?.icon ?? "package",
      monthlyBudget: paiseToInput(category?.monthlyBudget),
    },
  });
  const { errors } = form.formState;
  const type = useWatch({ control: form.control, name: "type" });
  const fixedType = category !== null && FIXED_CATEGORY_IDS.includes(category.id);

  const onSubmit = form.handleSubmit((values) => {
    const taken = categories.find(
      (c) => c.id !== category?.id && c.name.toLowerCase() === values.name.toLowerCase(),
    );
    if (taken) {
      form.setError(
        "name",
        {
          message: taken.archived
            ? "You have an archived category with this name. Restore it instead."
            : "You already have a category with this name",
        },
        { shouldFocus: true },
      );
      return;
    }
    if (category) {
      reportWrite(updateCategory(uid, category.id, values), "Couldn't save that category");
      toast.success("Category saved");
    } else {
      const last = Math.max(-1, ...categories.map((c) => c.order));
      reportWrite(addCategory(uid, values, last + 1), "Couldn't add that category");
      toast.success(`${values.name} added`);
    }
    onClose();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <FormDrawerBody>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="category-name">Name</FieldLabel>
          <Input
            id="category-name"
            autoComplete="off"
            maxLength={60}
            placeholder="e.g. Pet care"
            autoFocus={!category && !onTouch}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "category-name-error" : undefined}
            {...form.register("name")}
          />
          <FieldError id="category-name-error" errors={[errors.name]} />
        </div>

        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-medium">Type</legend>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORY_TYPES.map((t) => (
              <ChoiceChip
                key={t}
                value={t}
                className={fixedType && t !== category.type ? "opacity-50" : undefined}
                {...form.register("type")}
                disabled={fixedType && t !== category.type}
              >
                {CATEGORY_TYPE_META[t].label}
              </ChoiceChip>
            ))}
          </div>
          <FieldDescription className="mt-2">
            {fixedType
              ? "Bachat relies on this category, so its type can't change."
              : category && type !== category.type
                ? "Past months will be counted under the new type too."
                : CATEGORY_TYPE_META[type].description}
          </FieldDescription>
        </fieldset>

        <div className={type === "savings" ? "hidden" : "flex flex-col gap-2"}>
          <FieldLabel htmlFor="category-budget">
            Usual monthly limit{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <AmountInput
            id="category-budget"
            placeholder="No limit"
            aria-invalid={!!errors.monthlyBudget}
            aria-describedby="category-budget-hint"
            {...form.register("monthlyBudget")}
          />
          <FieldDescription id="category-budget-hint">
            Used in every month where you haven&apos;t set a different one.
          </FieldDescription>
          <FieldError errors={[errors.monthlyBudget]} />
        </div>

        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-medium">Icon</legend>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
            {CATEGORY_ICON_NAMES.map((name) => (
              <ChoiceChip
                key={name}
                value={name}
                aria-label={name.replace(/-\d+$/, "").replaceAll("-", " ")}
                className="px-0 py-1.5"
                {...form.register("icon")}
              >
                <CategoryIcon icon={name} size="sm" />
              </ChoiceChip>
            ))}
          </div>
        </fieldset>
      </FormDrawerBody>
      <FormDrawerFooter>
        <Button type="button" variant="outline" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="lg">
          {category ? "Save changes" : "Add category"}
        </Button>
      </FormDrawerFooter>
    </form>
  );
}
