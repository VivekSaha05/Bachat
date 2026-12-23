"use client";

import { useState } from "react";
import { Amount } from "@/components/ui/amount";
import { CATEGORY_COLOR_CLASSES, CATEGORY_TYPE_META, CATEGORY_TYPES } from "@/lib/category-types";
import { sumPaise, type Paise } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { CategoryType } from "@/types";

/** Height in pixels of the biggest bar. */
const BAR_HEIGHT = 96;
const colorOf = (type: CategoryType) => CATEGORY_COLOR_CLASSES[CATEGORY_TYPE_META[type].color].bg;

export interface OutBar {
  /** A day or a month. */
  key: string;
  /** Under the bar; empty to leave it out. */
  label: string;
  /** Next to the amount, when pointed at. */
  title: string;
  byType: Record<CategoryType, Paise>;
}

/**
 * Everything that went out, savings included, one bar per day or month. Point at a bar to read it,
 * tap to go there. A shortcut only: the same entries and totals are listed underneath.
 */
export function OutBars({
  bars,
  caption,
  onPick,
}: {
  bars: readonly OutBar[];
  caption: string;
  onPick: (key: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const columns = bars.map((bar) => ({ ...bar, total: sumPaise(Object.values(bar.byType)) }));
  const highest = Math.max(0, ...columns.map((c) => c.total));
  if (highest === 0) return null;
  const types = CATEGORY_TYPES.filter((type) => bars.some((b) => b.byType[type] > 0));
  const shown = columns.find((c) => c.key === hovered);

  return (
    <div aria-hidden className="mt-5" onPointerLeave={() => setHovered(null)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-[13px] text-muted-foreground">
        <p className="num">
          {shown ? (
            <>
              {shown.title} ·{" "}
              <span className="font-semibold text-foreground">
                <Amount value={shown.total} /> out
              </span>
            </>
          ) : (
            caption
          )}
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {types.map((type) => (
            <li key={type} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", colorOf(type))} />
              {CATEGORY_TYPE_META[type].label}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-end" style={{ minHeight: BAR_HEIGHT }}>
        {columns.map(({ key, byType, total }, i) => (
          <div
            key={key}
            className={cn(
              "flex min-w-0 flex-1 flex-col justify-end self-stretch px-px",
              total > 0 && "cursor-pointer",
            )}
            onPointerEnter={() => setHovered(key)}
            onClick={() => total > 0 && onPick(key)}
          >
            <div
              className={cn(
                "mx-auto flex w-full max-w-14 origin-bottom animate-grow-y flex-col gap-0.5 overflow-hidden rounded-t transition-opacity duration-150",
                hovered !== null && hovered !== key && "opacity-40",
              )}
              style={{ animationDelay: `${i * 12}ms` }}
            >
              {total === 0 ? <span className="h-[3px] bg-muted" /> : null}
              {CATEGORY_TYPES.filter((type) => byType[type] > 0).map((type) => (
                <span
                  key={type}
                  className={colorOf(type)}
                  // Small amounts stay visible next to a rent-sized day.
                  style={{ height: Math.max(4, (byType[type] / highest) * BAR_HEIGHT) }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="num mt-1.5 flex text-[11px] text-muted-foreground">
        {columns.map(({ key, label }) => (
          <span key={key} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Total({ label, value }: { label: string; value: Paise }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-lg font-semibold tracking-[-0.02em] sm:text-2xl">
        <Amount value={value} />
      </dd>
    </div>
  );
}
