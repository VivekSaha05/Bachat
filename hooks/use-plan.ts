"use client";

import { useMemo } from "react";
import { useSession } from "@/hooks/use-auth";
import { useBills } from "@/hooks/use-bills";
import { useMonth } from "@/hooks/use-month";
import { useBillExpenses, useMonthEntries } from "@/hooks/use-month-entries";
import { billStatuses } from "@/lib/bills";
import { summarizeMonth } from "@/lib/calc";
import { sumPaise } from "@/lib/money";
import { buildPlan, monthTips } from "@/lib/plan";

/** The selected month next to the suggested plan, with advice while the month is running. */
export function usePlan() {
  const { profile } = useSession();
  const { month, today, relation } = useMonth();
  const data = useMonthEntries(month);
  const { bills, loading: billsLoading } = useBills();
  const billExpenses = useBillExpenses(month);
  const { expenses, incomes, categories } = data;
  const { monthlySalaryDefault: usualSalary, plan: ownTargets } = profile.settings;

  const { summary, plan, tips } = useMemo(() => {
    const summary = summarizeMonth({ expenses, incomes, categories, month, today });
    const plan = buildPlan(summary, usualSalary, ownTargets);
    const unpaidBills = sumPaise(
      billStatuses(bills, billExpenses.items, month, today)
        .filter((b) => b.state !== "paid")
        .map((b) => b.bill.expectedAmount),
    );
    const tips = relation === "current" ? monthTips({ plan, summary, unpaidBills }) : [];
    return { summary, plan, tips };
  }, [
    expenses,
    incomes,
    categories,
    bills,
    billExpenses.items,
    month,
    today,
    relation,
    usualSalary,
    ownTargets,
  ]);

  // Tips depend on unpaid bills, so wait for them rather than change the advice a moment later.
  return {
    ...data,
    bills,
    billExpenses: billExpenses.items,
    loading: data.loading || billsLoading || billExpenses.loading,
    summary,
    plan,
    tips,
  };
}
