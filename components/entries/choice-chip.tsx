import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A real radio button drawn as a chip, so arrow keys and screen readers just work. */
export function ChoiceChip({
  children,
  className,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { children: ReactNode }) {
  return (
    <label className="relative flex min-w-0 cursor-pointer">
      <input type="radio" className="peer absolute inset-0 size-full opacity-0" {...props} />
      <span
        className={cn(
          "pointer-events-none flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border bg-card px-3.5 text-sm font-medium transition-[color,background-color,border-color,transform] duration-150 peer-checked:border-primary peer-checked:bg-primary/[0.05] peer-checked:font-semibold peer-hover:bg-accent peer-checked:peer-hover:bg-primary/[0.05] peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 peer-active:scale-[0.97]",
          className,
        )}
      >
        {children}
      </span>
    </label>
  );
}
