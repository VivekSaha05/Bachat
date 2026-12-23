"use client";

import { useLiveList, type LiveSource } from "@/hooks/use-live-list";
import { recurringBillsRef } from "@/lib/firestore/refs";
import type { RecurringBill } from "@/types";

const BILLS: LiveSource<RecurringBill> = { key: "bills", what: "bills", query: recurringBillsRef };

/** All of the user's recurring bills (paused included), kept live. */
export function useBills() {
  const { items: bills, loading, error } = useLiveList(BILLS);
  return { bills, loading, error };
}
