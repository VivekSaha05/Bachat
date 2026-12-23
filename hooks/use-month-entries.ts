"use client";

import { query, where, type CollectionReference } from "firebase/firestore";
import { useMemo } from "react";
import { useCategories } from "@/hooks/use-categories";
import { useLiveList, type LiveSource } from "@/hooks/use-live-list";
import { applyMonthBudgets } from "@/lib/calc";
import { addMonthsToKey, monthKeyOf, type MonthKey } from "@/lib/dates";
import { mergeEntries } from "@/lib/entries";
import { expensesRef, incomesRef, monthBudgetsRef } from "@/lib/firestore/refs";
import type { LiveList } from "@/lib/live-store";
import { inPeriod, type Period } from "@/lib/period";
import type { Expense } from "@/types";

/** The months from `first` to `last` of a collection, kept live; nothing at all when they are null. */
function useMonths<T>(
  name: string,
  refFor: (uid: string) => CollectionReference<T>,
  first: MonthKey | null,
  last: MonthKey | null,
): LiveList<T> {
  const source = useMemo<LiveSource<T> | null>(
    () =>
      first === null || last === null
        ? null
        : {
            key: `${name}/${first}/${last}`,
            what: name,
            // Sorted on the device (see mergeEntries), so the automatic index on `month` is enough.
            query: (uid) =>
              first === last
                ? query(refFor(uid), where("month", "==", first))
                : query(refFor(uid), where("month", ">=", first), where("month", "<=", last)),
          },
    [name, refFor, first, last],
  );
  return useLiveList(source);
}

export const useExpenses = (month: MonthKey) => useMonths("expenses", expensesRef, month, month);
const useIncomes = (month: MonthKey) => useMonths("income", incomesRef, month, month);
/** Budgets set for this month only; see applyMonthBudgets for how they are used. */
export const useMonthBudgets = (month: MonthKey) =>
  useMonths("budgets", monthBudgetsRef, month, month);

/** Expenses that can pay a bill of this month: a card bill can be paid the month before or after. */
export function useBillExpenses(month: MonthKey): LiveList<Expense> {
  const before = useExpenses(addMonthsToKey(month, -1));
  const current = useExpenses(month);
  const after = useExpenses(addMonthsToKey(month, 1));
  return useMemo(
    () => ({
      items: [...before.items, ...current.items, ...after.items],
      loading: before.loading || current.loading || after.loading,
      error: before.error ?? current.error ?? after.error,
    }),
    [before, current, after],
  );
}

/** Everything a month screen needs, loaded together so totals never flash half-counted. */
export function useMonthEntries(month: MonthKey) {
  const saved = useCategories();
  const budgets = useMonthBudgets(month);
  const expenses = useExpenses(month);
  const incomes = useIncomes(month);

  const entries = useMemo(
    () => mergeEntries(expenses.items, incomes.items),
    [expenses.items, incomes.items],
  );
  const categories = useMemo(
    () => applyMonthBudgets(saved.categories, budgets.items),
    [saved.categories, budgets.items],
  );
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  return {
    entries,
    expenses: expenses.items,
    incomes: incomes.items,
    /** With this month's budgets. */
    categories,
    categoryById,
    loading: saved.loading || budgets.loading || expenses.loading || incomes.loading,
    // If only the budgets fail, the usual ones are shown (and a toast says so).
    error: saved.error ?? expenses.error ?? incomes.error,
  };
}

/** Everything in a longer stretch of time (see lib/period.ts), or nothing when it's null. */
export function usePeriodEntries(period: Period | null) {
  const first = period && monthKeyOf(period.from);
  // A salary that arrives on the last days can belong to the month after.
  const last = period && addMonthsToKey(monthKeyOf(period.to), period.by === "date" ? 1 : 0);
  const expenses = useMonths("expenses", expensesRef, first, last);
  const incomes = useMonths("income", incomesRef, first, last);

  const lists = useMemo(() => {
    if (!period) return { expenses: [], incomes: [], entries: [] };
    const inside = {
      expenses: expenses.items.filter((e) => inPeriod(e, period)),
      incomes: incomes.items.filter((i) => inPeriod(i, period)),
    };
    return { ...inside, entries: mergeEntries(inside.expenses, inside.incomes) };
  }, [period, expenses.items, incomes.items]);

  return {
    ...lists,
    loading: expenses.loading || incomes.loading,
    error: expenses.error ?? incomes.error,
  };
}
