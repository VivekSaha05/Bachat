"use client";

import { onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/hooks/use-auth";
import { readDocs } from "@/lib/firestore/converters";
import { categoriesRef } from "@/lib/firestore/refs";
import type { Category } from "@/types";

interface CategoriesState {
  categories: Category[];
  loading: boolean;
  error: Error | null;
}

/** All of the user's categories (archived included), in display order, kept live. */
export function useCategories(): CategoriesState {
  const { uid } = useSession();
  const [state, setState] = useState<CategoriesState>({
    categories: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(categoriesRef(uid), orderBy("order")),
      (snapshot) => setState({ categories: readDocs(snapshot), loading: false, error: null }),
      (error) => {
        toast.error("Couldn't load your categories", { description: error.message });
        setState((prev) => ({ ...prev, loading: false, error }));
      },
    );
    return unsubscribe;
  }, [uid]);

  return state;
}
