/**
 * Step 18 - Cogging Torque Estimate
 *
 * Energy-method estimate. The co-energy stored in the air gap is
 *
 *   W_gap = (Bg^2 / (2*mu_0)) * V_gap,  V_gap = pi * Dg * g_eff * Lstk
 *
 * Only the fraction of that energy modulated by the slot openings can produce
 * cogging; the modulation depth scales with the relative opening (b0 / tau_s),
 * and the two gap-permeance edges of each opening make the energy ripple go as
 * its square. Cogging torque is dW/dtheta, and the cogging period is
 * 2*pi/LCM(slots, poles) mechanical radians, hence the LCM/2 differentiation
 * factor (dtheta = 2/LCM per quarter period, in radians up to 2*pi).
 *
 *   T_cog = K_COG * (Bg^2/(2*mu_0)) * pi*Dg*g_eff*Lstk * (b0/tau_s)^2 * LCM/2
 *
 * Dimensionally: [J] * [1/rad] = N*m. Slotless motors cog by definition zero.
 */
import type { MotorInputs } from "@/types";
import { MU_0 } from "@/data";
import { lcm } from "../helpers";

/**
 * Single lumped calibration constant for the energy-method estimate.
 *
 * Basis: a 2205-class 12S14P outrunner (small_drone preset) cogs at roughly
 * 1-5 mN*m on the bench. The uncalibrated expression above returns ~0.49 N*m
 * for that design, so K_COG = 6e-3 lands it at ~3 mN*m, mid-band. The constant
 * absorbs slot-opening fringing, magnet-edge shape and skew, none of which this
 * model resolves — treat the result as +/-50% at best, and use FEA when the
 * number actually matters.
 */
export const COGGING_CALIBRATION = 6e-3;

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
    effectiveAirGap: number;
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
    effectiveAirGap,
    stackLength,
    slotCount,
    poleCount,
  } = partial;

  if (!(slotPitch > 0) || !(slotCount > 0) || !(poleCount > 0)) {
    return { coggingTorque: 0 };
  }

  const Lstk = stackLength / 1000;
  const Dg = gapMeanDiameter / 1000;
  const g_eff = effectiveAirGap / 1000;

  const LCM_val = lcm(slotCount, poleCount);
  const openingRatio = Math.min(slotOpeningWidth / slotPitch, 1);

  // Gap co-energy [J]
  const gapEnergy = ((Bg * Bg) / (2 * MU_0)) * (Math.PI * Dg * g_eff * Lstk);

  const coggingTorque =
    COGGING_CALIBRATION * gapEnergy * openingRatio ** 2 * (LCM_val / 2);

  return { coggingTorque: coggingTorque * partial.halbachCoggingFactor };
}
