import type {
  MotorDerived,
  PerformanceCurvePoint,
} from "@/types/motor-derived";
import { PrintSection, PrintSubsection } from "../PrintSection";
import { PrintResultRow } from "../PrintResultRow";
import { fmt, fmtSI } from "@/utils/format";
import {
  ComposedChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from "recharts";

interface Props {
  derived: MotorDerived;
}

const CHART_W = 680;
const CHART_H = 280;

const GRID = "#e2e8f0";
const AXIS = "#6b7280";
const TICK = { fill: "#374151", fontSize: 11 };
const LABEL_STYLE = { fill: "#4b5563", fontSize: 11 };

export function PerformanceSection({ derived }: Props) {
  const at = derived.terminationAnalysis.active;
  const curve: PerformanceCurvePoint[] = at.performanceCurve;

  const maxTorqueRaw = Math.max(...curve.map((p) => p.torque_Nm));
  const useMNm = maxTorqueRaw < 0.1;
  const tScale = useMNm ? 1000 : 1;
  const tUnit = useMNm ? "mN·m" : "N·m";

  const torqueData = curve.map((p) => ({
    rpm: p.rpm,
    torque: p.torque_Nm * tScale,
    current: p.phaseCurrentRms_A,
  }));

  const effData = curve.map((p) => ({
    rpm: p.rpm,
    efficiency: p.efficiency_pct,
  }));

  let peakEff = 0;
  let peakRPM = 0;
  for (const p of curve) {
    if (p.efficiency_pct > peakEff) {
      peakEff = p.efficiency_pct;
      peakRPM = p.rpm;
    }
  }

  const lossData = [
    { name: "Copper", value: at.copperLoss_W, fill: "#f59e0b" },
    { name: "Iron (tooth)", value: at.ironLossTooth_W, fill: "#ef4444" },
    { name: "Iron (yoke)", value: at.ironLossYoke_W, fill: "#f97316" },
    { name: "Mechanical", value: at.mechLoss_W, fill: "#6b7280" },
  ];

  return (
    <PrintSection title="Performance & Losses">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0 24px",
        }}
      >
        <div>
          <PrintSubsection title="Continuous Operating Point">
            <PrintResultRow
              label="No-load RPM"
              value={fmt(at.noLoadRPM, 0)}
              unit="RPM"
            />
            <PrintResultRow
              label="Operating RPM"
              value={fmt(at.operatingPointRPM, 0)}
              unit="RPM"
            />
            <PrintResultRow
              label="Operating torque"
              value={fmtSI(at.operatingPointTorque_Nm, "N·m")}
            />
            <PrintResultRow
              label="Output power"
              value={fmtSI(at.operatingPointPowerOut_W, "W")}
            />
            <PrintResultRow
              label="Phase current (RMS)"
              value={fmt(at.phaseCurrentRms_A, 3)}
              unit="A"
            />
            <PrintResultRow
              label="Line current (RMS)"
              value={fmt(at.lineCurrentRms_A, 3)}
              unit="A"
            />
            <PrintResultRow
              label="Max torque"
              value={fmtSI(at.maxTorque_Nm, "N·m")}
            />
            <PrintResultRow
              label="Peak power"
              value={fmtSI(at.peakPower_W, "W")}
            />
          </PrintSubsection>

          <PrintSubsection title="Thermal">
            <PrintResultRow
              label="Thermal resistance"
              value={fmt(derived.thermalResistance_KPerW, 1)}
              unit="K/W"
            />
            <PrintResultRow
              label="Temperature rise"
              value={fmt(derived.tempRise_C, 1)}
              unit="°C"
            />
            <PrintResultRow
              label="Est. winding temp"
              value={fmt(derived.estimatedWindingTemp_C, 0)}
              unit="°C"
            />
            <PrintResultRow
              label="Max continuous loss"
              value={fmt(derived.maxContinuousLoss_W, 2)}
              unit="W"
            />
          </PrintSubsection>
        </div>
        <div>
          <PrintSubsection title="Losses at Continuous OP">
            <PrintResultRow
              label="Copper loss"
              value={fmt(at.copperLoss_W, 3)}
              unit="W"
            />
            <PrintResultRow
              label="Iron loss (tooth)"
              value={fmt(at.ironLossTooth_W, 3)}
              unit="W"
            />
            <PrintResultRow
              label="Iron loss (yoke)"
              value={fmt(at.ironLossYoke_W, 3)}
              unit="W"
            />
            <PrintResultRow
              label="Mechanical loss"
              value={fmt(at.mechLoss_W, 3)}
              unit="W"
            />
            <PrintResultRow
              label="Total loss"
              value={fmt(at.totalLoss_W, 3)}
              unit="W"
            />
            <PrintResultRow
              label="Efficiency"
              value={fmt(at.efficiency_pct, 1)}
              unit="%"
            />
          </PrintSubsection>

          <PrintSubsection title="Dynamic Properties">
            <PrintResultRow
              label="Electrical time constant"
              value={fmtSI(derived.tauElectrical_s, "s")}
            />
            <PrintResultRow
              label="Mechanical time constant"
              value={fmtSI(derived.tauMechanical_s, "s")}
            />
            <PrintResultRow
              label="Rotor inertia"
              value={fmtSI(derived.rotorInertia_kgm2, "kg·m²")}
            />
            <PrintResultRow
              label="Skin depth"
              value={fmt(derived.skinDepth_mm, 3)}
              unit="mm"
            />
            <PrintResultRow
              label="AC resistance factor"
              value={fmt(derived.acResistanceFactor, 3)}
            />
            <PrintResultRow
              label="Cogging torque"
              value={fmtSI(derived.coggingTorque_Nm, "N·m")}
            />
          </PrintSubsection>
        </div>
      </div>

      {/* Performance curves chart */}
      <div className="chart-container">
        <h3 className="subsection-title">Torque-Speed & Current Curves</h3>
        <ComposedChart
          width={CHART_W}
          height={CHART_H}
          data={torqueData}
          margin={{ top: 8, right: 60, bottom: 24, left: 12 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
          <XAxis
            dataKey="rpm"
            type="number"
            domain={[0, at.noLoadRPM]}
            tickCount={6}
            tickFormatter={(v: number) => Math.round(v).toString()}
            stroke={AXIS}
            tick={TICK}
            label={{
              value: "Speed (RPM)",
              position: "insideBottom",
              offset: -12,
              ...LABEL_STYLE,
            }}
          />
          <YAxis
            yAxisId="torque"
            orientation="left"
            stroke="#2563eb"
            tick={TICK}
            label={{
              value: tUnit,
              angle: -90,
              position: "insideLeft",
              offset: 8,
              ...LABEL_STYLE,
            }}
          />
          <YAxis
            yAxisId="current"
            orientation="right"
            stroke="#dc2626"
            tick={TICK}
            label={{
              value: "Current (A)",
              angle: 90,
              position: "insideRight",
              offset: 10,
              ...LABEL_STYLE,
            }}
          />
          <Legend
            verticalAlign="top"
            align="right"
            wrapperStyle={{ fontSize: 11, color: "#374151", paddingBottom: 4 }}
          />
          <ReferenceLine
            yAxisId="torque"
            y={at.maxTorque_Nm * tScale}
            stroke="#16a34a"
            strokeDasharray="6 3"
            label={{
              value: "Cont. limit",
              position: "right",
              fill: "#16a34a",
              fontSize: 10,
            }}
          />
          <Line
            yAxisId="torque"
            dataKey="torque"
            name="Torque"
            stroke="#2563eb"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            yAxisId="current"
            dataKey="current"
            name="Current"
            stroke="#dc2626"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </div>

      {/* Efficiency curve */}
      <div className="chart-container">
        <h3 className="subsection-title">
          Efficiency Curve (peak {peakEff.toFixed(1)}% at {peakRPM.toFixed(0)}{" "}
          RPM)
        </h3>
        <AreaChart
          width={CHART_W}
          height={240}
          data={effData}
          margin={{ top: 8, right: 20, bottom: 24, left: 10 }}
        >
          <defs>
            <linearGradient id="effGradPrint" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
          <XAxis
            dataKey="rpm"
            type="number"
            domain={[0, at.noLoadRPM]}
            tickCount={6}
            tickFormatter={(v: number) => Math.round(v).toString()}
            stroke={AXIS}
            tick={TICK}
            label={{
              value: "Speed (RPM)",
              position: "insideBottom",
              offset: -12,
              ...LABEL_STYLE,
            }}
          />
          <YAxis
            domain={[0, 100]}
            stroke={AXIS}
            tick={TICK}
            label={{
              value: "Efficiency (%)",
              angle: -90,
              position: "insideLeft",
              offset: 10,
              ...LABEL_STYLE,
            }}
          />
          <ReferenceLine x={peakRPM} stroke="#9ca3af" strokeDasharray="4 3" />
          <Area
            dataKey="efficiency"
            stroke="#2563eb"
            strokeWidth={2}
            fill="url(#effGradPrint)"
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </div>

      {/* Loss breakdown */}
      <div className="chart-container">
        <h3 className="subsection-title">
          Loss Breakdown (total {at.totalLoss_W.toFixed(3)} W)
        </h3>
        <BarChart
          width={CHART_W}
          height={180}
          data={lossData}
          layout="vertical"
          margin={{ top: 4, right: 40, bottom: 4, left: 80 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={GRID}
            horizontal={false}
          />
          <XAxis
            type="number"
            stroke={AXIS}
            tick={TICK}
            label={{
              value: "Loss (W)",
              position: "insideBottom",
              offset: -2,
              ...LABEL_STYLE,
            }}
          />
          <YAxis
            type="category"
            dataKey="name"
            stroke={AXIS}
            tick={TICK}
            width={72}
          />
          <Bar
            dataKey="value"
            name="Loss"
            radius={[0, 3, 3, 0]}
            isAnimationActive={false}
          >
            {lossData.map((entry, i) => (
              <Cell key={i} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
        <div
          style={{
            display: "flex",
            gap: 12,
            marginTop: 4,
            fontSize: 11,
            color: "#4b5563",
          }}
        >
          {lossData.map((d) => (
            <span key={d.name}>
              <span
                style={{
                  display: "inline-block",
                  width: 8,
                  height: 8,
                  borderRadius: 2,
                  backgroundColor: d.fill,
                  marginRight: 4,
                }}
              />
              {d.name}:{" "}
              {at.totalLoss_W > 0
                ? ((d.value / at.totalLoss_W) * 100).toFixed(1)
                : "0"}
              %
            </span>
          ))}
        </div>
      </div>
    </PrintSection>
  );
}
