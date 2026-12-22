"use client";

import { CloudOff } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { formatMonthLabel, monthRange } from "@/lib/dates";

/** Nothing recorded yet: say what to do next. */
export function EmptyMonth() {
  const { profile } = useSession();
  const { month, relation, today } = useMonth();
  const quickAdd = useQuickAdd();
  // Adding from another month's screen should land in that month.
  const { start, end } = monthRange(month);
  const date = relation === "current" ? today : relation === "past" ? end : start;

  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
      <LogoMark className="mb-4" />
      <p className="text-lg font-semibold tracking-tight">
        Nothing in {formatMonthLabel(month)} yet
      </p>
      <p className="mt-1 max-w-sm text-[15px] text-muted-foreground">
        Start with your salary, then add what you spend. You&apos;ll see what&apos;s left straight
        away.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button
          onClick={() =>
            quickAdd.open({
              kind: "income",
              amount: profile.settings.monthlySalaryDefault ?? undefined,
              date,
            })
          }
        >
          Add salary
        </Button>
        <Button variant="outline" onClick={() => quickAdd.open({ kind: "expense", date })}>
          Add expense
        </Button>
      </div>
    </div>
  );
}

/** Loading failed: never show ₹0 as if it were true. */
export function MonthError() {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-2xl border bg-card px-6 py-14 text-center"
    >
      <CloudOff className="mb-3 size-6 text-muted-foreground" aria-hidden />
      <p className="font-medium">We couldn&apos;t load this month</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Your entries are safe. Check your connection and try again.
      </p>
      <Button className="mt-5" variant="outline" onClick={() => window.location.reload()}>
        Try again
      </Button>
    </div>
  );
}
