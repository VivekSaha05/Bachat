"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { CategoryIcon } from "@/components/categories/category-icon";
import { ChoiceChip } from "@/components/entries/choice-chip";
import { Button } from "@/components/ui/button";
import { CATEGORY_TYPE_META, CATEGORY_TYPES, shortCategoryName } from "@/lib/category-types";
import { shortlistCategories } from "@/lib/entries";
import type { Category } from "@/types";

/** The handful of categories someone uses most, with the full list one tap away. */
export function CategoryPicker({
  categories,
  useCounts,
  selectedId,
  field,
  invalid,
}: {
  categories: Category[];
  useCounts: ReadonlyMap<string, number>;
  selectedId: string | null;
  field: UseFormRegisterReturn;
  invalid: boolean;
}) {
  // Fixed while the form is open, so tiles don't move under a finger after each save.
  const [counts] = useState(useCounts);
  const [shortlist] = useState(() => shortlistCategories(categories, counts, selectedId));
  const [showAll, setShowAll] = useState(false);

  const tiles = (list: readonly Category[]) => (
    <div className="grid grid-cols-4 gap-2">
      {list.map((category) => (
        <ChoiceChip
          key={category.id}
          value={category.id}
          aria-invalid={invalid}
          aria-describedby={invalid ? "entry-category-error" : undefined}
          className="h-full flex-col justify-start gap-1.5 px-1 py-2.5 text-center text-xs leading-tight"
          {...field}
        >
          <CategoryIcon icon={category.icon} size="sm" />
          <span className="line-clamp-2 w-full break-words">
            {shortCategoryName(category.name)}
          </span>
        </ChoiceChip>
      ))}
    </div>
  );

  if (!showAll) {
    return (
      <>
        {tiles(shortlist)}
        {categories.length > shortlist.length ? (
          <Button type="button" variant="ghost" onClick={() => setShowAll(true)}>
            <ChevronDown aria-hidden /> Show all {categories.length} categories
          </Button>
        ) : null}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {CATEGORY_TYPES.map((type) => {
        const group = categories.filter((c) => c.type === type);
        if (group.length === 0) return null;
        return (
          <div key={type} role="group" aria-label={CATEGORY_TYPE_META[type].label}>
            <p
              className="mb-2 text-[13px] font-medium text-muted-foreground pointer-coarse:pl-1"
              aria-hidden
            >
              {CATEGORY_TYPE_META[type].label}
            </p>
            {tiles(group)}
          </div>
        );
      })}
    </div>
  );
}
