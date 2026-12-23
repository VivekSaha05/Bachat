import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import type { MonthKey } from "@/lib/dates";
import { userCollection } from "@/lib/firestore/refs";
import type { Paise } from "@/types";

export interface GoalInput {
  name: string;
  targetAmount: Paise;
  /** Already saved before the goal was made. */
  startingAmount: Paise;
  startMonth: MonthKey;
  endMonth: MonthKey;
  categoryId: string;
}

const goalsCol = (uid: string) => userCollection(uid, "goals");

const goalFields = (input: GoalInput) => ({
  name: input.name.trim(),
  targetAmount: input.targetAmount,
  startingAmount: input.startingAmount,
  startMonth: input.startMonth,
  endMonth: input.endMonth,
  categoryId: input.categoryId,
  updatedAt: serverTimestamp(),
});

/** Pass `id` and `createdAt` to put a deleted goal back (Undo): its entries still point to it. */
export async function addGoal(
  uid: string,
  input: GoalInput,
  restore?: { id: string; createdAt: Date | null },
): Promise<void> {
  const ref = restore ? doc(goalsCol(uid), restore.id) : doc(goalsCol(uid));
  await setDoc(ref, {
    ...goalFields(input),
    createdAt: restore?.createdAt ?? serverTimestamp(),
  });
}

export async function updateGoal(uid: string, id: string, input: GoalInput): Promise<void> {
  await updateDoc(doc(goalsCol(uid), id), goalFields(input));
}

export async function deleteGoal(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(goalsCol(uid), id));
}
