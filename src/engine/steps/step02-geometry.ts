/**
 * Step 02 - Geometry Chain
 *
 * Outside-in dimensional chain for a BLDC motor. Two rotor configurations:
 *
 *  - OUTRUNNER: motorOD → bell → rotor back-iron → magnets → air gap →
 *    stator (teeth pointing outward, slots opening at the outer bore) →
 *    stator yoke → center bore.
 *
 *  - INRUNNER: motorOD → housing → stator yoke (outer annulus) → slots
 *    (opening toward the bore, teeth pointing inward) → air gap → magnets →
 *    rotor back-iron → shaft.
 *
 * Auto-sizes yokes and teeth to keep flux density within limits.
 *
 * Field conventions shared by both configs:
 *  - statorOuterDiameter: TRUE outer diameter of the stator lamination.
 *    (For outrunners this coincides with the gap-side bore.)
 *  - statorBoreDiameter: gap-side stator diameter (tooth tips / winding
 *    surface). Outrunner: = statorOuterDiameter. Inrunner: the inner bore.
 *  - magnetOuterDiameter/magnetInnerDiameter: literal radial extents (OD > ID).
 *  - rotorYokeMeanDiameter: mean diameter of the rotor back-iron ring —
 *    outrunner: magnetOD + h_ry (ring outside magnets);
 *    inrunner: magnetID − h_ry (ring inside magnets).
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
  slotIsthmusHeight: number;
  slotIsthmusHeightAuto: number;
  slotWedgeHeight: number;
  slotWedgeHeightAuto: number;
  slotOpeningWidth: number;
  slotBottomFilletRadius: number;
  slotWidthAtShoe: number;
  slotWidthAtBottom: number;
  /** Gap-side stator diameter (tooth tips / winding surface). */
  statorBoreDiameter: number;
  /** Mean diameter of the rotor back-iron ring (config-aware). */
  rotorYokeMeanDiameter: number;
  /** Inrunner: shaft diameter inside the rotor yoke. 0 for outrunners. */
  shaftDiameter: number;
  /** Outermost rotating diameter: outrunner = motorOD, inrunner = magnet OD. */
  rotorODActual: number;
}

/**
 * Pole-count-aware rotor split ratio for inrunners (rotorOD / statorOD).
 * Low-pole RC inrunners (2p/4p) run small rotors for kHz-range electrical
 * frequency at high RPM; higher pole counts support proportionally larger
 * rotors (thinner yokes, shorter flux return paths).
 */
export function inrunnerSplitRatioAuto(poleCount: number): number {
  if (poleCount <= 2) return 0.38;
  if (poleCount <= 4) return 0.42;
  if (poleCount <= 8) return 0.5;
  return 0.55;
}

export function computeGeometryChain(
  inputs: MotorInputs,
  Br_temp: number,
): GeometryResult {
  return inputs.rotorConfig === "inrunner"
    ? computeInrunnerChain(inputs, Br_temp)
    : computeOutrunnerChain(inputs, Br_temp);
}

