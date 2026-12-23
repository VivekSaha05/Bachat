"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PlanLines, PlanPartCell } from "@/components/plan/plan-line";
import { TargetsForm } from "@/components/plan/targets-form";
import { TipList } from "@/components/plan/tip-list";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { FormDrawer, FormDrawerBody } from "@/components/ui/form-drawer";
import { useAddSalary } from "@/hooks/use-add-salary";
import { useSession } from "@/hooks/use-auth";
import { updateSettings } from "@/lib/firestore/profile";
import type { Plan, PlanTargets, Tip } from "@/lib/plan";
import { reportWrite } from "@/lib/report-write";
import { cn } from "@/lib/utils";

const TILE = "min-w-0 bg-card p-5 sm:p-6";

/** Their targets next to what really happened this month. */
export function MyPlan({
  plan,
  tips,
  isCurrent,
}: {
  plan: Plan | null;
  tips: readonly Tip[];
  isCurrent: boolean;
}) {
  const { uid, profile } = useSession();
  const addSalary = useAddSalary();
  const [editing, setEditing] = useState(false);
  const saved = profile.settings.plan ?? null;

  if (!plan) {
    return (
      <section className="surface px-6 py-12 text-center">
        <h2 className="text-lg font-semibold">Add your salary to see your plan</h2>
        <p className="mx-auto mt-1 max-w-sm text-[15px] text-muted-foreground">
          We&apos;ll show how much of it could go to needs, wants and savings.
        </p>
        <Button className="mt-5" onClick={addSalary}>
          Add salary
        </Button>
      </section>
    );
  }

  const save = (next: PlanTargets | null) => {
    reportWrite(updateSettings(uid, { plan: next }), "Couldn't save your targets");
    toast.success(next ? "Targets saved" : "Back to the suggested plan", {
      action: {
        label: "Undo",
        onClick: () =>
          reportWrite(updateSettings(uid, { plan: saved }), "Couldn't undo that change"),
      },
    });
  };

  return (
    <>
      <div className="tiles animate-rise grid-cols-1 lg:grid-cols-12">
        <section className={cn(TILE, isCurrent ? "lg:col-span-7" : "lg:col-span-12")}>
          <div className="mb-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-semibold">Your targets</h2>
              <p className="num mt-0.5 text-[15px] text-muted-foreground">
                From {plan.fromIncome ? "the" : "your usual salary of"}{" "}
                <span className="font-semibold text-foreground">
                  <Amount value={plan.base} />
                </span>
                {plan.fromIncome ? " you received" : ""}
              </p>
            </div>
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil aria-hidden /> Change
            </Button>
          </div>
          <PlanLines plan={plan} />
        </section>
        {isCurrent ? (
          <section className={cn(TILE, "lg:col-span-5")}>
            <h2 className="mb-4 font-semibold">For you</h2>
            <TipList tips={tips} />
          </section>
        ) : null}
        <section className={cn(TILE, "lg:col-span-12")}>
          <h2 className="mb-4 font-semibold">Inside your needs</h2>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-5">
            {plan.parts.map((part) => (
              <li key={part.id} className="min-w-0 max-lg:first:col-span-2">
                <PlanPartCell part={part} />
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="mt-4 max-w-3xl px-1 text-[13px] text-muted-foreground">
        {plan.isCustom
          ? "These are your own targets, used for every month. "
          : "These targets are a common starting point for your income. "}
        They&apos;re a general guide, not financial advice. Rent in a big city, a loan or a family
        to support can change what&apos;s right for you.
      </p>

      <FormDrawer
        open={editing}
        onOpenChange={setEditing}
        title="Change your targets"
        description="How much of your income goes to each part of your plan"
      >
        <FormDrawerBody>
          <TargetsForm
            base={plan.base}
            saved={saved}
            submitLabel="Save targets"
            onSubmit={(next) => {
              setEditing(false);
              if (next !== undefined) save(next);
            }}
            actions={
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            }
          />
        </FormDrawerBody>
      </FormDrawer>
    </>
  );
}
