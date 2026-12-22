"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CreditCardModePicker } from "@/components/settings/credit-card-mode-picker";
import { StepHeading } from "@/components/onboarding/step-heading";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-auth";
import { completeOnboarding } from "@/lib/firestore/profile";
import type { CreditCardMode } from "@/types";

export function CardModeStep({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const { uid, profile } = useSession();
  const [mode, setMode] = useState<CreditCardMode>(profile.settings.creditCardMode);
  const [saving, setSaving] = useState<"finish" | "skip" | null>(null);

  const finish = async (chosen?: CreditCardMode) => {
    setSaving(chosen ? "finish" : "skip");
    try {
      await completeOnboarding(uid, chosen);
      onDone();
    } catch {
      setSaving(null);
      toast.error("Couldn't finish setting up. Check your connection and try again.");
    }
  };

  return (
    <div>
      <StepHeading
        title="How do you use your credit card?"
        description="This keeps card spending from being counted twice. No card? Just skip this."
      />
      <CreditCardModePicker value={mode} onChange={setMode} />

      <div className="mt-8 flex flex-col gap-2">
        <Button size="lg" onClick={() => void finish(mode)} disabled={saving !== null}>
          {saving === "finish" ? <Loader2 className="animate-spin" aria-hidden /> : null}
          Finish setup
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" onClick={onBack} disabled={saving !== null}>
            Back
          </Button>
          <Button variant="ghost" onClick={() => void finish()} disabled={saving !== null}>
            {saving === "skip" ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Skip for now
          </Button>
        </div>
      </div>
    </div>
  );
}
