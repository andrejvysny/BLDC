import type { MotorInputs, InputConstraints } from "@/types";

/**
 * Compute dynamic slider min/max for all inputs.
 * Prevents physically impossible configurations.
 */
import { inrunnerSplitRatioAuto } from "./steps/step02-geometry";

export function computeConstraints(inputs: MotorInputs): InputConstraints {
  if (inputs.rotorConfig === "inrunner") {
    return computeInrunnerConstraints(inputs);
  }
  return computeOutrunnerConstraints(inputs);
}

function computeInrunnerConstraints(inputs: MotorInputs): InputConstraints {
  const { motorOD, bellThickness, magnetThickness, airGap, topology } = inputs;

  const statorODEst = Math.max(motorOD - 2 * bellThickness, 4);
  const splitEst = inrunnerSplitRatioAuto(inputs.poleCount);
  const rotorODEst = Math.max(
    inputs.rotorODOverride ?? splitEst * statorODEst,
    4,
  );
  const boreEst =
    rotorODEst +
    2 * airGap +
    (topology === "slotless" ? 2 * inputs.windingThickness : 0);
  const annulusEst = Math.max((statorODEst - boreEst) / 2, 1);

  // Magnets live inside the rotor: leave >=3mm for yoke + shaft core
  const magnetMax = Math.max(0.5, rotorODEst / 2 - 3);
  const airGapMax = Math.max(0.2, Math.min(rotorODEst * 0.1, 2));
  const windingMax = Math.max(0.5, annulusEst * 0.5);

  const slotPitchEst =
    inputs.slotCount > 0 ? (Math.PI * boreEst) / inputs.slotCount : 1;
  const slotOpeningMax = Math.max(0.5, slotPitchEst * 0.8);
  // Engine caps tooth width at 75% of bore pitch (teeth crowd at the bore)
  const toothWidthMax = Math.max(0.5, slotPitchEst * 0.75);

  // Slots + yoke partition the stator annulus; keep >=1mm yoke
  const slotDepthMax = Math.max(0.5, annulusEst - 1);
  const yokeMax = Math.max(0.5, annulusEst - 0.5);
  const rotorYokeMax = Math.max(
    0.5,
    rotorODEst / 2 - magnetThickness - 1,
  );

  const rotorODMin = Math.max(4, 2 * magnetThickness + 3);
  const rotorODMax = Math.max(
    rotorODMin,
    statorODEst - 2 * airGap - 4,
  );

  return {
    motorOD: { min: 15, max: 100, step: 0.5 },
    targetKv: { min: 100, max: 10000, step: 10 },
    supplyVoltage: { min: 3.7, max: 55.5, step: 0.1 },
    magnetThickness: { min: 0.5, max: magnetMax, step: 0.1 },
    magnetEmbrace: { min: 0.5, max: 0.95, step: 0.01 },
    airGap: { min: 0.2, max: airGapMax, step: 0.05 },
    stackLength: { min: 2, max: 50, step: 0.5 },
    bellThickness: { min: 0.5, max: 3.0, step: 0.1 },
    slotOpeningWidth: { min: 0.5, max: slotOpeningMax, step: 0.1 },
    windingThickness: { min: 0.5, max: windingMax, step: 0.1 },
    currentDensity: { min: 3, max: 30, step: 0.5 },
    ambientTemp: { min: -20, max: 50, step: 1 },
    operatingTemp: { min: 40, max: 150, step: 5 },
    wireDiameterOverride: { min: 0.05, max: 3.0, step: 0.01 },
    statorCenterBoreOD: { min: 2, max: Math.max(2, rotorODEst), step: 0.1 },
    slotDepthOverride: { min: 0.5, max: slotDepthMax, step: 0.1 },
    toothWidthOverride: { min: 0.5, max: toothWidthMax, step: 0.1 },
    statorYokeOverride: { min: 0.5, max: yokeMax, step: 0.1 },
    rotorYokeOverride: { min: 0.5, max: rotorYokeMax, step: 0.1 },
    slotIsthmusHeightOverride: {
      min: 0.2,
      max: Math.max(0.2, slotDepthMax * 0.25),
      step: 0.1,
    },
    slotWedgeHeightOverride: {
      min: 0.3,
      max: Math.max(0.3, slotDepthMax * 0.35),
      step: 0.1,
    },
    slotBottomFilletRadius: {
      min: 0.1,
      max: Math.max(0.1, slotPitchEst * 0.4),
      step: 0.1,
    },
    rotorODOverride: { min: rotorODMin, max: rotorODMax, step: 0.5 },
  };
}

function computeOutrunnerConstraints(inputs: MotorInputs): InputConstraints {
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
    motorOD -
      2 * (bellThickness + magnetThickness + airGap + gapForSlotless + 2),
  );

  const toothWidthMax = Math.max(0.5, slotPitchEst * 0.9);

  // Geometry override maxes
  // Radial-chain heuristic (rough estimate — space left for stator radially).
  const slotDepthRadialBound = Math.max(1, availableForStator * 0.7);
  // Mirrors step02-geometry.ts's cylindrical tooth-meeting cap: the radius at
  // which adjacent teeth would meet (slot width -> 0), with a 20% margin for
  // minimum slot width. Reuses the same rough bore-radius estimate this file
  // already computes for slotPitchEst above — the real physics (Bg_est,
  // steel grade) that drives the engine's auto tooth width isn't available
  // at this layer. toothWidthMax (0.9 of pitch) is a deliberately generous
  // *slider ceiling*, not the expected tooth width — using it here would
  // collapse this cap toward zero on small motors, so the tooth-width
  // estimate reuses the file's existing 0.7 radial-heuristic constant
  // instead, which tracks the engine's typical auto-sized tooth reasonably.
  const slotPitchAngleEst =
    inputs.slotCount > 0 ? (2 * Math.PI) / inputs.slotCount : 0;
  const rBoreEst =
    (motorOD - 2 * (bellThickness + 2 + magnetThickness + airGap)) / 2;
  const toothWidthEst = slotPitchEst * 0.7;
  const rTeethMeetEst =
    slotPitchAngleEst > 0 ? toothWidthEst / slotPitchAngleEst : 0;
  const slotDepthCylindricalCap = Math.max(
    (rBoreEst - rTeethMeetEst) * 0.8,
    0.5,
  );
  // UI max must never exceed what the engine will actually allow before it
  // silently rescales/clamps — take the tighter of the two bounds.
  const slotDepthMax = Math.max(
    0.5,
    Math.min(slotDepthRadialBound, slotDepthCylindricalCap),
  );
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
    // Factors sum to 0.6 (not 0.7) — matches the engine's Hs0+Hs1 safety
    // rescale in step02-geometry.ts (shoe capped at 60% of slot depth), so
    // the slider maxima can never trigger that silent rescale.
    slotIsthmusHeightOverride: {
      min: 0.2,
      max: Math.max(0.2, slotDepthMax * 0.25),
      step: 0.1,
    },
    slotWedgeHeightOverride: {
      min: 0.3,
      max: Math.max(0.3, slotDepthMax * 0.35),
      step: 0.1,
    },
    slotBottomFilletRadius: {
      min: 0.1,
      max: Math.max(0.1, slotPitchEst * 0.4),
      step: 0.1,
    },
    // Inert for outrunners (input is ignored by the engine)
    rotorODOverride: { min: 4, max: Math.max(4, motorOD), step: 0.5 },
  };
}
