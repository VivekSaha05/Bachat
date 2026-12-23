"use client";

import { useState, type ComponentProps } from "react";
import { Stars } from "@/components/ui/amount";
import { Input } from "@/components/ui/input";
import { useAmounts } from "@/hooks/use-amounts";
import { groupWhileTyping } from "@/lib/money";
import { cn } from "@/lib/utils";

const DELETED = { deleteContentBackward: "before", deleteContentForward: "after" } as const;

/** Puts the commas in as someone types: 1,00,000. */
function addCommas(input: HTMLInputElement, event: Event) {
  const how = event instanceof InputEvent ? event.inputType : "";
  const next = groupWhileTyping(
    input.value,
    input.selectionStart ?? input.value.length,
    how in DELETED ? DELETED[how as keyof typeof DELETED] : null,
  );
  if (next.text === input.value) return;
  input.value = next.text;
  input.setSelectionRange(next.cursor, next.cursor);
}

/**
 * A text field for money, with commas. While amounts are hidden, one that was already filled in shows stars until
 * it's tapped. What someone types stays readable, so they can check it before saving.
 * Needs a `relative` parent and a placeholder (that's how CSS knows whether it's empty).
 */
export function PrivateInput({
  isPrivate = true,
  starsClassName,
  className,
  onChange,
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
        onChange={(event) => {
          setTyped(true);
          addCommas(event.target, event.nativeEvent);
          onChange?.(event);
        }}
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
