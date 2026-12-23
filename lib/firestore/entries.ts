import {
  doc,
  getDocsFromCache,
  getDocsFromServer,
  query,
  where,
  writeBatch,
  type CollectionReference,
  type DocumentReference,
} from "firebase/firestore";
import { mergeEntries, type Entry } from "@/lib/entries";
import { getDb } from "@/lib/firebase";
import { readDocs } from "@/lib/firestore/converters";
import { newExpenseFields } from "@/lib/firestore/expenses";
import { newIncomeFields } from "@/lib/firestore/incomes";
import { expensesRef, incomesRef, userCollection } from "@/lib/firestore/refs";
import { isMockData, saved } from "@/lib/mock/mode";
import type { DateRange } from "@/lib/period";
import type { ImportedEntry } from "@/lib/schemas";

/** Every entry, or those of some days, once. Asks the server: this device may not have older months. */
export async function readAllEntries(uid: string, range?: DateRange): Promise<Entry[]> {
  const read = async <T>(ref: CollectionReference<T>): Promise<T[]> => {
    const wanted = range
      ? query(ref, where("date", ">=", range.from), where("date", "<=", range.to))
      : query(ref);
    return readDocs(await (isMockData ? getDocsFromCache(wanted) : getDocsFromServer(wanted)));
  };
  const [expenses, incomes] = await Promise.all([read(expensesRef(uid)), read(incomesRef(uid))]);
  return mergeEntries(expenses, incomes);
}

/** Firestore takes at most 500 writes at once. */
const BATCH_SIZE = 250;

const inBatches = <T>(items: readonly T[]) =>
  Array.from({ length: Math.ceil(items.length / BATCH_SIZE) }, (_, i) =>
    items.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE),
  );

/** Add many entries. `onSaved` gets each part once it's stored, so a later failure isn't a mystery. */
export async function addEntries(
  uid: string,
  entries: readonly ImportedEntry[],
  onSaved: (refs: DocumentReference[]) => void,
): Promise<void> {
  for (const part of inBatches(entries)) {
    const batch = writeBatch(getDb());
    const refs = part.map((entry) => {
      const ref = doc(userCollection(uid, entry.kind === "expense" ? "expenses" : "incomes"));
      batch.set(ref, entry.kind === "expense" ? newExpenseFields(entry) : newIncomeFields(entry));
      return ref;
    });
    await saved(batch.commit());
    onSaved(refs);
  }
}

/** Take back what addEntries added. */
export async function removeEntries(refs: readonly DocumentReference[]): Promise<void> {
  for (const part of inBatches(refs)) {
    const batch = writeBatch(getDb());
    part.forEach((ref) => batch.delete(ref));
    await saved(batch.commit());
  }
}
