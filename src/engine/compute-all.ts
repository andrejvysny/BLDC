/**
 * Compute-All Orchestrator
 *
 * Runs the analytical BLDC/PMSM model end-to-end using one canonical
 * electrical basis and one exposed magnetic truth model.
 */
import type { MotorInputs, MotorDerived, MetricMetaEntry } from "@/types";
import { STEEL_GRADES } from "@/data";
import { resolveMagnetProperties } from "./steps/step01-magnet-temp";
import { computeGeometryChain } from "./steps/step02-geometry";
import { computeCarterCoefficient } from "./steps/step03-carter";
import { computeWindingFactor } from "./steps/step05-winding-factor";
import { computeTurns } from "./steps/step06-turns";
import { checkWireFit } from "./steps/step07-wire-check";
import { computeMotorConstants } from "./steps/step08-motor-constants";
import { computeRL } from "./steps/step09-rl";
import { computeReluctanceCircuit } from "./steps/step10-reluctance";
import { computeOperatingPoint } from "./steps/step11-operating-point";
import { computeLosses } from "./steps/step12-losses";
import { computeThermal } from "./steps/step14-thermal";
import { computeTimeConstants } from "./steps/step15-time-constants";
import { computeSkinDepth } from "./steps/step16-skin-depth";
import { computeDemagRisk } from "./steps/step17-demag";
import { computeCoggingTorque } from "./steps/step18-cogging";
import { generateWarnings } from "./steps/step19-warnings";
import { computeWindingLayout } from "./winding-layout";
import { buildTerminationAnalysis } from "./termination-analysis";
import { buildWindingConnectionModel } from "./winding-connection-model";
import { computeHalbachFactors } from "./halbach";

function buildMetricMeta(): Record<string, MetricMetaEntry> {
  return {
    Bg: {
      confidence: "validated",
      basis: "Reluctance circuit + recoil-line operating point",
    },
    Bg1: {
      confidence: "validated",
      basis: "Rectangular pole arc fundamental from Bg and embrace",
    },
    fluxPerPole: {
      confidence: "validated",
      basis: "Reluctance circuit pole flux",
    },
    fluxFundamentalPerPole: {
      confidence: "validated",
      basis: "Fundamental gap-flux per pole from Bg1",
    },
    lambdaM_WbTurn: {
      confidence: "validated",
      basis: "Per-phase PM flux linkage from turns, kw, and Phi_1",
    },
    kePhasePeak_VsPerRadMech: {
      confidence: "validated",
      basis: "Phase peak back-EMF per mechanical rad/s",
    },
    keLlRms_VsPerRadMech: {
      confidence: "validated",
      basis: "Active termination line-line RMS back-EMF per mechanical rad/s",
    },
    kvLlRpmPerV: {
      confidence: "validated",
      basis: "Mechanical RPM per line-line RMS volt for the active termination",
    },
    phaseResistance_Ohm: {
      confidence: "validated",
      basis: "Per-branch copper resistivity, turn length, and conductor area",
    },
    phaseInductance_H: {
      confidence: "validated",
      basis: "Per-branch analytical gap, slot, and end-turn inductance",
    },
    noLoadRPM: {
      confidence: "validated",
      basis:
        "Zero-current voltage limit using the active termination branch-voltage availability",
    },
    operatingPointRPM: {
      confidence: "validated",
      basis: "Continuous-current operating point for the active termination",
    },
    phaseCurrentRms_A: {
      confidence: "validated",
      basis: "Per-branch phase RMS current at the continuous operating point",
    },
    iqPeak_A: {
      confidence: "validated",
      basis: "dq-axis peak current at continuous operating point",
    },
    operatingPointTorque_Nm: {
      confidence: "validated",
      basis: "Shaft torque from PMSM solver minus heuristic mechanical drag",
    },
    operatingPointPowerOut_W: {
      confidence: "validated",
      basis: "Shaft output power at the continuous operating point",
    },
    copperLoss_W: {
      confidence: "validated",
      basis: "3-branch copper loss from branch RMS current",
    },
    ironLoss_W: {
      confidence: "heuristic",
      basis: "Steinmetz fit using tabulated steel coefficients",
      note: "Coefficients depend on material fit assumptions.",
    },
    mechLoss_W: {
      confidence: "heuristic",
      basis: "T_friction + B_visc * omega_m",
    },
    totalLoss_W: {
      confidence: "heuristic",
      basis: "Includes heuristic iron and mechanical loss models",
    },
    efficiency_pct: {
      confidence: "heuristic",
      basis: "Computed from shaft power and total modeled losses",
    },
    thermalResistance_KPerW: {
      confidence: "heuristic",
      basis: "Two-node lumped thermal model",
    },
    tempRise_C: {
      confidence: "heuristic",
      basis: "Steady-state lumped thermal estimate",
    },
    estimatedWindingTemp_C: {
      confidence: "heuristic",
      basis: "Ambient plus lumped thermal rise",
    },
    tauElectrical_s: {
      confidence: "heuristic",
      basis: "Derived from analytical L/R",
    },
    tauMechanical_s: {
      confidence: "heuristic",
      basis: "Rotor inertia and electrical constants approximation",
    },
    skinDepth_mm: {
      confidence: "heuristic",
      basis: "Single-conductor skin-depth approximation",
    },
    acResistanceFactor: {
      confidence: "heuristic",
      basis: "Simplified Dowell-style correction",
    },
    coggingTorque_Nm: {
      confidence: "heuristic",
      basis:
        "Gap co-energy modulated by (slot opening / slot pitch)^2 over the LCM cogging period",
      note: "Single lumped calibration constant; expect ±50% vs FEA.",
    },
    demagMargin_pct: {
      confidence: "heuristic",
      basis:
        "Recoil-line operating point + 3-phase fundamental d-axis armature reaction",
    },
    fillFactorRequired: {
      confidence: "heuristic",
      basis: "Slot area occupancy without detailed insulation/build packing",
    },
    K_halbach: {
      confidence: "heuristic",
      basis:
        "Analytical Halbach enhancement with back-iron attenuation: K_eff = (1+1/p)*sinc(π/s)",
    },
  };
}

