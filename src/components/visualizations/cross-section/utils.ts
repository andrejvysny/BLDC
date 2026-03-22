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
  statorYokeOuter: number;
  statorYokeInner: number;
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
    statorYokeOuter: mmToSvg(
      derived.statorOuterDiameter / 2 -
        (inputs.topology === "slotted" ? derived.slotDepth : 0),
      scale,
    ),
    statorYokeInner: mmToSvg(derived.statorCenterBoreOD / 2, scale),
  };
}
