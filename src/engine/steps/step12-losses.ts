/**
 * Step 12 - Loss Calculation & Continuous Operating Point
 *
 * Builds the shared PMSM operating-point solver context, then computes
 * the continuous operating point, losses, and peak-power envelope.
 */
import type { MotorInputs, OperatingPointSolverContext } from "@/types";
import { STEEL_DENSITY } from "@/data";
import {
  solveNoLoadRPM,
  solveContinuousOperatingPoint,
  buildPerformanceCurve,
} from "../operating-point-solver";
import {
  estimateToothFluxDensity,
  estimateYokeFluxDensity,
} from "./step10-reluctance";

export interface LossResult {
  noLoadRPM: number;
  operatingPointRPM: number;
  operatingPointElectricalHz: number;
  phaseCurrentRms_A: number;
  iqPeak_A: number;
  operatingPointTorque_Nm: number;
  operatingPointPowerOut_W: number;
  maxPhaseCurrentRms_A: number;
  maxIqPeak_A: number;
  maxTorque_Nm: number;
  peakPower_W: number;
  copperLoss_W: number;
  ironLoss_W: number;
  ironLossTooth_W: number;
  ironLossYoke_W: number;
  B_tooth_T: number;
  B_yoke_T: number;
  mechLoss_W: number;
  totalLoss_W: number;
  efficiency_pct: number;
  massTeeth_kg: number;
  massYoke_kg: number;
  solverContext: OperatingPointSolverContext;
}

export function computeLosses(
  inputs: MotorInputs,
  partial: {
    supplyVoltage_V: number;
    voltagePhasePeakAvailable_V: number;
    lambdaM_WbTurn: number;
    torqueConstantIqPeak_NmPerA: number;
    phaseResistance_Ohm: number;
    phaseInductance_H: number;
    phaseCurrentCapacityRms_A: number;
    polePairs: number;
    Bg: number;
    slotPitch: number;
    toothWidth: number;
    statorYokeThickness: number;
    magnetEmbrace: number;
    gapMeanDiameter: number;
    stackLength: number;
    stackingFactor: number;
    slotCount: number;
    slotDepth: number;
    statorOuterDiameter: number;
    steelLossKh: number;
    steelLossKe: number;
    halbachIronLossToothFactor: number;
    halbachIronLossYokeFactor: number;
  },
): LossResult {
  const {
    supplyVoltage_V,
    voltagePhasePeakAvailable_V,
    lambdaM_WbTurn,
    torqueConstantIqPeak_NmPerA,
    phaseResistance_Ohm,
    phaseInductance_H,
    phaseCurrentCapacityRms_A,
    polePairs,
    Bg,
    slotPitch,
    toothWidth,
    statorYokeThickness,
    magnetEmbrace,
    gapMeanDiameter,
    stackLength,
    stackingFactor,
    slotCount,
    slotDepth,
    statorOuterDiameter,
    steelLossKh,
    steelLossKe,
  } = partial;

  // Same estimators the reluctance network saturates against, so the reported
  // iron flux densities and the converged mu_r(B) always refer to one state.
  const B_tooth_T =
    inputs.topology === "slotted"
      ? estimateToothFluxDensity(Bg, slotPitch, toothWidth, stackingFactor)
      : 0;

  const B_yoke_T = estimateYokeFluxDensity(
    Bg,
    magnetEmbrace,
    gapMeanDiameter,
    polePairs,
    statorYokeThickness,
    stackingFactor,
  );

  const Lstk = stackLength / 1000;

  let volumeTeeth = 0;
  if (inputs.topology === "slotted") {
    volumeTeeth =
      slotCount *
      (toothWidth / 1000) *
      (slotDepth / 1000) *
      Lstk *
      stackingFactor;
  }

  const D_sy_mean = statorOuterDiameter / 1000 - statorYokeThickness / 1000;
  const volumeYoke =
    Math.PI * D_sy_mean * (statorYokeThickness / 1000) * Lstk * stackingFactor;

  const massTeeth_kg = volumeTeeth * STEEL_DENSITY;
  const massYoke_kg = Math.max(volumeYoke, 0) * STEEL_DENSITY;

  const maxPhaseCurrentRms_A = phaseCurrentCapacityRms_A;
  const maxIqPeak_A = maxPhaseCurrentRms_A * Math.SQRT2;
  const maxTorque_Nm = torqueConstantIqPeak_NmPerA * maxIqPeak_A;

  const solverContext: OperatingPointSolverContext = {
    polePairs,
    supplyVoltage_V,
    voltagePhasePeakAvailable_V,
    lambdaM_WbTurn,
    phaseResistance_Ohm,
    phaseInductance_H,
    torqueConstantIqPeak_NmPerA,
    maxPhaseCurrentRms_A,
    maxIqPeak_A,
    B_tooth_T,
    B_yoke_T,
    massTeeth_kg,
    massYoke_kg,
    steelLossKh,
    steelLossKe,
    gapMeanDiameter_mm: gapMeanDiameter,
    stackLength_mm: stackLength,
    halbachIronLossToothFactor: partial.halbachIronLossToothFactor,
    halbachIronLossYokeFactor: partial.halbachIronLossYokeFactor,
  };

  const noLoadRPM = solveNoLoadRPM(solverContext);
  const operatingPoint = solveContinuousOperatingPoint(solverContext);
  const performanceCurve = buildPerformanceCurve(solverContext);
  const peakPower_W = performanceCurve.reduce(
    (maxPower, point) => Math.max(maxPower, point.powerOut_W),
    0,
  );

  return {
    noLoadRPM,
    operatingPointRPM: operatingPoint.rpm,
    operatingPointElectricalHz: operatingPoint.electricalFrequency_Hz,
    phaseCurrentRms_A: operatingPoint.phaseCurrentRms_A,
    iqPeak_A: operatingPoint.iqPeak_A,
    operatingPointTorque_Nm: operatingPoint.torque_Nm,
    operatingPointPowerOut_W: operatingPoint.powerOut_W,
    maxPhaseCurrentRms_A,
    maxIqPeak_A,
    maxTorque_Nm,
    peakPower_W,
    copperLoss_W: operatingPoint.copperLoss_W,
    ironLoss_W: operatingPoint.ironLoss_W,
    ironLossTooth_W: operatingPoint.ironLossTooth_W,
    ironLossYoke_W: operatingPoint.ironLossYoke_W,
    B_tooth_T,
    B_yoke_T,
    mechLoss_W: operatingPoint.mechLoss_W,
    totalLoss_W: operatingPoint.totalLoss_W,
    efficiency_pct: operatingPoint.efficiency_pct,
    massTeeth_kg,
    massYoke_kg,
    solverContext,
  };
}
