"use client";

import { Fragment } from "react";
import { useAmounts } from "@/hooks/use-amounts";
import { formatINR, formatINREntry, HIDDEN_AMOUNT, type Paise } from "@/lib/money";
import { cn } from "@/lib/utils";

const STARS = [5, 17, 29, 41];

/**
 * Four stars, drawn rather than typed: a font's own * sits too high and • looks thin. They scale and
 * colour with the text around them, and there are always four, so they give nothing away.
 */
export function Stars({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 46 10"
      className={cn("inline-block h-[0.48em] w-[2.2em] align-[0.11em] opacity-80", className)}
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      aria-hidden
    >
      {STARS.map((x) => (
        <path key={x} d={`M${x} 1.1v7.8M${x - 3.4} 3l6.8 4M${x + 3.4} 3l-6.8 4`} />
      ))}
    </svg>
  );
}

function HiddenAmount() {
  return (
    <span className="whitespace-nowrap">
      <span aria-hidden>₹</span>
      <Stars className="mr-[0.1em] ml-[0.14em]" />
      <span className="sr-only">{HIDDEN_AMOUNT}</span>
    </span>
  );
}

/** An amount of money on screen, or stars while amounts are hidden. */
export function Amount({
  value,
  exact = false,
  reveal = false,
}: {
  value: Paise;
  /** Show paise when there are any, for a single entry. */
  exact?: boolean;
  /** Always show it: it's what they are typing right now. */
  reveal?: boolean;
}) {
  const { hidden } = useAmounts();
  if (hidden && !reveal) return <HiddenAmount />;
  return exact ? formatINREntry(value) : formatINR(value);
}

/** A sentence that may have hidden amounts in it, from useAmounts(). Draws them as stars. */
export function AmountText({ children }: { children: string }) {
  return children.split(HIDDEN_AMOUNT).map((part, i) => (
    <Fragment key={i}>
      {i > 0 ? <HiddenAmount /> : null}
      {part}
    </Fragment>
  ));
}
