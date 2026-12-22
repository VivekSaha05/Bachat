"use client";

import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { useMonth } from "@/hooks/use-month";
import { formatMonthLabel } from "@/lib/dates";

/** Placeholder for screens built in a later phase; keeps the shell and month switcher testable. */
export function ComingSoon({
  title,
  icon,
  phase,
  what,
}: {
  title: string;
  /** A rendered icon element (components can't be passed from server pages). */
  icon: ReactNode;
  phase: number;
  what: string;
}) {
  const { month } = useMonth();
  return (
    <>
      <PageHeader title={title} description={formatMonthLabel(month)} />
      <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
        <div
          aria-hidden
          className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground [&_svg]:size-6"
        >
          {icon}
        </div>
        <p className="font-medium">Coming in Phase {phase}</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{what}</p>
      </div>
    </>
  );
}
