"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Amount } from "@/components/ui/amount";
import { useAmounts } from "@/hooks/use-amounts";
import { formatMonthLabel, formatMonthName } from "@/lib/dates";
import type { MonthTrend } from "@/lib/trends";

const SERIES = [
  { key: "received", label: "Received", color: "var(--chart-income)" },
  { key: "spent", label: "Spent", color: "var(--foreground)" },
  { key: "saved", label: "Saved", color: "var(--brand)" },
] as const;

/** Received, spent and saved next to each other, month by month. The table under it says the same. */
export default function TrendChart({ trend }: { trend: MonthTrend[] }) {
  const { hidden, formatAxis } = useAmounts();
  return (
    <div>
      <ul className="mb-3 flex gap-5 text-[13px] text-muted-foreground">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span className="size-2.5 rounded-[3px]" style={{ background: s.color }} aria-hidden />
            {s.label}
          </li>
        ))}
      </ul>
      <div className="h-56 lg:h-72" aria-hidden>
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 320, height: 224 }}
        >
          <BarChart
            data={trend}
            margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
            barGap={2}
            barCategoryGap="22%"
            maxBarSize={22}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="month"
              interval="preserveStartEnd"
              minTickGap={2}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
              tickMargin={8}
              tickFormatter={(month: string) => formatMonthName(month)}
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
              cursor={{ fill: "var(--muted)", stroke: "none", opacity: 0.7 }}
              isAnimationActive={false}
              content={({ active, label }) => {
                const month = trend.find((t) => t.month === label);
                if (!active || !month) return null;
                return (
                  <div className="num rounded-xl border bg-popover px-3 py-2 text-[13px] text-popover-foreground shadow-card">
                    <p className="mb-1 text-muted-foreground">{formatMonthLabel(month.month)}</p>
                    {SERIES.map((s) => (
                      <p key={s.key} className="flex items-center gap-2">
                        <span className="h-0.5 w-3 rounded-full" style={{ background: s.color }} />
                        <span className="font-semibold">
                          <Amount value={month[s.key]} />
                        </span>
                        <span className="text-muted-foreground">{s.label.toLowerCase()}</span>
                      </p>
                    ))}
                  </div>
                );
              }}
            />
            {SERIES.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                fill={s.color}
                radius={[4, 4, 0, 0]}
                isAnimationActive="auto"
                animationDuration={600}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
