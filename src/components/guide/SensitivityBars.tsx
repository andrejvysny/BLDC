import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
  ResponsiveContainer,
  LabelList,
} from "recharts";
import type {
  SensitivityMatrix,
  GuideParamKey,
  OutputMetricKey,
} from "@/types/guide-types";
import { METRIC_INFO_MAP } from "@/data/guide-metrics";

interface SensitivityBarsProps {
  sensitivity: SensitivityMatrix;
  selectedParam: GuideParamKey;
}

interface BarEntry {
  label: string;
  value: number;
  absValue: number;
  formatted: string;
}

function formatDelta(v: number): string {
  const sign = v >= 0 ? "+" : "";
  return `${sign}${v.toFixed(1)}%`;
}

function buildEntries(deltas: Record<OutputMetricKey, number>): BarEntry[] {
  return (Object.entries(deltas) as [OutputMetricKey, number][])
    .map(([key, value]) => ({
      label: METRIC_INFO_MAP[key]?.label ?? key,
      value,
      absValue: Math.abs(value),
      formatted: formatDelta(value),
    }))
    .sort((a, b) => b.absValue - a.absValue);
}

export function SensitivityBars({
  sensitivity,
  selectedParam,
}: SensitivityBarsProps) {
  const continuousEntry = sensitivity.continuous.find(
    (e) => e.param === selectedParam,
  );
  const discreteEntry = sensitivity.discrete.find(
    (e) => e.param === selectedParam,
  );

  const entry = continuousEntry ?? discreteEntry;

  if (!entry) {
    return (
      <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
        <p className="text-sm text-slate-500">
          No sensitivity data for this parameter.
        </p>
      </div>
    );
  }

  const subheading =
    entry.kind === "continuous" ? "Per 10% increase" : entry.stepLabel;

  const entries = buildEntries(entry.deltas).slice(0, 10);

  // Chart height scales with number of bars
  const chartHeight = Math.max(180, entries.length * 28);

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {subheading}
      </p>

      <ResponsiveContainer width="100%" height={chartHeight}>
        <BarChart
          layout="vertical"
          data={entries}
          margin={{ top: 4, right: 44, bottom: 4, left: 4 }}
        >
          <XAxis
            type="number"
            tick={{ fill: "#94a3b8", fontSize: 10 }}
            tickFormatter={(v: number) => `${v > 0 ? "+" : ""}${v.toFixed(0)}%`}
            axisLine={{ stroke: "#334155" }}
            tickLine={{ stroke: "#334155" }}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={70}
            tick={{ fill: "#cbd5e1", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Bar dataKey="value" radius={[0, 2, 2, 0]} isAnimationActive={false}>
            {entries.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.value >= 0 ? "#22c55e" : "#ef4444"}
              />
            ))}
            <LabelList
              dataKey="formatted"
              position="right"
              style={{ fill: "#94a3b8", fontSize: 10 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
