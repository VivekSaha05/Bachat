/** Expenses and incomes as one list: merging, sorting, filtering and grouping by day. */
import type { ISODate } from "@/lib/dates";
import { INCOME_SOURCE_META } from "@/lib/defaults";
import { sumPaise } from "@/lib/money";
import type { Category, Expense, Income, Paise } from "@/types";

export type ExpenseEntry = Expense & { kind: "expense" };
export type IncomeEntry = Income & { kind: "income" };
export type Entry = ExpenseEntry | IncomeEntry;

/** Newest first: by date, then by when it was added. */
export function mergeEntries(expenses: readonly Expense[], incomes: readonly Income[]): Entry[] {
  const all: Entry[] = [
    ...expenses.map((e): ExpenseEntry => ({ ...e, kind: "expense" })),
    ...incomes.map((i): IncomeEntry => ({ ...i, kind: "income" })),
  ];
  const added = (e: Entry) => e.createdAt?.getTime() ?? 0;
  return all.sort(
    (a, b) => b.date.localeCompare(a.date) || added(b) - added(a) || a.id.localeCompare(b.id),
  );
}

export function entryTitle(entry: Entry, categories: ReadonlyMap<string, Category>): string {
  return entry.kind === "income"
    ? INCOME_SOURCE_META[entry.source].label
    : (categories.get(entry.categoryId)?.name ?? "Unknown category");
}

export interface EntryFilters {
  search: string;
  kind: "all" | Entry["kind"];
  /** null = any. Choosing a category or payment method leaves only expenses. */
  categoryId: string | null;
  paymentMethod: string | null;
  min: Paise | null;
  max: Paise | null;
}

export const NO_FILTERS: EntryFilters = {
  search: "",
  kind: "all",
  categoryId: null,
  paymentMethod: null,
  min: null,
  max: null,
};

export function filterEntries(
  entries: readonly Entry[],
  filters: EntryFilters,
  categories: ReadonlyMap<string, Category>,
): Entry[] {
  const search = filters.search.trim().toLowerCase();
  return entries.filter((entry) => {
    if (filters.kind !== "all" && entry.kind !== filters.kind) return false;
    if (filters.categoryId !== null) {
      if (entry.kind !== "expense" || entry.categoryId !== filters.categoryId) return false;
    }
    if (filters.paymentMethod !== null) {
      if (entry.kind !== "expense" || entry.paymentMethod !== filters.paymentMethod) return false;
    }
    if (filters.min !== null && entry.amount < filters.min) return false;
    if (filters.max !== null && entry.amount > filters.max) return false;
    if (search === "") return true;
    return `${entryTitle(entry, categories)}\n${entry.note}`.toLowerCase().includes(search);
  });
}

export interface DayGroup {
  date: ISODate;
  entries: Entry[];
  moneyIn: Paise;
  moneyOut: Paise;
}

/** Group an already sorted list by day, with totals for each day. */
export function groupByDay(entries: readonly Entry[]): DayGroup[] {
  const days = new Map<ISODate, Entry[]>();
  for (const entry of entries) {
    const day = days.get(entry.date);
    if (day) day.push(entry);
    else days.set(entry.date, [entry]);
  }
  const total = (list: Entry[], kind: Entry["kind"]) =>
    sumPaise(list.filter((e) => e.kind === kind).map((e) => e.amount));
  return Array.from(days, ([date, list]) => ({
    date,
    entries: list,
    moneyIn: total(list, "income"),
    moneyOut: total(list, "expense"),
  }));
}

/** Category ids to how often they were used. */
export function countCategoryUse(expenses: readonly Pick<Expense, "categoryId">[]) {
  const counts = new Map<string, number>();
  for (const e of expenses) counts.set(e.categoryId, (counts.get(e.categoryId) ?? 0) + 1);
  return counts;
}

/** What most people log most, until we know this person's own habits. */
const COMMON_CATEGORY_IDS = [
  "groceries",
  "food",
  "eating-out",
  "transport",
  "shopping",
  "rent",
  "mobile",
  "health",
];

/** The categories to offer first: most used, then the common ones. Always has the selected one. */
export function shortlistCategories(
  categories: readonly Category[],
  counts: ReadonlyMap<string, number>,
  selectedId: string | null,
  size = 8,
): Category[] {
  const common = (id: string) => {
    const index = COMMON_CATEGORY_IDS.indexOf(id);
    return index === -1 ? COMMON_CATEGORY_IDS.length : index;
  };
  return [...categories]
    .sort(
      (a, b) =>
        Number(b.id === selectedId) - Number(a.id === selectedId) ||
        (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) ||
        common(a.id) - common(b.id) ||
        a.order - b.order,
    )
    .slice(0, size);
}
