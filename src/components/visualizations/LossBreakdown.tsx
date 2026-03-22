import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type { OperatingPointResult } from "@/engine/compute-losses-at";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer,
} from "recharts";

interface LossBreakdownProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  operatingPointLosses?: OperatingPointResult;
  chartHeight?: number;
}

interface TooltipPayloadEntry {
  value: number;
  payload: { name: string; value: number; fill: string };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  totalLoss: number;
}

function CustomTooltip({ active, payload, totalLoss }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  if (!entry) return null;
  const pct =
    totalLoss > 0 ? ((entry.value / totalLoss) * 100).toFixed(1) : "0";
  return (
    <div className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-xs">
      <p className="text-slate-300 font-semibold">{entry.payload.name}</p>
      <p style={{ color: entry.payload.fill }}>
        {entry.value.toFixed(3)} W ({pct}%)
      </p>
    </div>
  );
}

export function LossBreakdown({
  inputs: _inputs,
  derived,
  operatingPointLosses,
  chartHeight: _chartHeight = 220,
}: LossBreakdownProps) {
  const activeTermination = derived.terminationAnalysis.active;
  const usingOpPoint = operatingPointLosses != null;

  const copperLoss = usingOpPoint
    ? operatingPointLosses.copperLoss_W
    : activeTermination.copperLoss_W;
  const ironLoss_tooth = usingOpPoint
    ? operatingPointLosses.ironLossTooth_W
    : activeTermination.ironLossTooth_W;
  const ironLoss_yoke = usingOpPoint
    ? operatingPointLosses.ironLossYoke_W
    : activeTermination.ironLossYoke_W;
  const mechLoss = usingOpPoint
    ? operatingPointLosses.mechLoss_W
    : activeTermination.mechLoss_W;
  const totalLoss = usingOpPoint
    ? operatingPointLosses.totalLoss_W
    : activeTermination.totalLoss_W;
  const efficiency = usingOpPoint
    ? operatingPointLosses.efficiency_pct
    : activeTermination.efficiency_pct;

  const lossData = [
    { name: "Copper", value: copperLoss, fill: "#f59e0b" },
    { name: "Iron (tooth)", value: ironLoss_tooth, fill: "#ef4444" },
    { name: "Iron (yoke)", value: ironLoss_yoke, fill: "#f97316" },
    { name: "Mechanical", value: mechLoss, fill: "#6b7280" },
  ];

  const opRPM = operatingPointLosses?.rpm;
  const opBranchCurrent = operatingPointLosses?.phaseCurrentRms_A;
  const opLineCurrent = operatingPointLosses?.lineCurrentRms_A;

  return (
    <div className="flex h-full flex-col pt-1">
      {usingOpPoint &&
      opRPM != null &&
      opBranchCurrent != null &&
      opLineCurrent != null ? (
        <p className="mb-2 text-xs text-slate-500">
          Operating point:{" "}
          <span className="text-amber-400">{opRPM.toFixed(0)} RPM</span>
          {" · "}
          <span className="text-red-400">
            {opBranchCurrent.toFixed(3)} A branch
          </span>
          {" · "}
          <span className="text-sky-400">
            {opLineCurrent.toFixed(3)} A line
          </span>
          {" · "}
          <span className="text-slate-300">
            {operatingPointLosses.termination === "delta" ? "Δ" : "Y"}
          </span>
        </p>
      ) : (
        <p className="mb-2 text-xs text-slate-500">
          Continuous operating point · {activeTermination.displayLabel}
        </p>
      )}
      <div className="mb-3 flex flex-wrap gap-4">
        <p className="text-xs text-slate-400">
          Total loss:{" "}
          <span className="text-amber-400 font-medium">
            {totalLoss.toFixed(3)} W
          </span>
        </p>
        <p className="text-xs text-slate-400">
          Efficiency:{" "}
          <span className="text-green-400 font-medium">
            {efficiency.toFixed(1)}%
          </span>
        </p>
      </div>
      <ResponsiveContainer
        width="100%"
        height="100%"
        className="min-h-0 flex-1"
      >
        <BarChart
          data={lossData}
          layout="vertical"
          margin={{ top: 4, right: 40, bottom: 4, left: 60 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#334155"
            horizontal={false}
          />
          <XAxis
            type="number"
            stroke="#94a3b8"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            label={{
              value: "Loss (W)",
              position: "insideBottom",
              offset: -2,
              fill: "#94a3b8",
              fontSize: 10,
            }}
          />
          <YAxis
            type="category"
            dataKey="name"
            stroke="#94a3b8"
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            width={56}
          />
          <Tooltip
            content={(props) => (
              <CustomTooltip
                active={props.active}
                payload={props.payload as TooltipPayloadEntry[] | undefined}
                totalLoss={totalLoss}
              />
            )}
            cursor={{ fill: "#1e293b" }}
          />
          <Bar dataKey="value" name="Loss" radius={[0, 3, 3, 0]}>
            {lossData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <div className="mt-3 flex flex-wrap gap-2">
        {lossData.map((entry) => (
          <div key={entry.name} className="flex items-center gap-1">
            <div
              className="w-2 h-2 rounded-sm flex-shrink-0"
              style={{ backgroundColor: entry.fill }}
            />
            <span className="text-xs text-slate-400">
              {entry.name}:{" "}
              <span className="text-slate-300">
                {totalLoss > 0
                  ? ((entry.value / totalLoss) * 100).toFixed(1)
                  : "0"}
                %
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
