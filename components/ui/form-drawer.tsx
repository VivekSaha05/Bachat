"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { hasTouchKeyboard, useKeyboardFit } from "@/hooks/use-keyboard-fit";
import { returnFocus } from "@/lib/return-focus";
import { cn } from "@/lib/utils";

/**
 * The bottom drawer every form in the app opens in. On phones the keyboard doesn't move it, and only
 * its close button closes it, not a swipe or a tap outside.
 */
export function FormDrawer({
  open,
  onOpenChange,
  title,
  description,
  short = false,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** For screen readers. */
  description: string;
  /** For a field or two: only as tall as it needs to be on phones, so the keyboard lifts it. */
  short?: boolean;
  children: ReactNode;
}) {
  const { drawerRef, hideKeyboard } = useKeyboardFit();
  const closeButtonOnly = open && hasTouchKeyboard();
  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      // The drawer library moves the whole drawer for the keyboard, on top of what the phone does.
      repositionInputs={false}
      noBodyStyles
    >
      <DrawerContent
        ref={drawerRef}
        data-vaul-no-drag={closeButtonOnly || undefined}
        handleClassName="pointer-coarse:hidden!"
        className={cn(
          "mx-auto max-w-lg pb-[var(--kb-covered,0px)] outline-none data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:max-h-[calc(92dvh-var(--kb-shifted,0px))] data-[vaul-drawer-direction=bottom]:rounded-t-2xl sm:border-x",
          !short && "pointer-coarse:max-md:h-[92dvh]",
        )}
        onOpenAutoFocus={(event) => {
          // No field takes the focus on a phone, so screen readers start at the drawer itself.
          if (event.currentTarget instanceof HTMLElement) {
            event.currentTarget.focus({ preventScroll: true });
          }
        }}
        onCloseAutoFocus={returnFocus}
        // The Undo button on a toast sits outside the drawer; tapping it shouldn't close the form.
        onPointerDownOutside={(event) => {
          const target = event.detail.originalEvent.target;
          if (target instanceof Element && target.closest("[data-sonner-toaster]")) {
            event.preventDefault();
            return;
          }
          if (closeButtonOnly) {
            event.preventDefault();
            hideKeyboard();
          }
        }}
      >
        <DrawerHeader className="relative px-4 pt-3 pb-3 sm:px-6 pointer-coarse:px-5 pointer-coarse:pt-4 pointer-coarse:text-left!">
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription className="sr-only">{description}</DrawerDescription>
          {/* Drawn small, but easy to tap: `after` makes the touch area 44px. */}
          <DrawerClose asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Close"
              className="absolute top-3 right-5 hidden size-8 rounded-full border-foreground/40 bg-card text-foreground after:absolute after:-inset-1.5 dark:border-foreground/40 dark:bg-card pointer-coarse:inline-flex"
            >
              <X aria-hidden />
            </Button>
          </DrawerClose>
        </DrawerHeader>
        {children}
      </DrawerContent>
    </Drawer>
  );
}

/**
 * Scrolling fields above a fixed row of buttons. On phones the labels start 4px in: beside the rounded
 * corners of the boxes, text on their very edge looks like it sticks out.
 */
export function FormDrawerBody({ children }: { children: ReactNode }) {
  return (
    <div
      data-drawer-fields
      className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-4 pt-1 pb-6 last:pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 pointer-coarse:px-4 pointer-coarse:[&_:is(legend,[data-slot=field-label],[data-slot=field-description],[data-slot=field-error]):not(li_*)]:pl-1"
    >
      {children}
    </div>
  );
}

export function FormDrawerFooter({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-2 border-t bg-background px-4 pt-3 pb-[calc(0.75rem+max(0px,env(safe-area-inset-bottom)-var(--kb-covered,0px)))] sm:px-6 pointer-coarse:px-4">
      {children}
    </div>
  );
}
