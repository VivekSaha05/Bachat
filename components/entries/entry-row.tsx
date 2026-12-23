"use client";

import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { CategoryIcon } from "@/components/categories/category-icon";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAmounts } from "@/hooks/use-amounts";
import { shortCategoryName } from "@/lib/category-types";
import { formatMonthName, monthKeyOf } from "@/lib/dates";
import { INCOME_SOURCE_META } from "@/lib/defaults";
import { entryTitle, type Entry } from "@/lib/entries";
import { cn } from "@/lib/utils";
import type { Category, PaymentMethod } from "@/types";

/** One expense or income. Tap to edit; the menu also deletes. */
export function EntryRow({
  entry,
  categoryById,
  paymentMethods,
  dateLabel,
  showMenu = false,
}: {
  entry: Entry;
  categoryById: ReadonlyMap<string, Category>;
  paymentMethods: readonly PaymentMethod[];
  /** Shown when the row isn't under a day heading. */
  dateLabel?: string;
  showMenu?: boolean;
}) {
  const { formatINREntry } = useAmounts();
  const quickAdd = useQuickAdd();
  const title = shortCategoryName(entryTitle(entry, categoryById), 26);
  const income = entry.kind === "income";
  const category = income ? undefined : categoryById.get(entry.categoryId);
  /** Money put away is still theirs, so it isn't shown as a loss. */
  const saved = category?.type === "savings";
  const method = income
    ? entry.month === monthKeyOf(entry.date)
      ? "Income"
      : `For ${formatMonthName(entry.month, "long")}`
    : (paymentMethods.find((m) => m.id === entry.paymentMethod)?.name ?? entry.paymentMethod);
  const details = [dateLabel, method, entry.note].filter(Boolean).join(" · ");

  return (
    <li className="flex items-center">
      <button
        type="button"
        onClick={() => quickAdd.edit(entry)}
        className={cn(
          "flex min-h-16 min-w-0 flex-1 items-center gap-3.5 py-2.5 pl-5 text-left transition-colors duration-150 outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset sm:pl-6",
          showMenu ? "pr-2" : "pr-5 sm:pr-6",
        )}
      >
        <CategoryIcon
          icon={income ? INCOME_SOURCE_META[entry.source].icon : (category?.icon ?? "package")}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium">{title}</span>
          <span className="block truncate text-sm text-muted-foreground">{details}</span>
        </span>
        <span className={cn("num shrink-0 text-[15px] font-semibold", income && "text-income")}>
          {income ? "+" : saved ? "" : "−"}
          <Amount value={entry.amount} exact />
        </span>
      </button>
      {showMenu ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-lg"
              className="mr-1 text-muted-foreground"
              aria-label={`More for ${title}, ${formatINREntry(entry.amount)}`}
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem className="min-h-10" onSelect={() => quickAdd.edit(entry)}>
              <Pencil /> Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              className="min-h-10"
              variant="destructive"
              onSelect={() => quickAdd.confirmDelete(entry)}
            >
              <Trash2 /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </li>
  );
}
