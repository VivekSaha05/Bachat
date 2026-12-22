import { collection, doc } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import {
  categoryConverter,
  expenseConverter,
  incomeConverter,
  monthBudgetConverter,
  profileConverter,
  recurringBillConverter,
} from "@/lib/firestore/converters";

/** Every path is scoped to users/{uid}; the security rules enforce the same boundary. */
export const userRef = (uid: string) => doc(getDb(), "users", uid).withConverter(profileConverter);
export const userRawRef = (uid: string) => doc(getDb(), "users", uid);

export const categoriesRef = (uid: string) =>
  collection(getDb(), "users", uid, "categories").withConverter(categoryConverter);
export const categoryRef = (uid: string, id: string) =>
  doc(getDb(), "users", uid, "categories", id).withConverter(categoryConverter);

export const expensesRef = (uid: string) =>
  collection(getDb(), "users", uid, "expenses").withConverter(expenseConverter);
export const incomesRef = (uid: string) =>
  collection(getDb(), "users", uid, "incomes").withConverter(incomeConverter);
export const monthBudgetsRef = (uid: string) =>
  collection(getDb(), "users", uid, "budgets").withConverter(monthBudgetConverter);
export const recurringBillsRef = (uid: string) =>
  collection(getDb(), "users", uid, "recurringBills").withConverter(recurringBillConverter);

/** Everything deleted with an account. Add every new subcollection here. */
export const USER_SUBCOLLECTIONS = [
  "categories",
  "budgets",
  "expenses",
  "incomes",
  "recurringBills",
] as const;
