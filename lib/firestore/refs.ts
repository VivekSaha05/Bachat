import { collection, doc } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import {
  categoryConverter,
  expenseConverter,
  goalConverter,
  incomeConverter,
  monthBudgetConverter,
  profileConverter,
  recurringBillConverter,
} from "@/lib/firestore/converters";

/**
 * Everything kept under users/{uid}. A new collection starts here: reading, writing and deleting an
 * account all use this list, and a test checks that firestore.rules covers it.
 */
export const USER_COLLECTIONS = [
  "categories",
  "budgets",
  "expenses",
  "incomes",
  "recurringBills",
  "goals",
] as const;
export type UserCollection = (typeof USER_COLLECTIONS)[number];

/** Every path is scoped to users/{uid}; the security rules enforce the same boundary. */
export const userCollection = (uid: string, name: UserCollection) =>
  collection(getDb(), "users", uid, name);

export const userRef = (uid: string) => doc(getDb(), "users", uid).withConverter(profileConverter);
export const userRawRef = (uid: string) => doc(getDb(), "users", uid);

export const categoriesRef = (uid: string) =>
  userCollection(uid, "categories").withConverter(categoryConverter);

export const expensesRef = (uid: string) =>
  userCollection(uid, "expenses").withConverter(expenseConverter);
export const incomesRef = (uid: string) =>
  userCollection(uid, "incomes").withConverter(incomeConverter);
export const monthBudgetsRef = (uid: string) =>
  userCollection(uid, "budgets").withConverter(monthBudgetConverter);
export const recurringBillsRef = (uid: string) =>
  userCollection(uid, "recurringBills").withConverter(recurringBillConverter);

export const goalsRef = (uid: string) => userCollection(uid, "goals").withConverter(goalConverter);
