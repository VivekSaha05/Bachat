"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMonth } from "@/hooks/use-month";
import { formatMonthLabel, formatMonthName, type MonthKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

const MONTH_NUMBERS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));

export function MonthSwitcher({ className }: { className?: string }) {
  const { month, thisMonth, setMonth, previous, next, isCurrent } = useMonth();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(() => Number(month.slice(0, 4)));
  const label = formatMonthLabel(month);

  const pick = (key: MonthKey) => {
    setMonth(key);
    setOpen(false);
  };

  return (
    <div className={cn("flex items-center", className)}>
      <Button variant="ghost" size="icon-sm" onClick={previous} aria-label="Previous month">
        <ChevronLeft />
      </Button>

      <Popover
        open={open}
        onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (isOpen) setYear(Number(month.slice(0, 4)));
        }}
      >
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="min-w-[8.75rem] px-2 text-[15px] font-semibold tracking-tight"
            aria-label={`Showing ${label}. Choose a different month`}
          >
            {label}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="center" className="w-72 p-3">
          <div className="mb-2 flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setYear((y) => y - 1)}
              aria-label="Previous year"
            >
              <ChevronLeft />
            </Button>
            <span className="num text-sm font-semibold" aria-live="polite">
              {year}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setYear((y) => y + 1)}
              aria-label="Next year"
            >
              <ChevronRight />
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={`Months in ${year}`}>
            {MONTH_NUMBERS.map((mm) => {
              const key = `${year}-${mm}`;
              const selected = key === month;
              const isThisMonth = key === thisMonth;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => pick(key)}
                  aria-pressed={selected}
                  aria-label={`${formatMonthLabel(key)}${isThisMonth ? " (this month)" : ""}`}
                  className={cn(
                    "relative h-10 rounded-lg text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-accent",
                  )}
                >
                  {formatMonthName(key)}
                  {isThisMonth && !selected ? (
                    <span className="absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-primary" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {!isCurrent ? (
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-full"
              onClick={() => pick(thisMonth)}
            >
              Back to this month
            </Button>
          ) : null}
        </PopoverContent>
      </Popover>

      <Button variant="ghost" size="icon-sm" onClick={next} aria-label="Next month">
        <ChevronRight />
      </Button>
    </div>
  );
}
