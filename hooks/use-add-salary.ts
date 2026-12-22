"use client";

import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { useSession } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { salaryDateFor } from "@/lib/payday";

/** Open Quick Add with the salary for the month on screen: usual amount, usual day. */
export function useAddSalary() {
  const quickAdd = useQuickAdd();
  const { month } = useMonth();
  const { payday, monthlySalaryDefault } = useSession().profile.settings;
  return () =>
    quickAdd.open({
      kind: "income",
      amount: monthlySalaryDefault ?? undefined,
      date: salaryDateFor(month, payday),
      month,
    });
}
