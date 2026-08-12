/**
 * Step 17 - Demagnetization Risk Assessment
 *
 * Computes the stator-field contribution to magnet demagnetization and
 * the safety margin relative to the temperature-derated coercivity.
 *
 * Armature reaction uses the standard 3-phase fundamental d-axis MMF peak:
 *
 *   F_d,pole = (3/2) * (4/pi) * (kw * N_ph * Iq_peak) / (2p)   [A*t per pole]
 *
 * where (3/2) is the three-phase superposition of the rotating MMF wave,
 * (4/pi) the fundamental of the stepped winding MMF, and 2p splits the total
 * per-phase ampere-turns over the poles. That MMF drops across the magnet and
 * the effective gap in series (the magnet's recoil permeability makes it look
 * like extra gap), so
 *
 *   H_demag = F_d,pole / (g_eff + lm / mu_r)   [A/m]
 *
 * Worst case is the peak q-axis current pushed fully onto the d-axis.
 */
import { MU_R_NDFEB } from "@/data";

export interface DemagResult {
  demagMargin: number; // percent
}

export function computeDemagRisk(partial: {
  windingFactor: number;
  turnsPerPhase: number;
  polePairs: number;
  maxIqPeak_A: number;
  effectiveAirGap: number;
  magnetThickness: number;
  H_operating: number;
  Hci_temp: number;
  halbachDemagPenalty: number;
}): DemagResult {
  const {
    windingFactor,
    turnsPerPhase,
    polePairs,
    maxIqPeak_A,
    effectiveAirGap,
    magnetThickness,
    H_operating,
    Hci_temp,
  } = partial;

  const g_eff_m = effectiveAirGap / 1000;
  const lm_m = magnetThickness / 1000;

  const F_d_per_pole =
    polePairs > 0
      ? ((3 / 2) * (4 / Math.PI) * (windingFactor * turnsPerPhase * maxIqPeak_A)) /
        (2 * polePairs)
      : 0;

  const magneticPath = g_eff_m + lm_m / MU_R_NDFEB;
  const H_demag_stator = magneticPath > 0 ? F_d_per_pole / magneticPath : 0;

  // Halbach arrays have higher demagnetization risk from neighboring segments
  const H_demag_adj = H_demag_stator * partial.halbachDemagPenalty;

  // Total demagnetizing field
  const H_total = Math.abs(H_operating) + H_demag_adj;

  // Hci_temp is in kA/m; margin as percentage
  const Hci_Am = Hci_temp * 1000;
  const demagMargin = Hci_Am > 0 ? (1 - H_total / Hci_Am) * 100 : 0;

  return { demagMargin };
}
