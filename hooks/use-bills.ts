"use client";

import { onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/hooks/use-auth";
import { readDocs } from "@/lib/firestore/converters";
import { recurringBillsRef } from "@/lib/firestore/refs";
import type { RecurringBill } from "@/types";

interface BillsState {
  bills: RecurringBill[];
  loading: boolean;
  error: Error | null;
}

/** All of the user's recurring bills (paused included), kept live. */
export function useBills(): BillsState {
  const { uid } = useSession();
  const [state, setState] = useState<BillsState>({ bills: [], loading: true, error: null });

  useEffect(
    () =>
      onSnapshot(
        recurringBillsRef(uid),
        (snapshot) => setState({ bills: readDocs(snapshot), loading: false, error: null }),
        (error) => {
          toast.error("Couldn't load your bills", { id: "load-bills", description: error.message });
          setState((prev) => ({ ...prev, loading: false, error }));
        },
      ),
    [uid],
  );

  return state;
}
