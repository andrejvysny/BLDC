import type { MotorInputs, InputConstraints } from "@/types";

/**
 * Compute dynamic slider min/max for all inputs.
 * Prevents physically impossible configurations.
 */
export function computeConstraints(inputs: MotorInputs): InputConstraints {
  const {
    motorOD,
    bellThickness,
    magnetThickness,
    airGap,
    windingThickness,
    topology,
  } = inputs;

  // Available radial space for stator (rough estimate)
  const gapForSlotless = topology === "slotless" ? windingThickness : 0;
  const availableForStator =
    motorOD / 2 - bellThickness - 1 - magnetThickness - airGap - gapForSlotless;

  // Magnet thickness: can't exceed available space minus min stator
  const magnetMax = Math.max(
    0.5,
    (motorOD - 2 * bellThickness - 2 * airGap - 10) / 2,
  );

  // Air gap max
  const airGapMax = Math.max(
    0.2,
    (motorOD / 2 - bellThickness - magnetThickness - 5) / 2,
  );

  // Winding thickness for slotless
  const windingMax = Math.max(0.5, availableForStator * 0.6);

  // Slot opening max (slotted only)
  const slotPitchEst =
    (Math.PI * (motorOD - 2 * (bellThickness + 2 + magnetThickness + airGap))) /
    inputs.slotCount;
  const slotOpeningMax = Math.max(0.5, slotPitchEst * 0.8);
  const statorCenterBoreODMax = Math.max(
    2,
    motorOD - 2 * (bellThickness + magnetThickness + airGap + gapForSlotless + 2),
  );

  // Geometry override maxes
  const slotDepthMax = Math.max(1, availableForStator * 0.7);
  const toothWidthMax = Math.max(0.5, slotPitchEst * 0.9);
  const yokeMax = Math.max(0.5, availableForStator * 0.5);

  return {
    motorOD: { min: 15, max: 100, step: 0.5 },
    targetKv: { min: 100, max: 10000, step: 10 },
    supplyVoltage: { min: 3.7, max: 55.5, step: 0.1 },
    magnetThickness: { min: 0.5, max: Math.max(0.5, magnetMax), step: 0.1 },
    magnetEmbrace: { min: 0.5, max: 0.95, step: 0.01 },
    airGap: { min: 0.2, max: Math.max(0.2, airGapMax), step: 0.05 },
    stackLength: { min: 2, max: 50, step: 0.5 },
    bellThickness: { min: 0.5, max: 3.0, step: 0.1 },
    fillFactor: { min: 0.2, max: 0.78, step: 0.01 },
    slotOpeningWidth: {
      min: 0.5,
      max: Math.max(0.5, slotOpeningMax),
      step: 0.1,
    },
    windingThickness: { min: 0.5, max: Math.max(0.5, windingMax), step: 0.1 },
    currentDensity: { min: 3, max: 30, step: 0.5 },
    ambientTemp: { min: -20, max: 50, step: 1 },
    operatingTemp: { min: 40, max: 150, step: 5 },
    wireDiameterOverride: { min: 0.05, max: 3.0, step: 0.01 },
    statorCenterBoreOD: {
      min: 2,
      max: Math.max(2, statorCenterBoreODMax),
      step: 0.1,
    },
    slotDepthOverride: {
      min: 0.5,
      max: Math.max(0.5, slotDepthMax),
      step: 0.1,
    },
    toothWidthOverride: {
      min: 0.5,
      max: Math.max(0.5, toothWidthMax),
      step: 0.1,
    },
    statorYokeOverride: { min: 0.5, max: Math.max(0.5, yokeMax), step: 0.1 },
    rotorYokeOverride: { min: 0.5, max: Math.max(0.5, yokeMax), step: 0.1 },
  };
}
