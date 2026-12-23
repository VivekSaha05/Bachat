import type { Entry } from "@/lib/entries";

/** What the Add form starts with. */
export interface QuickAddPrefill {
  kind?: "expense" | "saving" | "income";
  categoryId?: string;
  amount?: number;
  date?: string;
  /** The month a salary counts in, when it was opened from that month. */
  month?: string;
  note?: string;
  /** The savings goal it goes to. */
  goalId?: string;
}

/** One opening of the form: a new entry with a prefill, or an existing entry. */
export interface QuickAddSession {
  session: number;
  prefill: QuickAddPrefill;
  entry: Entry | null;
}