function computeOutrunnerChain(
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

  const rotorYokeMeanDiameter = magnetOuterDiameter + rotorBackIronThickness;
  const rotorODActual = inputs.motorOD;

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

    // Slot depth: limited by yoke space AND cylindrical tooth-meeting radius
    const R_bore = statorOuterDiameter / 2;
    const slotPitchAngle_pre =
      inputs.slotCount > 0 ? (2 * Math.PI) / inputs.slotCount : 0;
    // Radius where teeth meet (slot width = 0)
    const R_teeth_meet =
      slotPitchAngle_pre > 0 ? toothWidth / slotPitchAngle_pre : 0;
    // Max depth before teeth meet (with 20% margin for minimum slot width)
    const maxSlotDepthCylindrical = Math.max(
      (R_bore - R_teeth_meet) * 0.8,
      0.5,
    );
    // Radial-chain bound: what is left between bore and center bore after the yoke
    const slotDepthRadialMax =
      (statorOuterDiameter - statorCenterBoreOD) / 2 - statorYokeThickness;
    let slotDepthAuto = Math.min(slotDepthRadialMax, maxSlotDepthCylindrical);
    slotDepthAuto = Math.max(slotDepthAuto, 1);

    // An override must respect the same physical limits as the auto value —
    // past the cylindrical cap the slot half-angle goes negative and the slot
    // contour self-intersects.
    let slotDepth = slotDepthAuto;
    if (inputs.slotDepthOverride !== null) {
      let override = Math.min(
        inputs.slotDepthOverride,
        maxSlotDepthCylindrical,
      );
      if (slotDepthRadialMax > 0) {
        override = Math.min(override, slotDepthRadialMax);
      }
      slotDepth = Math.max(override, 0.5);
    }

    // Slot profile (semi-closed, SlotW11-style)
    const Bs0 = inputs.slotOpeningWidth;

    // Auto-size Hs0 and Hs1 (clamped to max 50% of slotDepth combined)
    const maxShoeDepth = slotDepth * 0.5;
    const slotIsthmusHeightAuto = Math.min(
      Math.max(0.3 * Bs0, 0.2),
      maxShoeDepth * 0.4,
    );
    const slotWedgeHeightAuto = Math.min(
      Math.max(0.06 * slotDepth, 0.3),
      maxShoeDepth * 0.6,
    );
    let Hs0 = inputs.slotIsthmusHeightOverride ?? slotIsthmusHeightAuto;
    let Hs1 = inputs.slotWedgeHeightOverride ?? slotWedgeHeightAuto;
    // Safety clamp: shoe cannot exceed 60% of slot depth
    if (Hs0 + Hs1 > slotDepth * 0.6) {
      const scale = (slotDepth * 0.6) / (Hs0 + Hs1);
      Hs0 *= scale;
      Hs1 *= scale;
    }

    // Slot widths at key radii (outrunner: bore is outer, yoke is inner)
    const R_shoe = R_bore - Hs0 - Hs1;
    const R_bottom = R_bore - slotDepth;
    const slotPitchAngle = slotPitchAngle_pre;
    const slotWidthAtShoe = Math.max(slotPitchAngle * R_shoe - toothWidth, 0);
    const slotWidthAtBottom = Math.max(
      slotPitchAngle * R_bottom - toothWidth,
      0,
    );

    // Clamp fillet radius to available space at slot bottom
    const Rs = Math.min(
      inputs.slotBottomFilletRadius,
      slotWidthAtBottom / 2,
      (slotDepth - Hs0 - Hs1) / 2,
    );

    // Cylindrical slot area: main body + wedge taper - fillets
    const R_bodyTop = R_shoe;
    const R_bodyBottom = R_bottom;
    const A_body =
      R_bodyTop > R_bodyBottom
        ? (slotPitchAngle * (R_bodyTop ** 2 - R_bodyBottom ** 2)) / 2 -
          toothWidth * (R_bodyTop - R_bodyBottom)
        : 0;
    const A_wedge = ((Bs0 + slotWidthAtShoe) / 2) * Hs1;
    // Two quarter-circle fillets at slot bottom: 2 * Rs²(1 - π/4)
    const A_fillet = Rs ** 2 * (2 - Math.PI / 2);
    const slotArea = Math.max(A_body + A_wedge - A_fillet, 0);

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
      slotIsthmusHeight: Hs0,
      slotIsthmusHeightAuto,
      slotWedgeHeight: Hs1,
      slotWedgeHeightAuto,
      slotOpeningWidth: Bs0,
      slotBottomFilletRadius: Rs,
      slotWidthAtShoe,
      slotWidthAtBottom,
      statorBoreDiameter: statorOuterDiameter,
      rotorYokeMeanDiameter,
      shaftDiameter: 0,
      rotorODActual,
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
    slotIsthmusHeight: 0,
    slotIsthmusHeightAuto: 0,
    slotWedgeHeight: 0,
    slotWedgeHeightAuto: 0,
    slotOpeningWidth: 0,
    slotBottomFilletRadius: 0,
    slotWidthAtShoe: 0,
    slotWidthAtBottom: 0,
    statorBoreDiameter: statorOuterDiameter,
    rotorYokeMeanDiameter,
    shaftDiameter: 0,
    rotorODActual,
  };
}

