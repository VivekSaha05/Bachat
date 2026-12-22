"use client";

import { CloudOff } from "lucide-react";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { Button } from "@/components/ui/button";
import { useAddSalary } from "@/hooks/use-add-salary";
import { useMonth } from "@/hooks/use-month";
import { formatMonthLabel, monthRange } from "@/lib/dates";

/** Nothing recorded yet: say what to do next. */
export function EmptyMonth() {
  const { month, relation, today } = useMonth();
  const quickAdd = useQuickAdd();
  const addSalary = useAddSalary();
  // Adding from another month's screen should land in that month.
  const { start, end } = monthRange(month);
  const date = relation === "current" ? today : relation === "past" ? end : start;

  return (
    <div className="flex flex-col items-center surface px-6 py-14 text-center">
      <LogoMark className="mb-4" />
      <p className="text-lg font-semibold tracking-tight">
        Nothing in {formatMonthLabel(month)} yet
      </p>
      <p className="mt-1 max-w-sm text-[15px] text-muted-foreground">
        Two steps and you&apos;re set.
      </p>
      <ol className="mt-6 flex w-full max-w-sm flex-col gap-3 text-left">
        <Step number={1} title="Add your salary" text="Pick the day it arrived.">
          <Button onClick={addSalary}>Add salary</Button>
        </Step>
        <Step number={2} title="Add what you spend" text="Rent, food, anything.">
          <Button variant="outline" onClick={() => quickAdd.open({ kind: "expense", date })}>
            Add expense
          </Button>
        </Step>
      </ol>
    </div>
  );
}

function Step({
  number,
  title,
  text,
  children,
}: {
  number: number;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border p-3 max-sm:[&>button]:basis-full">
      <span
        aria-hidden
        className="num flex size-8 shrink-0 items-center justify-center rounded-full bg-muted font-semibold"
      >
        {number}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{text}</p>
      </div>
      {children}
    </li>
  );
}

/** Loading failed: never show ₹0 as if it were true. */
export function MonthError() {
  return (
    <div role="alert" className="flex flex-col items-center surface px-6 py-14 text-center">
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
