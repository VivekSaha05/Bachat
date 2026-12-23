"use client";

import { EntryForm } from "@/components/entries/entry-form";
import type { QuickAddSession } from "@/components/quick-add/types";
import { FormDrawer } from "@/components/ui/form-drawer";
import type { Entry } from "@/lib/entries";

/** The drawer behind "+", the N key and "edit": one form for every entry. */
export function QuickAddSheet({
  open,
  onOpenChange,
  form,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: QuickAddSession;
  onDelete: (entry: Entry) => void;
}) {
  const { entry, prefill, session } = form;
  return (
    <FormDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={!entry ? "Add" : entry.kind === "expense" ? "Edit expense" : "Edit income"}
      steady
      description={entry ? "Change or delete this entry" : "Add an expense or income"}
    >
      <EntryForm
        key={session}
        entry={entry}
        prefill={prefill}
        onClose={() => onOpenChange(false)}
        onDelete={onDelete}
      />
    </FormDrawer>
  );
}
