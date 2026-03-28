/**
 * Step 02 - Geometry Chain
 *
 * Outside-in dimensional chain for an outrunner BLDC motor.
 * Computes all stator/rotor dimensions from motor OD inward,
 * auto-sizing yokes and teeth to keep flux density within limits.
 */
import type { MotorInputs } from "@/types";
import {
  MU_R_NDFEB,
  B_ROTOR_YOKE_MAX,
  B_TOOTH_MAX,
  B_YOKE_MAX,
  STEEL_GRADES,
} from "@/data";

export interface GeometryResult {
  polePairs: number;
  rotorBackIronOD: number;
  rotorBackIronThickness: number;
  rotorBackIronAuto: number;
  magnetOuterDiameter: number;
  magnetInnerDiameter: number;
  gapMeanDiameter: number;
  statorOuterDiameter: number;
  statorCenterBoreOD: number;
  statorCenterBoreODAuto: number;
  slotPitch: number;
  toothWidth: number;
  toothWidthAuto: number;
  slotWidth: number;
  slotDepth: number;
  slotDepthAuto: number;
  slotArea: number;
  statorYokeThickness: number;
  statorYokeAuto: number;
  stackingFactor: number;
}

export function computeGeometryChain(
  inputs: MotorInputs,
  Br_temp: number,
): GeometryResult {
  const polePairs = inputs.poleCount / 2;
  const rotorOD_inner = inputs.motorOD - 2 * inputs.bellThickness;
  const statorCenterBoreODAutoBase = Math.max(rotorOD_inner * 0.3, 4);

  // Effective magnetic gap for Bg estimate (slotless adds winding thickness)
  const magGapEst =
    inputs.airGap +
    (inputs.topology === "slotless" ? inputs.windingThickness : 0);

  const Bg_est =
    (Br_temp * inputs.magnetThickness) /
    (inputs.magnetThickness + MU_R_NDFEB * magGapEst);

  // Rotor back-iron auto-sizing
  const rotorBackIronAuto =
    polePairs > 0 && B_ROTOR_YOKE_MAX > 0
      ? (Bg_est *
          inputs.magnetEmbrace *
          Math.PI *
          Math.max(
            rotorOD_inner - 2 * inputs.magnetThickness - 2 * magGapEst,
            0,
          )) /
        (4 * polePairs * B_ROTOR_YOKE_MAX)
      : 2;
  let rotorBackIronThickness: number;
  if (inputs.rotorYokeOverride !== null) {
    rotorBackIronThickness = inputs.rotorYokeOverride;
  } else if (inputs.magnetArrangement === "halbach") {
    if (inputs.rotorBackIronMode === "none") {
      rotorBackIronThickness = 0.3;
    } else if (inputs.rotorBackIronMode === "reduced") {
      rotorBackIronThickness = Math.max(rotorBackIronAuto * 0.5, 0.5);
    } else {
      rotorBackIronThickness = Math.max(rotorBackIronAuto, 0.5);
    }
  } else {
    rotorBackIronThickness = Math.max(rotorBackIronAuto, 0.5);
  }

  const rotorBackIronOD = rotorOD_inner;
  const magnetOuterDiameter = Math.max(
    rotorOD_inner - 2 * rotorBackIronThickness,
    0,
  );
  const magnetInnerDiameter = Math.max(
    magnetOuterDiameter - 2 * inputs.magnetThickness,
    0,
  );

  // Stacking factor from steel grade
  const stackingFactor = STEEL_GRADES[inputs.steelGrade].stackingFactor;

  if (inputs.topology === "slotted") {
    const statorOuterDiameter = Math.max(
      magnetInnerDiameter - 2 * inputs.airGap,
      0,
    );
    const gapMeanDiameter = (magnetInnerDiameter + statorOuterDiameter) / 2;

    const slotPitch =
      inputs.slotCount > 0
        ? (Math.PI * statorOuterDiameter) / inputs.slotCount
        : 0;

    const toothWidthAuto =
      slotPitch > 0 && B_TOOTH_MAX > 0 && stackingFactor > 0
        ? (Bg_est * slotPitch) / (B_TOOTH_MAX * stackingFactor)
        : 0;
    const toothWidth = inputs.toothWidthOverride ?? toothWidthAuto;

    const slotWidth = Math.max(slotPitch - toothWidth, 0);

    const statorYokeAuto =
      polePairs > 0 && B_YOKE_MAX > 0 && stackingFactor > 0
        ? (Bg_est * inputs.magnetEmbrace * Math.PI * gapMeanDiameter) /
          (4 * polePairs * B_YOKE_MAX * stackingFactor)
        : 2;
    const statorYokeThickness = inputs.statorYokeOverride ?? statorYokeAuto;

    const statorCenterBoreODAuto = Math.min(
      Math.max(statorCenterBoreODAutoBase, 4),
      Math.max(statorOuterDiameter - 2.5, 4),
    );
    const statorCenterBoreOD =
      inputs.statorCenterBoreOD ?? statorCenterBoreODAuto;

    let slotDepthAuto =
      (statorOuterDiameter - statorCenterBoreOD) / 2 - statorYokeThickness;
    slotDepthAuto = Math.max(slotDepthAuto, 1);
    const slotDepth = inputs.slotDepthOverride ?? slotDepthAuto;

    const slotArea = Math.max(slotDepth * slotWidth, 0);

    return {
      polePairs,
      rotorBackIronOD,
      rotorBackIronThickness,
      rotorBackIronAuto,
      magnetOuterDiameter,
      magnetInnerDiameter,
      gapMeanDiameter,
      statorOuterDiameter,
      statorCenterBoreOD,
      statorCenterBoreODAuto,
      slotPitch,
      toothWidth,
      toothWidthAuto,
      slotWidth,
      slotDepth,
      slotDepthAuto,
      slotArea,
      statorYokeThickness,
      statorYokeAuto,
      stackingFactor,
    };
  }

  // Slotless topology
  const statorOuterDiameter = Math.max(
    magnetInnerDiameter - 2 * (inputs.airGap + inputs.windingThickness),
    0,
  );
  const gapMeanDiameter = (magnetInnerDiameter + statorOuterDiameter) / 2;

  const statorYokeAuto =
    polePairs > 0 && B_YOKE_MAX > 0 && stackingFactor > 0
      ? (Bg_est * inputs.magnetEmbrace * Math.PI * gapMeanDiameter) /
        (4 * polePairs * B_YOKE_MAX * stackingFactor)
      : 2;
  const statorYokeThickness = inputs.statorYokeOverride ?? statorYokeAuto;
  const statorCenterBoreODAuto = Math.max(
    statorOuterDiameter - 2 * statorYokeThickness,
    0,
  );
  const statorCenterBoreOD =
    inputs.statorCenterBoreOD ?? statorCenterBoreODAuto;

  return {
    polePairs,
    rotorBackIronOD,
    rotorBackIronThickness,
    rotorBackIronAuto,
    magnetOuterDiameter,
    magnetInnerDiameter,
    gapMeanDiameter,
    statorOuterDiameter,
    statorCenterBoreOD,
    statorCenterBoreODAuto,
    slotPitch: 0,
    toothWidth: 0,
    toothWidthAuto: 0,
    slotWidth: 0,
    slotDepth: 0,
    slotDepthAuto: 0,
    slotArea: 0,
    statorYokeThickness,
    statorYokeAuto,
    stackingFactor,
  };
}
