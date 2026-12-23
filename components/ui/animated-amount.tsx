"use client";

import { useEffect, useRef, useState } from "react";
import { Amount } from "@/components/ui/amount";
import { useAmounts } from "@/hooks/use-amounts";
import type { Paise } from "@/lib/money";

const DURATION = 700;

/**
 * An amount that counts to its new value. Screen readers get the final number only,
 * and it doesn't move when the person asked for less motion.
 */
export function AnimatedAmount({ value }: { value: Paise }) {
  const { hidden, formatINR } = useAmounts();
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const start = from.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let began: number | null = null;
    let frame = requestAnimationFrame(function step(now) {
      began ??= now;
      const t = still ? 1 : Math.min(1, (now - began) / DURATION);
      const next = t === 1 ? value : Math.round(start + (value - start) * (1 - (1 - t) ** 4));
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  if (hidden) return <Amount value={value} />;
  return (
    <>
      <span aria-hidden>{formatINR(shown).replace("-", "−")}</span>
      <span className="sr-only">
        <Amount value={value} />
      </span>
    </>
  );
}
