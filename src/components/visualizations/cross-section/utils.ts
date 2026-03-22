import { arc } from "d3";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";

export const CX = 240;
export const CY = 240;

export function mmToSvg(mm: number, scale: number): number {
  return mm * scale;
}

export function createArcPath(
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const generator = arc<null>()
    .innerRadius(innerR)
    .outerRadius(outerR)
    .startAngle(startAngle)
    .endAngle(endAngle);
  return generator(null) ?? "";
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
}

/** Convert polar (r, angle) to cartesian using D3 convention (CW from top) */
function polar(r: number, angle: number): [number, number] {
  return [r * Math.sin(angle), -r * Math.cos(angle)];
}

function svgArc(r: number, to: [number, number], sweep: 0 | 1): string {
  return `A${r},${r} 0 0,${sweep} ${to[0]},${to[1]}`;
}

/**
 * Create a T-shaped stator tooth path.
 * Body (narrow) from yokeOuterR to tipJunctionR, tip/shoe (wide) from tipJunctionR to boreR.
 */
export function createTShapedToothPath(
  yokeOuterR: number,
  tipJunctionR: number,
  boreR: number,
  bodyHalfAngle: number,
  tipHalfAngle: number,
  centerAngle: number,
): string {
  // 8 key points of the T-shape
  const P1 = polar(yokeOuterR, centerAngle - bodyHalfAngle);
  const P2 = polar(yokeOuterR, centerAngle + bodyHalfAngle);
  const P3 = polar(tipJunctionR, centerAngle + bodyHalfAngle);
  const P4 = polar(tipJunctionR, centerAngle + tipHalfAngle);
  const P5 = polar(boreR, centerAngle + tipHalfAngle);
  const P6 = polar(boreR, centerAngle - tipHalfAngle);
  const P7 = polar(tipJunctionR, centerAngle - tipHalfAngle);
  const P8 = polar(tipJunctionR, centerAngle - bodyHalfAngle);

  return [
    `M${P1[0]},${P1[1]}`,
    svgArc(yokeOuterR, P2, 1), // inner arc CW
    `L${P3[0]},${P3[1]}`, // line outward right
    svgArc(tipJunctionR, P4, 1), // right shoulder CW
    `L${P5[0]},${P5[1]}`, // line outward to tip right
    svgArc(boreR, P6, 0), // tip arc CCW (right to left)
    `L${P7[0]},${P7[1]}`, // line inward left
    svgArc(tipJunctionR, P8, 1), // left shoulder CW
    "Z",
  ].join(" ");
}

export function computeRadii(
  inputs: MotorInputs,
  derived: MotorDerived,
  scale: number,
): Radii {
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
        (inputs.topology === "slotted" ? derived.slotDepth * 0.25 : 0),
      scale,
    ),
    statorYokeOuter: mmToSvg(
      derived.statorOuterDiameter / 2 -
        (inputs.topology === "slotted" ? derived.slotDepth : 0),
      scale,
    ),
    statorYokeInner: mmToSvg(derived.statorCenterBoreOD / 2, scale),
  };
}
