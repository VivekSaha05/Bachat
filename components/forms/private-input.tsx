"use client";

import { useState, type ComponentProps } from "react";
import { Stars } from "@/components/ui/amount";
import { Input } from "@/components/ui/input";
import { useAmounts } from "@/hooks/use-amounts";
import { cn } from "@/lib/utils";

/**
 * A text field for money. While amounts are hidden, one that was already filled in shows stars until
 * it's tapped. What someone types stays readable, so they can check it before saving.
 * Needs a `relative` parent and a placeholder (that's how CSS knows whether it's empty).
 */
export function PrivateInput({
  isPrivate = true,
  starsClassName,
  className,
  ...props
}: ComponentProps<"input"> & {
  isPrivate?: boolean;
  /** Where the stars go, to match the text. */
  starsClassName?: string;
}) {
  const { hidden } = useAmounts();
  const [typed, setTyped] = useState(false);
  const [wasHidden, setWasHidden] = useState(hidden);
  if (wasHidden !== hidden) {
    // Hiding amounts again covers this field too.
    setWasHidden(hidden);
    setTyped(false);
  }
  const covered = isPrivate && hidden && !typed;
  return (
    <>
      <Input
        onInput={() => setTyped(true)}
        className={cn(className, covered && "private-field peer")}
        {...props}
      />
      {covered ? (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-y-0 hidden items-center peer-[:not(:focus,:placeholder-shown)]:flex",
            starsClassName,
          )}
        >
          <Stars />
        </span>
      ) : null}
    </>
  );
}
