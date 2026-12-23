"use client";

import { useId } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Amount } from "@/components/ui/amount";
import { useAmounts } from "@/hooks/use-amounts";
import type { SpendingPace } from "@/lib/calc";
import { formatDayMonth, formatMonthName, type MonthKey } from "@/lib/dates";

const lastPrevious = (pace: SpendingPace) =>
  pace.points.findLast((p) => p.previous !== null)?.day ?? null;

/** Running total of spending, with last month as a dashed line to race against. */
export default function PaceChart({
  pace,
  month,
  previousMonth,
}: {
  pace: SpendingPace;
  month: MonthKey;
  previousMonth: MonthKey;
}) {
  const id = useId();
  const { hidden, formatINR, formatAxis } = useAmounts();
  const compared = pace.difference !== null;
  const last = pace.points.length;
  // Every third day gives a smooth line; each point on it is still a real running total.
  const points = pace.points.filter(
    (p) => p.day % 3 === 1 || p.day === pace.day || p.day === last || p.day === lastPrevious(pace),
  );

  return (
    <div>
      <ul className="mb-3 flex gap-5 text-[13px] text-muted-foreground">
        <li className="flex items-center gap-2">
          <span className="h-0.5 w-5 rounded-full bg-brand" aria-hidden />
          {formatMonthName(month, "long")}
        </li>
        {compared ? (
          <li className="flex items-center gap-2">
            <span className="w-5 border-t-2 border-dashed border-muted-foreground/70" aria-hidden />
            {formatMonthName(previousMonth, "long")}
          </li>
        ) : null}
      </ul>
      <div className="h-56 lg:h-80" aria-hidden>
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 320, height: 208 }}
        >
          <ComposedChart
            data={points}
            margin={{ top: 36, right: 10, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <defs>
              <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.16} />
                <stop offset="100%" stopColor="var(--brand)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="day"
              type="number"
              domain={[1, last]}
              ticks={[1, 7, 14, 21, last]}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
              tickMargin={8}
            />
            <YAxis
              width={hidden ? 10 : 52}
              tickCount={4}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
              tickFormatter={(value: number) => formatAxis(value)}
            />
            <Tooltip
              cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }}
              content={({ active, label }) => {
                const point = pace.points[Number(label) - 1];
                if (!active || !point) return null;
                const day = String(point.day).padStart(2, "0");
                return (
                  <div className="num rounded-xl border bg-popover px-3 py-2 text-[13px] text-popover-foreground shadow-card">
                    {point.current !== null ? (
                      <p>
                        <span className="font-semibold">
                          <Amount value={point.current} />
                        </span>{" "}
                        <span className="text-muted-foreground">
                          by {formatDayMonth(`${month}-${day}`)}
                        </span>
                      </p>
                    ) : null}
                    {point.previous !== null ? (
                      <p>
                        <span className="font-semibold">
                          <Amount value={point.previous} />
                        </span>{" "}
                        <span className="text-muted-foreground">
                          by {formatDayMonth(`${previousMonth}-${day}`)}
                        </span>
                      </p>
                    ) : null}
                  </div>
                );
              }}
            />
            {compared ? (
              <Line
                dataKey="previous"
                type="monotone"
                stroke="var(--muted-foreground)"
                strokeOpacity={0.7}
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
            ) : null}
            <Area
              dataKey="current"
              type="monotone"
              stroke="var(--brand)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={`url(#${id}-fill)`}
              dot={false}
              activeDot={{ r: 5, fill: "var(--brand)", stroke: "var(--card)", strokeWidth: 2 }}
              isAnimationActive="auto"
              animationDuration={900}
            />
            <ReferenceDot
              x={pace.day}
              y={pace.current}
              r={5}
              fill="var(--brand)"
              stroke="var(--card)"
              strokeWidth={2}
              label={({ viewBox }) =>
                hidden ? null : <TotalLabel viewBox={viewBox} text={formatINR(pace.current)} />
              }
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** The running total, in a small pill above today's point. */
function TotalLabel({ viewBox, text }: { viewBox?: unknown; text: string }) {
  if (typeof viewBox !== "object" || viewBox === null) return null;
  const { x, y, width = 0 } = viewBox as { x?: number; y?: number; width?: number };
  if (typeof x !== "number" || typeof y !== "number") return null;
  const w = text.length * 8 + 20;
  // Sits to the left of its point, so it never runs off the right edge.
  const centre = x + width / 2;
  const left = Math.max(56, centre - w + 14);
  return (
    <g className="num" pointerEvents="none">
      <rect
        x={left}
        y={y - 32}
        width={w}
        height={26}
        rx={9}
        fill="var(--popover)"
        stroke="var(--border)"
      />
      <text
        x={left + w / 2}
        y={y - 14.5}
        textAnchor="middle"
        fill="var(--popover-foreground)"
        fontSize={13}
        fontWeight={700}
      >
        {text}
      </text>
    </g>
  );
}
