import {
  deleteDoc,
  doc,
  getDocsFromCache,
  getDocsFromServer,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { colorForType, type CategoryType } from "@/lib/category-types";
import {
  DEFAULT_CATEGORIES,
  defaultCategoryFields,
  EMERGENCY_FUND_CATEGORY_ID,
  OTHER_SAVINGS_CATEGORY_ID,
  SAVINGS_CATEGORY_ID,
} from "@/lib/defaults";
import { getDb } from "@/lib/firebase";
import { userCollection } from "@/lib/firestore/refs";
import { isMockData, saved } from "@/lib/mock/mode";
import type { CategoryIconName } from "@/lib/icons";
import type { Paise } from "@/types";

/** Set (or clear, with null) the usual monthly budget for several categories in one write. */
export async function setCategoryBudgets(uid: string, budgets: Record<string, Paise | null>) {
  const entries = Object.entries(budgets);
  if (entries.length === 0) return;
  const db = getDb();
  const batch = writeBatch(db);
  for (const [categoryId, monthlyBudget] of entries) {
    batch.update(doc(userCollection(uid, "categories"), categoryId), {
      monthlyBudget,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export interface CategoryInput {
  name: string;
  type: CategoryType;
  icon: CategoryIconName;
  monthlyBudget: Paise | null;
}

const categoryDoc = (uid: string, id: string) => doc(userCollection(uid, "categories"), id);

/** Colour always follows the type. */
const categoryFields = (input: CategoryInput) => ({
  name: input.name.trim(),
  type: input.type,
  icon: input.icon,
  color: colorForType(input.type),
  monthlyBudget: input.monthlyBudget,
  updatedAt: serverTimestamp(),
});

export async function addCategory(uid: string, input: CategoryInput, order: number): Promise<void> {
  await setDoc(doc(userCollection(uid, "categories")), {
    ...categoryFields(input),
    order,
    archived: false,
    isDefault: false,
    createdAt: serverTimestamp(),
  });
}

export async function updateCategory(uid: string, id: string, input: CategoryInput): Promise<void> {
  await updateDoc(categoryDoc(uid, id), categoryFields(input));
}

export async function setCategoryArchived(
  uid: string,
  id: string,
  archived: boolean,
): Promise<void> {
  await updateDoc(categoryDoc(uid, id), { archived, updatedAt: serverTimestamp() });
}

export async function setCategoryOrder(uid: string, orders: Record<string, number>): Promise<void> {
  const batch = writeBatch(getDb());
  for (const [id, order] of Object.entries(orders)) {
    batch.update(categoryDoc(uid, id), { order, updatedAt: serverTimestamp() });
  }
  await batch.commit();
}

/**
 * Delete a category only if nothing was ever recorded in it. Asks the server, because this
 * device may not have older months. Returns false (and deletes nothing) if it has expenses.
 */
export async function deleteUnusedCategory(uid: string, id: string): Promise<boolean> {
  const expenses = userCollection(uid, "expenses");
  const inCategory = query(expenses, where("categoryId", "==", id), limit(1));
  const used = await (isMockData ? getDocsFromCache(inCategory) : getDocsFromServer(inCategory));
  if (!used.empty) return false;
  await saved(deleteDoc(categoryDoc(uid, id)));
  return true;
}

const OLD_SAVINGS_NAME = "Savings / SIP / Investment";

/**
 * Accounts from before the plan had one savings category. Add the emergency fund and other
 * savings, and name the old one after what it now holds (unless it was renamed). Reads from the
 * server first, so it never overwrites anything and is safe to run twice.
 */
export async function addMissingSavingsCategories(uid: string, nextOrder: number): Promise<void> {
  await runTransaction(getDb(), async (tx) => {
    const sip = await tx.get(categoryDoc(uid, SAVINGS_CATEGORY_ID));
    const others = await Promise.all(
      [EMERGENCY_FUND_CATEGORY_ID, OTHER_SAVINGS_CATEGORY_ID].map((id) =>
        tx.get(categoryDoc(uid, id)),
      ),
    );
    if (sip.exists() && sip.get("name") === OLD_SAVINGS_NAME) {
      tx.update(sip.ref, { name: "SIP / Investment", updatedAt: serverTimestamp() });
    }
    others.forEach((snapshot, i) => {
      const category = DEFAULT_CATEGORIES.find((c) => c.id === snapshot.id);
      if (snapshot.exists() || !category) return;
      tx.set(snapshot.ref, {
        ...defaultCategoryFields(category, nextOrder + i),
        createdAt: serverTimestamp(),
      });
    });
  });
}
