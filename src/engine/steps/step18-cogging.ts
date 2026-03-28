/**
 * Step 18 - Cogging Torque Estimate
 *
 * Analytical estimate for slotted motors using the LCM of slots and poles.
 * Slotless motors have zero cogging by definition.
 */
import type { MotorInputs } from "@/types";
import { lcm } from "../helpers";

export interface CoggingResult {
  coggingTorque: number; // N-m
}

export function computeCoggingTorque(
  inputs: MotorInputs,
  partial: {
    Bg: number;
    slotOpeningWidth: number;
    slotPitch: number;
    gapMeanDiameter: number;
    stackLength: number;
    slotCount: number;
    poleCount: number;
    halbachCoggingFactor: number;
  },
): CoggingResult {
  if (inputs.topology === "slotless") {
    return { coggingTorque: 0 };
  }

  const {
    Bg,
    slotOpeningWidth,
    slotPitch,
    gapMeanDiameter,
    stackLength,
    slotCount,
    poleCount,
  } = partial;
  const Lstk = stackLength / 1000;
  const Dg = gapMeanDiameter / 1000;

  const LCM_val =
    slotCount > 0 && poleCount > 0 ? lcm(slotCount, poleCount) : 1;

  // Cogging torque estimate (energy method approximation)
  const coggingTorque =
    slotPitch > 0 && LCM_val > 0
      ? (Bg * Bg * (slotOpeningWidth / slotPitch) * Dg * Lstk) / (LCM_val * 0.5)
      : 0;

  return { coggingTorque: coggingTorque * partial.halbachCoggingFactor };
}
