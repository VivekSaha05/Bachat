"use client";

import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { CategoryIcon } from "@/components/categories/category-icon";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { INCOME_SOURCE_META } from "@/lib/defaults";
import { entryTitle, type Entry } from "@/lib/entries";
import { formatINREntry } from "@/lib/money";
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
  const quickAdd = useQuickAdd();
  const title = entryTitle(entry, categoryById);
  const income = entry.kind === "income";
  const category = income ? undefined : categoryById.get(entry.categoryId);
  const method = income
    ? "Income"
    : (paymentMethods.find((m) => m.id === entry.paymentMethod)?.name ?? entry.paymentMethod);
  const details = [dateLabel, method, entry.note].filter(Boolean).join(" · ");

  return (
    <li className="flex items-center">
      <button
        type="button"
        onClick={() => quickAdd.edit(entry)}
        className={cn(
          "flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-xl py-2.5 pl-4 text-left transition-colors duration-150 outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset sm:pl-5",
          showMenu ? "pr-2" : "pr-4 sm:pr-5",
        )}
      >
        <CategoryIcon
          icon={income ? INCOME_SOURCE_META[entry.source].icon : (category?.icon ?? "package")}
          color={income ? "income" : (category?.color ?? "pink")}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium">{title}</span>
          <span className="block truncate text-sm text-muted-foreground">{details}</span>
        </span>
        <span
          className={cn(
            "num shrink-0 text-[15px] font-bold",
            income ? "text-income" : "text-expense",
          )}
        >
          {income ? "+" : "−"}
          {formatINREntry(entry.amount)}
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
