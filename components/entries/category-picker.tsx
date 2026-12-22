"use client";

import { useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { CategoryIcon } from "@/components/categories/category-icon";
import { ChoiceChip } from "@/components/entries/choice-chip";
import { CATEGORY_TYPE_META, CATEGORY_TYPES } from "@/lib/category-types";
import type { Category } from "@/types";

/** Category tiles grouped by type, most used first. */
export function CategoryPicker({
  categories,
  useCounts,
  field,
  invalid,
}: {
  categories: Category[];
  useCounts: ReadonlyMap<string, number>;
  field: UseFormRegisterReturn;
  invalid: boolean;
}) {
  // Fixed while the form is open, so tiles don't move under a finger after each save.
  const [counts] = useState(useCounts);

  return (
    <div className="flex flex-col gap-4">
      {CATEGORY_TYPES.map((type) => {
        const group = categories
          .filter((c) => c.type === type)
          .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || a.order - b.order);
        if (group.length === 0) return null;
        return (
          <div key={type} role="group" aria-label={CATEGORY_TYPE_META[type].label}>
            <p className="mb-2 text-xs font-medium text-muted-foreground" aria-hidden>
              {CATEGORY_TYPE_META[type].label}
            </p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {group.map((category) => (
                <ChoiceChip
                  key={category.id}
                  value={category.id}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? "entry-category-error" : undefined}
                  className="h-full flex-col justify-start gap-1.5 px-1 py-2.5 text-center text-[11px] leading-tight"
                  {...field}
                >
                  <CategoryIcon icon={category.icon} color={category.color} size="sm" />
                  <span className="line-clamp-2 w-full break-words">{category.name}</span>
                </ChoiceChip>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
