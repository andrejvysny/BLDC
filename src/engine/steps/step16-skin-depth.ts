/**
 * Step 16 - Skin Depth & AC Resistance Factor
 *
 * Computes copper skin depth at rated frequency and the Dowell
 * AC resistance multiplier k_ac.
 */
import { MU_0, RHO_CU_20, ALPHA_CU } from "@/data";

export interface SkinDepthResult {
  skinDepth: number; // mm
  k_ac: number;
}

export function computeSkinDepth(partial: {
  operatingFrequency_Hz: number;
  operatingTemp: number;
  wireDiameter: number;
}): SkinDepthResult {
  const { operatingFrequency_Hz, operatingTemp, wireDiameter } = partial;

  // Resistivity at operating temperature
  const rho_Cu = RHO_CU_20 * (1 + ALPHA_CU * (operatingTemp - 20));

  // Skin depth in mm (999 mm if DC / very low frequency)
  const skinDepth =
    operatingFrequency_Hz > 0
      ? Math.sqrt(rho_Cu / (Math.PI * operatingFrequency_Hz * MU_0)) * 1000
      : 999;

  // Dowell ratio and AC resistance factor
  const Q = skinDepth > 0 ? wireDiameter / skinDepth : 0;
  const k_ac = Q < 1 ? 1.0 : 1 + Q ** 4 / 48;

  return { skinDepth, k_ac };
}
