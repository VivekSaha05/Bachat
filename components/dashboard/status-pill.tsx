import type { BudgetStatus } from "@/lib/calc";
import { cn } from "@/lib/utils";

const STATUS: Record<BudgetStatus, { label: string; className: string }> = {
  none: { label: "No budget", className: "bg-muted text-muted-foreground" },
  onTrack: { label: "On track", className: "bg-success-soft text-success" },
  nearLimit: { label: "Near limit", className: "bg-warning-soft text-warning" },
  over: { label: "Over budget", className: "bg-danger-soft text-danger" },
  goalMet: { label: "Goal met", className: "bg-success-soft text-success" },
  belowGoal: { label: "Below goal", className: "bg-warning-soft text-warning" },
};

export function StatusPill({ status }: { status: BudgetStatus }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        STATUS[status].className,
      )}
    >
      {STATUS[status].label}
    </span>
  );
}
