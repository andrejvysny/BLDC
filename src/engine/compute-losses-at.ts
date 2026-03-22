import type { MotorDerived } from "@/types";
import { solveOperatingPointAtFraction } from "./operating-point-solver";

export interface OperatingPointResult {
  termination: "wye" | "delta";
  rpm: number;
  omegaMechanical_rad_s: number;
  electricalFrequency_Hz: number;
  phaseCurrentRms_A: number;
  lineCurrentRms_A: number;
  iqPeak_A: number;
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

export function computeLossesAt(
  derived: MotorDerived,
  speedFraction: number,
): OperatingPointResult {
  const activeTermination = derived.terminationAnalysis.active;
  const point = solveOperatingPointAtFraction(
    activeTermination.solverContext,
    speedFraction,
  );

  const lineCurrentFactor =
    activeTermination.termination === "delta" ? Math.sqrt(3) : 1;

  return {
    termination: activeTermination.termination,
    rpm: point.rpm,
    omegaMechanical_rad_s: point.omegaMechanical_rad_s,
    electricalFrequency_Hz: point.electricalFrequency_Hz,
    phaseCurrentRms_A: point.phaseCurrentRms_A,
    lineCurrentRms_A: point.phaseCurrentRms_A * lineCurrentFactor,
    iqPeak_A: point.iqPeak_A,
    torque_Nm: point.torque_Nm,
    powerOut_W: point.powerOut_W,
    copperLoss_W: point.copperLoss_W,
    ironLoss_W: point.ironLoss_W,
    ironLossTooth_W: point.ironLossTooth_W,
    ironLossYoke_W: point.ironLossYoke_W,
    mechLoss_W: point.mechLoss_W,
    totalLoss_W: point.totalLoss_W,
    efficiency_pct: point.efficiency_pct,
  };
}
