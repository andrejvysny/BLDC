/**
 * SVG overlays rendered inside the MotorCrossSection coordinate frame.
 *
 * Angle convention matches cross-section/utils.ts: math angles (0 = +X, CCW
 * positive), converted to screen coordinates through polar() (Y-flip).
 *
 * IMPORTANT COUPLING CONVENTION (see AnimationLab): the lab drives
 * MotorCrossSection with rotorAngle = -thetaE so the rotor advances toward
 * INCREASING math angle as the electrical angle grows. With that choice:
 *  - rotor pole 0 (N) axis sits at math angle thetaE/polePairs,
 *  - gap flux density at math angle phi is Bg·trapezoid(p·phi − thetaE + 180),
 *  - phase-A back-EMF trapezoid(thetaE) peaks exactly when the N pole passes
 *    the phase-A coils (drawn near math angle 0) — self-consistent physics.
 */
import { useMemo } from "react";
import type { MotorInputs, MotorDerived } from "@/types";
import {
  polar,
  toothCenterAngle,
  computeCoilBand,
  createArcPath,
  angularHalfWidth,
  mmToSvg,
  computeRadii,
  TWO_PI,
} from "@/components/visualizations/cross-section/utils";
import type { ElectricalState, PhaseTriple } from "@/engine/electrical-state";
import { trapezoid, PHASE_COLORS } from "@/engine/electrical-state";

const DEG = Math.PI / 180;

interface OverlayBase {
  inputs: MotorInputs;
  derived: MotorDerived;
  /** SVG px per mm — must match MotorCrossSection (190 / (motorOD/2)) */
  scale: number;
  state: ElectricalState;
}

function phaseCurrent(
  phase: "A" | "B" | "C",
  currents: PhaseTriple,
): number {
  return phase === "A" ? currents.a : phase === "B" ? currents.b : currents.c;
}

/** Gap flux density (normalized -1..1) at math angle phi (radians). */
function gapField(
  phiRad: number,
  thetaE_deg: number,
  polePairs: number,
): number {
  return trapezoid(polePairs * (phiRad / DEG) - thetaE_deg + 180);
}

/* ------------------------------------------------------------------ */
/* Coil energization glow + current direction                          */
/* ------------------------------------------------------------------ */

