"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import type { QuickAddPrefill } from "@/components/quick-add/quick-add-provider";

/**
 * Phase 1 shell for Quick Add: the "+" button, the N shortcut and the drawer are wired up;
 * the expense / income form arrives in Phase 2.
 */
export function QuickAddSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefill: QuickAddPrefill;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto max-w-lg">
        <DrawerHeader className="text-left">
          <DrawerTitle className="flex items-center gap-2">
            <Plus className="size-5 text-primary" /> Quick Add
          </DrawerTitle>
          <DrawerDescription>
            Adding expenses and income in three taps is the next build step (Phase 2).
          </DrawerDescription>
        </DrawerHeader>
        <DrawerFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
