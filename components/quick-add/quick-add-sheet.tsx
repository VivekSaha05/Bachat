"use client";

import { EntryForm } from "@/components/entries/entry-form";
import type { QuickAddSession } from "@/components/quick-add/quick-add-provider";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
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
  const title = !entry ? "Quick Add" : entry.kind === "expense" ? "Edit expense" : "Edit income";
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        className="mx-auto max-w-lg data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:max-h-[92dvh] data-[vaul-drawer-direction=bottom]:rounded-t-2xl sm:border-x"
        // The Undo button on a toast sits outside the drawer; tapping it shouldn't close the form.
        onPointerDownOutside={(event) => {
          const target = event.detail.originalEvent.target;
          if (target instanceof Element && target.closest("[data-sonner-toaster]")) {
            event.preventDefault();
          }
        }}
      >
        <DrawerHeader className="px-4 pt-3 pb-3 sm:px-6">
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription className="sr-only">
            {entry ? "Change or delete this entry" : "Add an expense or income"}
          </DrawerDescription>
        </DrawerHeader>
        <EntryForm
          key={session}
          entry={entry}
          prefill={prefill}
          onClose={() => onOpenChange(false)}
          onDelete={onDelete}
        />
      </DrawerContent>
    </Drawer>
  );
}
