/**
 * Step 10 - Reluctance Circuit
 *
 * Magnetic equivalent circuit: magnet, air gap, tooth, stator yoke, rotor yoke.
 * All inputs in mm, all reluctances in A-t/Wb (SI).
 *
 * Two effects make this the canonical flux path rather than a plain
 * series-reluctance divide:
 *
 *  - Inter-pole leakage. Part of the magnet flux shorts pole-to-pole and never
 *    crosses the gap, so the gap flux is the network flux divided by K_LEAK.
 *  - Iron saturation. The iron branches are not linear; their permeability
 *    collapses once the tooth or yoke approaches the steel's saturation
 *    polarization, which in turn limits the gap flux. Solved by a short
 *    fixed-point iteration on mu_r(B) instead of a fixed fudge factor.
 */
import type { MotorInputs } from "@/types";
import { MU_0, MU_R_NDFEB, MU_IRON_APPROX, K_LEAK, STEEL_GRADES } from "@/data";

/** Fixed-point passes for the mu_r(B) update. Monotone contraction; 3 is ample. */
const SATURATION_ITERATIONS = 3;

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
  /** Converged relative permeability of the tooth branch (1 when slotless). */
  muTooth: number;
  /** Converged relative permeability of both yoke branches. */
  muYoke: number;
}

/**
 * Peak tooth flux density from the gap flux density: the whole slot-pitch flux
 * funnels into one tooth of `toothWidth` net iron.
 */
export function estimateToothFluxDensity(
  Bg: number,
  slotPitch: number,
  toothWidth: number,
  stackingFactor: number,
): number {
  return toothWidth > 0 && stackingFactor > 0
    ? (Bg * slotPitch) / (toothWidth * stackingFactor)
    : 0;
}

/**
 * Peak stator-yoke flux density: half the pole flux splits into each
 * circumferential yoke path.
 */
export function estimateYokeFluxDensity(
  Bg: number,
  magnetEmbrace: number,
  gapMeanDiameter: number,
  polePairs: number,
  yokeThickness: number,
  stackingFactor: number,
): number {
  return yokeThickness > 0 && stackingFactor > 0 && polePairs > 0
    ? (Bg * magnetEmbrace * Math.PI * gapMeanDiameter) /
        (4 * polePairs * yokeThickness * stackingFactor)
    : 0;
}

/**
 * Frohlich-Kennelly-style effective relative permeability.
 *
 * mu_r(B) = 1 + (mu_init - 1) / (1 + (B / Bsat)^4)
 *
 * Reproduces the unsaturated plateau at low B, a knee near Bsat, and the
 * mu_r -> 1 asymptote deep in saturation. The 4th-power exponent gives the
 * sharp knee characteristic of non-oriented electrical steel.
 */
function effectivePermeability(B: number, Bsat_T: number): number {
  if (!(Bsat_T > 0)) return MU_IRON_APPROX;
  const ratio = Math.abs(B) / Bsat_T;
  return 1 + (MU_IRON_APPROX - 1) / (1 + ratio ** 4);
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
    slotPitch: number;
    slotDepth: number;
    statorYokeThickness: number;
    rotorBackIronThickness: number;
    statorOuterDiameter: number;
    /** Mean diameter of the rotor back-iron ring (config-aware, from step02). */
    rotorYokeMeanDiameter: number;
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

  const steel = STEEL_GRADES[inputs.steelGrade];
  const stackingFactor = steel.stackingFactor;

  // Iron path geometry (reluctance = length / (mu_0 * mu_r * area))
  const slotted = inputs.topology === "slotted";
  const A_tooth = (partial.toothWidth / 1000) * Lstk * stackingFactor;
  const l_tooth = partial.slotDepth / 1000;
  const toothGeometry = slotted && A_tooth > 0 ? l_tooth / A_tooth : 0;

  const h_sy_m = partial.statorYokeThickness / 1000;
  const h_ry_m = partial.rotorBackIronThickness / 1000;
  const D_sy_mean = partial.statorOuterDiameter / 1000 - h_sy_m;
  const D_ry_mean = partial.rotorYokeMeanDiameter / 1000;

  const yokeStatorGeometry =
    h_sy_m > 0 && Lstk > 0 && partial.polePairs > 0
      ? (Math.PI * D_sy_mean) / (4 * partial.polePairs) / (h_sy_m * Lstk)
      : 0;
  const yokeRotorGeometry =
    h_ry_m > 0 && Lstk > 0 && partial.polePairs > 0
      ? (Math.PI * D_ry_mean) / (4 * partial.polePairs) / (h_ry_m * Lstk)
      : 0;

  // Magnet MMF source
  const F_magnet =
    lm > 0
      ? ((partial.Br_temp * lm) / (MU_0 * MU_R_NDFEB)) * partial.K_halbach
      : 0;

  // Fixed-point solve: reluctance -> flux -> iron B -> mu_r(B) -> reluctance.
  // Starts from the unsaturated plateau, so each pass can only lower mu and
  // raise reluctance; the sequence decreases monotonically to the solution.
  let muTooth = slotted ? MU_IRON_APPROX : 1;
  let muYoke = MU_IRON_APPROX;

  let R_tooth = 0;
  let R_yoke_stator = 0;
  let R_yoke_rotor = 0;
  let R_total = 0;
  let Phi_pole = 0;

  for (let pass = 0; pass <= SATURATION_ITERATIONS; pass++) {
    R_tooth = slotted ? toothGeometry / (MU_0 * muTooth) : 0;
    R_yoke_stator = yokeStatorGeometry / (MU_0 * muYoke);
    R_yoke_rotor = yokeRotorGeometry / (MU_0 * muYoke);

    // Yokes appear in parallel halves per pole
    R_total =
      R_magnet + R_airgap + R_tooth + R_yoke_stator / 2 + R_yoke_rotor / 2;

    // Gap flux per pole. Dividing by K_LEAK removes the pole-to-pole leakage
    // share; downstream Bg, lambda_m and the iron B estimates are all gap-flux
    // quantities. (The magnet's own B-H point is therefore read slightly
    // pessimistically, which is the safe direction for demagnetization.)
    Phi_pole = R_total > 0 ? F_magnet / R_total / K_LEAK : 0;

    // Last pass only re-solves the network so the returned reluctances,
    // flux and permeabilities are mutually consistent.
    if (pass === SATURATION_ITERATIONS) break;

    const Bg = A_gap > 0 ? Phi_pole / A_gap : 0;
    const B_tooth = slotted
      ? estimateToothFluxDensity(
          Bg,
          partial.slotPitch,
          partial.toothWidth,
          stackingFactor,
        )
      : 0;
    const B_yoke = estimateYokeFluxDensity(
      Bg,
      partial.magnetEmbrace,
      partial.gapMeanDiameter,
      partial.polePairs,
      partial.statorYokeThickness,
      stackingFactor,
    );

    // Both yokes are driven off the stator-yoke flux density: the rotor
    // back-iron is auto-sized to a comparable working point, so a single
    // permeability keeps the model to one iterated variable per material path.
    muTooth = slotted ? effectivePermeability(B_tooth, steel.Bsat_T) : 1;
    muYoke = effectivePermeability(B_yoke, steel.Bsat_T);
  }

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
    muTooth,
    muYoke,
  };
}