function computeInrunnerChain(
  inputs: MotorInputs,
  Br_temp: number,
): GeometryResult {
  const polePairs = inputs.poleCount / 2;
  const stackingFactor = STEEL_GRADES[inputs.steelGrade].stackingFactor;

  // Housing sleeve (reuses bellThickness input; stationary for inrunners)
  const statorOuterDiameter = Math.max(
    inputs.motorOD - 2 * inputs.bellThickness,
    0,
  );

  const slotless = inputs.topology === "slotless";
  const magGapEst =
    inputs.airGap + (slotless ? inputs.windingThickness : 0);

  const Bg_est =
    (Br_temp * inputs.magnetThickness) /
    (inputs.magnetThickness + MU_R_NDFEB * magGapEst);

  // ---- Rotor sizing -------------------------------------------------------
  // Slotted: rotor OD from pole-aware split ratio (or explicit override).
  // Slotless: rotor OD derives from the yoke chain further below.
  let magnetOuterDiameter: number;
  let statorBoreDiameter: number;
  let statorYokeThicknessSlotless = 0;

  if (!slotless) {
    const splitAuto = inrunnerSplitRatioAuto(inputs.poleCount);
    const rotorODAuto = Math.max(splitAuto * statorOuterDiameter, 4);
    magnetOuterDiameter = Math.min(
      inputs.rotorODOverride ?? rotorODAuto,
      Math.max(statorOuterDiameter - 2 * inputs.airGap - 4, 4),
    );
    statorBoreDiameter = magnetOuterDiameter + 2 * inputs.airGap;
  } else {
    // Slotless inrunner: air-gap winding attached to the yoke bore.
    // One-pass yoke estimate breaks the yoke↔gap-diameter circularity;
    // auto-sizing is heuristic in the same spirit as Bg_est.
    const yokeGuess = Math.max(0.06 * statorOuterDiameter, 1.5);
    const gapMeanEst = Math.max(
      statorOuterDiameter -
        2 * yokeGuess -
        2 * inputs.windingThickness -
        2 * inputs.airGap,
      1,
    );
    const statorYokeAutoEst =
      polePairs > 0 && B_YOKE_MAX > 0 && stackingFactor > 0
        ? (Bg_est * inputs.magnetEmbrace * Math.PI * gapMeanEst) /
          (4 * polePairs * B_YOKE_MAX * stackingFactor)
        : 2;
    statorYokeThicknessSlotless =
      inputs.statorYokeOverride ?? Math.max(statorYokeAutoEst, 1);
    statorBoreDiameter = Math.max(
      statorOuterDiameter - 2 * statorYokeThicknessSlotless,
      0,
    );
    magnetOuterDiameter = Math.max(
      statorBoreDiameter - 2 * inputs.windingThickness - 2 * inputs.airGap,
      0,
    );
  }

  const magnetInnerDiameter = Math.max(
    magnetOuterDiameter - 2 * inputs.magnetThickness,
    0,
  );
  const gapMeanDiameter = (magnetOuterDiameter + statorBoreDiameter) / 2;

  // ---- Rotor back-iron (inside the magnets) -------------------------------
  const rotorBackIronAuto =
    polePairs > 0 && B_ROTOR_YOKE_MAX > 0
      ? (Bg_est * inputs.magnetEmbrace * Math.PI * magnetInnerDiameter) /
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
  // Yoke cannot exceed the space inside the magnets
  rotorBackIronThickness = Math.min(
    rotorBackIronThickness,
    magnetInnerDiameter / 2,
  );

  const rotorBackIronOD = magnetInnerDiameter;
  const shaftDiameter = Math.max(
    magnetInnerDiameter - 2 * rotorBackIronThickness,
    0,
  );
  const rotorYokeMeanDiameter = Math.max(
    magnetInnerDiameter - rotorBackIronThickness,
    0,
  );
  const rotorODActual = magnetOuterDiameter;

  if (!slotless) {
    // ---- Slotted inrunner stator -----------------------------------------
    const R_bore = statorBoreDiameter / 2;
    const slotPitch =
      inputs.slotCount > 0
        ? (Math.PI * statorBoreDiameter) / inputs.slotCount
        : 0;
    const slotPitchAngle =
      inputs.slotCount > 0 ? (2 * Math.PI) / inputs.slotCount : 0;

    const toothWidthAuto =
      slotPitch > 0 && B_TOOTH_MAX > 0 && stackingFactor > 0
        ? (Bg_est * slotPitch) / (B_TOOTH_MAX * stackingFactor)
        : 0;
    // Teeth crowd at the bore: keep at least 25% of the pitch open there.
    const toothWidthCap = Math.max(slotPitch * 0.75, 0.5);
    const toothWidth = Math.min(
      inputs.toothWidthOverride ?? toothWidthAuto,
      toothWidthCap,
    );
    const slotWidth = Math.max(slotPitch - toothWidth, 0);

    const statorYokeAuto =
      polePairs > 0 && B_YOKE_MAX > 0 && stackingFactor > 0
        ? (Bg_est * inputs.magnetEmbrace * Math.PI * gapMeanDiameter) /
          (4 * polePairs * B_YOKE_MAX * stackingFactor)
        : 2;
    const statorYokeTarget = inputs.statorYokeOverride ?? statorYokeAuto;

    // Annulus between bore and stator OD is partitioned into slots + yoke.
    const annulus = Math.max(
      (statorOuterDiameter - statorBoreDiameter) / 2,
      0,
    );
    const slotDepthAuto = Math.max(annulus - statorYokeTarget, 1);
    let slotDepth = slotDepthAuto;
    if (inputs.slotDepthOverride !== null) {
      slotDepth = Math.max(
        Math.min(inputs.slotDepthOverride, Math.max(annulus - 0.5, 0.5)),
        0.5,
      );
    }
    // Yoke absorbs the slack (slots shallower than auto → thicker yoke).
    const statorYokeThickness = Math.max(annulus - slotDepth, 0.3);

    // Slot profile: shoe at the bore, slot body extends OUTWARD.
    const Bs0 = inputs.slotOpeningWidth;
    const maxShoeDepth = slotDepth * 0.5;
    const slotIsthmusHeightAuto = Math.min(
      Math.max(0.3 * Bs0, 0.2),
      maxShoeDepth * 0.4,
    );
    const slotWedgeHeightAuto = Math.min(
      Math.max(0.06 * slotDepth, 0.3),
      maxShoeDepth * 0.6,
    );
    let Hs0 = inputs.slotIsthmusHeightOverride ?? slotIsthmusHeightAuto;
    let Hs1 = inputs.slotWedgeHeightOverride ?? slotWedgeHeightAuto;
    if (Hs0 + Hs1 > slotDepth * 0.6) {
      const scale = (slotDepth * 0.6) / (Hs0 + Hs1);
      Hs0 *= scale;
      Hs1 *= scale;
    }

    // Radii grow outward from the bore (inverse of outrunner)
    const R_shoe = R_bore + Hs0 + Hs1;
    const R_bottom = R_bore + slotDepth;
    const slotWidthAtShoe = Math.max(slotPitchAngle * R_shoe - toothWidth, 0);
    const slotWidthAtBottom = Math.max(
      slotPitchAngle * R_bottom - toothWidth,
      0,
    );

    const Rs = Math.min(
      inputs.slotBottomFilletRadius,
      slotWidthAtBottom / 2,
      (slotDepth - Hs0 - Hs1) / 2,
    );

    // Cylindrical slot area: slots widen outward (R_bottom > R_shoe)
    const A_body =
      R_bottom > R_shoe
        ? (slotPitchAngle * (R_bottom ** 2 - R_shoe ** 2)) / 2 -
          toothWidth * (R_bottom - R_shoe)
        : 0;
    const A_wedge = ((Bs0 + slotWidthAtShoe) / 2) * Hs1;
    const A_fillet = Rs ** 2 * (2 - Math.PI / 2);
    const slotArea = Math.max(A_body + A_wedge - A_fillet, 0);

    return {
      polePairs,
      rotorBackIronOD,
      rotorBackIronThickness,
      rotorBackIronAuto,
      magnetOuterDiameter,
      magnetInnerDiameter,
      gapMeanDiameter,
      statorOuterDiameter,
      statorCenterBoreOD: shaftDiameter,
      statorCenterBoreODAuto: shaftDiameter,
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
      slotIsthmusHeight: Hs0,
      slotIsthmusHeightAuto,
      slotWedgeHeight: Hs1,
      slotWedgeHeightAuto,
      slotOpeningWidth: Bs0,
      slotBottomFilletRadius: Rs,
      slotWidthAtShoe,
      slotWidthAtBottom,
      statorBoreDiameter,
      rotorYokeMeanDiameter,
      shaftDiameter,
      rotorODActual,
    };
  }

  // ---- Slotless inrunner stator ------------------------------------------
  const statorYokeAuto =
    polePairs > 0 && B_YOKE_MAX > 0 && stackingFactor > 0
      ? (Bg_est * inputs.magnetEmbrace * Math.PI * gapMeanDiameter) /
        (4 * polePairs * B_YOKE_MAX * stackingFactor)
      : 2;

  return {
    polePairs,
    rotorBackIronOD,
    rotorBackIronThickness,
    rotorBackIronAuto,
    magnetOuterDiameter,
    magnetInnerDiameter,
    gapMeanDiameter,
    statorOuterDiameter,
    statorCenterBoreOD: shaftDiameter,
    statorCenterBoreODAuto: shaftDiameter,
    slotPitch: 0,
    toothWidth: 0,
    toothWidthAuto: 0,
    slotWidth: 0,
    slotDepth: 0,
    slotDepthAuto: 0,
    slotArea: 0,
    statorYokeThickness: statorYokeThicknessSlotless,
    statorYokeAuto,
    stackingFactor,
    slotIsthmusHeight: 0,
    slotIsthmusHeightAuto: 0,
    slotWedgeHeight: 0,
    slotWedgeHeightAuto: 0,
    slotOpeningWidth: 0,
    slotBottomFilletRadius: 0,
    slotWidthAtShoe: 0,
    slotWidthAtBottom: 0,
    statorBoreDiameter,
    rotorYokeMeanDiameter,
    shaftDiameter,
    rotorODActual,
  };
}
