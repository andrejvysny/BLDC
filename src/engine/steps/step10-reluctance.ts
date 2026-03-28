/**
 * Step 10 - Reluctance Circuit
 *
 * Magnetic equivalent circuit: magnet, air gap, tooth, stator yoke, rotor yoke.
 * All inputs in mm, all reluctances in A-t/Wb (SI).
 */
import type { MotorInputs } from "@/types";
import { MU_0, MU_R_NDFEB, MU_IRON_APPROX, STEEL_GRADES } from "@/data";

export interface ReluctanceResult {
  R_magnet: number;
  R_airgap: number;
  R_tooth: number;
  R_yoke_stator: number;
  R_yoke_rotor: number;
  R_total: number;
  F_magnet: number;
  Phi_pole: number;
  A_magnet: number;
  A_gap: number;
}

export function computeReluctanceCircuit(
  inputs: MotorInputs,
  partial: {
    magnetThickness: number;
    effectiveAirGap: number;
    stackLength: number;
    gapMeanDiameter: number;
    magnetEmbrace: number;
    poleCount: number;
    polePairs: number;
    Br_temp: number;
    toothWidth: number;
    slotDepth: number;
    statorYokeThickness: number;
    rotorBackIronThickness: number;
    statorOuterDiameter: number;
    magnetOuterDiameter: number;
    K_halbach: number;
  },
): ReluctanceResult {
  const lm = partial.magnetThickness / 1000;
  const g_eff = partial.effectiveAirGap / 1000;
  const Lstk = partial.stackLength / 1000;
  const Dg = partial.gapMeanDiameter / 1000;

  // Magnet pole face area (embrace reduces active arc)
  const A_magnet =
    partial.poleCount > 0
      ? partial.magnetEmbrace * ((Math.PI * Dg) / partial.poleCount) * Lstk
      : 0;

  // Air-gap area per pole (full pitch)
  const A_gap =
    partial.poleCount > 0 ? ((Math.PI * Dg) / partial.poleCount) * Lstk : 0;

  // Magnet reluctance
  const R_magnet = A_magnet > 0 ? lm / (MU_0 * MU_R_NDFEB * A_magnet) : 0;

  // Air-gap reluctance
  const R_airgap = A_gap > 0 ? g_eff / (MU_0 * A_gap) : 0;

  // Tooth reluctance (slotted only)
  let R_tooth = 0;
  if (inputs.topology === "slotted") {
    const stackingFactor = STEEL_GRADES[inputs.steelGrade].stackingFactor;
    const A_tooth = (partial.toothWidth / 1000) * Lstk * stackingFactor;
    const l_tooth = partial.slotDepth / 1000;
    R_tooth = A_tooth > 0 ? l_tooth / (MU_0 * MU_IRON_APPROX * A_tooth) : 0;
  }

  // Stator yoke reluctance (half the mean path per pole pair)
  const h_sy_m = partial.statorYokeThickness / 1000;
  const h_ry_m = partial.rotorBackIronThickness / 1000;
  const D_sy_mean = partial.statorOuterDiameter / 1000 - h_sy_m;
  const D_ry_mean = partial.magnetOuterDiameter / 1000 + h_ry_m;

  const R_yoke_stator =
    h_sy_m > 0 && Lstk > 0 && partial.polePairs > 0
      ? (Math.PI * D_sy_mean) /
        (4 * partial.polePairs) /
        (MU_0 * MU_IRON_APPROX * h_sy_m * Lstk)
      : 0;

  const R_yoke_rotor =
    h_ry_m > 0 && Lstk > 0 && partial.polePairs > 0
      ? (Math.PI * D_ry_mean) /
        (4 * partial.polePairs) /
        (MU_0 * MU_IRON_APPROX * h_ry_m * Lstk)
      : 0;

  // Total reluctance (yokes appear in parallel halves per pole)
  const R_total =
    R_magnet + R_airgap + R_tooth + R_yoke_stator / 2 + R_yoke_rotor / 2;

  // Magnet MMF source
  const F_magnet =
    lm > 0
      ? ((partial.Br_temp * lm) / (MU_0 * MU_R_NDFEB)) * partial.K_halbach
      : 0;

  // Flux per pole
  const Phi_pole = R_total > 0 ? F_magnet / R_total : 0;

  return {
    R_magnet,
    R_airgap,
    R_tooth,
    R_yoke_stator,
    R_yoke_rotor,
    R_total,
    F_magnet,
    Phi_pole,
    A_magnet,
    A_gap,
  };
}
