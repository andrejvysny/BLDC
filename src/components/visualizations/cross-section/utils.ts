import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type { Contour } from "@/engine/geometry-2d-types";

export const CX = 240;
export const CY = 240;

export const TWO_PI = 2 * Math.PI;

/**
 * ANGLE CONVENTION (shared with the geometry engine, src/engine/geometry-2d.ts)
 *
 *   angle 0 = +X (3 o'clock), positive = CCW in the math frame.
 *
 * All cross-section components pass angles in this convention. Points are
 * emitted into the SVG frame with a Y-flip (screen y = -math y), so an
 * increasing math angle traces CCW on screen. Because the SVG arc sweep-flag
 * is defined in the y-down user frame, "increasing math angle" corresponds to
 * sweep-flag 0 and "decreasing math angle" to sweep-flag 1.
 */
const SWEEP_INCREASING: 0 | 1 = 0;
const SWEEP_DECREASING: 0 | 1 = 1;

export function mmToSvg(mm: number, scale: number): number {
  return mm * scale;
}

/** Convert polar (r, math angle) to an SVG point (Y flipped). */
export function polar(r: number, angleRad: number): [number, number] {
  return [r * Math.cos(angleRad), -r * Math.sin(angleRad)];
}

function pt(p: [number, number]): string {
  return `${round(p[0])},${round(p[1])}`;
}

function round(v: number): number {
  return Math.round(v * 1e4) / 1e4;
}

function arcTo(r: number, to: [number, number], largeArc: 0 | 1, sweep: 0 | 1) {
  return `A${round(r)},${round(r)} 0 ${largeArc},${sweep} ${pt(to)}`;
}

/** Full annulus: outer ring CCW + inner ring CW punches the hole (nonzero fill). */
function fullRingPath(innerR: number, outerR: number): string {
  const ring = (r: number, sweep: 0 | 1) =>
    [
      `M${round(r)},0`,
      arcTo(r, [-r, 0], 1, sweep),
      arcTo(r, [r, 0], 1, sweep),
      "Z",
    ].join(" ");

  const outer = ring(outerR, SWEEP_INCREASING);
  if (innerR <= 1e-9) return outer;
  return `${outer} ${ring(innerR, SWEEP_DECREASING)}`;
}

/**
 * Annular sector path from math-convention angles.
 * `startAngle`/`endAngle` in radians, 0 = +X, CCW positive.
 * A sweep of >= 2*PI renders a full ring (with hole when innerR > 0).
 */
export function createArcPath(
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const rOuter = Math.max(innerR, outerR);
  const rInner = Math.min(innerR, outerR);
  if (rOuter <= 0) return "";

  const delta = endAngle - startAngle;
  if (Math.abs(delta) < 1e-9) return "";
  if (Math.abs(delta) >= TWO_PI - 1e-9) return fullRingPath(rInner, rOuter);

  const largeArc: 0 | 1 = Math.abs(delta) > Math.PI ? 1 : 0;
  const outerSweep = delta > 0 ? SWEEP_INCREASING : SWEEP_DECREASING;
  const innerSweep = delta > 0 ? SWEEP_DECREASING : SWEEP_INCREASING;

  const outerStart = polar(rOuter, startAngle);
  const outerEnd = polar(rOuter, endAngle);

  if (rInner <= 1e-9) {
    // Pie slice through the center
    return [
      "M0,0",
      `L${pt(outerStart)}`,
      arcTo(rOuter, outerEnd, largeArc, outerSweep),
      "Z",
    ].join(" ");
  }

  return [
    `M${pt(outerStart)}`,
    arcTo(rOuter, outerEnd, largeArc, outerSweep),
    `L${pt(polar(rInner, endAngle))}`,
    arcTo(rInner, polar(rInner, startAngle), largeArc, innerSweep),
    "Z",
  ].join(" ");
}

export interface Radii {
  bellOuter: number;
  bellInner: number;
  backIronOuter: number;
  backIronInner: number;
  magnetOuter: number;
  magnetInner: number;
  statorBore: number;
  toothTip: number;
  statorYokeOuter: number;
  statorYokeInner: number;
  windingOuter: number;
}

/**
 * Angular half-width of a feature of true width `widthSvg` at radius `radiusSvg`.
 * Matches the engine's `bodyHalf(r) = toothWidth / (2 * r)` (parallel-sided tooth).
 */
export function angularHalfWidth(widthSvg: number, radiusSvg: number): number {
  if (radiusSvg <= 0) return 0;
  return widthSvg / (2 * radiusSvg);
}

/**
 * Center angle of stator tooth `index`.
 * Identical to the engine: geometry-2d `toothProfiles[index]` is built at
 * `index * slotPitchAngle`.
 */
export function toothCenterAngle(index: number, slotCount: number): number {
  return slotCount > 0 ? (index * TWO_PI) / slotCount : 0;
}

