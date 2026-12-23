"use client";

import { orderBy, query } from "firebase/firestore";
import { useLiveList, type LiveSource } from "@/hooks/use-live-list";
import { categoriesRef } from "@/lib/firestore/refs";
import type { Category } from "@/types";

const CATEGORIES: LiveSource<Category> = {
  key: "categories",
  what: "categories",
  query: (uid) => query(categoriesRef(uid), orderBy("order")),
};

/** All of the user's categories (archived included), in display order, kept live. */
export function useCategories() {
  const { items: categories, loading, error } = useLiveList(CATEGORIES);
  return { categories, loading, error };
}
