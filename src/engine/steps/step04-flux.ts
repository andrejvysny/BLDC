/**
 * Step 04 - Air-Gap Flux Density
 *
 * Computes average gap flux density Bg, fundamental component Bg1,
 * and flux per pole (Wb). Includes leakage factor K_LEAK and
 * saturation factor K_SAT.
 */
import type { MotorInputs } from "@/types";
import { MU_R_NDFEB, K_LEAK, K_SAT } from "@/data";

export interface FluxResult {
  Bg: number;
  Bg1: number;
  fluxPerPole: number;
}

export function computeFlux(
  inputs: MotorInputs,
  Br_temp: number,
  effectiveAirGap: number,
  airGapDiameter: number,
  _stackingFactor: number,
): FluxResult {
  const denom = inputs.magnetThickness + MU_R_NDFEB * effectiveAirGap * K_SAT;

  const Bg =
    denom > 0 ? (Br_temp * inputs.magnetThickness) / denom / K_LEAK : 0;

  // Fundamental component via Fourier series of a rectangular magnet arc
  const Bg1 =
    (4 / Math.PI) * Bg * Math.sin((inputs.magnetEmbrace * Math.PI) / 2);

  // Flux per pole (SI: Wb)
  // airGapDiameter [mm] -> [m], stackLength [mm] -> [m]
  const polePitch_m =
    inputs.poleCount > 0
      ? (Math.PI * (airGapDiameter / 1000)) / inputs.poleCount
      : 0;
  const stackLength_m = inputs.stackLength / 1000;

  const fluxPerPole = Bg * inputs.magnetEmbrace * polePitch_m * stackLength_m;

  return { Bg, Bg1, fluxPerPole };
}
