"use client";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CREDIT_CARD_MODE_META, CREDIT_CARD_MODES, type CreditCardMode } from "@/lib/defaults";
import { cn } from "@/lib/utils";

function isMode(value: string): value is CreditCardMode {
  return (CREDIT_CARD_MODES as readonly string[]).includes(value);
}

export function CreditCardModePicker({
  value,
  onChange,
  disabled,
}: {
  value: CreditCardMode;
  onChange: (mode: CreditCardMode) => void;
  disabled?: boolean;
}) {
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => isMode(next) && onChange(next)}
      className="gap-3"
      aria-label="How you track your credit card"
      disabled={disabled}
    >
      {CREDIT_CARD_MODES.map((mode) => {
        const meta = CREDIT_CARD_MODE_META[mode];
        const id = `card-mode-${mode}`;
        const selected = value === mode;
        return (
          <label
            key={mode}
            htmlFor={id}
            className={cn(
              "flex cursor-pointer gap-3 rounded-xl border bg-card p-4 transition-colors duration-150",
              selected ? "border-primary ring-1 ring-primary" : "hover:bg-accent/60",
            )}
          >
            <RadioGroupItem id={id} value={mode} className="mt-0.5" />
            <span>
              <span className="block text-[15px] font-medium">{meta.title}</span>
              <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                {meta.description}
              </span>
            </span>
          </label>
        );
      })}
    </RadioGroup>
  );
}
