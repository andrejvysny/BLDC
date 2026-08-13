import type {
  WindingConnectionModel,
  WindingSlot,
  WindingTermination,
} from "./data-types";

export interface PerformanceCurvePoint {
  rpm: number;
  omegaMechanical_rad_s: number;
  omegaElectrical_rad_s: number;
  electricalFrequency_Hz: number;
  phaseCurrentRms_A: number;
  iqPeak_A: number;
  torque_Nm: number;
  powerOut_W: number;
  efficiency_pct: number;
  copperLoss_W: number;
  ironLoss_W: number;
  ironLossTooth_W: number;
  ironLossYoke_W: number;
  mechLoss_W: number;
  totalLoss_W: number;
}

export interface WarningEntry {
  level: "error" | "warning" | "info";
  message: string;
}

export interface MetricMetaEntry {
  confidence: "validated" | "heuristic";
  basis?: string;
  note?: string;
}

export interface TerminationModeAnalysis {
  termination: WindingTermination;
  displayLabel: "Y" | "Δ";
  keBranchPeak_VsPerRadMech: number;
  keBranchRms_VsPerRadMech: number;
  keLlRms_VsPerRadMech: number;
  kvLlRpmPerV: number;
  ktBranchRms_NmPerA: number;
  ktLineRms_NmPerA: number;
  branchResistance_Ohm: number;
  terminalResistanceLl_Ohm: number;
  branchInductance_H: number;
  branchVoltagePeakAvailable_V: number;
  maxBranchCurrentRms_A: number;
  maxLineCurrentRms_A: number;
  lineCurrentRms_A: number;
  noLoadRPM: number;
  operatingPointRPM: number;
  operatingPointElectricalHz: number;
  phaseCurrentRms_A: number;
  iqPeak_A: number;
  operatingPointTorque_Nm: number;
  operatingPointPowerOut_W: number;
  maxTorque_Nm: number;
  peakPower_W: number;
  copperLoss_W: number;
  ironLoss_W: number;
  ironLossTooth_W: number;
  ironLossYoke_W: number;
  mechLoss_W: number;
  totalLoss_W: number;
  efficiency_pct: number;
  solverContext: OperatingPointSolverContext;
  performanceCurve: PerformanceCurvePoint[];
}

export interface TerminationAnalysis {
  active: TerminationModeAnalysis;
  wye: TerminationModeAnalysis;
  delta: TerminationModeAnalysis;
}

export interface OperatingPointSolverContext {
  polePairs: number;
  supplyVoltage_V: number;
  voltagePhasePeakAvailable_V: number;
  lambdaM_WbTurn: number;
  phaseResistance_Ohm: number;
  phaseInductance_H: number;
  torqueConstantIqPeak_NmPerA: number;
  maxPhaseCurrentRms_A: number;
  maxIqPeak_A: number;
  B_tooth_T: number;
  B_yoke_T: number;
  massTeeth_kg: number;
  massYoke_kg: number;
  steelLossKh: number;
  steelLossKe: number;
  gapMeanDiameter_mm: number;
  stackLength_mm: number;
  halbachIronLossToothFactor: number;
  halbachIronLossYokeFactor: number;
}

export interface MotorDerived {
  // Geometry (mm)
  /** Rotor configuration this result was computed for. */
  rotorConfig: "outrunner" | "inrunner";
  statorOuterDiameter: number;
  /** Gap-side stator diameter (tooth tips / winding surface). */
  statorBoreDiameter: number;
  /** Inrunner: shaft diameter. 0 for outrunners. */
  shaftDiameter: number;
  /** Mean diameter of the rotor back-iron ring (config-aware). */
  rotorYokeMeanDiameter: number;
  /** Outermost rotating diameter: outrunner = motorOD, inrunner = magnet OD. */
  rotorODActual: number;
  statorCenterBoreOD: number;
  statorCenterBoreODAuto: number;
  gapMeanDiameter: number;
  effectiveAirGap: number;
  toothWidth: number;
  toothWidthAuto: number;
  slotWidth: number;
  slotDepth: number;
  slotDepthAuto: number;
  slotPitch: number;
  slotArea: number;
  statorYokeThickness: number;
  statorYokeAuto: number;
  rotorBackIronThickness: number;
  rotorBackIronAuto: number;
  rotorBackIronOD: number;
  magnetOuterDiameter: number;
  magnetInnerDiameter: number;
  stackingFactor: number;

