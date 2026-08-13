/**
 * WaveformScope — live oscilloscope for back-EMF, phase currents and torque,
 * synced to the animation's electrical angle via a moving cursor.
 *
 * Waveform traces are pure functions of drive mode, so they are computed once
 * per mode and only the cursor moves per frame (cheap 60fps updates).
 */
import { useMemo } from "react";
import {
  computeElectricalState,
  wrap360,
  PHASE_COLORS,
} from "@/engine/electrical-state";
import type { DriveMode } from "@/engine/electrical-state";

const W = 560;
const PANEL_H = 96;
const GAP = 34;
const PAD_T = 16;
const PAD_L = 34;
const PAD_R = 10;
const SPAN_DEG = 360; // one electrical revolution per screen

interface Props {
  thetaE_deg: number;
  mode: DriveMode;
  /** Peak back-EMF at the current speed, V (for axis label) */
  emfPeak_V?: number;
  /** Peak phase current, A (for axis label) */
  currentPeak_A?: number;
}

function xAt(deg: number): number {
  return PAD_L + (deg / SPAN_DEG) * (W - PAD_L - PAD_R);
}

function buildTrace(
  values: number[],
  y0: number,
  h: number,
): string {
  const n = values.length;
  const parts: string[] = [];
  for (let k = 0; k < n; k++) {
    const x = xAt((k / (n - 1)) * SPAN_DEG);
    const y = y0 + h / 2 - (values[k] ?? 0) * (h / 2 - 4);
    parts.push(`${k === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return parts.join(" ");
}

export function WaveformScope({
  thetaE_deg,
  mode,
  emfPeak_V,
  currentPeak_A,
}: Props) {
  const traces = useMemo(() => {
    const N = 241;
    const emf: Record<"a" | "b" | "c", number[]> = { a: [], b: [], c: [] };
    const cur: Record<"a" | "b" | "c", number[]> = { a: [], b: [], c: [] };
    const torque: number[] = [];
    for (let k = 0; k < N; k++) {
      const th = (k / (N - 1)) * SPAN_DEG;
      const s = computeElectricalState(th, mode);
      emf.a.push(s.backEmf.a);
      emf.b.push(s.backEmf.b);
      emf.c.push(s.backEmf.c);
      cur.a.push(s.currents.a);
      cur.b.push(s.currents.b);
      cur.c.push(s.currents.c);
      torque.push(s.torqueNorm);
    }
    return {
      emf: {
        a: buildTrace(emf.a, PAD_T, PANEL_H),
        b: buildTrace(emf.b, PAD_T, PANEL_H),
        c: buildTrace(emf.c, PAD_T, PANEL_H),
      },
      cur: {
        a: buildTrace(cur.a, PAD_T + PANEL_H + GAP, PANEL_H),
        b: buildTrace(cur.b, PAD_T + PANEL_H + GAP, PANEL_H),
        c: buildTrace(cur.c, PAD_T + PANEL_H + GAP, PANEL_H),
      },
      torque: buildTrace(torque, PAD_T + PANEL_H + GAP, PANEL_H),
    };
  }, [mode]);

  const cursorX = xAt(wrap360(thetaE_deg));
  const totalH = PAD_T + PANEL_H * 2 + GAP + 18;

  const sectorBands = useMemo(() => {
    const bands: JSX.Element[] = [];
    for (let k = 0; k < 7; k++) {
      const x = xAt(wrap360(30 + k * 60) === 30 + k * 60 ? 30 + k * 60 : 0);
      if (30 + k * 60 > SPAN_DEG) break;
      bands.push(
        <line
          key={k}
          x1={x}
          x2={x}
          y1={PAD_T}
          y2={totalH - 18}
          stroke="#334155"
          strokeWidth={1}
          strokeDasharray="2 4"
        />,
      );
    }
    return bands;
  }, [totalH]);

  const phaseLabels = (["a", "b", "c"] as const).map((p) => ({
    p,
    color: PHASE_COLORS[p.toUpperCase() as "A" | "B" | "C"],
  }));

  return (
    <svg
      viewBox={`0 0 ${W} ${totalH}`}
      className="w-full"
      role="img"
      aria-label="Back-EMF and phase current waveforms"
    >
      {/* Panel frames */}
      {[PAD_T, PAD_T + PANEL_H + GAP].map((y0, i) => (
        <g key={i}>
          <rect
            x={PAD_L}
            y={y0}
            width={W - PAD_L - PAD_R}
            height={PANEL_H}
            fill="#0f172a"
            stroke="#1e293b"
            rx={4}
          />
          <line
            x1={PAD_L}
            x2={W - PAD_R}
            y1={y0 + PANEL_H / 2}
            y2={y0 + PANEL_H / 2}
            stroke="#1e293b"
            strokeWidth={1}
          />
        </g>
      ))}
      {mode === "six-step" && sectorBands}

      {/* EMF panel */}
      <text x={PAD_L} y={PAD_T - 5} fill="#94a3b8" fontSize={10}>
        Back-EMF {emfPeak_V !== undefined ? `(±${emfPeak_V.toFixed(1)} V)` : "(normalized)"}
      </text>
      {phaseLabels.map(({ p, color }) => (
        <path
          key={`e${p}`}
          d={traces.emf[p]}
          fill="none"
          stroke={color}
          strokeWidth={1.8}
          opacity={0.9}
        />
      ))}

      {/* Current panel */}
      <text x={PAD_L} y={PAD_T + PANEL_H + GAP - 6} fill="#94a3b8" fontSize={10}>
        Phase current{" "}
        {currentPeak_A !== undefined
          ? `(±${currentPeak_A.toFixed(1)} A)`
          : "(normalized)"}{" "}
        + torque (white)
      </text>
      {phaseLabels.map(({ p, color }) => (
        <path
          key={`c${p}`}
          d={traces.cur[p]}
          fill="none"
          stroke={color}
          strokeWidth={1.8}
          opacity={0.9}
        />
      ))}
      <path
        d={traces.torque}
        fill="none"
        stroke="#f8fafc"
        strokeWidth={1.6}
        strokeDasharray="5 4"
        opacity={0.85}
      />

      {/* Cursor */}
      <line
        x1={cursorX}
        x2={cursorX}
        y1={PAD_T}
        y2={totalH - 18}
        stroke="#facc15"
        strokeWidth={1.5}
      />
      <circle cx={cursorX} cy={totalH - 16} r={3} fill="#facc15" />

      {/* X axis labels */}
      {[0, 90, 180, 270, 360].map((d) => (
        <text
          key={d}
          x={xAt(d)}
          y={totalH - 4}
          fill="#64748b"
          fontSize={9}
          textAnchor="middle"
        >
          {d}°e
        </text>
      ))}
      {/* Phase legend */}
      {phaseLabels.map(({ p, color }, i) => (
        <g key={`leg${p}`}>
          <rect
            x={W - 150 + i * 46}
            y={PAD_T - 12}
            width={10}
            height={3}
            fill={color}
          />
          <text
            x={W - 136 + i * 46}
            y={PAD_T - 6}
            fill="#94a3b8"
            fontSize={9}
          >
            {p.toUpperCase()}
          </text>
        </g>
      ))}
    </svg>
  );
}
