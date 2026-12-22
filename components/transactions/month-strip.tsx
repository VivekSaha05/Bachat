"use client";

import { useMemo, useState } from "react";
import { spendingByDay, summarizeMonth } from "@/lib/calc";
import { dayLabel, type ISODate, type MonthKey } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Category, Expense, Income } from "@/types";

/**
 * Money in and out, with a bar for each day. Point at a bar to read it, tap to jump to that day.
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
  const days = useMemo(() => {
    // One rent payment would flatten every other bar, so bills stay out of the chart.
    const bills = new Set(categories.filter((c) => c.type === "mandatory").map((c) => c.id));
    return spendingByDay(
      expenses.filter((e) => !bills.has(e.categoryId)),
      categories,
      month,
    );
  }, [expenses, categories, month]);
  const { totalIncome, totalSpent, saved } = useMemo(
    () => summarizeMonth({ expenses, incomes, categories, month, today }),
    [expenses, incomes, categories, month, today],
  );
  const highest = Math.max(...days);
  const dateOf = (index: number) => `${month}-${String(index + 1).padStart(2, "0")}`;

  return (
    <section
      aria-label="This month so far"
      className="mb-5 animate-rise rounded-2xl border bg-card p-5 shadow-card"
    >
      <dl className="num grid grid-cols-3 gap-3">
        <Total label="In" value={totalIncome} className="text-income" />
        <Total label="Spent" value={totalSpent} className="text-expense" />
        <Total label="Saved" value={saved} />
      </dl>
      {highest > 0 ? (
        <div aria-hidden onPointerLeave={() => setHovered(null)}>
          <p className="num mt-5 mb-2 h-5 text-[13px] text-muted-foreground">
            {hovered === null ? (
              "Day-to-day spending, without bills"
            ) : (
              <>
                {dayLabel(dateOf(hovered), today)} ·{" "}
                <span className="font-semibold text-foreground">
                  {formatINR(days[hovered] ?? 0)}
                </span>
              </>
            )}
          </p>
          <div className="flex h-20 items-stretch">
            {days.map((amount, i) => (
              <div
                key={i}
                className={cn(
                  "flex min-w-0 flex-1 items-end px-px",
                  amount > 0 && "cursor-pointer",
                )}
                onPointerEnter={() => setHovered(i)}
                onClick={() => amount > 0 && onPickDay(dateOf(i))}
              >
                <span
                  className={cn(
                    "w-full origin-bottom animate-grow-y rounded-t transition-colors duration-150",
                    amount === 0
                      ? "bg-muted"
                      : hovered === i || (hovered === null && dateOf(i) === today)
                        ? "bg-highlight"
                        : "bg-primary/75",
                  )}
                  style={{
                    height: amount > 0 ? `${Math.max(6, (amount / highest) * 100)}%` : 3,
                    animationDelay: `${i * 12}ms`,
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function Total({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5 truncate text-lg font-semibold sm:text-xl", className)}>
        {formatINR(value)}
      </dd>
    </div>
  );
}
