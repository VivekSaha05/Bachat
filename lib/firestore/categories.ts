import { doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type { Paise } from "@/types";

/** Set (or clear, with null) the monthly budget for several categories in one write. */
export async function setCategoryBudgets(uid: string, budgets: Record<string, Paise | null>) {
  const entries = Object.entries(budgets);
  if (entries.length === 0) return;
  const db = getDb();
  const batch = writeBatch(db);
  for (const [categoryId, monthlyBudget] of entries) {
    batch.update(doc(db, "users", uid, "categories", categoryId), {
      monthlyBudget,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}
