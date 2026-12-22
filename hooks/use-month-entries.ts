"use client";

import { onSnapshot, query, where, type CollectionReference } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/hooks/use-auth";
import { useCategories } from "@/hooks/use-categories";
import { applyMonthBudgets } from "@/lib/calc";
import { addMonthsToKey, type MonthKey } from "@/lib/dates";
import { mergeEntries } from "@/lib/entries";
import { readDocs } from "@/lib/firestore/converters";
import { expensesRef, incomesRef, monthBudgetsRef } from "@/lib/firestore/refs";
import type { Expense } from "@/types";

interface LiveList<T> {
  items: T[];
  loading: boolean;
  error: Error | null;
}

/**
 * One month of a collection, kept live. Sorting happens on the device (see mergeEntries),
 * so this only needs Firestore's automatic index on `month`.
 */
function useMonthCollection<T>(
  refFor: (uid: string) => CollectionReference<T>,
  month: MonthKey,
  what: string,
): LiveList<T> {
  const { uid } = useSession();
  const key = `${uid}/${month}`;
  const [state, setState] = useState<{ key: string; items: T[]; error: Error | null } | null>(null);

  useEffect(
    () =>
      onSnapshot(
        query(refFor(uid), where("month", "==", month)),
        (snapshot) => setState({ key, items: readDocs(snapshot), error: null }),
        (error) => {
          toast.error(`Couldn't load your ${what}`, {
            id: `load-${what}`,
            description: error.message,
          });
          setState({ key, items: [], error });
        },
      ),
    [refFor, uid, month, what, key],
  );

  // Never show the previous month's entries under the new month's name.
  const current = state?.key === key ? state : null;
  return useMemo(
    () => ({ items: current?.items ?? [], loading: !current, error: current?.error ?? null }),
    [current],
  );
}

export const useExpenses = (month: MonthKey) => useMonthCollection(expensesRef, month, "expenses");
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
export const useIncomes = (month: MonthKey) => useMonthCollection(incomesRef, month, "income");
/** Budgets set for this month only; see applyMonthBudgets for how they are used. */
export const useMonthBudgets = (month: MonthKey) =>
  useMonthCollection(monthBudgetsRef, month, "budgets");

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
