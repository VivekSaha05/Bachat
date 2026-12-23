import { doc, serverTimestamp, writeBatch } from "firebase/firestore";
import type { MonthKey } from "@/lib/dates";
import { getDb } from "@/lib/firebase";
import { userCollection } from "@/lib/firestore/refs";
import type { Paise } from "@/types";

/**
 * Set budgets for one month in a single write. For each category: an amount, null for
 * "no budget this month", or undefined to go back to the category's usual budget.
 */
export async function setMonthBudgets(
  uid: string,
  month: MonthKey,
  budgets: Record<string, Paise | null | undefined>,
): Promise<void> {
  const db = getDb();
  const batch = writeBatch(db);
  for (const [categoryId, amount] of Object.entries(budgets)) {
    const ref = doc(userCollection(uid, "budgets"), `${month}_${categoryId}`);
    if (amount === undefined) batch.delete(ref);
    else batch.set(ref, { month, categoryId, amount, updatedAt: serverTimestamp() });
  }
  await batch.commit();
}
