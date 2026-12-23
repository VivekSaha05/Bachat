"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  formatINR,
  formatINRCompact,
  formatINREntry,
  HIDDEN_AMOUNT,
  maskAmounts,
  type Paise,
} from "@/lib/money";
import { areAmountsHidden, onAmountsHiddenChange, setAmountsHidden } from "@/lib/private-amounts";

const same = (text: string) => text;
const hide = (_paise: Paise) => HIDDEN_AMOUNT;

/**
 * Whether amounts are hidden, and money as text. On screen use <Amount>; these are for labels and for
 * sentences, which go inside <AmountText> so a hidden amount is drawn as stars. Components can't use
 * the formatters in lib/money.ts directly (ESLint checks that).
 */
export function useAmounts() {
  const hidden = useSyncExternalStore(onAmountsHiddenChange, areAmountsHidden, () => true);
  return useMemo(
    () => ({
      hidden,
      toggle: () => setAmountsHidden(!hidden),
      formatINR: hidden ? hide : formatINR,
      formatINREntry: hidden ? hide : formatINREntry,
      /** For chart axes, which go blank. */
      formatAxis: hidden ? () => "" : formatINRCompact,
      /** For sentences that already have amounts in them, like tips. */
      maskText: hidden ? maskAmounts : same,
    }),
    [hidden],
  );
}
