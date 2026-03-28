import type {
  OperatingPointSolverContext,
  PerformanceCurvePoint,
} from "@/types";
import { clamp } from "./helpers";

const CURVE_POINTS = 50;

interface MechanicalLossCoefficients {
  frictionTorque_Nm: number;
  viscousCoeff_NmPerRadPerSec: number;
}

export interface SolvedOperatingPoint {
  rpm: number;
  omegaMechanical_rad_s: number;
  omegaElectrical_rad_s: number;
  electricalFrequency_Hz: number;
  phaseCurrentRms_A: number;
  iqPeak_A: number;
  electromagneticTorque_Nm: number;
  torque_Nm: number;
  powerOut_W: number;
  copperLoss_W: number;
  ironLoss_W: number;
  ironLossTooth_W: number;
  ironLossYoke_W: number;
  mechLoss_W: number;
  totalLoss_W: number;
  efficiency_pct: number;
}

function estimateMechanicalLossCoefficients(
  context: OperatingPointSolverContext,
): MechanicalLossCoefficients {
  const sizeScale = Math.max(context.gapMeanDiameter_mm, 1) / 30;
  const lengthScale = Math.max(context.stackLength_mm, 1) / 10;

  return {
    frictionTorque_Nm: 0.0004 * sizeScale * lengthScale,
    viscousCoeff_NmPerRadPerSec: 3e-7 * sizeScale * sizeScale * lengthScale,
  };
}

function computeIronLosses(
  context: OperatingPointSolverContext,
  electricalFrequency_Hz: number,
) {
  if (electricalFrequency_Hz <= 0) {
    return {
      ironLossTooth_W: 0,
      ironLossYoke_W: 0,
      ironLoss_W: 0,
    };
  }

  const ironLossTooth_W =
    (context.steelLossKh *
      electricalFrequency_Hz *
      Math.pow(Math.abs(context.B_tooth_T), 1.8) +
      context.steelLossKe *
        electricalFrequency_Hz *
        electricalFrequency_Hz *
        context.B_tooth_T *
        context.B_tooth_T) *
    context.massTeeth_kg *
    context.halbachIronLossToothFactor;

  const ironLossYoke_W =
    (context.steelLossKh *
      electricalFrequency_Hz *
      Math.pow(Math.abs(context.B_yoke_T), 1.8) +
      context.steelLossKe *
        electricalFrequency_Hz *
        electricalFrequency_Hz *
        context.B_yoke_T *
        context.B_yoke_T) *
    context.massYoke_kg *
    context.halbachIronLossYokeFactor;

  return {
    ironLossTooth_W,
    ironLossYoke_W,
    ironLoss_W: ironLossTooth_W + ironLossYoke_W,
  };
}

function computeVoltageLimitedIqPeak(
  context: OperatingPointSolverContext,
  omegaElectrical_rad_s: number,
): number {
  if (omegaElectrical_rad_s <= 0) {
    return Infinity;
  }

  const a =
    context.phaseResistance_Ohm * context.phaseResistance_Ohm +
    Math.pow(omegaElectrical_rad_s * context.phaseInductance_H, 2);
  const b =
    2 *
    context.phaseResistance_Ohm *
    omegaElectrical_rad_s *
    context.lambdaM_WbTurn;
  const c =
    Math.pow(omegaElectrical_rad_s * context.lambdaM_WbTurn, 2) -
    Math.pow(context.voltagePhasePeakAvailable_V, 2);

  if (a <= 0) {
    return 0;
  }

  const discriminant = b * b - 4 * a * c;
  if (discriminant <= 0) {
    return 0;
  }

  return Math.max(0, (-b + Math.sqrt(discriminant)) / (2 * a));
}

function solveBaseSpeedRadPerSec(context: OperatingPointSolverContext): number {
  if (
    context.lambdaM_WbTurn <= 0 ||
    context.maxIqPeak_A <= 0 ||
    context.voltagePhasePeakAvailable_V <= 0
  ) {
    return 0;
  }

  const i_q = context.maxIqPeak_A;
  const a =
    Math.pow(context.phaseInductance_H * i_q, 2) +
    Math.pow(context.lambdaM_WbTurn, 2);
  const b = 2 * context.phaseResistance_Ohm * i_q * context.lambdaM_WbTurn;
  const c =
    Math.pow(context.phaseResistance_Ohm * i_q, 2) -
    Math.pow(context.voltagePhasePeakAvailable_V, 2);

  if (a <= 0) {
    return 0;
  }

  const discriminant = b * b - 4 * a * c;
  if (discriminant <= 0) {
    return 0;
  }

  return Math.max(0, (-b + Math.sqrt(discriminant)) / (2 * a));
}

export function solveNoLoadRPM(context: OperatingPointSolverContext): number {
  if (
    context.polePairs <= 0 ||
    context.lambdaM_WbTurn <= 0 ||
    context.voltagePhasePeakAvailable_V <= 0
  ) {
    return 0;
  }

  const omegaMechanical_rad_s =
    context.voltagePhasePeakAvailable_V /
    (context.polePairs * context.lambdaM_WbTurn);

  return (omegaMechanical_rad_s * 60) / (2 * Math.PI);
}

