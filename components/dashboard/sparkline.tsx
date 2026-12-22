import { useId } from "react";

const HEIGHT = 40;

/** Smooth line through every few days. Decorative: the card above it carries the numbers. */
export function Sparkline({ values, color }: { values: readonly number[]; color: string }) {
  const id = useId();
  const picked = values.filter((_, i) => i % 3 === 0 || i === values.length - 1);
  const points = picked.length > 1 ? picked : [0, ...picked, ...picked];
  const low = Math.min(...points);
  const range = Math.max(...points) - low || 1;
  const at = points.map((value, i) => ({
    x: (i / (points.length - 1)) * 100,
    y: HEIGHT - 3 - ((value - low) / range) * (HEIGHT - 8),
  }));
  // Horizontal tangents at every point, so the curve never overshoots a real value.
  const line = at
    .map((p, i) => {
      const before = at[i - 1];
      if (!before) return `M${p.x} ${p.y}`;
      const middle = (before.x + p.x) / 2;
      return `C${middle} ${before.y} ${middle} ${p.y} ${p.x} ${p.y}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 100 ${HEIGHT}`}
      preserveAspectRatio="none"
      className="block h-16 w-full animate-reveal"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={`${line} V${HEIGHT} H0 Z`} fill={`url(#${id})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
