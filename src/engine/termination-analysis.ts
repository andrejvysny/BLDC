import type {
  OperatingPointSolverContext,
  PerformanceCurvePoint,
  TerminationAnalysis,
  TerminationModeAnalysis,
  WindingTermination,
} from "@/types";
import {
  buildPerformanceCurve,
  solveContinuousOperatingPoint,
  solveNoLoadRPM,
} from "./operating-point-solver";

interface TerminationAnalysisParams {
  activeTermination: WindingTermination;
  supplyVoltage_V: number;
  branchResistance_Ohm: number;
  branchInductance_H: number;
  keBranchPeak_VsPerRadMech: number;
  ktBranchRms_NmPerA: number;
  baseSolverContext: OperatingPointSolverContext;
}

function getDisplayLabel(termination: WindingTermination): "Y" | "Δ" {
  return termination === "delta" ? "Δ" : "Y";
}

function buildModeAnalysis(
  termination: WindingTermination,
  params: TerminationAnalysisParams,
): TerminationModeAnalysis {
  const {
    supplyVoltage_V,
    branchResistance_Ohm,
    branchInductance_H,
    keBranchPeak_VsPerRadMech,
    ktBranchRms_NmPerA,
    baseSolverContext,
  } = params;

  const branchVoltagePeakAvailable_V =
    termination === "delta"
      ? supplyVoltage_V
      : supplyVoltage_V / Math.sqrt(3);
  const lineCurrentFactor = termination === "delta" ? Math.sqrt(3) : 1;
  const keBranchRms_VsPerRadMech = keBranchPeak_VsPerRadMech / Math.sqrt(2);
  const keLlRms_VsPerRadMech =
    termination === "delta"
      ? keBranchRms_VsPerRadMech
      : keBranchRms_VsPerRadMech * Math.sqrt(3);
  const kvLlRpmPerV =
    keLlRms_VsPerRadMech > 0
      ? 60 / (2 * Math.PI * keLlRms_VsPerRadMech)
      : Infinity;

  const solverContext: OperatingPointSolverContext = {
    ...baseSolverContext,
    supplyVoltage_V,
    voltagePhasePeakAvailable_V: branchVoltagePeakAvailable_V,
  };

  const operatingPoint = solveContinuousOperatingPoint(solverContext);
  const performanceCurve: PerformanceCurvePoint[] =
    buildPerformanceCurve(solverContext);
  const peakPower_W = performanceCurve.reduce(
    (maxPower, point) => Math.max(maxPower, point.powerOut_W),
    0,
  );

  return {
    termination,
    displayLabel: getDisplayLabel(termination),
    keBranchPeak_VsPerRadMech: keBranchPeak_VsPerRadMech,
    keBranchRms_VsPerRadMech,
    keLlRms_VsPerRadMech,
    kvLlRpmPerV,
    ktBranchRms_NmPerA,
    ktLineRms_NmPerA: ktBranchRms_NmPerA / lineCurrentFactor,
    branchResistance_Ohm,
    terminalResistanceLl_Ohm:
      termination === "delta"
        ? (2 * branchResistance_Ohm) / 3
        : 2 * branchResistance_Ohm,
    branchInductance_H,
    branchVoltagePeakAvailable_V,
    maxBranchCurrentRms_A: solverContext.maxPhaseCurrentRms_A,
    maxLineCurrentRms_A:
      solverContext.maxPhaseCurrentRms_A * lineCurrentFactor,
    lineCurrentRms_A: operatingPoint.phaseCurrentRms_A * lineCurrentFactor,
    noLoadRPM: solveNoLoadRPM(solverContext),
    operatingPointRPM: operatingPoint.rpm,
    operatingPointElectricalHz: operatingPoint.electricalFrequency_Hz,
    phaseCurrentRms_A: operatingPoint.phaseCurrentRms_A,
    iqPeak_A: operatingPoint.iqPeak_A,
    operatingPointTorque_Nm: operatingPoint.torque_Nm,
    operatingPointPowerOut_W: operatingPoint.powerOut_W,
    maxTorque_Nm:
      solverContext.torqueConstantIqPeak_NmPerA * solverContext.maxIqPeak_A,
    peakPower_W,
    copperLoss_W: operatingPoint.copperLoss_W,
    ironLoss_W: operatingPoint.ironLoss_W,
    ironLossTooth_W: operatingPoint.ironLossTooth_W,
    ironLossYoke_W: operatingPoint.ironLossYoke_W,
    mechLoss_W: operatingPoint.mechLoss_W,
    totalLoss_W: operatingPoint.totalLoss_W,
    efficiency_pct: operatingPoint.efficiency_pct,
    solverContext,
    performanceCurve,
  };
}

export function buildTerminationAnalysis(
  params: TerminationAnalysisParams,
): TerminationAnalysis {
  const wye = buildModeAnalysis("wye", params);
  const delta = buildModeAnalysis("delta", params);

  return {
    wye,
    delta,
    active: params.activeTermination === "delta" ? delta : wye,
  };
}
