"use client";

import { useMemo, useState } from "react";
import { moneyOutByDay, summarizeMonth } from "@/lib/calc";
import { CATEGORY_COLOR_CLASSES, CATEGORY_TYPE_META, CATEGORY_TYPES } from "@/lib/category-types";
import { dayLabel, type ISODate, type MonthKey } from "@/lib/dates";
import { formatINR, sumPaise } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Category, CategoryType, Expense, Income } from "@/types";

/** Height in pixels of the biggest day. */
const BAR_HEIGHT = 96;
const colorOf = (type: CategoryType) => CATEGORY_COLOR_CLASSES[CATEGORY_TYPE_META[type].color].bg;

/**
 * Money in and out, with a bar for each day. Each bar is everything that went out, savings
 * included, so it matches that day's total in the list. Point at it to read it, tap to go there.
 * The bars are a shortcut only: the same days and totals are listed underneath.
 */
export function MonthStrip({
  expenses,
  incomes,
  categories,
  month,
  today,
  onPickDay,
}: {
  expenses: readonly Expense[];
  incomes: readonly Income[];
  categories: readonly Category[];
  month: MonthKey;
  today: ISODate;
  onPickDay: (date: ISODate) => void;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const days = useMemo(
    () =>
      moneyOutByDay(expenses, categories, month).map((byType) => ({
        byType,
        total: sumPaise(Object.values(byType)),
      })),
    [expenses, categories, month],
  );
  const { totalIncome, totalSpent, saved } = useMemo(
    () => summarizeMonth({ expenses, incomes, categories, month, today }),
    [expenses, incomes, categories, month, today],
  );
  const highest = Math.max(...days.map((d) => d.total));
  const types = CATEGORY_TYPES.filter((type) => days.some((d) => d.byType[type] > 0));
  const dateOf = (index: number) => `${month}-${String(index + 1).padStart(2, "0")}`;

  return (
    <section aria-label="This month so far" className="mb-4 animate-rise surface p-5 sm:p-6">
      <dl className="num grid grid-cols-3 gap-3">
        <Total label="Received" value={totalIncome} />
        <Total label="Spent" value={totalSpent} />
        <Total label="Saved" value={saved} />
      </dl>
      {highest > 0 ? (
        <div aria-hidden className="mt-5" onPointerLeave={() => setHovered(null)}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-[13px] text-muted-foreground">
            <p className="num">
              {hovered === null ? (
                "Money out each day"
              ) : (
                <>
                  {dayLabel(dateOf(hovered), today)} ·{" "}
                  <span className="font-semibold text-foreground">
                    {formatINR(days[hovered]?.total ?? 0)} out
                  </span>
                </>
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
            {days.map(({ byType, total }, i) => (
              <div
                key={i}
                className={cn(
                  "flex min-w-0 flex-1 flex-col justify-end self-stretch px-px",
                  total > 0 && "cursor-pointer",
                )}
                onPointerEnter={() => setHovered(i)}
                onClick={() => total > 0 && onPickDay(dateOf(i))}
              >
                <div
                  className={cn(
                    "flex origin-bottom animate-grow-y flex-col gap-0.5 overflow-hidden rounded-t transition-opacity duration-150",
                    hovered !== null && hovered !== i && "opacity-40",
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
            {days.map((_, i) => (
              <span key={i} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">
                {i === 0 || (i + 1) % 5 === 0 ? i + 1 : ""}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Total({ label, value }: { label: string; value: number }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-lg font-semibold tracking-[-0.02em] sm:text-2xl">
        {formatINR(value)}
      </dd>
    </div>
  );
}
