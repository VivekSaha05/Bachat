"use client";

import { onSnapshot, query, where, type CollectionReference } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/hooks/use-auth";
import { useCategories } from "@/hooks/use-categories";
import type { MonthKey } from "@/lib/dates";
import { mergeEntries } from "@/lib/entries";
import { readDocs } from "@/lib/firestore/converters";
import { expensesRef, incomesRef } from "@/lib/firestore/refs";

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
export const useIncomes = (month: MonthKey) => useMonthCollection(incomesRef, month, "income");

/** Everything a month screen needs, loaded together so totals never flash half-counted. */
export function useMonthEntries(month: MonthKey) {
  const { categories, loading: categoriesLoading, error: categoriesError } = useCategories();
  const expenses = useExpenses(month);
  const incomes = useIncomes(month);

  const entries = useMemo(
    () => mergeEntries(expenses.items, incomes.items),
    [expenses.items, incomes.items],
  );
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  return {
    entries,
    expenses: expenses.items,
    incomes: incomes.items,
    categories,
    categoryById,
    loading: categoriesLoading || expenses.loading || incomes.loading,
    error: categoriesError ?? expenses.error ?? incomes.error,
  };
}
