"use client";

import { CircleCheck, Lightbulb, TriangleAlert } from "lucide-react";
import { useQuickAdd } from "@/components/quick-add/quick-add-provider";
import { AmountText } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { useAddSalary } from "@/hooks/use-add-salary";
import { useAmounts } from "@/hooks/use-amounts";
import type { Tip } from "@/lib/plan";
import { cn } from "@/lib/utils";

const TONES = {
  good: { icon: CircleCheck, className: "text-success" },
  warn: { icon: TriangleAlert, className: "text-warning" },
  todo: { icon: Lightbulb, className: "text-link" },
} as const;

export function TipList({ tips }: { tips: readonly Tip[] }) {
  const quickAdd = useQuickAdd();
  const addSalary = useAddSalary();
  const { maskText } = useAmounts();
  const actions = {
    addSalary: { label: "Add salary", run: addSalary },
    addSaving: { label: "Add savings", run: () => quickAdd.open({ kind: "saving" }) },
  };

  if (tips.length === 0) {
    return (
      <p className="text-[15px] text-muted-foreground">
        You&apos;re on track. Nothing needs your attention right now.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-5">
      {tips.map((tip) => {
        const { icon: Icon, className } = TONES[tip.tone];
        const action = tip.action ? actions[tip.action] : null;
        return (
          <li key={tip.id} className="num flex gap-3">
            <Icon className={cn("mt-0.5 size-5 shrink-0", className)} aria-hidden />
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">
                <AmountText>{maskText(tip.title)}</AmountText>
              </h3>
              <p className="mt-0.5 text-[15px] text-muted-foreground">
                <AmountText>{maskText(tip.text)}</AmountText>
              </p>
              {action ? (
                <Button className="mt-2.5" size="sm" variant="outline" onClick={action.run}>
                  {action.label}
                </Button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