/**
 * Center angle of magnet pole `index`.
 * Identical to the engine: geometry-2d `magnetProfiles[index]` (conventional
 * arrangement) is built at `index * poleSpan`.
 */
export function poleCenterAngle(index: number, poleCount: number): number {
  return poleCount > 0 ? (index * TWO_PI) / poleCount : 0;
}

export interface CoilBand {
  /** Tooth center angle (rad, math convention) */
  center: number;
  start: number;
  end: number;
  /** Angular half-width of the tooth body at the band's inner radius */
  toothHalfAngle: number;
}

/**
 * Angular extent of the copper band drawn around tooth `index`.
 *
 * The band straddles the tooth (same index as engine `toothProfiles`) and
 * spills into the two adjacent slot gaps proportionally to the required fill
 * factor. It never crosses the slot center line, so neighbouring bands cannot
 * overlap and the band always stays inside the real slot gap.
 */
export function computeCoilBand(
  index: number,
  slotCount: number,
  toothWidthSvg: number,
  bandInnerR: number,
  fillFraction: number,
): CoilBand {
  const center = toothCenterAngle(index, slotCount);
  const slotPitch = slotCount > 0 ? TWO_PI / slotCount : 0;
  const toothHalf = Math.min(
    angularHalfWidth(toothWidthSvg, bandInnerR),
    slotPitch / 2,
  );
  const gapHalf = Math.max(slotPitch / 2 - toothHalf, 0);
  const fill = Math.max(Math.min(fillFraction, 1), 0.1);
  const half = toothHalf + gapHalf * fill;
  return {
    center,
    start: center - half,
    end: center + half,
    toothHalfAngle: toothHalf,
  };
}

/**
 * SVG `rotate()` angle (deg) that aims a locally "up" pointing glyph along the
 * tangent at math angle `angleRad`.
 * `ccw` = tangent of increasing math angle (counter-clockwise on screen).
 */
export function tangentialRotationDeg(
  angleRad: number,
  sense: "cw" | "ccw",
): number {
  const deg = (angleRad * 180) / Math.PI;
  return sense === "ccw" ? -deg : 180 - deg;
}

/**
 * Create a T-shaped stator tooth path (schematic mode).
 * Body (true tooth width, parallel walls) from yokeOuterR to tipJunctionR,
 * tip/shoe (wide) from tipJunctionR to boreR. Angles in math convention.
 */
export function createTShapedToothPath(
  yokeOuterR: number,
  tipJunctionR: number,
  boreR: number,
  toothWidthSvg: number,
  tipHalfAngle: number,
  centerAngle: number,
): string {
  const bodyHalfYoke = angularHalfWidth(toothWidthSvg, yokeOuterR);
  const bodyHalfTip = angularHalfWidth(toothWidthSvg, tipJunctionR);
  const tipHalf = Math.max(tipHalfAngle, bodyHalfTip);

  const P1 = polar(yokeOuterR, centerAngle - bodyHalfYoke);
  const P2 = polar(yokeOuterR, centerAngle + bodyHalfYoke);
  const P3 = polar(tipJunctionR, centerAngle + bodyHalfTip);
  const P4 = polar(tipJunctionR, centerAngle + tipHalf);
  const P5 = polar(boreR, centerAngle + tipHalf);
  const P6 = polar(boreR, centerAngle - tipHalf);
  const P7 = polar(tipJunctionR, centerAngle - tipHalf);
  const P8 = polar(tipJunctionR, centerAngle - bodyHalfTip);

  return [
    `M${pt(P1)}`,
    arcTo(yokeOuterR, P2, 0, SWEEP_INCREASING), // yoke arc, CCW
    `L${pt(P3)}`, // right body wall
    arcTo(tipJunctionR, P4, 0, SWEEP_INCREASING), // right shoulder
    `L${pt(P5)}`, // out to the bore
    arcTo(boreR, P6, 0, SWEEP_DECREASING), // tip arc, back CW
    `L${pt(P7)}`, // in to the shoulder
    arcTo(tipJunctionR, P8, 0, SWEEP_INCREASING), // left shoulder
    "Z", // left body wall
  ].join(" ");
}

