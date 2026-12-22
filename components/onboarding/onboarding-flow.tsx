"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { CardModeStep } from "@/components/onboarding/card-mode-step";
import { PlanStep } from "@/components/onboarding/plan-step";
import { SalaryStep } from "@/components/onboarding/salary-step";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useSession } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import type { Paise } from "@/types";

const STEPS = ["Salary", "Plan", "Credit card"] as const;

export function OnboardingFlow() {
  const router = useRouter();
  const { profile } = useSession();
  const [step, setStep] = useState(0);
  const [salary, setSalary] = useState<Paise | null>(profile.settings.monthlySalaryDefault);
  const [salaryIncomeId, setSalaryIncomeId] = useState<string | null>(null);
  const firstName = profile.displayName.split(" ")[0];

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 justify-center px-4 pt-2 pb-16 sm:pt-8">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
              Step {step + 1} of {STEPS.length}
              <span className="sr-only">: {STEPS[step]}</span>
            </p>
            <div className="flex gap-1.5" aria-hidden>
              {STEPS.map((label, i) => (
                <span
                  key={label}
                  className={cn(
                    "h-1 flex-1 rounded-full transition-colors duration-200",
                    i <= step ? "bg-primary" : "bg-muted",
                  )}
                />
              ))}
            </div>
          </div>

          <div key={step} className="animate-fade-in">
            {step === 0 ? (
              <SalaryStep
                greetingName={firstName}
                initialSalary={salary}
                incomeId={salaryIncomeId}
                onDone={(value, incomeId) => {
                  setSalary(value);
                  setSalaryIncomeId(incomeId);
                  // Without a salary there is nothing to plan yet.
                  setStep(value === null ? 2 : 1);
                }}
              />
            ) : null}
            {step === 1 && salary !== null ? (
              <PlanStep salary={salary} onBack={() => setStep(0)} onDone={() => setStep(2)} />
            ) : null}
            {step === 2 ? (
              <CardModeStep
                onBack={() => setStep(salary === null ? 0 : 1)}
                onDone={() => router.replace("/dashboard")}
              />
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