  // Slot profile (mm)
  slotIsthmusHeight: number;
  slotIsthmusHeightAuto: number;
  slotWedgeHeight: number;
  slotWedgeHeightAuto: number;
  slotOpeningWidth: number;
  slotBottomFilletRadius: number;
  slotWidthAtShoe: number;
  slotWidthAtBottom: number;

  // Magnetics
  Br_temp: number;
  Hci_temp: number;
  carterCoefficient: number;
  Bg: number;
  Bg1: number;
  fluxPerPole: number;
  fluxFundamentalPerPole: number;
  windingFactor: number;
  LCM_cogging: number;
  polePairs: number;
  K_halbach: number;
  K_halbach_ideal: number;
  halbachCoggingFactor: number;
  B_tooth_T: number;
  B_yoke_T: number;

  // Winding
  turnsPerPhase: number;
  turnsPerTooth: number;
  coilsPerPhase: number;
  wireDiameter: number;
  wireArea: number;
  phaseCurrentCapacityRms_A: number;
  fillFactorRequired: number;
  slotFillOK: boolean;
  meanTurnLength: number;
  totalWireLength: number;
  windingLayout: WindingSlot[];

  // Electrical constants
  lambdaM_WbTurn: number;
  kePhasePeak_VsPerRadMech: number;
  keLlRms_VsPerRadMech: number;
  kvLlRpmPerV: number;
  torqueConstantIqPeak_NmPerA: number;
  torqueConstantPhaseRms_NmPerA: number;
  Km: number;
  phaseResistance_Ohm: number;
  phaseInductance_H: number;
  inductanceGap_H: number;
  inductanceSlot_H: number;
  inductanceEnd_H: number;
  voltagePhasePeakAvailable_V: number;

  // Reluctances (A·turn/Wb)
  R_magnet: number;
  R_airgap: number;
  R_tooth: number;
  R_yoke_stator: number;
  R_yoke_rotor: number;
  R_total: number;
  F_magnet: number;
  Phi_pole: number;

  // Operating point on B-H curve
  B_operating: number;
  H_operating: number;
  loadLineSlope: number;

  // Performance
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

  // Losses (W)
  copperLoss_W: number;
  ironLoss_W: number;
  ironLossTooth_W: number;
  ironLossYoke_W: number;
  mechLoss_W: number;
  totalLoss_W: number;
  efficiency_pct: number;
  massTeeth_kg: number;
  massYoke_kg: number;

  // Thermal
  thermalResistance_KPerW: number;
  tempRise_C: number;
  estimatedWindingTemp_C: number;
  maxContinuousLoss_W: number;

  // Time constants
  tauElectrical_s: number;
  tauMechanical_s: number;
  rotorInertia_kgm2: number;

  // Other
  skinDepth_mm: number;
  acResistanceFactor: number;
  coggingTorque_Nm: number;
  demagMargin_pct: number;

  // Shared solver state
  solverContext: OperatingPointSolverContext;

  // Curve data
  performanceCurve: PerformanceCurvePoint[];

  // Wiring & termination
  windingConnectionModels: {
    wye: WindingConnectionModel;
    delta: WindingConnectionModel;
  };
  windingConnectionModel: WindingConnectionModel;
  terminationAnalysis: TerminationAnalysis;

  // Metadata & warnings
  metricMeta: Record<string, MetricMetaEntry>;
  warnings: WarningEntry[];
}
