"use client";

import { CalendarDays } from "lucide-react";
import { useRef, useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  addMonthsToKey,
  dateToISO,
  formatDate,
  formatMonthName,
  isoToDate,
  type ISODate,
  type MonthKey,
} from "@/lib/dates";
import {
  financialYearLabel,
  PERIOD_IDS,
  periodFor,
  periodLabel,
  type DateRange,
  type PeriodId,
} from "@/lib/period";
import { cn } from "@/lib/utils";

const pill = (selected: boolean) =>
  cn(
    "num flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:h-9 [&_svg]:size-4",
    selected
      ? "border-primary bg-primary font-semibold text-primary-foreground"
      : "bg-card hover:bg-accent",
  );

function labelFor(id: PeriodId, month: MonthKey): string {
  switch (id) {
    case "month":
      return formatMonthName(month, "long");
    case "last3":
      return "Last 3 months";
    case "last6":
      return "Last 6 months";
    case "last9":
      return "Last 9 months";
    case "fy":
      return financialYearLabel(month);
    case "custom":
      return "Pick dates";
    default:
      return id.toUpperCase();
  }
}

/** One row of pills. On a phone it scrolls sideways; on a computer it wraps. */
export function PeriodPicker({
  value,
  month,
  today,
  custom,
  weekStartsOn,
  onChange,
}: {
  value: PeriodId;
  month: MonthKey;
  today: ISODate;
  custom: DateRange;
  weekStartsOn: 0 | 1;
  onChange: (id: PeriodId, custom?: DateRange) => void;
}) {
  return (
    <div
      role="group"
      aria-label="How much time to show"
      className="no-scrollbar -mx-4 mb-4 flex scroll-px-4 gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 md:mx-0 md:flex-wrap md:px-0"
    >
      {PERIOD_IDS.filter((id) => id !== "custom").map((id) => {
        const range = periodLabel(periodFor(id, month, custom));
        const label = labelFor(id, month);
        return (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            aria-label={id === "month" ? range : `${label}, ${range}`}
            title={range}
            className={pill(value === id)}
            onClick={(event) => {
              onChange(id);
              event.currentTarget.scrollIntoView({ block: "nearest", inline: "center" });
            }}
          >
            {label}
          </button>
        );
      })}
      <DatesPill
        selected={value === "custom"}
        custom={custom}
        month={month}
        today={today}
        weekStartsOn={weekStartsOn}
        onPick={(range) => onChange("custom", range)}
      />
    </div>
  );
}

/** Two taps on a calendar: the first day, then the last. */
function DatesPill({
  selected,
  custom,
  month,
  today,
  weekStartsOn,
  onPick,
}: {
  selected: boolean;
  custom: DateRange;
  month: MonthKey;
  today: ISODate;
  weekStartsOn: 0 | 1;
  onPick: (range: DateRange) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [first, setFirst] = useState<ISODate | null>(null);
  const label = periodLabel({ ...custom, by: "date" });
  const shown = first ? { from: first, to: first } : selected ? custom : null;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setFirst(null);
      }}
    >
      <PopoverTrigger asChild>
        <button
          ref={trigger}
          type="button"
          aria-pressed={selected}
          aria-label={selected ? `${label}. Pick other dates` : "Pick dates"}
          className={pill(selected)}
        >
          <CalendarDays aria-hidden />
          {selected ? label : "Pick dates"}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end" collisionPadding={8}>
        <p className="num px-4 pt-3 text-sm font-medium" role="status">
          {first ? `From ${formatDate(first)}. Now pick the last day` : "Pick the first day"}
        </p>
        <Calendar
          mode="range"
          captionLayout="dropdown"
          className="[--cell-size:--spacing(10)]"
          startMonth={isoToDate(`${addMonthsToKey(month, -120)}-01`)}
          endMonth={isoToDate(`${addMonthsToKey(today.slice(0, 7), 12)}-01`)}
          defaultMonth={isoToDate(selected ? custom.from : `${month}-01`)}
          today={isoToDate(today)}
          weekStartsOn={weekStartsOn}
          selected={shown ? { from: isoToDate(shown.from), to: isoToDate(shown.to) } : undefined}
          onDayClick={(day) => {
            const date = dateToISO(day);
            if (first === null) {
              setFirst(date);
              return;
            }
            onPick(date < first ? { from: date, to: first } : { from: first, to: date });
            setOpen(false);
            setFirst(null);
            // The pill gets wider with the dates in it.
            requestAnimationFrame(() =>
              trigger.current?.scrollIntoView({ block: "nearest", inline: "end" }),
            );
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
