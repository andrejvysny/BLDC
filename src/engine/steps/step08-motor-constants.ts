/**
 * Step 08 - Motor Constants
 *
 * Collects basis-explicit electrical constants for the canonical
 * sinusoidal SPM/FOC model with i_d = 0.
 */

export interface MotorConstantsResult {
  lambdaM_WbTurn: number;
  kePhasePeak_VsPerRadMech: number;
  keLlRms_VsPerRadMech: number;
  kvLlRpmPerV: number;
  torqueConstantIqPeak_NmPerA: number;
  torqueConstantPhaseRms_NmPerA: number;
  voltagePhasePeakAvailable_V: number;
}

export function computeMotorConstants(
  polePairs: number,
  lambdaM_WbTurn: number,
  kePhasePeak_VsPerRadMech: number,
  keLlRms_VsPerRadMech: number,
  kvLlRpmPerV: number,
  supplyVoltage_V: number,
): MotorConstantsResult {
  const torqueConstantIqPeak_NmPerA = 1.5 * polePairs * lambdaM_WbTurn;
  const torqueConstantPhaseRms_NmPerA =
    torqueConstantIqPeak_NmPerA * Math.SQRT2;

  return {
    lambdaM_WbTurn,
    kePhasePeak_VsPerRadMech,
    keLlRms_VsPerRadMech,
    kvLlRpmPerV,
    torqueConstantIqPeak_NmPerA,
    torqueConstantPhaseRms_NmPerA,
    voltagePhasePeakAvailable_V: supplyVoltage_V / Math.sqrt(3),
  };
}
