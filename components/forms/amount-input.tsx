"use client";

import type { ComponentProps } from "react";
import { PrivateInput } from "@/components/forms/private-input";
import { cn } from "@/lib/utils";

/**
 * Rupee amount field: ₹ prefix, numeric keypad on phones, tabular figures.
 * Holds the raw text; parsing to paise happens in the zod schema.
 */
export function AmountInput({
  variant = "default",
  reveal = false,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type"> & {
  variant?: "default" | "hero";
  /** Never cover it with stars. */
  reveal?: boolean;
}) {
  const hero = variant === "hero";
  return (
    <div className={cn("relative flex items-center", className)}>
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute text-muted-foreground",
          hero ? "left-4 text-3xl font-medium" : "left-3 text-sm",
        )}
      >
        ₹
      </span>
      <PrivateInput
        isPrivate={!reveal}
        starsClassName={hero ? "left-11 text-3xl" : "left-7 text-base md:text-sm"}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        enterKeyHint="done"
        className={cn(
          "num",
          hero
            ? "h-16 rounded-xl pl-11 text-3xl font-semibold tracking-tight md:h-16 md:text-3xl"
            : "pl-7",
        )}
        {...props}
      />
    </div>
  );
}
