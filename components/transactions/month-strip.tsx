"use client";

import { useMemo } from "react";
import { OutBars, Total } from "@/components/transactions/out-bars";
import { moneyOutByDay, summarizeMonth } from "@/lib/calc";
import { dayLabel, type ISODate, type MonthKey } from "@/lib/dates";
import type { Category, Expense, Income } from "@/types";

/** Money in and out this month, with a bar for each day that matches its total in the list. */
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
  const bars = useMemo(
    () =>
      moneyOutByDay(expenses, categories, month).map((byType, i) => {
        const date = `${month}-${String(i + 1).padStart(2, "0")}`;
        return {
          key: date,
          label: i === 0 || (i + 1) % 5 === 0 ? String(i + 1) : "",
          title: dayLabel(date, today),
          byType,
        };
      }),
    [expenses, categories, month, today],
  );
  const { totalIncome, totalSpent, saved } = useMemo(
    () => summarizeMonth({ expenses, incomes, categories, month, today }),
    [expenses, incomes, categories, month, today],
  );

  return (
    <section aria-label="This month so far" className="mb-4 animate-rise surface p-5 sm:p-6">
      <dl className="num grid grid-cols-3 gap-3">
        <Total label="Received" value={totalIncome} />
        <Total label="Spent" value={totalSpent} />
        <Total label="Saved" value={saved} />
      </dl>
      <OutBars bars={bars} caption="Money out each day" onPick={onPickDay} />
    </section>
  );
}
