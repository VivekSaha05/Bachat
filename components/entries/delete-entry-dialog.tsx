"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Amount } from "@/components/ui/amount";
import { useCategories } from "@/hooks/use-categories";
import { useEntryActions } from "@/hooks/use-entry-actions";
import { formatDate } from "@/lib/dates";
import { entryTitle, type Entry } from "@/lib/entries";

export function DeleteEntryDialog({
  entry,
  onClose,
  onDeleted,
}: {
  entry: Entry | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  return (
    <AlertDialog open={!!entry} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        {entry ? <Body entry={entry} onDeleted={onDeleted} /> : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Body({ entry, onDeleted }: { entry: Entry; onDeleted: () => void }) {
  const { categories } = useCategories();
  const actions = useEntryActions();
  const title = entryTitle(entry, new Map(categories.map((c) => [c.id, c])));
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {entry.kind === "expense" ? "Delete this expense?" : "Delete this income?"}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {categories.length > 0 || entry.kind === "income" ? `${title}, ` : ""}
          <Amount value={entry.amount} exact /> on {formatDate(entry.date)}. You can undo this right
          after.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Keep it</AlertDialogCancel>
        <AlertDialogAction
          variant="destructive"
          onClick={() => {
            actions.remove(entry, title);
            onDeleted();
          }}
        >
          Delete
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  );
}
