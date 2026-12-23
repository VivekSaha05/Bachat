"use client";

import { useState } from "react";
import { Pie, PieChart } from "recharts";
import { Amount } from "@/components/ui/amount";
import type { MonthSummary } from "@/lib/calc";
import { CATEGORY_COLOR_CLASSES, CATEGORY_TYPE_META, CATEGORY_TYPES } from "@/lib/category-types";
import { formatPercent } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { CategoryType } from "@/types";

const SIZE = 184;

/**
 * Money out by type. The list beside the ring carries every number, so nothing depends on
 * colour; pointing at a slice or a row shows it in the middle.
 */
export default function SpendingDonut({ summary }: { summary: MonthSummary }) {
  const [active, setActive] = useState<CategoryType | null>(null);
  const total = summary.totalSpent + summary.saved;
  const rows = CATEGORY_TYPES.map((type) => ({
    type,
    label: CATEGORY_TYPE_META[type].label,
    amount: summary.byType[type].amount,
    share: summary.byType[type].amount / total,
    color: CATEGORY_COLOR_CLASSES[CATEGORY_TYPE_META[type].color],
  }));
  const slices = rows
    .filter((r) => r.amount > 0)
    .map((r) => ({
      type: r.type,
      amount: r.amount,
      fill: r.color.fill,
      opacity: active === null || active === r.type ? 1 : 0.35,
    }));
  const shown = rows.find((r) => r.type === active);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-8 lg:flex-col lg:gap-3">
      <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }} aria-hidden>
        <PieChart width={SIZE} height={SIZE} accessibilityLayer={false}>
          <Pie
            data={slices}
            dataKey="amount"
            nameKey="type"
            innerRadius={70}
            outerRadius={90}
            cornerRadius={4}
            paddingAngle={slices.length > 1 ? 2 : 0}
            startAngle={90}
            endAngle={-270}
            stroke="var(--card)"
            strokeWidth={slices.length > 1 ? 2 : 0}
            isAnimationActive={false}
            rootTabIndex={-1}
            onMouseEnter={(_, index) => setActive(slices[index]?.type ?? null)}
            onMouseLeave={() => setActive(null)}
          />
        </PieChart>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
          <span className="text-xs text-muted-foreground">{shown?.label ?? "Money out"}</span>
          <span className="num text-lg font-semibold">
            <Amount value={shown?.amount ?? total} />
          </span>
          {shown ? (
            <span className="num text-xs text-muted-foreground">{formatPercent(shown.share)}</span>
          ) : null}
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 lg:flex-none">
        {rows.map((r) => (
          <li
            key={r.type}
            onMouseEnter={() => setActive(r.amount > 0 ? r.type : null)}
            onMouseLeave={() => setActive(null)}
            className="flex items-center gap-3 py-1.5 text-sm"
          >
            <span className={cn("size-2.5 shrink-0 rounded-full", r.color.bg)} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{r.label}</span>
            <span className="num text-muted-foreground">
              <Amount value={r.amount} />
            </span>
            <span className="num w-10 text-right font-semibold">{formatPercent(r.share)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
