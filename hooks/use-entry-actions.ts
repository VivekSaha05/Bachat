"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import { useSession } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { formatMonthLabel, monthKeyOf } from "@/lib/dates";
import type { Entry } from "@/lib/entries";
import {
  addExpense,
  deleteExpense,
  updateExpense,
  type ExpenseInput,
} from "@/lib/firestore/expenses";
import { addIncome, deleteIncome, updateIncome, type IncomeInput } from "@/lib/firestore/incomes";
import { formatINREntry } from "@/lib/money";

export type EntryInput = ({ kind: "expense" } & ExpenseInput) | ({ kind: "income" } & IncomeInput);

/**
 * Add, change and delete entries. Nothing waits for the server: Firestore updates the
 * screen straight away (and queues writes while offline), so only failures are reported later.
 */
export function useEntryActions() {
  const { uid } = useSession();
  const { month } = useMonth();

  return useMemo(() => {
    const report = (committed: Promise<void>, message: string) => {
      committed.catch((error: unknown) => {
        console.error(error);
        toast.error(message, { description: "Your change was undone. Please try again." });
      });
    };
    const write = (input: EntryInput, id?: string) => {
      const created =
        input.kind === "expense" ? addExpense(uid, input, id) : addIncome(uid, input, id);
      report(created.committed, "Couldn't save that entry");
      return created.id;
    };
    const change = (id: string, input: EntryInput) =>
      report(
        input.kind === "expense" ? updateExpense(uid, id, input) : updateIncome(uid, id, input),
        "Couldn't save your changes",
      );
    const erase = (kind: Entry["kind"], id: string) =>
      report(
        kind === "expense" ? deleteExpense(uid, id) : deleteIncome(uid, id),
        "Couldn't delete that entry",
      );
    /** Say where an entry went when it isn't in the month on screen. */
    const elsewhere = (date: string) =>
      monthKeyOf(date) === month ? undefined : `Saved in ${formatMonthLabel(monthKeyOf(date))}`;

    return {
      add(input: EntryInput, title: string, position?: "top-center") {
        const id = write(input);
        toast.success(`${formatINREntry(input.amount)} added · ${title}`, {
          description: elsewhere(input.date),
          position,
          action: { label: "Undo", onClick: () => erase(input.kind, id) },
        });
      },
      update(before: Entry, input: EntryInput) {
        change(before.id, input);
        toast.success("Changes saved", {
          description: elsewhere(input.date),
          action: { label: "Undo", onClick: () => change(before.id, before) },
        });
      },
      remove(entry: Entry, title: string) {
        erase(entry.kind, entry.id);
        toast(`${formatINREntry(entry.amount)} deleted · ${title}`, {
          action: { label: "Undo", onClick: () => write(entry, entry.id) },
        });
      },
    };
  }, [uid, month]);
}
