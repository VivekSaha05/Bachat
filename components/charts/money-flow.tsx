"use client";

import { useId, useState } from "react";
import { Amount } from "@/components/ui/amount";
import type { MonthSummary } from "@/lib/calc";
import { CATEGORY_COLOR_CLASSES, CATEGORY_TYPE_META, CATEGORY_TYPES } from "@/lib/category-types";
import { formatPercent } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Height of the income bar; every ribbon is drawn to this scale. */
const SCALE = 190;
/** Room for a two-line label, however thin its ribbon is. */
const MIN_SLOT = 44;
const GAP = 6;

/**
 * Income flowing out into bills, needs, lifestyle and savings, with what's left at the end.
 * Every ribbon has its name, amount and share written next to it.
 */
export function MoneyFlow({ summary }: { summary: MonthSummary }) {
  const id = useId();
  const [active, setActive] = useState<string | null>(null);
  const { totalIncome, totalSpent, saved, moneyLeft, byType } = summary;
  const total = Math.max(totalIncome, totalSpent + saved);

  const parts = [
    ...CATEGORY_TYPES.map((type) => ({
      key: type as string,
      label: CATEGORY_TYPE_META[type].label,
      amount: byType[type].amount,
      color: CATEGORY_COLOR_CLASSES[CATEGORY_TYPE_META[type].color].fill,
    })),
    { key: "left", label: "Still yours", amount: moneyLeft, color: "var(--success-fill)" },
  ].filter((p) => p.amount > 0);

  const slots = parts.map((p) => {
    const thickness = Math.max(2, (p.amount / total) * SCALE);
    return { ...p, thickness, slot: Math.max(MIN_SLOT, thickness) };
  });
  const height = Math.max(
    SCALE,
    slots.reduce((sum, s) => sum + s.slot + GAP, -GAP),
  );
  const sourceHeight = slots.reduce((sum, s) => sum + s.thickness, 0);
  const sourceTop = (height - sourceHeight) / 2;

  const ribbons = slots.map((s, i) => {
    const before = slots.slice(0, i);
    const from = sourceTop + before.reduce((sum, b) => sum + b.thickness, 0);
    const top = before.reduce((sum, b) => sum + b.slot + GAP, 0);
    const to = top + (s.slot - s.thickness) / 2;
    const path = `M0 ${from} C50 ${from} 50 ${to} 100 ${to} V${to + s.thickness} C50 ${to + s.thickness} 50 ${from + s.thickness} 0 ${from + s.thickness} Z`;
    return { ...s, top, to, path };
  });

  return (
    <div>
      <p className="num mb-3 text-sm text-muted-foreground">
        {totalIncome >= totalSpent + saved ? (
          <>
            <span className="font-semibold text-foreground">
              <Amount value={totalIncome} />
            </span>{" "}
            came in
          </>
        ) : (
          <>
            <span className="font-semibold text-foreground">
              <Amount value={total} />
            </span>{" "}
            went out
          </>
        )}
      </p>
      <div className="flex" style={{ height }}>
        <div className="relative w-2 shrink-0" aria-hidden>
          <span
            className="absolute inset-x-0 origin-top animate-grow-y rounded-l-full bg-foreground"
            style={{ top: sourceTop, height: sourceHeight }}
          />
        </div>
        <svg
          viewBox={`0 0 100 ${height}`}
          preserveAspectRatio="none"
          className="h-full min-w-0 flex-1 animate-reveal"
          aria-hidden
        >
          <defs>
            {ribbons.map((r) => (
              <linearGradient key={r.key} id={`${id}-${r.key}`}>
                <stop offset="0%" stopColor="var(--foreground)" stopOpacity={0.12} />
                <stop offset="100%" stopColor={r.color} stopOpacity={0.6} />
              </linearGradient>
            ))}
          </defs>
          {ribbons.map((r) => (
            <path
              key={r.key}
              d={r.path}
              fill={`url(#${id}-${r.key})`}
              opacity={active === null || active === r.key ? 1 : 0.25}
              className="transition-opacity duration-200"
              onPointerEnter={() => setActive(r.key)}
              onPointerLeave={() => setActive(null)}
            />
          ))}
        </svg>
        <ul className="relative w-[9.5rem] shrink-0 sm:w-44">
          {ribbons.map((r) => (
            <li
              key={r.key}
              onPointerEnter={() => setActive(r.key)}
              onPointerLeave={() => setActive(null)}
              className={cn(
                "absolute inset-x-0 flex items-center gap-2.5 transition-opacity duration-200",
                active !== null && active !== r.key && "opacity-45",
              )}
              style={{ top: r.top, height: r.slot }}
            >
              <span
                className="w-1.5 shrink-0 rounded-r-full"
                style={{ height: r.thickness, background: r.color }}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block truncate text-[13px] text-muted-foreground">{r.label}</span>
                <span className="num block truncate text-sm font-semibold">
                  <Amount value={r.amount} />{" "}
                  <span className="font-normal text-muted-foreground">
                    {formatPercent(r.amount / total)}
                  </span>
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
