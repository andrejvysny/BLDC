import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { MAGNET_GRADES } from "@/data/magnet-grades";
import {
  fontSize,
  useDiagramLayout,
} from "./shared/diagram-layout";

interface BHCurveProps {
  inputs: MotorInputs;
  derived: MotorDerived;
}

const WIDTH = 520;
const HEIGHT = 360;
const PAD_LEFT = 62;
const PAD_RIGHT = 24;
const PAD_TOP = 24;
const PAD_BOTTOM = 48;

const PLOT_W = WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = HEIGHT - PAD_TOP - PAD_BOTTOM;

function toSvgX(H_kAm: number, Hci_max: number): number {
  // X maps from -Hci_max (left) to 0 (right)
  return PAD_LEFT + ((H_kAm + Hci_max) / Hci_max) * PLOT_W;
}

function toSvgY(B: number, Br_max: number): number {
  // Y maps from 0 (bottom) to Br_max (top)
  return PAD_TOP + PLOT_H - (B / Br_max) * PLOT_H;
}

export function BHCurve({ inputs, derived }: BHCurveProps) {
  const { containerRef, size, labelScale } = useDiagramLayout({
    compactWidth: 520,
    wideWidth: 860,
    compactHeight: 260,
    wideAspect: 1.65,
  });
  const grade = MAGNET_GRADES[inputs.magnetGrade];
  const Br_20 = grade.Br;
  // Hci in MAGNET_GRADES is in kA/m
  const Hci_20_kAm = grade.Hci;

  const Br_temp = derived.Br_temp;
  // Hci_temp is in kA/m per spec
  const Hci_temp_kAm = derived.Hci_temp;

  const Br_max = Math.max(Br_20, Br_temp) * 1.1;
  const Hci_max = Math.max(Hci_20_kAm, Hci_temp_kAm) * 1.1;

  // Operating point: H_operating is in A/m, convert to kA/m
  const H_op_kAm = derived.H_operating / 1000;
  const B_op = derived.B_operating;

  // Grid lines
  const H_ticks = 5;
  const B_ticks = 5;
  const hTickStep = Hci_max / H_ticks;
  const bTickStep = Br_max / B_ticks;

  const xGridLines: number[] = [];
  for (let i = 0; i <= H_ticks; i++) {
    xGridLines.push(-i * hTickStep);
  }
  const yGridLines: number[] = [];
  for (let i = 0; i <= B_ticks; i++) {
    yGridLines.push(i * bTickStep);
  }

  // Load line: passes through origin (H=0, B=0) with slope in T/(kA/m)
  // slope = derived.loadLineSlope (B/H in T/(A/m)), convert to T/(kA/m) = slope * 1000
  const slope_kAm = derived.loadLineSlope * 1000;
  // Line from origin to some extent — use Hci_max extent
  const loadLineEndH = -Hci_max;
  const loadLineEndB = Math.max(0, slope_kAm * -Hci_max);

  const demagWarning = derived.demagMargin_pct < 20;
  const opX = toSvgX(H_op_kAm, Hci_max);
  const opY = toSvgY(B_op, Br_max);
  const compact = size === "compact";
  const opLabelX = opX > PAD_LEFT + PLOT_W * 0.62 ? opX - 14 : opX + 14;
  const opTextAnchor = opLabelX < opX ? "end" : "start";
  const opLabelY = opY < PAD_TOP + PLOT_H * 0.3 ? opY + 18 : opY - 10;

  return (
    <div ref={containerRef} className="flex h-full flex-col">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="min-h-0 flex-1 w-full"
        aria-label="B-H curve diagram"
      >
        {/* Grid lines */}
        {xGridLines.map((H) => {
          const x = toSvgX(H, Hci_max);
          return (
            <line
              key={`xg-${H}`}
              x1={x}
              y1={PAD_TOP}
              x2={x}
              y2={PAD_TOP + PLOT_H}
              stroke="#334155"
              strokeWidth={1}
            />
          );
        })}
        {yGridLines.map((B) => {
          const y = toSvgY(B, Br_max);
          return (
            <line
              key={`yg-${B}`}
              x1={PAD_LEFT}
              y1={y}
              x2={PAD_LEFT + PLOT_W}
              y2={y}
              stroke="#334155"
              strokeWidth={1}
            />
          );
        })}

        {/* Axes */}
        <line
          x1={PAD_LEFT}
          y1={PAD_TOP + PLOT_H}
          x2={PAD_LEFT + PLOT_W}
          y2={PAD_TOP + PLOT_H}
          stroke="#94a3b8"
          strokeWidth={1.5}
        />
        <line
          x1={PAD_LEFT + PLOT_W}
          y1={PAD_TOP}
          x2={PAD_LEFT + PLOT_W}
          y2={PAD_TOP + PLOT_H}
          stroke="#94a3b8"
          strokeWidth={1.5}
        />

        {/* X-axis tick labels (displayed as positive values, decreasing left to right) */}
        {xGridLines.map((H) => {
          const x = toSvgX(H, Hci_max);
          const label = Math.abs(H).toFixed(0);
          return (
            <text
              key={`xl-${H}`}
              x={x}
              y={PAD_TOP + PLOT_H + 14}
              textAnchor="middle"
              fontSize={fontSize(11, labelScale)}
              fill="#94a3b8"
            >
              {label}
            </text>
          );
        })}

        {/* Y-axis tick labels */}
        {yGridLines.map((B) => {
          const y = toSvgY(B, Br_max);
          return (
            <text
              key={`yl-${B}`}
              x={PAD_LEFT - 5}
              y={y + 3}
              textAnchor="end"
              fontSize={fontSize(11, labelScale)}
              fill="#94a3b8"
            >
              {B.toFixed(1)}
            </text>
          );
        })}

        {/* Axis labels */}
        <text
          x={PAD_LEFT + PLOT_W / 2}
          y={HEIGHT - 4}
          textAnchor="middle"
          fontSize={fontSize(12, labelScale)}
          fill="#94a3b8"
        >
          H (kA/m)
        </text>
        <text
          x={14}
          y={PAD_TOP + PLOT_H / 2}
          textAnchor="middle"
          fontSize={fontSize(12, labelScale)}
          fill="#94a3b8"
          transform={`rotate(-90, 14, ${PAD_TOP + PLOT_H / 2})`}
        >
          B (T)
        </text>

        {/* Dashed gray: B-H at 20°C */}
        <line
          x1={toSvgX(0, Hci_max)}
          y1={toSvgY(Br_20, Br_max)}
          x2={toSvgX(-Hci_20_kAm, Hci_max)}
          y2={toSvgY(0, Br_max)}
          stroke="#6b7280"
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />

        {/* Solid blue: B-H at operating temp */}
        <line
          x1={toSvgX(0, Hci_max)}
          y1={toSvgY(Br_temp, Br_max)}
          x2={toSvgX(-Hci_temp_kAm, Hci_max)}
          y2={toSvgY(0, Br_max)}
          stroke="#3b82f6"
          strokeWidth={2}
        />

        {/* Solid red: load line from (0,0) through operating point */}
        <line
          x1={toSvgX(0, Hci_max)}
          y1={toSvgY(0, Br_max)}
          x2={toSvgX(loadLineEndH, Hci_max)}
          y2={toSvgY(Math.min(loadLineEndB, Br_max), Br_max)}
          stroke="#ef4444"
          strokeWidth={1.5}
        />

        {/* Operating point dot */}
        {demagWarning ? (
          <circle
            cx={toSvgX(H_op_kAm, Hci_max)}
            cy={toSvgY(B_op, Br_max)}
            r={6}
            fill="none"
            stroke="#f97316"
            strokeWidth={2}
          />
        ) : null}
        <circle
          cx={toSvgX(H_op_kAm, Hci_max)}
          cy={toSvgY(B_op, Br_max)}
          r={5}
          fill="#3b82f6"
          stroke="#1e40af"
          strokeWidth={1}
        />

        {/* Operating point label */}
        <text
          x={opLabelX}
          y={opLabelY}
          textAnchor={opTextAnchor}
          fontSize={fontSize(11, labelScale)}
          fill="#93c5fd"
        >
          {`(${H_op_kAm.toFixed(0)} kA/m, ${B_op.toFixed(2)} T)`}
        </text>

        <rect
          x={compact ? WIDTH - 150 : WIDTH - 138}
          y={PAD_TOP + 6}
          width={compact ? 126 : 114}
          height="52"
          rx="10"
          fill="#0f172a"
          stroke="#334155"
          strokeWidth="1"
        />
        <line
          x1={WIDTH - 136}
          y1={PAD_TOP + 19}
          x2={WIDTH - 118}
          y2={PAD_TOP + 19}
          stroke="#6b7280"
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />
        <text
          x={WIDTH - 110}
          y={PAD_TOP + 23}
          fontSize={fontSize(10, labelScale)}
          fill="#9ca3af"
        >
          20°C
        </text>
        <line
          x1={WIDTH - 136}
          y1={PAD_TOP + 33}
          x2={WIDTH - 118}
          y2={PAD_TOP + 33}
          stroke="#3b82f6"
          strokeWidth={2}
        />
        <text
          x={WIDTH - 110}
          y={PAD_TOP + 37}
          fontSize={fontSize(10, labelScale)}
          fill="#93c5fd"
        >
          Op temp
        </text>
        <line
          x1={WIDTH - 136}
          y1={PAD_TOP + 47}
          x2={WIDTH - 118}
          y2={PAD_TOP + 47}
          stroke="#ef4444"
          strokeWidth={1.5}
        />
        <text
          x={WIDTH - 110}
          y={PAD_TOP + 51}
          fontSize={fontSize(10, labelScale)}
          fill="#fca5a5"
        >
          Load line
        </text>
      </svg>

      {demagWarning && (
        <p className="mt-3 text-xs text-orange-400">
          Warning: heuristic demagnetization margin below 20% (
          {derived.demagMargin_pct.toFixed(1)}%)
        </p>
      )}
    </div>
  );
}
