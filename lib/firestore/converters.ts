import type {
  DocumentData,
  FirestoreDataConverter,
  PartialWithFieldValue,
  QueryDocumentSnapshot,
  QuerySnapshot,
  SnapshotOptions,
} from "firebase/firestore";
import type { z } from "zod";
import {
  categoryDocSchema,
  expenseDocSchema,
  goalDocSchema,
  incomeDocSchema,
  monthBudgetDocSchema,
  recurringBillDocSchema,
  userProfileSchema,
} from "@/lib/schemas";
import type { WithId } from "@/types";

/**
 * A Firestore converter backed by a zod schema: every document read is validated and
 * normalised (timestamps → Date, bad optional fields → safe defaults).
 * `fromFirestore` throws on a document that can't be repaired; use `readDocs` for lists
 * so one bad document is skipped instead of breaking the whole screen.
 */
export function zodConverter<S extends z.ZodType>(
  schema: S,
): FirestoreDataConverter<WithId<z.output<S>>, DocumentData> {
  return {
    toFirestore(model: PartialWithFieldValue<WithId<z.output<S>>>): DocumentData {
      const { id: _id, ...rest } = model as Record<string, unknown>;
      return rest;
    },
    fromFirestore(snapshot: QueryDocumentSnapshot, options?: SnapshotOptions) {
      // "estimate" gives pending serverTimestamp() fields a local value instead of null.
      const data = snapshot.data({ ...options, serverTimestamps: "estimate" });
      const parsed = schema.parse(data) as z.output<S> & object;
      return { ...parsed, id: snapshot.id };
    },
  };
}

export const profileConverter = zodConverter(userProfileSchema);
export const categoryConverter = zodConverter(categoryDocSchema);
export const expenseConverter = zodConverter(expenseDocSchema);
export const incomeConverter = zodConverter(incomeDocSchema);
export const monthBudgetConverter = zodConverter(monthBudgetDocSchema);
export const goalConverter = zodConverter(goalDocSchema);
export const recurringBillConverter = zodConverter(recurringBillDocSchema);

/** Read every valid document from a snapshot, skipping (and logging) malformed ones. */
export function readDocs<T>(snapshot: QuerySnapshot<T>): T[] {
  const out: T[] = [];
  for (const doc of snapshot.docs) {
    try {
      out.push(doc.data());
    } catch (error) {
      console.warn(`Skipping malformed document ${doc.ref.path}`, error);
    }
  }
  return out;
}
