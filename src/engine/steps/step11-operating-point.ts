/**
 * Step 11 - Operating Point on B-H Curve
 *
 * Determines the magnet operating point (B_operating, H_operating)
 * and the load-line slope in the second quadrant.
 */
import { MU_0, MU_R_NDFEB } from "@/data";

export interface OperatingPointResult {
  B_operating: number;
  H_operating: number;
  loadLineSlope: number;
}

export function computeOperatingPoint(partial: {
  Phi_pole: number;
  A_magnet: number;
  Br_temp: number;
}): OperatingPointResult {
  // Operating flux density in the magnet
  const B_operating =
    partial.A_magnet > 0 ? partial.Phi_pole / partial.A_magnet : 0;

  // Recoil-line operating field strength in the second quadrant.
  const H_operating =
    MU_R_NDFEB > 0
      ? (B_operating - partial.Br_temp) / (MU_0 * MU_R_NDFEB)
      : 0;

  const loadLineSlope = H_operating !== 0 ? B_operating / H_operating : 0;

  return { B_operating, H_operating, loadLineSlope };
}
