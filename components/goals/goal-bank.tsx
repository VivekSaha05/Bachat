import { columnFills } from "@/lib/goals";
import { cn } from "@/lib/utils";

/** More columns than this get too thin to read. */
const MAX_COLUMNS = 12;
const TOP = 38;
const HEIGHT = 44;
const LEFT = 14;
const WIDTH = 92;

/**
 * A bank with one column for each month of the goal, filling up from the left as money goes in.
 * Drawn only: the amounts are always written next to it.
 */
export function GoalBank({
  months,
  pct,
  className,
}: {
  months: number;
  pct: number;
  className?: string;
}) {
  const count = Math.min(MAX_COLUMNS, Math.max(1, months));
  const gap = count > 8 ? 2 : count > 4 ? 4 : 8;
  // One or two months would make slabs, not columns.
  const width = Math.min(18, (WIDTH - gap * (count - 1)) / count);
  const start = LEFT + (WIDTH - (width * count + gap * (count - 1))) / 2;
  const fill = pct >= 1 ? "var(--success-fill)" : "var(--brand)";
  return (
    <svg viewBox="0 0 120 100" className={cn("shrink-0", className)} aria-hidden>
      <g fill="var(--foreground)">
        <path d="M58.6 3.4a3 3 0 0 1 2.8 0l50 24.1a1.8 1.8 0 0 1-.8 3.5H9.4a1.8 1.8 0 0 1-.8-3.5z" />
        <rect x="10" y="86" width="100" height="4" rx="1.5" />
        <rect x="5" y="92" width="110" height="5" rx="1.5" />
      </g>
      <circle cx="60" cy="19" r="5" fill="var(--card)" />
      {columnFills(pct, count).map((full, i) => {
        const x = start + i * (width + gap);
        const height = full * HEIGHT;
        return (
          <g key={i}>
            <rect x={x} y={TOP} width={width} height={HEIGHT} rx="1.5" fill="var(--track)" />
            {height > 0 ? (
              <rect
                x={x}
                y={TOP + HEIGHT - height}
                width={width}
                height={height}
                rx="1.5"
                fill={fill}
                className="animate-grow-y"
                style={{
                  transformBox: "fill-box",
                  transformOrigin: "bottom",
                  animationDelay: `${i * 60}ms`,
                }}
              />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
