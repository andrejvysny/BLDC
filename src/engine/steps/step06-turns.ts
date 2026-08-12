/**
 * Step 06 - Turns Calculation
 *
 * Derives the number of turns per phase from the target Kv (RPM/V),
 * then back-calculates the actual Ke and Kv after quantization.
 *
 * The sizing flux is the FUNDAMENTAL gap flux per pole (Phi_1), not the
 * average pole flux: lambda_m = N_ph * kw * Phi_1 is the peak fundamental
 * PM flux linkage, which is the quantity the sinusoidal Ke/Kv algebra below
 * assumes. Phi_pole (average) stays the sizing basis for tooth/yoke iron.
 *
 * ke_ll,rms = 60 / (2*pi*Kv_ll,rms)  [V_ll,rms / (rad/s mechanical)]
 * lambda_m  = ke_ll,rms / (p * sqrt(3/2))
 * N_ph      = lambda_m / (Phi_1 * kw)
 *
 * Turns are quantized on the TOOTH, not the phase: every coil of a phase is
 * wound with the same integer turn count, so turnsPerPhase is always an exact
 * multiple of coilsPerPhase.
 */
import type { MotorInputs } from "@/types";

export interface TurnsResult {
  turnsPerPhase: number;
  turnsPerTooth: number;
  coilsPerPhase: number;
  lambdaM_WbTurn: number;
  kePhasePeak_VsPerRadMech: number;
  keLlRms_VsPerRadMech: number;
  kvLlRpmPerV: number;
  turnsWarning: string | null;
}

/** Relative Kv error above which the quantization is called out to the user. */
const KV_QUANTIZATION_TOLERANCE = 0.05;

export function computeTurns(
  inputs: MotorInputs,
  polePairs: number,
  fluxFundamentalPerPole: number,
  windingFactor: number,
): TurnsResult {
  const coilsPerPhase = inputs.slotCount > 0 ? inputs.slotCount / 3 : 1;

  // Edge case: can't solve for turns
  if (fluxFundamentalPerPole <= 0 || windingFactor <= 0 || polePairs <= 0) {
    return {
      turnsPerPhase: coilsPerPhase,
      turnsPerTooth: 1,
      coilsPerPhase,
      lambdaM_WbTurn: 0,
      kePhasePeak_VsPerRadMech: 0,
      keLlRms_VsPerRadMech: 0,
      kvLlRpmPerV: Infinity,
      turnsWarning:
        "Cannot compute turns: flux or winding factor is zero. Defaulting to 1 turn per tooth.",
    };
  }

  const keLlRmsTarget =
    inputs.targetKv > 0 ? 60 / (2 * Math.PI * inputs.targetKv) : 0;
  const lambdaTarget = keLlRmsTarget / (polePairs * Math.sqrt(3 / 2));

  const turnsPerPhaseRequired =
    lambdaTarget / (fluxFundamentalPerPole * windingFactor);

  // Quantize on the tooth so every coil is windable with whole turns.
  const turnsPerTooth = Math.max(
    Math.round(turnsPerPhaseRequired / coilsPerPhase),
    1,
  );
  const turnsPerPhase = turnsPerTooth * coilsPerPhase;

  // Recalculate actual constants with the quantized turns
  const lambdaM_WbTurn =
    turnsPerPhase * fluxFundamentalPerPole * windingFactor;
  const kePhasePeak_VsPerRadMech = polePairs * lambdaM_WbTurn;
  const keLlRms_VsPerRadMech = kePhasePeak_VsPerRadMech * Math.sqrt(3 / 2);
  const kvLlRpmPerV =
    keLlRms_VsPerRadMech > 0
      ? 60 / (2 * Math.PI * keLlRms_VsPerRadMech)
      : Infinity;

  let turnsWarning: string | null = null;
  if (
    inputs.targetKv > 0 &&
    Number.isFinite(kvLlRpmPerV) &&
    Math.abs(kvLlRpmPerV - inputs.targetKv) / inputs.targetKv >
      KV_QUANTIZATION_TOLERANCE
  ) {
    turnsWarning =
      `Whole-turn quantization: ${turnsPerPhaseRequired.toFixed(1)} turns/phase ` +
      `were required but only ${turnsPerPhase} (${turnsPerTooth} per tooth ` +
      `× ${coilsPerPhase} coils) are windable, so Kv lands at ` +
      `${kvLlRpmPerV.toFixed(0)} instead of ${inputs.targetKv}`;
  }

  return {
    turnsPerPhase,
    turnsPerTooth,
    coilsPerPhase,
    lambdaM_WbTurn,
    kePhasePeak_VsPerRadMech,
    keLlRms_VsPerRadMech,
    kvLlRpmPerV,
    turnsWarning,
  };
}
