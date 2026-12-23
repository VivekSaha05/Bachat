"use client";

import { toast } from "sonner";
import { StepHeading } from "@/components/onboarding/step-heading";
import { TargetsForm } from "@/components/plan/targets-form";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-auth";
import { updateSettings } from "@/lib/firestore/profile";
import type { Paise } from "@/types";

export function PlanStep({
  salary,
  onBack,
  onDone,
}: {
  salary: Paise;
  onBack: () => void;
  onDone: () => void;
}) {
  const { uid, profile } = useSession();
  return (
    <div>
      <StepHeading
        title="Here\u2019s a simple plan for you"
        description="A common way to split a salary like yours. Keep it, or change it to fit your life."
      />
      <TargetsForm
        reveal
        base={salary}
        saved={profile.settings.plan ?? null}
        submitLabel="Continue"
        onSubmit={async (targets) => {
          // Nothing to store while they keep the suggestion.
          if (targets !== undefined) {
            try {
              await updateSettings(uid, { plan: targets });
            } catch {
              toast.error("Couldn't save your plan. Check your connection and try again.");
              return;
            }
          }
          onDone();
        }}
        actions={
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="ghost" onClick={onBack}>
              Back
            </Button>
            <Button type="button" variant="ghost" onClick={onDone}>
              Skip for now
            </Button>
          </div>
        }
      />
    </div>
  );
}
