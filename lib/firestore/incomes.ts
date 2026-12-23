import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import type { ISODate, MonthKey } from "@/lib/dates";
import { userCollection } from "@/lib/firestore/refs";
import type { IncomeSource, Paise } from "@/types";

export interface IncomeInput {
  /** The day it arrived. */
  date: ISODate;
  /** The month it counts in: see incomeMonth in lib/payday.ts. */
  month: MonthKey;
  amount: Paise;
  source: IncomeSource;
  note: string;
}

const incomesCol = (uid: string) => userCollection(uid, "incomes");

function incomeFields(input: IncomeInput) {
  return {
    date: input.date,
    month: input.month,
    amount: input.amount,
    source: input.source,
    note: input.note.trim(),
    updatedAt: serverTimestamp(),
  };
}

export const newIncomeFields = (input: IncomeInput) => ({
  ...incomeFields(input),
  createdAt: serverTimestamp(),
});

/**
 * Create an income. The id is known immediately so the UI can update optimistically;
 * `committed` resolves once the server has the write (it waits while offline).
 * Pass `id` to put a deleted income back (Undo).
 */
export function addIncome(
  uid: string,
  input: IncomeInput,
  id?: string,
): { id: string; committed: Promise<void> } {
  const ref = id ? doc(incomesCol(uid), id) : doc(incomesCol(uid));
  const committed = setDoc(ref, newIncomeFields(input));
  return { id: ref.id, committed };
}

export async function updateIncome(uid: string, id: string, input: IncomeInput): Promise<void> {
  await updateDoc(doc(incomesCol(uid), id), incomeFields(input));
}

export async function deleteIncome(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(incomesCol(uid), id));
}
