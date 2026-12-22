"use client";

import { useEffect, useRef } from "react";
import { useSession } from "@/hooks/use-auth";
import { useCategories } from "@/hooks/use-categories";
import { EMERGENCY_FUND_CATEGORY_ID, OTHER_SAVINGS_CATEGORY_ID } from "@/lib/defaults";
import { addMissingSavingsCategories } from "@/lib/firestore/categories";

/** Give older accounts the savings categories the plan needs. Does nothing once they exist. */
export function useSavingsSetup() {
  const { uid } = useSession();
  const { categories, loading } = useCategories();
  const tried = useRef<string | null>(null);
  const missing =
    !loading &&
    categories.length > 0 &&
    [EMERGENCY_FUND_CATEGORY_ID, OTHER_SAVINGS_CATEGORY_ID].some(
      (id) => !categories.some((c) => c.id === id),
    );
  const nextOrder = Math.max(-1, ...categories.map((c) => c.order)) + 1;

  useEffect(() => {
    if (!missing || tried.current === uid) return;
    tried.current = uid;
    // Offline, or a hiccup: it is tried again the next time the app opens.
    addMissingSavingsCategories(uid, nextOrder).catch((error: unknown) => console.warn(error));
  }, [missing, uid, nextOrder]);
}
