import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One tile of a joined sheet, with a title. */
export function Panel({
  title,
  action,
  className,
  children,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("min-w-0 bg-card p-5 sm:p-6", className)}>
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A small switch between a few ways to look at the same thing. */
export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  /** What is being switched, for screen readers. */
  label: string;
  /** `show` is what's drawn, when that isn't the label itself. */
  options: readonly { value: T; label: string; show?: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex rounded-xl bg-muted p-0.5" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "num flex h-8 items-center gap-1.5 rounded-[0.6rem] px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4",
            value === option.value
              ? "bg-card text-foreground shadow-card dark:bg-foreground/15"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.show ? (
            <>
              {option.show}
              <span className="sr-only">{option.label}</span>
            </>
          ) : (
            option.label
          )}
        </button>
      ))}
    </div>
  );
}
