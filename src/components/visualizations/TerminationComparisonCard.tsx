import type {
  MotorDerived,
  PerformanceCurvePoint,
  TerminationModeAnalysis,
} from "@/types";
import { fmt, fmtSI } from "@/utils/format";
import { formatCompact } from "@/utils/format-number";
import { getTerminationLongLabel } from "@/utils/termination";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface TerminationComparisonCardProps {
  derived: MotorDerived;
  onTerminationChange: (termination: "wye" | "delta") => void;
}

function interpolateTorque(
  curve: PerformanceCurvePoint[],
  rpm: number,
): number {
  if (curve.length === 0) return 0;
  if (rpm <= curve[0]!.rpm) return curve[0]!.torque_Nm;
  if (rpm >= curve[curve.length - 1]!.rpm) return 0;

  for (let index = 1; index < curve.length; index += 1) {
    const low = curve[index - 1]!;
    const high = curve[index]!;
    if (rpm <= high.rpm) {
      const t =
        high.rpm === low.rpm ? 0 : (rpm - low.rpm) / (high.rpm - low.rpm);
      return low.torque_Nm + t * (high.torque_Nm - low.torque_Nm);
    }
  }

  return 0;
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-xs font-mono text-slate-100">{value}</span>
    </div>
  );
}

function ComparisonColumn({
  mode,
  active,
  onClick,
}: {
  mode: TerminationModeAnalysis;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl border px-3 py-3 text-left transition-colors ${
        active
          ? "border-blue-500/40 bg-blue-500/10"
          : "border-slate-800 bg-slate-950/60 hover:border-slate-600 hover:bg-slate-900/60"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-200">
          {getTerminationLongLabel(mode.termination)}
        </p>
        {active ? (
          <span className="rounded-full border border-blue-400/40 bg-blue-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-200">
            Active
          </span>
        ) : null}
      </div>
      <MetricRow
        label="Kv (L-L RMS)"
        value={`${fmt(mode.kvLlRpmPerV, 0)} RPM/V`}
      />
      <MetricRow
        label="Ke (L-L RMS)"
        value={fmtSI(mode.keLlRms_VsPerRadMech, "V·s/rad", 3)}
      />
      <MetricRow
        label="Kt (line RMS)"
        value={fmtSI(mode.ktLineRms_NmPerA, "Nm/A", 3)}
      />
      <MetricRow
        label="Stall torque"
        value={`${fmt(mode.maxTorque_Nm * 1000, 1)} mN·m`}
      />
      <MetricRow
        label="Op. torque"
        value={`${fmt(mode.operatingPointTorque_Nm * 1000, 1)} mN·m`}
      />
      <MetricRow label="No-load" value={`${fmt(mode.noLoadRPM, 0)} RPM`} />
      <MetricRow
        label="Op. point"
        value={`${fmt(mode.operatingPointRPM, 0)} RPM`}
      />
      <MetricRow
        label="Line current"
        value={`${fmt(mode.lineCurrentRms_A, 2)} A`}
      />
      <MetricRow
        label="R terminal L-L"
        value={fmtSI(mode.terminalResistanceLl_Ohm, "Ω", 3)}
      />
      <MetricRow
        label="Vbranch,peak,max"
        value={`${fmt(mode.branchVoltagePeakAvailable_V, 2)} V`}
      />
    </button>
  );
}

export function TerminationComparisonCard({
  derived,
  onTerminationChange,
}: TerminationComparisonCardProps) {
  const { wye, delta, active } = derived.terminationAnalysis;
  const maxRPM = Math.max(wye.noLoadRPM, delta.noLoadRPM);
  const chartData = Array.from({ length: 41 }, (_, index) => {
    const rpm = (index / 40) * maxRPM;
    return {
      rpm,
      wyeTorque: interpolateTorque(wye.performanceCurve, rpm) * 1000,
      deltaTorque: interpolateTorque(delta.performanceCurve, rpm) * 1000,
    };
  });

  return (
    <div className="grid h-full gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* Left: comparison columns + note */}
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 grid-cols-2">
          <ComparisonColumn
            mode={wye}
            active={active.termination === "wye"}
            onClick={() => onTerminationChange("wye")}
          />
          <ComparisonColumn
            mode={delta}
            active={active.termination === "delta"}
            onClick={() => onTerminationChange("delta")}
          />
        </div>
        <p className="text-xs text-slate-500">
          Same physical winding, same branch current limit, different terminal
          mapping and branch-voltage ceiling.
        </p>
      </div>

      {/* Right: torque-speed chart */}
      <div className="min-h-0 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 8, right: 12, bottom: 24, left: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis
              dataKey="rpm"
              type="number"
              domain={[0, maxRPM]}
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              tickFormatter={(value: number) => formatCompact(value)}
              stroke="#94a3b8"
              label={{
                value: "Speed (RPM)",
                position: "insideBottom",
                offset: -10,
                fill: "#94a3b8",
                fontSize: 11,
              }}
            />
            <YAxis
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              stroke="#94a3b8"
              label={{
                value: "Torque (mN·m)",
                angle: -90,
                position: "insideLeft",
                offset: 10,
                fill: "#94a3b8",
                fontSize: 11,
              }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#475569",
                borderRadius: "0.5rem",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: 11, color: "#94a3b8" }} />
            <Line
              type="monotone"
              dataKey="wyeTorque"
              name="Star / Y"
              stroke="#38bdf8"
              strokeWidth={2.5}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="deltaTorque"
              name="Delta / Δ"
              stroke="#f59e0b"
              strokeWidth={2.5}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
