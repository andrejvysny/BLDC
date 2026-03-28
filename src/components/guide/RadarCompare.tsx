import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
} from "recharts";
import type { MotorDerived } from "@/types/motor-derived";
import type {
  GuideSnapshot,
  RadarConfig,
  OutputMetricKey,
} from "@/types/guide-types";
import { METRIC_INFO, METRIC_INFO_MAP } from "@/data/guide-metrics";

interface RadarCompareProps {
  derived: MotorDerived;
  snapshots: GuideSnapshot[];
  overlayIds: string[];
  radarConfig: RadarConfig;
  onAxesChange: (axes: OutputMetricKey[]) => void;
}

const OVERLAY_COLORS = ["#f59e0b", "#10b981", "#a855f7"] as const;

const MIN_AXES = 4;
const MAX_AXES = 8;

function normalize(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

function extractMetric(derived: MotorDerived, key: OutputMetricKey): number {
  return (derived as unknown as Record<string, number>)[key] ?? 0;
}

export function RadarCompare({
  derived,
  snapshots,
  overlayIds,
  radarConfig,
  onAxesChange,
}: RadarCompareProps) {
  const { selectedAxes } = radarConfig;

  function toggleAxis(key: OutputMetricKey) {
    if (selectedAxes.includes(key)) {
      if (selectedAxes.length <= MIN_AXES) return;
      onAxesChange(selectedAxes.filter((a) => a !== key));
    } else {
      if (selectedAxes.length >= MAX_AXES) return;
      onAxesChange([...selectedAxes, key]);
    }
  }

  const activeSnapshots = overlayIds
    .map((id) => snapshots.find((s) => s.id === id))
    .filter((s): s is GuideSnapshot => s !== undefined)
    .slice(0, OVERLAY_COLORS.length);

  // Build radar data: one entry per selected axis
  const radarData = selectedAxes.map((key) => {
    const info = METRIC_INFO_MAP[key];
    const currentVal = normalize(
      extractMetric(derived, key),
      info.fixedMin,
      info.fixedMax,
    );

    const point: Record<string, number | string> = {
      subject: info.label,
      current: currentVal,
    };

    activeSnapshots.forEach((snap, i) => {
      const raw = snap.metrics[key] ?? 0;
      point[`snap_${i}`] = normalize(raw, info.fixedMin, info.fixedMax);
    });

    return point;
  });

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
      {/* Axis picker */}
      <div className="mb-3 flex flex-wrap gap-1">
        {METRIC_INFO.map((m) => {
          const active = selectedAxes.includes(m.key);
          const atMax = selectedAxes.length >= MAX_AXES && !active;
          const atMin = selectedAxes.length <= MIN_AXES && active;
          const disabled = atMax || atMin;
          return (
            <button
              key={m.key}
              onClick={() => toggleAxis(m.key)}
              disabled={disabled}
              aria-pressed={active}
              className={[
                "rounded px-1.5 py-0.5 text-xs font-medium transition-colors",
                active
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-400 hover:bg-slate-600 hover:text-slate-200",
                disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer",
              ].join(" ")}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Radar chart */}
      <ResponsiveContainer width="100%" height={220}>
        <RadarChart
          data={radarData}
          margin={{ top: 8, right: 24, bottom: 8, left: 24 }}
        >
          <PolarGrid stroke="#334155" />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
          />

          {/* Current design — solid blue */}
          <Radar
            name="Current"
            dataKey="current"
            stroke="#3b82f6"
            strokeWidth={2}
            fill="#3b82f6"
            fillOpacity={0.2}
          />

          {/* Snapshot overlays */}
          {activeSnapshots.map((snap, i) => (
            <Radar
              key={snap.id}
              name={snap.name}
              dataKey={`snap_${i}`}
              stroke={OVERLAY_COLORS[i]}
              strokeWidth={1.5}
              strokeDasharray="5 3"
              fill={OVERLAY_COLORS[i]}
              fillOpacity={0.08}
            />
          ))}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
