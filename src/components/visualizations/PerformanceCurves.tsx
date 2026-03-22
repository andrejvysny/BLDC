import type { MotorInputs } from "@/types/motor-inputs";
import type {
  MotorDerived,
  PerformanceCurvePoint,
} from "@/types/motor-derived";
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface PerformanceCurvesProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  operatingSpeedFraction: number;
  onOperatingPointChange: (fraction: number) => void;
  chartHeight?: number;
}

interface TooltipPayloadEntry {
  name: string;
  value: number;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: number;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const rpm = label ?? 0;
  const torqueEntry = payload.find((p) => p.name === "Torque");
  const currentEntry = payload.find((p) => p.name === "Current");

  const torque = torqueEntry?.value ?? 0;
  const current = currentEntry?.value ?? 0;
  const power = (torque * rpm * Math.PI) / 30;

  return (
    <div className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs">
      <p className="text-slate-300 font-semibold mb-1">{rpm.toFixed(0)} RPM</p>
      {torqueEntry && (
        <p style={{ color: torqueEntry.color }}>
          Torque: {torque.toFixed(4)} N·m
        </p>
      )}
      {currentEntry && (
        <p style={{ color: currentEntry.color }}>
          Current: {current.toFixed(3)} A
        </p>
      )}
      <p className="text-slate-400">Power: {power.toFixed(2)} W</p>
    </div>
  );
}

// recharts onClick payload type
interface ChartClickData {
  activeLabel?: string | number;
}

export function PerformanceCurves({
  inputs: _inputs,
  derived,
  operatingSpeedFraction,
  onOperatingPointChange,
  chartHeight = 320,
}: PerformanceCurvesProps) {
  const activeTermination = derived.terminationAnalysis.active;
  const curve: PerformanceCurvePoint[] = activeTermination.performanceCurve;

  const maxTorqueRaw = Math.max(...curve.map((p) => p.torque_Nm));
  const useMNm = maxTorqueRaw < 0.1;
  const torqueScale = useMNm ? 1000 : 1;
  const torqueUnit = useMNm ? "mN·m" : "N·m";

  const data = curve.map((p) => ({
    rpm: p.rpm,
    torque: p.torque_Nm * torqueScale,
    current: p.phaseCurrentRms_A,
  }));

  const continuousTorqueLimit = activeTermination.maxTorque_Nm * torqueScale;

  // Operating point position from fraction
  const opRPM = operatingSpeedFraction * activeTermination.noLoadRPM;
  // Interpolate torque at opRPM from the curve
  const opTorqueScaled = (() => {
    if (curve.length === 0) return 0;
    const sorted = [...curve].sort((a, b) => a.rpm - b.rpm);
    const idx = sorted.findIndex((p) => p.rpm >= opRPM);
    if (idx <= 0) return (sorted[0]?.torque_Nm ?? 0) * torqueScale;
    if (idx >= sorted.length)
      return (sorted[sorted.length - 1]?.torque_Nm ?? 0) * torqueScale;
    const lo = sorted[idx - 1]!;
    const hi = sorted[idx]!;
    const t = hi.rpm === lo.rpm ? 0 : (opRPM - lo.rpm) / (hi.rpm - lo.rpm);
    return (lo.torque_Nm + t * (hi.torque_Nm - lo.torque_Nm)) * torqueScale;
  })();

  const handleChartClick = (chartData: ChartClickData) => {
    if (chartData?.activeLabel != null) {
      const rpm = Number(chartData.activeLabel);
      const fraction =
        activeTermination.noLoadRPM > 0
          ? rpm / activeTermination.noLoadRPM
          : 0.75;
      onOperatingPointChange(Math.max(0, Math.min(1, fraction)));
    }
  };

  return (
    <ResponsiveContainer width="100%" height={chartHeight}>
      <ComposedChart
        data={data}
        margin={{ top: 12, right: 68, bottom: 28, left: 12 }}
        onClick={handleChartClick}
        style={{ cursor: "crosshair" }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
        <XAxis
          dataKey="rpm"
          type="number"
          domain={[0, activeTermination.noLoadRPM]}
          tickCount={6}
          tickFormatter={(value: number) => Math.round(value).toString()}
          stroke="#94a3b8"
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          label={{
            value: "Speed (RPM)",
            position: "insideBottom",
            offset: -12,
            fill: "#94a3b8",
            fontSize: 11,
          }}
        />
        <YAxis
          yAxisId="torque"
          orientation="left"
          stroke="#3b82f6"
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          label={{
            value: torqueUnit,
            angle: -90,
            position: "insideLeft",
            offset: 8,
            fill: "#94a3b8",
            fontSize: 11,
          }}
        />
        <YAxis
          yAxisId="current"
          orientation="right"
          stroke="#ef4444"
          tick={{ fill: "#94a3b8", fontSize: 11 }}
          label={{
            value: "Branch / phase RMS current (A)",
            angle: 90,
            position: "insideRight",
            offset: 10,
            fill: "#94a3b8",
            fontSize: 11,
          }}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          verticalAlign="top"
          align="right"
          wrapperStyle={{ fontSize: 11, color: "#94a3b8", paddingBottom: 8 }}
        />
        <ReferenceLine
          yAxisId="torque"
          y={continuousTorqueLimit}
          stroke="#22c55e"
          strokeDasharray="6 3"
          label={{
            value: "Cont. limit",
            position: "right",
            fill: "#22c55e",
            fontSize: 10,
          }}
        />
        <Line
          yAxisId="torque"
          dataKey="torque"
          name="Torque"
          stroke="#3b82f6"
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 4 }}
        />
        <Line
          yAxisId="current"
          dataKey="current"
          name="Current"
          stroke="#ef4444"
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 4 }}
        />
        <ReferenceDot
          yAxisId="torque"
          x={opRPM}
          y={opTorqueScaled}
          r={7}
          fill="#f59e0b"
          stroke="#92400e"
          strokeWidth={1.5}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
