"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/hooks/use-auth";
import { useCategories } from "@/hooks/use-categories";
import { useGoals } from "@/hooks/use-goals";
import { toCsv } from "@/lib/csv";
import { entriesToRows } from "@/lib/csv-entries";
import { todayISO } from "@/lib/dates";
import { downloadText } from "@/lib/download";
import type { Entry } from "@/lib/entries";
import { readAllEntries } from "@/lib/firestore/entries";

/** Download entries as a CSV file, which opens in Excel and can be added back in Settings. */
export function useCsvDownload() {
  const { uid, profile } = useSession();
  const { categories, loading: categoriesLoading } = useCategories();
  const { goals, loading: goalsLoading } = useGoals();
  const [reading, setReading] = useState(false);

  /** `name` goes in the file name: "2026-12". */
  const download = (entries: readonly Entry[], name: string) => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    const rows = entriesToRows(entries, byId, profile.paymentMethods, goals);
    downloadText(`bachat-${name}.csv`, toCsv(rows));
    toast.success(
      entries.length === 1 ? "1 entry downloaded" : `${entries.length} entries downloaded`,
    );
  };

  const downloadAll = async () => {
    setReading(true);
    try {
      const entries = await readAllEntries(uid);
      if (entries.length === 0) toast("There's nothing to download yet");
      else download(entries, `all-${todayISO()}`);
    } catch (error) {
      console.error(error);
      toast.error("Couldn't get your entries", {
        description: "Check your connection and try again.",
      });
    } finally {
      setReading(false);
    }
  };

  return { download, downloadAll, reading, ready: !categoriesLoading && !goalsLoading };
}
