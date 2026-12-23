"use client";

import { CalendarClock, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useSession } from "@/hooks/use-auth";
import { useHrefWithMonth } from "@/hooks/use-month";
import { billsToRemind } from "@/lib/bills";
import { dueLabel, type ISODate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Expense, RecurringBill } from "@/types";

const count = (n: number) => `${n} ${n === 1 ? "bill" : "bills"}`;

/** "2 bills due this week", with the next one named. Nothing at all when there's nothing due. */
export function BillsReminder({
  bills,
  expenses,
  today,
}: {
  bills: readonly RecurringBill[];
  /** From this month and the ones either side: see useBillExpenses. */
  expenses: readonly Expense[];
  today: ISODate;
}) {
  const { profile } = useSession();
  const withMonth = useHrefWithMonth();
  const { overdue, dueThisWeek } = useMemo(
    () => billsToRemind(bills, expenses, today, profile.settings.weekStartsOn),
    [bills, expenses, today, profile.settings.weekStartsOn],
  );
  const next = overdue[0] ?? dueThisWeek[0];
  if (!next) return null;

  const title = [
    overdue.length > 0 ? `${count(overdue.length)} overdue` : "",
    dueThisWeek.length > 0
      ? `${overdue.length > 0 ? dueThisWeek.length : count(dueThisWeek.length)} due this week`
      : "",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Link
      href={withMonth("/bills")}
      className="-mx-3 -my-2 flex items-start gap-3 rounded-xl px-3 py-2 transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <CalendarClock
        className={cn(
          "mt-0.5 size-5 shrink-0",
          overdue.length > 0 ? "text-danger" : "text-warning",
        )}
        aria-hidden
      />
      <span className="num min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="mt-0.5 block truncate text-[15px] text-muted-foreground">
          {next.bill.name} · {dueLabel(next.dueDate, today)}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 self-center text-muted-foreground" aria-hidden />
    </Link>
  );
}