export function CommutationGlow({ inputs, derived, scale, state }: OverlayBase) {
  const radii = computeRadii(inputs, derived, scale);
  if (inputs.topology !== "slotted") {
    // Slotless: light the phase belts on the winding band
    const beltCount = 6 * derived.polePairs;
    const inner = Math.min(radii.statorBore, radii.windingOuter);
    const outer = Math.max(radii.statorBore, radii.windingOuter);
    const phases: ("A" | "B" | "C")[] = ["A", "C", "B", "A", "C", "B"];
    const belts = [];
    for (let b = 0; b < beltCount; b++) {
      const phase = phases[b % 6]!;
      const flip = b % 6 >= 3 ? -1 : 1;
      const i = phaseCurrent(phase, state.currents) * flip;
      if (Math.abs(i) < 0.05) continue;
      const a0 = (b * TWO_PI) / beltCount;
      const a1 = ((b + 1) * TWO_PI) / beltCount;
      belts.push(
        <path
          key={b}
          d={createArcPath(inner, outer, a0, a1)}
          fill={PHASE_COLORS[phase]}
          opacity={0.55 * Math.abs(i)}
          pointerEvents="none"
        />,
      );
    }
    return <g>{belts}</g>;
  }

  const toothWidthSvg = mmToSvg(derived.toothWidth, scale);
  const inner = Math.min(radii.statorYokeOuter, radii.toothTip);
  const outer = Math.max(radii.statorYokeOuter, radii.toothTip);
  const fill = Math.min(Math.max(derived.fillFactorRequired, 0.25), 0.85);

  return (
    <g pointerEvents="none">
      {derived.windingLayout.map((slot, t) => {
        const i = phaseCurrent(slot.phase, state.currents);
        if (Math.abs(i) < 0.05) return null;
        const band = computeCoilBand(
          t,
          inputs.slotCount,
          toothWidthSvg,
          inner,
          fill,
        );
        return (
          <path
            key={t}
            d={createArcPath(inner, outer, band.start, band.end)}
            fill={PHASE_COLORS[slot.phase]}
            opacity={0.5 * Math.abs(i)}
          />
        );
      })}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Rotating field vectors                                              */
/* ------------------------------------------------------------------ */

function Arrow({
  angleRad,
  r0,
  r1,
  color,
  width,
  label,
}: {
  angleRad: number;
  r0: number;
  r1: number;
  color: string;
  width: number;
  label?: string;
}) {
  const [x0, y0] = polar(r0, angleRad);
  const [x1, y1] = polar(r1, angleRad);
  // Arrowhead
  const headLen = Math.min(14, Math.abs(r1 - r0) * 0.35);
  const dirX = x1 - x0;
  const dirY = y1 - y0;
  const len = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / len;
  const uy = dirY / len;
  const bx = x1 - ux * headLen;
  const by = y1 - uy * headLen;
  const px = -uy;
  const py = ux;
  const w = headLen * 0.45;
  const [lx, ly] = polar(r1 + 14, angleRad);
  return (
    <g pointerEvents="none">
      <line
        x1={x0}
        y1={y0}
        x2={bx}
        y2={by}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
      <polygon
        points={`${x1},${y1} ${bx + px * w},${by + py * w} ${bx - px * w},${by - py * w}`}
        fill={color}
      />
      {label && (
        <text
          x={lx}
          y={ly}
          fill={color}
          fontSize={11}
          fontWeight={700}
          textAnchor="middle"
          dominantBaseline="middle"
        >
          {label}
        </text>
      )}
    </g>
  );
}

/**
 * Stator MMF vector (chases ~90°e ahead) — render in the STATOR frame.
 * The rotor flux axis arrow is rendered by RotorAxisArrow in the rotor frame.
 */
export function FieldVectors({ inputs, derived, scale, state }: OverlayBase) {
  const radii = computeRadii(inputs, derived, scale);
  const pp = Math.max(derived.polePairs, 0.5);
  if (!Number.isFinite(state.mmfAngleE_deg)) return null;

  // Electrical lead of the current vector over the ideal +90° position
  const rotorMechDeg = state.thetaE_deg / pp;
  // Place the MMF arrow at its true electrical angle mapped through the same
  // display convention: rotor d-axis is at thetaE electrical == rotorMech.
  // lead_e = angle from d-axis to MMF (wrapped)
  let lead = state.mmfAngleE_deg - (state.thetaE_deg - 90);
  lead = ((lead % 360) + 540) % 360 - 180;
  const mmfMechDeg = rotorMechDeg + (90 + lead) / pp;

  const rTip = radii.magnetInner * 0.92;
  return (
    <Arrow
      angleRad={mmfMechDeg * DEG}
      r0={0}
      r1={rTip}
      color="#34d399"
      width={4}
      label="stator field"
    />
  );
}

/** Rotor magnetic axis (d-axis) arrow — render via overlayRotor. */
export function RotorAxisArrow({ inputs, derived, scale }: Omit<OverlayBase, "state">) {
  const radii = computeRadii(inputs, derived, scale);
  const rTip =
    inputs.rotorConfig === "inrunner"
      ? radii.magnetOuter * 0.9
      : radii.magnetInner * 0.72;
  return (
    <Arrow angleRad={0} r0={0} r1={rTip} color="#f472b6" width={4} label="rotor N" />
  );
}

/* ------------------------------------------------------------------ */
/* Torque production: tangential force arrows on the conductors        */
/* ------------------------------------------------------------------ */

export function ForceArrows({ inputs, derived, scale, state }: OverlayBase) {
  const radii = computeRadii(inputs, derived, scale);
  const pp = derived.polePairs;
  const rGap =
    (Math.max(radii.magnetInner, radii.magnetOuter) +
      Math.min(radii.statorBore, radii.toothTip)) /
    2;
  const rArrow =
    inputs.rotorConfig === "inrunner"
      ? Math.min(radii.statorBore, radii.toothTip) + 8
      : Math.max(radii.magnetInner, radii.toothTip) - 8;

  const arrows: JSX.Element[] = [];
  let net = 0;

  if (inputs.topology === "slotted") {
    derived.windingLayout.forEach((slot, t) => {
      const phi = toothCenterAngle(t, inputs.slotCount);
      const i = phaseCurrent(slot.phase, state.currents);
      const dir = slot.direction === "in" ? 1 : -1;
      const B = gapField(phi, state.thetaE_deg, pp);
      const f = i * dir * B; // + = toward increasing math angle (rotation dir)
      net += f;
      if (Math.abs(f) < 0.12) return;
      const spanRad = (Math.abs(f) * 26) / rArrow + 6 / rArrow;
      const from = phi - Math.sign(f) * spanRad;
      const to = phi + Math.sign(f) * spanRad;
      arrows.push(
        <TangentArrow
          key={t}
          r={rArrow}
          fromRad={from}
          toRad={to}
          color={PHASE_COLORS[slot.phase]}
          width={2 + 3 * Math.abs(f)}
        />,
      );
    });
  } else {
    // Slotless: forces on the 6·pp phase belts
    const beltCount = 6 * Math.max(pp, 1);
    const phases: ("A" | "B" | "C")[] = ["A", "C", "B", "A", "C", "B"];
    for (let b = 0; b < beltCount; b++) {
      const phase = phases[b % 6]!;
      const flip = b % 6 >= 3 ? -1 : 1;
      const phi = ((b + 0.5) * TWO_PI) / beltCount;
      const i = phaseCurrent(phase, state.currents) * flip;
      const B = gapField(phi, state.thetaE_deg, pp);
      const f = i * B;
      net += f;
      if (Math.abs(f) < 0.12) continue;
      const spanRad = (Math.abs(f) * 22) / rGap + 6 / rGap;
      arrows.push(
        <TangentArrow
          key={b}
          r={rGap}
          fromRad={phi - Math.sign(f) * spanRad}
          toRad={phi + Math.sign(f) * spanRad}
          color={PHASE_COLORS[phase]}
          width={2 + 3 * Math.abs(f)}
        />,
      );
    }
  }

  // Net torque indicator around the center
  const rNet = Math.max(radii.backIronInner * 0.55, 16);
  const netClamped = Math.max(Math.min(net / 4, 1.4), -1.4);

  return (
    <g pointerEvents="none">
      {arrows}
      {Math.abs(netClamped) > 0.05 && (
        <NetTorqueArc r={rNet} value={netClamped} />
      )}
    </g>
  );
}

/** Curved tangential arrow at radius r from fromRad to toRad (math angles). */
function TangentArrow({
  r,
  fromRad,
  toRad,
  color,
  width,
}: {
  r: number;
  fromRad: number;
  toRad: number;
  color: string;
  width: number;
}) {
  const [x0, y0] = polar(r, fromRad);
  const [x1, y1] = polar(r, toRad);
  const sweep = toRad > fromRad ? 0 : 1; // math-CCW = SVG sweep 0 (y-flip)
  // Arrowhead tangent at the tip
  const tipTangent = toRad > fromRad ? toRad + 0.12 : toRad - 0.12;
  const [hx, hy] = polar(r, tipTangent);
  const dx = hx - x1;
  const dy = hy - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const hw = 3 + width;
  return (
    <g>
      <path
        d={`M${x0},${y0} A${r},${r} 0 0,${sweep} ${x1},${y1}`}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
      <polygon
        points={`${x1 + ux * (hw * 1.8)},${y1 + uy * (hw * 1.8)} ${x1 + px * hw},${y1 + py * hw} ${x1 - px * hw},${y1 - py * hw}`}
        fill={color}
      />
    </g>
  );
}

function NetTorqueArc({ r, value }: { r: number; value: number }) {
  const span = Math.min(Math.abs(value) * 2.4, 4.9);
  const from = Math.PI / 2 - (Math.sign(value) * span) / 2;
  const to = Math.PI / 2 + (Math.sign(value) * span) / 2;
  return (
    <g opacity={0.95}>
      <TangentArrow
        r={r}
        fromRad={from}
        toRad={to}
        color="#f8fafc"
        width={3.5}
      />
      <text
        x={0}
        y={0}
        fill="#f8fafc"
        fontSize={10}
        fontWeight={600}
        textAnchor="middle"
        dominantBaseline="middle"
      >
        τ
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Flux path overlay (render in the ROTOR frame — flux rides with it)  */
/* ------------------------------------------------------------------ */

export function FluxOverlay({
  inputs,
  derived,
  scale,
  dashOffset,
}: {
  inputs: MotorInputs;
  derived: MotorDerived;
  scale: number;
  /** Animate by advancing this offset (px). */
  dashOffset: number;
}) {
  const radii = computeRadii(inputs, derived, scale);
  const inrunner = inputs.rotorConfig === "inrunner";

  const loops = useMemo(() => {
    const poleCount = inputs.poleCount;
    if (poleCount < 2) return [];
    const poleSpan = TWO_PI / poleCount;

    const rRotorYoke = (radii.backIronInner + radii.backIronOuter) / 2;
    const rStatorYoke = (radii.statorYokeInner + radii.statorYokeOuter) / 2;

    const paths: { d: string; parity: number }[] = [];
    for (let i = 0; i < poleCount; i++) {
      const a0 = i * poleSpan;
      const a1 = (i + 1) * poleSpan;
      const p0r = polar(rRotorYoke, a0);
      const p0s = polar(rStatorYoke, a0);
      const p1s = polar(rStatorYoke, a1);
      const p1r = polar(rRotorYoke, a1);
      // math-CCW arcs → SVG sweep 0; return arc → sweep 1
      const d = [
        `M${p0r[0]},${p0r[1]}`,
        `L${p0s[0]},${p0s[1]}`,
        `A${rStatorYoke},${rStatorYoke} 0 0,0 ${p1s[0]},${p1s[1]}`,
        `L${p1r[0]},${p1r[1]}`,
        `A${rRotorYoke},${rRotorYoke} 0 0,1 ${p0r[0]},${p0r[1]}`,
        "Z",
      ].join(" ");
      paths.push({ d, parity: i % 2 === 0 ? 1 : -1 });
    }
    return paths;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    inputs.poleCount,
    radii.backIronInner,
    radii.backIronOuter,
    radii.statorYokeInner,
    radii.statorYokeOuter,
    inrunner,
  ]);

  const Bg = Math.min(Math.max(derived.Bg, 0), 1.4);
  const width = 1 + Bg * 2.2;
  const glowWidth = width + 3;

  return (
    <g pointerEvents="none">
      {loops.map((loop, i) => (
        <g key={i}>
          <path
            d={loop.d}
            fill="none"
            stroke="#22d3ee"
            strokeOpacity={0.12}
            strokeWidth={glowWidth}
          />
          <path
            d={loop.d}
            fill="none"
            stroke="#67e8f9"
            strokeOpacity={0.8}
            strokeWidth={width}
            strokeDasharray="7 9"
            strokeDashoffset={loop.parity * dashOffset}
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );
}

/** Air-gap field intensity ring: shows where flux crosses the gap right now. */
export function GapFieldRing({ inputs, derived, scale, state }: OverlayBase) {
  const radii = computeRadii(inputs, derived, scale);
  const pp = derived.polePairs;
  const inrunner = inputs.rotorConfig === "inrunner";
  const rIn = inrunner
    ? radii.magnetOuter
    : Math.min(radii.statorBore, radii.magnetInner);
  const rOut = inrunner
    ? Math.min(radii.statorBore, radii.toothTip)
    : radii.magnetInner;
  const inner = Math.min(rIn, rOut);
  const outer = Math.max(rIn, rOut);
  if (outer - inner < 0.5) return null;

  const segs = 72;
  const cells: JSX.Element[] = [];
  for (let s = 0; s < segs; s++) {
    const a0 = (s * TWO_PI) / segs;
    const a1 = ((s + 1) * TWO_PI) / segs;
    const mid = (a0 + a1) / 2;
    const B = gapField(mid, state.thetaE_deg, pp);
    if (Math.abs(B) < 0.05) continue;
    cells.push(
      <path
        key={s}
        d={createArcPath(inner, outer, a0, a1)}
        fill={B > 0 ? "#f87171" : "#60a5fa"}
        opacity={0.55 * Math.abs(B)}
      />,
    );
  }
  return <g pointerEvents="none">{cells}</g>;
}

export function angularWidthAtRadius(widthMm: number, rSvg: number, scale: number) {
  return angularHalfWidth(mmToSvg(widthMm, scale), rSvg) * 2;
}