export function computeRadii(
  inputs: MotorInputs,
  derived: MotorDerived,
  scale: number,
): Radii {
  if (inputs.rotorConfig === "inrunner") {
    // Inrunner: housing outside, stator yoke at the OD, teeth point inward,
    // rotor (magnets on back-iron on shaft) in the middle.
    const R_bore = derived.statorBoreDiameter / 2;
    const slotted = inputs.topology === "slotted";
    return {
      // "Bell" doubles as the stationary housing sleeve
      bellOuter: mmToSvg(inputs.motorOD / 2, scale),
      bellInner: mmToSvg(
        (inputs.motorOD - 2 * inputs.bellThickness) / 2,
        scale,
      ),
      backIronOuter: mmToSvg(derived.rotorBackIronOD / 2, scale),
      backIronInner: mmToSvg(derived.shaftDiameter / 2, scale),
      magnetOuter: mmToSvg(derived.magnetOuterDiameter / 2, scale),
      magnetInner: mmToSvg(derived.magnetInnerDiameter / 2, scale),
      // Slotless: SlotlessWinding draws the band [statorBore, windingOuter];
      // for an inrunner the winding hangs INSIDE the yoke bore.
      statorBore: mmToSvg(
        slotted ? R_bore : R_bore - inputs.windingThickness,
        scale,
      ),
      toothTip: mmToSvg(
        R_bore +
          (slotted ? derived.slotIsthmusHeight + derived.slotWedgeHeight : 0),
        scale,
      ),
      // Yoke ring: between the slot bottoms and the stator OD
      statorYokeOuter: mmToSvg(derived.statorOuterDiameter / 2, scale),
      statorYokeInner: mmToSvg(
        slotted
          ? R_bore + derived.slotDepth
          : derived.statorOuterDiameter / 2 - derived.statorYokeThickness,
        scale,
      ),
      windingOuter: mmToSvg(slotted ? R_bore + derived.slotDepth : R_bore, scale),
    };
  }

  return {
    bellOuter: mmToSvg(inputs.motorOD / 2, scale),
    bellInner: mmToSvg((inputs.motorOD - 2 * inputs.bellThickness) / 2, scale),
    backIronOuter: mmToSvg(derived.rotorBackIronOD / 2, scale),
    backIronInner: mmToSvg(derived.magnetOuterDiameter / 2, scale),
    magnetOuter: mmToSvg(derived.magnetOuterDiameter / 2, scale),
    magnetInner: mmToSvg(derived.magnetInnerDiameter / 2, scale),
    statorBore: mmToSvg(derived.statorOuterDiameter / 2, scale),
    toothTip: mmToSvg(
      derived.statorOuterDiameter / 2 -
        (inputs.topology === "slotted"
          ? derived.slotIsthmusHeight + derived.slotWedgeHeight
          : 0),
      scale,
    ),
    statorYokeOuter: mmToSvg(
      derived.statorOuterDiameter / 2 -
        (inputs.topology === "slotted" ? derived.slotDepth : 0),
      scale,
    ),
    statorYokeInner: mmToSvg(derived.statorCenterBoreOD / 2, scale),
    windingOuter: mmToSvg(
      inputs.topology === "slotless"
        ? (derived.magnetInnerDiameter - 2 * inputs.airGap) / 2
        : derived.statorOuterDiameter / 2,
      scale,
    ),
  };
}

/**
 * Convert a geometry-engine Contour (mm coordinates, math convention)
 * to an SVG path string (scaled, with Y-flip for SVG).
 *
 * Math convention: +X right, +Y up, CCW positive
 * SVG convention: +X right, +Y down
 */
export function contourToSvgPath(contour: Contour, scale: number): string {
  const parts: string[] = [];

  for (let i = 0; i < contour.segments.length; i++) {
    const seg = contour.segments[i]!;

    if (seg.type === "line") {
      const sx = seg.start.x * scale;
      const sy = -seg.start.y * scale;
      const ex = seg.end.x * scale;
      const ey = -seg.end.y * scale;

      if (i === 0) {
        parts.push(`M${round(sx)},${round(sy)}`);
      }
      parts.push(`L${round(ex)},${round(ey)}`);
    } else {
      // Arc segment
      const r = seg.radius * scale;
      const startX =
        (seg.center.x + seg.radius * Math.cos(seg.startAngle)) * scale;
      const startY =
        -(seg.center.y + seg.radius * Math.sin(seg.startAngle)) * scale;
      const endX = (seg.center.x + seg.radius * Math.cos(seg.endAngle)) * scale;
      const endY =
        -(seg.center.y + seg.radius * Math.sin(seg.endAngle)) * scale;

      if (i === 0) {
        parts.push(`M${round(startX)},${round(startY)}`);
      }

      let angleDiff = seg.endAngle - seg.startAngle;
      // Normalize to [-2PI, 2PI]
      while (angleDiff > TWO_PI) angleDiff -= TWO_PI;
      while (angleDiff < -TWO_PI) angleDiff += TWO_PI;

      const largeArc: 0 | 1 = Math.abs(angleDiff) > Math.PI ? 1 : 0;
      // Y-flip means an increasing math angle runs in the SVG negative-angle
      // direction, i.e. sweep-flag 0.
      const sweep = angleDiff > 0 ? SWEEP_INCREASING : SWEEP_DECREASING;

      parts.push(
        `A${round(r)},${round(r)} 0 ${largeArc},${sweep} ${round(endX)},${round(endY)}`,
      );
    }
  }

  parts.push("Z");
  return parts.join(" ");
}
