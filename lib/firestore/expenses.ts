import {
  deleteDoc,
  deleteField,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { monthKeyOf, type ISODate } from "@/lib/dates";
import { userCollection } from "@/lib/firestore/refs";
import type { Paise } from "@/types";

export interface ExpenseInput {
  date: ISODate;
  amount: Paise;
  categoryId: string;
  paymentMethod: string;
  note: string;
  /** The savings goal it goes to, if any. */
  goalId?: string | null;
}

const expensesCol = (uid: string) => userCollection(uid, "expenses");

function expenseFields(input: ExpenseInput) {
  return {
    date: input.date,
    month: monthKeyOf(input.date),
    amount: input.amount,
    categoryId: input.categoryId,
    paymentMethod: input.paymentMethod,
    note: input.note.trim(),
    updatedAt: serverTimestamp(),
  };
}

export const newExpenseFields = (input: ExpenseInput) => ({
  ...expenseFields(input),
  ...(input.goalId ? { goalId: input.goalId } : {}),
  createdAt: serverTimestamp(),
});

/**
 * Create an expense. The id is known immediately so the UI can update optimistically;
 * `committed` resolves once the server has the write (it waits while offline).
 * Pass `id` to put a deleted expense back (Undo).
 */
export function addExpense(
  uid: string,
  input: ExpenseInput,
  id?: string,
): { id: string; committed: Promise<void> } {
  const ref = id ? doc(expensesCol(uid), id) : doc(expensesCol(uid));
  const committed = setDoc(ref, newExpenseFields(input));
  return { id: ref.id, committed };
}

export async function updateExpense(uid: string, id: string, input: ExpenseInput): Promise<void> {
  await updateDoc(doc(expensesCol(uid), id), {
    ...expenseFields(input),
    goalId: input.goalId || deleteField(),
  });
}

export async function deleteExpense(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(expensesCol(uid), id));
}
