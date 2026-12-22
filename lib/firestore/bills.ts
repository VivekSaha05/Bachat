import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import type { Paise } from "@/types";

export interface BillInput {
  name: string;
  categoryId: string;
  expectedAmount: Paise;
  /** The day it comes (1–31), or null when that isn't set. */
  billDay: number | null;
  /** 1–31; short months use their last day. */
  dueDay: number;
  active: boolean;
}

const billsCol = (uid: string) => collection(getDb(), "users", uid, "recurringBills");

const billFields = (input: BillInput) => ({
  name: input.name.trim(),
  categoryId: input.categoryId,
  expectedAmount: input.expectedAmount,
  dueDay: input.dueDay,
  active: input.active,
  updatedAt: serverTimestamp(),
});

/** Pass `id` and `createdAt` to put a deleted bill back (Undo) with its history intact. */
export async function addBill(
  uid: string,
  input: BillInput,
  restore?: { id: string; createdAt: Date | null },
): Promise<void> {
  const ref = restore ? doc(billsCol(uid), restore.id) : doc(billsCol(uid));
  await setDoc(ref, {
    ...billFields(input),
    ...(input.billDay === null ? {} : { billDay: input.billDay }),
    createdAt: restore?.createdAt ?? serverTimestamp(),
  });
}

export async function updateBill(uid: string, id: string, input: BillInput): Promise<void> {
  await updateDoc(doc(billsCol(uid), id), {
    ...billFields(input),
    billDay: input.billDay ?? deleteField(),
  });
}

export async function deleteBill(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(billsCol(uid), id));
}
