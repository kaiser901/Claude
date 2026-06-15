"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import type { SeriesPoint } from "@/lib/metrics/engine";
import type { Unit } from "@/lib/format";
import { formatValue } from "@/lib/format";

interface Props {
  series: SeriesPoint[];
  chartType: "line" | "bar";
  unit: Unit;
  color: string;
}

function CustomTooltip({ active, payload, unit }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as SeriesPoint;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 shadow-lift">
      <div className="text-[11px] font-medium text-ink-faint">{p.label}</div>
      <div className="mt-0.5 text-sm font-semibold text-ink tnum">
        {formatValue(p.value, unit)}
      </div>
    </div>
  );
}

export function MetricChart({ series, chartType, unit, color }: Props) {
  const axisTick = { fill: "#A1A1AA", fontSize: 11 };
  const fmtY = (v: number) => formatValue(v, unit, true);

  const grid = (
    <CartesianGrid strokeDasharray="3 3" stroke="#ECECE8" vertical={false} />
  );
  const xAxis = (
    <XAxis
      dataKey="label"
      tick={axisTick}
      axisLine={false}
      tickLine={false}
      minTickGap={24}
    />
  );
  const yAxis = (
    <YAxis
      tick={axisTick}
      axisLine={false}
      tickLine={false}
      width={84}
      tickFormatter={fmtY}
    />
  );

  return (
    <ResponsiveContainer width="100%" height={340}>
      {chartType === "bar" ? (
        <BarChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          {grid}
          {xAxis}
          {yAxis}
          <Tooltip content={<CustomTooltip unit={unit} />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
          <Bar dataKey="value" radius={[5, 5, 0, 0]} maxBarSize={44}>
            {series.map((_, i) => (
              <Cell key={i} fill={color} fillOpacity={i === series.length - 1 ? 1 : 0.55} />
            ))}
          </Bar>
        </BarChart>
      ) : (
        <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="metricFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          {grid}
          {xAxis}
          {yAxis}
          <Tooltip content={<CustomTooltip unit={unit} />} cursor={{ stroke: color, strokeWidth: 1, strokeDasharray: "4 4" }} />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2.25}
            fill="url(#metricFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
          />
        </AreaChart>
      )}
    </ResponsiveContainer>
  );
}
