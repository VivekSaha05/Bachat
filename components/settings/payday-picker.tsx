"use client";

import { ChoiceChip } from "@/components/entries/choice-chip";
import { PAYDAYS, type Payday } from "@/lib/payday";

const OPTIONS: Record<Payday, { title: string; text: string }> = {
  start: { title: "Start of the month", text: "First working day" },
  end: { title: "End of the month", text: "Last working day" },
};

/** When their salary arrives, which decides the month it counts in. */
export function PaydayPicker({
  value,
  onChange,
}: {
  value: Payday;
  onChange: (payday: Payday) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">When does your salary arrive?</legend>
      <div className="grid grid-cols-2 gap-2">
        {PAYDAYS.map((payday) => (
          <ChoiceChip
            key={payday}
            name="payday"
            value={payday}
            checked={value === payday}
            onChange={() => onChange(payday)}
            className="flex-col gap-0.5 px-2 py-2.5 text-center"
          >
            {OPTIONS[payday].title}
            <span className="text-[13px] font-normal text-muted-foreground">
              {OPTIONS[payday].text}
            </span>
          </ChoiceChip>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
        {value === "end"
          ? "Salary paid at the end of a month counts for the next month, when you spend it."
          : "Your salary counts for the month it arrives in."}
      </p>
    </fieldset>
  );
}
