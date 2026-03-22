/**
 * Step 03 - Carter Coefficient
 *
 * Accounts for the effective increase in air-gap length due to slot openings
 * using the Richter approximation of Carter's coefficient.
 * Slotless motors have Kc = 1; the effective gap includes winding thickness.
 */
import type { MotorInputs } from "@/types";
import { MU_R_NDFEB } from "@/data";

export interface CarterResult {
  carterCoefficient: number;
  effectiveAirGap: number;
}

export function computeCarterCoefficient(
  inputs: MotorInputs,
  geo: {
    slotPitch: number;
    airGap: number;
    slotOpeningWidth: number;
    magnetThickness: number;
  },
): CarterResult {
  if (inputs.topology === "slotless") {
    return {
      carterCoefficient: 1.0,
      effectiveAirGap: geo.airGap + inputs.windingThickness,
    };
  }

  // Slotted: Richter approximation
  // g' = mechanical gap + magnet thickness / mu_r  (equivalent gap seen by slot fringing)
  const g_prime = geo.airGap + geo.magnetThickness / MU_R_NDFEB;

  if (g_prime <= 0 || geo.slotPitch <= 0) {
    return { carterCoefficient: 1.0, effectiveAirGap: geo.airGap };
  }

  const ratio = geo.slotOpeningWidth / g_prime;
  const gamma = (ratio * ratio) / (5 + ratio);
  const denom = geo.slotPitch - gamma * g_prime;

  const carterCoefficient = denom > 0 ? geo.slotPitch / denom : 1.0;
  const effectiveAirGap = carterCoefficient * geo.airGap;

  return { carterCoefficient, effectiveAirGap };
}
