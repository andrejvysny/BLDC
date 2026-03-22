import type { MotorInputs } from "@/types/motor-inputs";
import type {
  MotorDerived,
  PerformanceCurvePoint,
} from "@/types/motor-derived";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceDot,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

interface EfficiencyCurveProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  chartHeight?: number;
}

interface TooltipPayloadEntry {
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
  return (
    <div className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs">
      <p className="text-slate-300 font-semibold">
        {(label ?? 0).toFixed(0)} RPM
      </p>
      <p className="text-blue-400">
        Efficiency: {(payload[0]?.value ?? 0).toFixed(1)}%
      </p>
    </div>
  );
}

export function EfficiencyCurve({
  inputs: _inputs,
  derived,
  chartHeight = 320,
}: EfficiencyCurveProps) {
  const activeTermination = derived.terminationAnalysis.active;
  const curve: PerformanceCurvePoint[] = activeTermination.performanceCurve;

  const data = curve.map((p) => ({
    rpm: p.rpm,
    efficiency: p.efficiency_pct,
  }));

  // Find peak efficiency point
  let peakEff = 0;
  let peakRPM = 0;
  for (const p of curve) {
    if (p.efficiency_pct > peakEff) {
      peakEff = p.efficiency_pct;
      peakRPM = p.rpm;
    }
  }

  return (
    <div className="flex h-full flex-col">
      <p className="mb-3 text-xs text-slate-400">
        Peak:{" "}
        <span className="font-medium text-blue-400">{peakEff.toFixed(1)}%</span>{" "}
        at <span className="text-slate-300">{peakRPM.toFixed(0)} RPM</span>
      </p>
      <ResponsiveContainer width="100%" height={chartHeight}>
        <AreaChart
          data={data}
          margin={{ top: 8, right: 20, bottom: 28, left: 10 }}
        >
          <defs>
            <linearGradient id="effGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
            </linearGradient>
          </defs>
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
            domain={[0, 100]}
            stroke="#94a3b8"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            label={{
              value: "Efficiency (%)",
              angle: -90,
              position: "insideLeft",
              offset: 10,
              fill: "#94a3b8",
              fontSize: 11,
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine
            x={peakRPM}
            stroke="#6b7280"
            strokeDasharray="4 3"
            label={{
              value: `${peakEff.toFixed(1)}%`,
              position: "top",
              fill: "#93c5fd",
              fontSize: 10,
            }}
          />
          <Area
            dataKey="efficiency"
            name="Efficiency"
            stroke="#3b82f6"
            strokeWidth={2.5}
            fill="url(#effGradient)"
            dot={false}
            activeDot={{ r: 4, fill: "#3b82f6" }}
          />
          <ReferenceDot
            x={peakRPM}
            y={peakEff}
            r={5}
            fill="#3b82f6"
            stroke="#1e40af"
            strokeWidth={1.5}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
