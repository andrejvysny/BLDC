/**
 * Step 06 - Turns Calculation
 *
 * Derives the number of turns per phase from the target Kv (RPM/V),
 * then back-calculates the actual Ke and Kv after rounding.
 *
 * ke_ll,rms = 60 / (2*pi*Kv_ll,rms)  [V_ll,rms / (rad/s mechanical)]
 * lambda_m = ke_ll,rms / (p * sqrt(3/2))
 * N = lambda_m / (phi * kw)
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

export function computeTurns(
  inputs: MotorInputs,
  polePairs: number,
  fluxPerPole: number,
  windingFactor: number,
): TurnsResult {
  const coilsPerPhase = inputs.slotCount > 0 ? inputs.slotCount / 3 : 1;

  // Edge case: can't solve for turns
  if (fluxPerPole <= 0 || windingFactor <= 0 || polePairs <= 0) {
    const turnsPerPhase = 1;
    const turnsPerTooth = coilsPerPhase > 0 ? turnsPerPhase / coilsPerPhase : 1;
    return {
      turnsPerPhase,
      turnsPerTooth,
      coilsPerPhase,
      lambdaM_WbTurn: 0,
      kePhasePeak_VsPerRadMech: 0,
      keLlRms_VsPerRadMech: 0,
      kvLlRpmPerV: Infinity,
      turnsWarning:
        "Cannot compute turns: flux or winding factor is zero. Defaulting to 1 turn.",
    };
  }

  const keLlRmsTarget =
    inputs.targetKv > 0 ? 60 / (2 * Math.PI * inputs.targetKv) : 0;
  const lambdaTarget =
    polePairs > 0 ? keLlRmsTarget / (polePairs * Math.sqrt(3 / 2)) : 0;

  // Required turns (continuous), then round
  let turnsPerPhase = lambdaTarget / (fluxPerPole * windingFactor);
  turnsPerPhase = Math.max(Math.round(turnsPerPhase), 1);

  const turnsPerTooth =
    coilsPerPhase > 0 ? turnsPerPhase / coilsPerPhase : turnsPerPhase;

  // Recalculate actual constants with integer turns
  const lambdaM_WbTurn = turnsPerPhase * fluxPerPole * windingFactor;
  const kePhasePeak_VsPerRadMech = polePairs * lambdaM_WbTurn;
  const keLlRms_VsPerRadMech =
    kePhasePeak_VsPerRadMech * Math.sqrt(3 / 2);
  const kvLlRpmPerV =
    keLlRms_VsPerRadMech > 0
      ? 60 / (2 * Math.PI * keLlRms_VsPerRadMech)
      : Infinity;

  return {
    turnsPerPhase,
    turnsPerTooth,
    coilsPerPhase,
    lambdaM_WbTurn,
    kePhasePeak_VsPerRadMech,
    keLlRms_VsPerRadMech,
    kvLlRpmPerV,
    turnsWarning: null,
  };
}
