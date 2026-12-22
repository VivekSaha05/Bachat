"use client";

import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { dateToISO, formatDate, isoToDate, yesterdayISO, type ISODate } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** Today and Yesterday chips, plus a calendar for any other day. */
export function DateField({
  value,
  onChange,
  today,
  weekStartsOn,
}: {
  value: ISODate;
  onChange: (date: ISODate) => void;
  today: ISODate;
  weekStartsOn: 0 | 1;
}) {
  const [open, setOpen] = useState(false);
  const yesterday = yesterdayISO(today);
  const other = value !== today && value !== yesterday;
  const chip = (selected: boolean) =>
    cn(
      "h-11 rounded-xl px-3.5",
      selected &&
        "border-primary bg-primary/10 text-link hover:bg-primary/10 hover:text-link dark:bg-primary/10",
    );

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Date">
      <Button
        type="button"
        variant="outline"
        className={chip(value === today)}
        aria-pressed={value === today}
        onClick={() => onChange(today)}
      >
        Today
      </Button>
      <Button
        type="button"
        variant="outline"
        className={chip(value === yesterday)}
        aria-pressed={value === yesterday}
        onClick={() => onChange(yesterday)}
      >
        Yesterday
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={chip(other)}
            aria-label={other ? `Date: ${formatDate(value)}. Pick another day` : "Pick another day"}
          >
            <CalendarDays aria-hidden />
            {other ? formatDate(value) : "Pick a day"}
          </Button>
        </PopoverTrigger>
        {/* no-drag: otherwise swiping the calendar would drag the drawer behind it. */}
        <PopoverContent className="w-auto p-0" align="end" collisionPadding={8} data-vaul-no-drag>
          <Calendar
            mode="single"
            required
            className="[--cell-size:--spacing(10)]"
            selected={isoToDate(value)}
            defaultMonth={isoToDate(value)}
            today={isoToDate(today)}
            weekStartsOn={weekStartsOn}
            onSelect={(date) => {
              onChange(dateToISO(date));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