export function solveContinuousOperatingPoint(
  context: OperatingPointSolverContext,
): SolvedOperatingPoint {
  const omegaElectrical_rad_s = solveBaseSpeedRadPerSec(context);
  const omegaMechanical_rad_s =
    context.polePairs > 0 ? omegaElectrical_rad_s / context.polePairs : 0;
  const rpm = (omegaMechanical_rad_s * 60) / (2 * Math.PI);

  return solveOperatingPointAtRPM(context, rpm);
}

export function solveOperatingPointAtRPM(
  context: OperatingPointSolverContext,
  rpm: number,
): SolvedOperatingPoint {
  const noLoadRPM = solveNoLoadRPM(context);
  const boundedRPM = clamp(rpm, 0, noLoadRPM);
  const omegaMechanical_rad_s = (boundedRPM * 2 * Math.PI) / 60;
  const omegaElectrical_rad_s = context.polePairs * omegaMechanical_rad_s;
  const electricalFrequency_Hz = (boundedRPM * context.polePairs) / 60;

  const iqPeakVoltageLimited = computeVoltageLimitedIqPeak(
    context,
    omegaElectrical_rad_s,
  );
  const iqPeak_A = clamp(iqPeakVoltageLimited, 0, context.maxIqPeak_A);
  const phaseCurrentRms_A = iqPeak_A / Math.SQRT2;
  const electromagneticTorque_Nm =
    context.torqueConstantIqPeak_NmPerA * iqPeak_A;

  const mechLossCoefficients = estimateMechanicalLossCoefficients(context);
  const mechLossTorque_Nm =
    mechLossCoefficients.frictionTorque_Nm +
    mechLossCoefficients.viscousCoeff_NmPerRadPerSec * omegaMechanical_rad_s;
  const torque_Nm = Math.max(electromagneticTorque_Nm - mechLossTorque_Nm, 0);
  const powerOut_W = torque_Nm * omegaMechanical_rad_s;
  const copperLoss_W =
    3 * phaseCurrentRms_A * phaseCurrentRms_A * context.phaseResistance_Ohm;

  const { ironLossTooth_W, ironLossYoke_W, ironLoss_W } = computeIronLosses(
    context,
    electricalFrequency_Hz,
  );

  const mechLoss_W = mechLossTorque_Nm * omegaMechanical_rad_s;
  const totalLoss_W = copperLoss_W + ironLoss_W + mechLoss_W;
  const efficiency_pct =
    powerOut_W + totalLoss_W > 0
      ? clamp((powerOut_W / (powerOut_W + totalLoss_W)) * 100, 0, 100)
      : 0;

  return {
    rpm: boundedRPM,
    omegaMechanical_rad_s,
    omegaElectrical_rad_s,
    electricalFrequency_Hz,
    phaseCurrentRms_A,
    iqPeak_A,
    electromagneticTorque_Nm,
    torque_Nm,
    powerOut_W,
    copperLoss_W,
    ironLoss_W,
    ironLossTooth_W,
    ironLossYoke_W,
    mechLoss_W,
    totalLoss_W,
    efficiency_pct,
  };
}

export function solveOperatingPointAtFraction(
  context: OperatingPointSolverContext,
  speedFraction: number,
): SolvedOperatingPoint {
  return solveOperatingPointAtRPM(
    context,
    solveNoLoadRPM(context) * clamp(speedFraction, 0, 1),
  );
}

export function buildPerformanceCurve(
  context: OperatingPointSolverContext,
): PerformanceCurvePoint[] {
  const noLoadRPM = solveNoLoadRPM(context);
  const points: PerformanceCurvePoint[] = [];

  for (let i = 0; i < CURVE_POINTS; i++) {
    const rpm = noLoadRPM > 0 ? (i / (CURVE_POINTS - 1)) * noLoadRPM : 0;
    const point = solveOperatingPointAtRPM(context, rpm);

    points.push({
      rpm: point.rpm,
      omegaMechanical_rad_s: point.omegaMechanical_rad_s,
      omegaElectrical_rad_s: point.omegaElectrical_rad_s,
      electricalFrequency_Hz: point.electricalFrequency_Hz,
      phaseCurrentRms_A: point.phaseCurrentRms_A,
      iqPeak_A: point.iqPeak_A,
      torque_Nm: point.torque_Nm,
      powerOut_W: point.powerOut_W,
      efficiency_pct: point.efficiency_pct,
      copperLoss_W: point.copperLoss_W,
      ironLoss_W: point.ironLoss_W,
      ironLossTooth_W: point.ironLossTooth_W,
      ironLossYoke_W: point.ironLossYoke_W,
      mechLoss_W: point.mechLoss_W,
      totalLoss_W: point.totalLoss_W,
    });
  }

  return points;
}