export function computeAll(inputs: MotorInputs): MotorDerived {
  // Force embrace to 1.0 for Halbach arrays
  const effectiveInputs =
    inputs.magnetArrangement === "halbach"
      ? { ...inputs, magnetEmbrace: 1.0 }
      : inputs;

  const { Br_temp, Hci_temp } = resolveMagnetProperties(effectiveInputs);
  const geo = computeGeometryChain(effectiveInputs, Br_temp);

  const halbach = computeHalbachFactors(
    effectiveInputs.magnetArrangement,
    effectiveInputs.halbachSegmentsPerPole,
    geo.polePairs,
    effectiveInputs.rotorBackIronMode,
    geo.rotorBackIronThickness,
  );

  const { carterCoefficient, effectiveAirGap } = computeCarterCoefficient(
    effectiveInputs,
    {
      slotPitch: geo.slotPitch,
      airGap: effectiveInputs.airGap,
      slotOpeningWidth: effectiveInputs.slotOpeningWidth,
      magnetThickness: effectiveInputs.magnetThickness,
    },
  );

  const { windingFactor, LCM_cogging, windingFactorWarning } =
    computeWindingFactor(effectiveInputs);

  const reluctance = computeReluctanceCircuit(effectiveInputs, {
    magnetThickness: effectiveInputs.magnetThickness,
    effectiveAirGap,
    stackLength: effectiveInputs.stackLength,
    gapMeanDiameter: geo.gapMeanDiameter,
    magnetEmbrace: effectiveInputs.magnetEmbrace,
    poleCount: effectiveInputs.poleCount,
    polePairs: geo.polePairs,
    Br_temp,
    toothWidth: geo.toothWidth,
    slotPitch: geo.slotPitch,
    slotDepth: geo.slotDepth,
    statorYokeThickness: geo.statorYokeThickness,
    rotorBackIronThickness: geo.rotorBackIronThickness,
    statorOuterDiameter: geo.statorOuterDiameter,
    rotorYokeMeanDiameter: geo.rotorYokeMeanDiameter,
    K_halbach: halbach.K_halbach,
  });

  const fluxPerPole = reluctance.Phi_pole;
  // Bg = Phi/A_gap is the AVERAGE flux density over a full pole pitch (the
  // same convention B_tooth/B_yoke sizing uses). The physical flat-top
  // amplitude under the magnet arc is Bg/embrace, and the Fourier fundamental
  // of that rectangular wave is (4/pi)*(Bg/e)*sin(e*pi/2).
  const Bg = reluctance.A_gap > 0 ? reluctance.Phi_pole / reluctance.A_gap : 0;
  const embrace = Math.max(effectiveInputs.magnetEmbrace, 0.05);
  const Bg1 =
    (4 / Math.PI) * (Bg / embrace) * Math.sin((embrace * Math.PI) / 2);

  // Peak fundamental gap flux per pole: Phi_1 = (2/pi) * Bg1 * tau_p * Lstk.
  // This is the flux the sinusoidal Ke/Kv algebra links (lambda_m = N*kw*Phi_1);
  // fluxPerPole (average) stays the basis for iron sizing and reluctance display.
  const polePitch_m =
    effectiveInputs.poleCount > 0
      ? (Math.PI * (geo.gapMeanDiameter / 1000)) / effectiveInputs.poleCount
      : 0;
  const fluxFundamentalPerPole =
    (2 / Math.PI) * Bg1 * polePitch_m * (effectiveInputs.stackLength / 1000);

  const turns = computeTurns(
    effectiveInputs,
    geo.polePairs,
    fluxFundamentalPerPole,
    windingFactor,
  );

  const wire = checkWireFit(effectiveInputs, turns.turnsPerTooth, geo.slotArea);

  const constants = computeMotorConstants(
    geo.polePairs,
    turns.lambdaM_WbTurn,
    turns.kePhasePeak_VsPerRadMech,
    turns.keLlRms_VsPerRadMech,
    turns.kvLlRpmPerV,
    effectiveInputs.supplyVoltage,
  );

  const rl = computeRL(
    effectiveInputs,
    geo.polePairs,
    turns.coilsPerPhase,
    turns.turnsPerPhase,
    turns.turnsPerTooth,
    windingFactor,
    wire.effectiveWireArea,
    effectiveAirGap,
    geo.gapMeanDiameter,
    geo.toothWidth,
    geo.slotWidth,
    geo.slotDepth,
    constants.torqueConstantPhaseRms_NmPerA,
    geo.slotIsthmusHeight,
    geo.slotWedgeHeight,
    geo.slotWidthAtShoe,
    geo.slotWidthAtBottom,
  );

  const opPoint = computeOperatingPoint({
    Phi_pole: reluctance.Phi_pole,
    A_magnet: reluctance.A_magnet,
    Br_temp,
  });

  const steel = STEEL_GRADES[effectiveInputs.steelGrade];
  const losses = computeLosses(effectiveInputs, {
    supplyVoltage_V: effectiveInputs.supplyVoltage,
    voltagePhasePeakAvailable_V: constants.voltagePhasePeakAvailable_V,
    lambdaM_WbTurn: constants.lambdaM_WbTurn,
    torqueConstantIqPeak_NmPerA: constants.torqueConstantIqPeak_NmPerA,
    phaseResistance_Ohm: rl.phaseResistance_Ohm,
    phaseInductance_H: rl.phaseInductance_H,
    phaseCurrentCapacityRms_A: wire.phaseCurrentCapacityRms_A,
    polePairs: geo.polePairs,
    Bg,
    slotPitch: geo.slotPitch,
    toothWidth: geo.toothWidth,
    statorYokeThickness: geo.statorYokeThickness,
    magnetEmbrace: effectiveInputs.magnetEmbrace,
    gapMeanDiameter: geo.gapMeanDiameter,
    stackLength: effectiveInputs.stackLength,
    stackingFactor: geo.stackingFactor,
    slotCount: effectiveInputs.slotCount,
    slotDepth: geo.slotDepth,
    statorOuterDiameter: geo.statorOuterDiameter,
    steelLossKh: steel.lossFactor_kh,
    steelLossKe: steel.lossFactor_ke,
    halbachIronLossToothFactor: halbach.ironLossToothFactor,
    halbachIronLossYokeFactor: halbach.ironLossYokeFactor,
  });

  const timeConst = computeTimeConstants({
    phaseInductance_H: rl.phaseInductance_H,
    phaseResistance_Ohm: rl.phaseResistance_Ohm,
    torqueConstantPhaseRms_NmPerA: constants.torqueConstantPhaseRms_NmPerA,
    motorOD: effectiveInputs.motorOD,
    magnetOuterDiameter: geo.magnetOuterDiameter,
    magnetInnerDiameter: geo.magnetInnerDiameter,
    magnetEmbrace: effectiveInputs.magnetEmbrace,
    stackLength: effectiveInputs.stackLength,
    bellThickness: effectiveInputs.bellThickness,
    rotorBackIronOD: geo.rotorBackIronOD,
    rotorConfig: effectiveInputs.rotorConfig,
    shaftDiameter: geo.shaftDiameter,
  });

  const { demagMargin } = computeDemagRisk({
    windingFactor,
    turnsPerPhase: turns.turnsPerPhase,
    polePairs: geo.polePairs,
    maxIqPeak_A: losses.maxIqPeak_A,
    effectiveAirGap,
    magnetThickness: effectiveInputs.magnetThickness,
    H_operating: opPoint.H_operating,
    Hci_temp,
    halbachDemagPenalty: halbach.demagPenalty,
  });

  const { coggingTorque } = computeCoggingTorque(effectiveInputs, {
    Bg,
    slotOpeningWidth: effectiveInputs.slotOpeningWidth,
    slotPitch: geo.slotPitch,
    gapMeanDiameter: geo.gapMeanDiameter,
    effectiveAirGap,
    stackLength: effectiveInputs.stackLength,
    slotCount: effectiveInputs.slotCount,
    poleCount: effectiveInputs.poleCount,
    halbachCoggingFactor: halbach.coggingFactor,
  });

  const windingLayout = computeWindingLayout(
    effectiveInputs.slotCount,
    effectiveInputs.poleCount,
    effectiveInputs.windingLayers,
  );

  const windingConnectionModels = {
    wye: buildWindingConnectionModel(effectiveInputs, windingLayout, "wye"),
    delta: buildWindingConnectionModel(effectiveInputs, windingLayout, "delta"),
  };

  const terminationAnalysis = buildTerminationAnalysis({
    activeTermination: effectiveInputs.windingTermination,
    supplyVoltage_V: effectiveInputs.supplyVoltage,
    branchResistance_Ohm: rl.phaseResistance_Ohm,
    branchInductance_H: rl.phaseInductance_H,
    keBranchPeak_VsPerRadMech: constants.kePhasePeak_VsPerRadMech,
    ktBranchRms_NmPerA: constants.torqueConstantPhaseRms_NmPerA,
    baseSolverContext: losses.solverContext,
  });
  const activeTermination = terminationAnalysis.active;

  const thermal = computeThermal(effectiveInputs, {
    statorOuterDiameter: geo.statorBoreDiameter,
    stackLength: effectiveInputs.stackLength,
    motorOD: effectiveInputs.motorOD,
    totalLoss_W: activeTermination.totalLoss_W,
    windingThickness: effectiveInputs.windingThickness,
  });

  const skin = computeSkinDepth({
    operatingFrequency_Hz: activeTermination.operatingPointElectricalHz,
    operatingTemp: effectiveInputs.operatingTemp,
    wireDiameter: wire.wireDiameter,
  });

  const activeKvLlRpmPerV = activeTermination.kvLlRpmPerV;
  const warnings = generateWarnings({
    B_tooth_T: losses.B_tooth_T,
    B_yoke_T: losses.B_yoke_T,
    fillFactorRequired: wire.fillFactorRequired,
    demagMargin_pct: demagMargin,
    operatingTemp: effectiveInputs.operatingTemp,
    estimatedWindingTemp_C: thermal.estimatedWindingTemp,
    magnetGrade: effectiveInputs.magnetGrade,
    kvLlRpmPerV: activeKvLlRpmPerV,
    targetKv: effectiveInputs.targetKv,
    skinDepth_mm: skin.skinDepth,
    wireDiameter: wire.wireDiameter,
    turnsPerTooth: turns.turnsPerTooth,
    gapMeanDiameter: geo.gapMeanDiameter,
    magnetArrangement: effectiveInputs.magnetArrangement,
    halbachSegmentsPerPole: effectiveInputs.halbachSegmentsPerPole,
    rotorBackIronMode: effectiveInputs.rotorBackIronMode,
    K_halbach: halbach.K_halbach,
  });

  if (turns.turnsWarning) {
    warnings.push({ level: "warning", message: turns.turnsWarning });
  }

  if (windingFactorWarning) {
    warnings.push({ level: "info", message: windingFactorWarning });
  }

  return {
    rotorConfig: effectiveInputs.rotorConfig,
    statorOuterDiameter: geo.statorOuterDiameter,
    statorBoreDiameter: geo.statorBoreDiameter,
    shaftDiameter: geo.shaftDiameter,
    rotorYokeMeanDiameter: geo.rotorYokeMeanDiameter,
    rotorODActual: geo.rotorODActual,
    statorCenterBoreOD: geo.statorCenterBoreOD,
    statorCenterBoreODAuto: geo.statorCenterBoreODAuto,
    gapMeanDiameter: geo.gapMeanDiameter,
    effectiveAirGap,
    toothWidth: geo.toothWidth,
    toothWidthAuto: geo.toothWidthAuto,
    slotWidth: geo.slotWidth,
    slotDepth: geo.slotDepth,
    slotDepthAuto: geo.slotDepthAuto,
    slotPitch: geo.slotPitch,
    slotArea: geo.slotArea,
    statorYokeThickness: geo.statorYokeThickness,
    statorYokeAuto: geo.statorYokeAuto,
    rotorBackIronThickness: geo.rotorBackIronThickness,
    rotorBackIronAuto: geo.rotorBackIronAuto,
    rotorBackIronOD: geo.rotorBackIronOD,
    magnetOuterDiameter: geo.magnetOuterDiameter,
    magnetInnerDiameter: geo.magnetInnerDiameter,
    stackingFactor: geo.stackingFactor,
    slotIsthmusHeight: geo.slotIsthmusHeight,
    slotIsthmusHeightAuto: geo.slotIsthmusHeightAuto,
    slotWedgeHeight: geo.slotWedgeHeight,
    slotWedgeHeightAuto: geo.slotWedgeHeightAuto,
    slotOpeningWidth: geo.slotOpeningWidth,
    slotBottomFilletRadius: geo.slotBottomFilletRadius,
    slotWidthAtShoe: geo.slotWidthAtShoe,
    slotWidthAtBottom: geo.slotWidthAtBottom,
    Br_temp,
    Hci_temp,
    carterCoefficient,
    Bg,
    Bg1,
    fluxPerPole,
    fluxFundamentalPerPole,
    windingFactor,
    LCM_cogging,
    polePairs: geo.polePairs,
    K_halbach: halbach.K_halbach,
    K_halbach_ideal: halbach.K_halbach_ideal,
    halbachCoggingFactor: halbach.coggingFactor,
    B_tooth_T: losses.B_tooth_T,
    B_yoke_T: losses.B_yoke_T,
    turnsPerPhase: turns.turnsPerPhase,
    turnsPerTooth: turns.turnsPerTooth,
    coilsPerPhase: turns.coilsPerPhase,
    wireDiameter: wire.wireDiameter,
    wireArea: wire.wireArea,
    phaseCurrentCapacityRms_A: wire.phaseCurrentCapacityRms_A,
    fillFactorRequired: wire.fillFactorRequired,
    slotFillOK: wire.slotFillOK,
    meanTurnLength: rl.meanTurnLength,
    totalWireLength: rl.totalWireLength,
    windingLayout,
    lambdaM_WbTurn: constants.lambdaM_WbTurn,
    kePhasePeak_VsPerRadMech: constants.kePhasePeak_VsPerRadMech,
    keLlRms_VsPerRadMech: activeTermination.keLlRms_VsPerRadMech,
    kvLlRpmPerV: activeKvLlRpmPerV,
    torqueConstantIqPeak_NmPerA: constants.torqueConstantIqPeak_NmPerA,
    torqueConstantPhaseRms_NmPerA: constants.torqueConstantPhaseRms_NmPerA,
    Km: rl.Km,
    phaseResistance_Ohm: rl.phaseResistance_Ohm,
    phaseInductance_H: rl.phaseInductance_H,
    inductanceGap_H: rl.inductanceGap_H,
    inductanceSlot_H: rl.inductanceSlot_H,
    inductanceEnd_H: rl.inductanceEnd_H,
    voltagePhasePeakAvailable_V: activeTermination.branchVoltagePeakAvailable_V,
    R_magnet: reluctance.R_magnet,
    R_airgap: reluctance.R_airgap,
    R_tooth: reluctance.R_tooth,
    R_yoke_stator: reluctance.R_yoke_stator,
    R_yoke_rotor: reluctance.R_yoke_rotor,
    R_total: reluctance.R_total,
    F_magnet: reluctance.F_magnet,
    Phi_pole: reluctance.Phi_pole,
    B_operating: opPoint.B_operating,
    H_operating: opPoint.H_operating,
    loadLineSlope: opPoint.loadLineSlope,
    noLoadRPM: activeTermination.noLoadRPM,
    operatingPointRPM: activeTermination.operatingPointRPM,
    operatingPointElectricalHz: activeTermination.operatingPointElectricalHz,
    phaseCurrentRms_A: activeTermination.phaseCurrentRms_A,
    iqPeak_A: activeTermination.iqPeak_A,
    operatingPointTorque_Nm: activeTermination.operatingPointTorque_Nm,
    operatingPointPowerOut_W: activeTermination.operatingPointPowerOut_W,
    maxPhaseCurrentRms_A: activeTermination.maxBranchCurrentRms_A,
    maxIqPeak_A: losses.maxIqPeak_A,
    maxTorque_Nm: activeTermination.maxTorque_Nm,
    peakPower_W: activeTermination.peakPower_W,
    copperLoss_W: activeTermination.copperLoss_W,
    ironLoss_W: activeTermination.ironLoss_W,
    ironLossTooth_W: activeTermination.ironLossTooth_W,
    ironLossYoke_W: activeTermination.ironLossYoke_W,
    mechLoss_W: activeTermination.mechLoss_W,
    totalLoss_W: activeTermination.totalLoss_W,
    efficiency_pct: activeTermination.efficiency_pct,
    massTeeth_kg: losses.massTeeth_kg,
    massYoke_kg: losses.massYoke_kg,
    thermalResistance_KPerW: thermal.R_thermal,
    tempRise_C: thermal.tempRise,
    estimatedWindingTemp_C: thermal.estimatedWindingTemp,
    maxContinuousLoss_W: thermal.maxContinuousPower,
    tauElectrical_s: timeConst.tau_electrical,
    tauMechanical_s: timeConst.tau_mechanical,
    rotorInertia_kgm2: timeConst.J_rotor,
    skinDepth_mm: skin.skinDepth,
    acResistanceFactor: skin.k_ac,
    coggingTorque_Nm: coggingTorque,
    demagMargin_pct: demagMargin,
    solverContext: activeTermination.solverContext,
    performanceCurve: activeTermination.performanceCurve,
    windingConnectionModels,
    windingConnectionModel:
      windingConnectionModels[effectiveInputs.windingTermination],
    terminationAnalysis,
    metricMeta: buildMetricMeta(),
    warnings,
  };
}
