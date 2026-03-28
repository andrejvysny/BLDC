/**
 * Step 17 - Demagnetization Risk Assessment
 *
 * Computes the stator-field contribution to magnet demagnetization and
 * the safety margin relative to the temperature-derated coercivity.
 */
import { MU_R_NDFEB } from "@/data";

export interface DemagResult {
  demagMargin: number; // percent
}

export function computeDemagRisk(partial: {
  turnsPerPhase: number;
  maxIqPeak_A: number;
  effectiveAirGap: number;
  magnetThickness: number;
  H_operating: number;
  Hci_temp: number;
  halbachDemagPenalty: number;
}): DemagResult {
  const {
    turnsPerPhase,
    maxIqPeak_A,
    effectiveAirGap,
    magnetThickness,
    H_operating,
    Hci_temp,
  } = partial;

  const denom =
    2 * (effectiveAirGap / 1000) + (2 * magnetThickness) / 1000 / MU_R_NDFEB;

  const H_demag_stator = denom > 0 ? (turnsPerPhase * maxIqPeak_A) / denom : 0;

  // Halbach arrays have higher demagnetization risk from neighboring segments
  const H_demag_adj = H_demag_stator * partial.halbachDemagPenalty;

  // Total demagnetizing field
  const H_operating_magnitude = Math.abs(H_operating);
  const H_total = H_operating_magnitude + H_demag_adj;

  // Hci_temp is in kA/m; margin as percentage
  const Hci_Am = Hci_temp * 1000;
  const demagMargin = Hci_Am > 0 ? (1 - H_total / Hci_Am) * 100 : 0;

  return { demagMargin };
}
