/**
 * Halbach Array Enhancement Factors
 *
 * Computes flux enhancement, loss reduction, and risk factors for
 * Halbach magnet arrays vs conventional radial magnetization.
 *
 * Key equation: K_eff = (1 + 1/p) * sin(π/s) / (π/s)
 * where p = pole pairs, s = segments per pole-pair.
 */
import type { MagnetArrangement, RotorBackIronMode } from "@/types";

export interface HalbachFactors {
  K_halbach: number;
  K_halbach_ideal: number;
  f_iron: number;
  coggingFactor: number;
  demagPenalty: number;
  ironLossToothFactor: number;
  ironLossYokeFactor: number;
}

const IDENTITY: HalbachFactors = {
  K_halbach: 1.0,
  K_halbach_ideal: 1.0,
  f_iron: 1.0,
  coggingFactor: 1.0,
  demagPenalty: 1.0,
  ironLossToothFactor: 1.0,
  ironLossYokeFactor: 1.0,
};

export function computeHalbachFactors(
  arrangement: MagnetArrangement,
  segmentsPerPole: number,
  polePairs: number,
  backIronMode: RotorBackIronMode,
  rotorBackIronThickness_mm: number,
): HalbachFactors {
  if (arrangement === "conventional" || polePairs <= 0) {
    return IDENTITY;
  }

  // Segments per pole-pair (literature convention)
  const s = segmentsPerPole * 2;

  // Ideal enhancement for continuous Halbach
  const K_ideal = 1 + 1 / polePairs;

  // Discretization attenuation: sinc-like factor
  const K_disc = Math.sin(Math.PI / s) / (Math.PI / s);

  // Full ideal Halbach factor (no back-iron attenuation)
  const K_halbach_ideal = K_ideal * K_disc;

  // Back-iron attenuation: with back-iron, enhancement is reduced
  let f_iron: number;
  if (backIronMode === "none") {
    f_iron = 1.0;
  } else if (backIronMode === "reduced") {
    f_iron = 0.7;
  } else {
    // 'auto' — thick back-iron limits benefit
    const thicknessNorm = Math.min(
      Math.max(rotorBackIronThickness_mm / 3, 0),
      1,
    );
    f_iron = 0.3 + 0.2 * (1 - thicknessNorm);
  }

  const K_halbach = 1.0 + f_iron * (K_halbach_ideal - 1.0);

  // Cogging torque ~87% reduction for Halbach
  const coggingFactor = 0.13;

  // Neighboring segments actively demagnetize each other
  const demagPenalty = 1.3;

  // Iron loss reductions from more sinusoidal field
  const ironLossToothFactor = 0.75;
  const ironLossYokeFactor = backIronMode === "auto" ? 0.8 : 0.5;

  return {
    K_halbach,
    K_halbach_ideal,
    f_iron,
    coggingFactor,
    demagPenalty,
    ironLossToothFactor,
    ironLossYokeFactor,
  };
}
