"use client";

import { Amount, AmountText } from "@/components/ui/amount";
import { useAmounts } from "@/hooks/use-amounts";
import { PLAN_IDS, type Plan, type PlanId, type PlanLine, type PlanPart } from "@/lib/plan";
import { cn } from "@/lib/utils";

const DONE: Record<PlanId, string> = {
  needs: "spent",
  wants: "spent",
  sip: "invested",
  emergency: "saved",
  other: "saved",
};

/** "45% spent / 50% target", a bar towards the target, and the same in rupees. */
export function PlanLineRow({ line, group }: { line: PlanLine; group: PlanId }) {
  const { formatINR } = useAmounts();
  const saving = group !== "needs" && group !== "wants";
  const { over } = line;
  const reached = saving && line.left <= 0;
  const used = line.target > 0 ? Math.min(1, line.actual / line.target) : line.actual > 0 ? 1 : 0;
  const gap = formatINR(Math.abs(line.left));
  const note = saving
    ? reached
      ? line.target > 0
        ? "Target reached"
        : "No target"
      : `${gap} to go`
    : line.left >= 0
      ? `${gap} left`
      : over
        ? `${gap} over`
        : `${gap} above the usual`;
  return (
    <div className="num min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className={"min-w-0 text-[15px] font-semibold"}>{line.label}</span>
        <span className="shrink-0 text-sm text-muted-foreground">
          <span
            className={cn("text-[15px] font-semibold", over ? "text-danger" : "text-foreground")}
          >
            {Math.round(line.actualPct)}% {DONE[group]}
          </span>{" "}
          / {line.pct}% target
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className={cn(
            "h-full origin-left animate-grow-x rounded-full",
            over ? "bg-danger-fill" : reached ? "bg-success-fill" : "bg-brand",
          )}
          style={{ width: `${used * 100}%` }}
        />
      </div>
      <div className="mt-1.5 flex justify-between gap-3 text-sm text-muted-foreground">
        <p>
          <Amount value={line.actual} /> of <Amount value={line.target} />
        </p>
        <p
          className={cn(
            "shrink-0",
            over && "font-semibold text-danger",
            reached && line.target > 0 && "font-semibold text-success",
          )}
        >
          <AmountText>{note}</AmountText>
        </p>
      </div>
    </div>
  );
}

/** All five targets, for Home. */
export function PlanLines({ plan }: { plan: Plan }) {
  return (
    <div className="flex flex-col gap-5">
      {PLAN_IDS.map((id) => (
        <PlanLineRow key={id} line={plan.groups[id]} group={id} />
      ))}
    </div>
  );
}

/** One part of Needs, small enough to sit five in a row. */
export function PlanPartCell({ part }: { part: PlanPart }) {
  const { formatINR } = useAmounts();
  const { over } = part;
  const used = part.target > 0 ? Math.min(1, part.actual / part.target) : part.actual > 0 ? 1 : 0;
  const gap = formatINR(Math.abs(part.left));
  return (
    <div className="num flex h-full min-w-0 flex-col">
      <p className="text-sm text-muted-foreground">{part.label}</p>
      <p className="mt-auto pt-1 text-lg font-semibold">
        <Amount value={part.actual} />
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className={cn(
            "h-full origin-left animate-grow-x rounded-full",
            over ? "bg-danger-fill" : "bg-brand",
          )}
          style={{ width: `${used * 100}%` }}
        />
      </div>
      <p className={cn("mt-1.5 text-[13px] text-muted-foreground", over && "text-danger")}>
        <AmountText>
          {part.left >= 0 ? `${gap} left` : over ? `${gap} over` : `${gap} above usual`}
        </AmountText>
      </p>
    </div>
  );
}
