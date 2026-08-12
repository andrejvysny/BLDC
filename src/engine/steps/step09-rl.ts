/**
 * Step 09 - Resistance and Inductance
 *
 * Phase resistance from mean turn length, wire area, and copper
 * resistivity at operating temperature.
 *
 * Phase inductance from air-gap, slot-leakage, and end-turn components.
 * Km (motor constant) = Kt / sqrt(R_phase).
 */
import type { MotorInputs } from "@/types";
import { MU_0, RHO_CU_20, ALPHA_CU } from "@/data";

export interface RLResult {
  meanTurnLength: number;
  totalWireLength: number;
  phaseResistance_Ohm: number;
  inductanceGap_H: number;
  inductanceSlot_H: number;
  inductanceEnd_H: number;
  phaseInductance_H: number;
  Km: number;
}

export function computeRL(
  inputs: MotorInputs,
  polePairs: number,
  coilsPerPhase: number,
  turnsPerPhase: number,
  turnsPerTooth: number,
  windingFactor: number,
  wireArea: number,
  effectiveAirGap: number,
  gapMeanDiameter: number,
  toothWidth: number,
  slotWidth: number,
  slotDepth: number,
  torqueConstantPhaseRms_NmPerA: number,
  slotIsthmusHeight = 0,
  slotWedgeHeight = 0,
  slotWidthAtShoe = 0,
  slotWidthAtBottom = 0,
): RLResult {
  // --- Mean turn length (mm) ---
  let endTurnLength: number;
  let activeLength: number;

  if (inputs.topology === "slotted") {
    activeLength = inputs.stackLength;
    endTurnLength = (Math.PI * (toothWidth + slotWidth)) / 2;
  } else {
    activeLength = inputs.stackLength;
    endTurnLength = (Math.PI * (inputs.windingThickness + 5)) / 2;
  }

  const meanTurnLength = 2 * activeLength + 2 * endTurnLength; // mm

  // --- Resistance ---
  const totalWireLength_m =
    coilsPerPhase > 0
      ? (coilsPerPhase * turnsPerTooth * meanTurnLength) / 1000
      : 0;

  const rho_Cu = RHO_CU_20 * (1 + ALPHA_CU * (inputs.operatingTemp - 20));

  // wireArea is mm^2; convert to m^2 for Ohm's law
  const wireArea_m2 = wireArea * 1e-6;
  let phaseResistance_Ohm =
    wireArea_m2 > 0 ? (rho_Cu * totalWireLength_m) / wireArea_m2 : 999;
  phaseResistance_Ohm = Math.max(phaseResistance_Ohm, 0.001);

  // Motor constant based on total 3-phase copper loss: T / sqrt(P_cu)
  const Km =
    phaseResistance_Ohm > 0
      ? torqueConstantPhaseRms_NmPerA / Math.sqrt(3 * phaseResistance_Ohm)
      : 0;

  // --- Inductance ---
  const r_g = gapMeanDiameter / 2 / 1000; // m
  const L_eff = inputs.stackLength / 1000; // m
  const Ns = turnsPerPhase;
  const g_eff_m = effectiveAirGap / 1000; // m

  // Air-gap inductance per phase (Hanselman model)
  const inductanceGap_H =
    polePairs > 0 && g_eff_m > 0
      ? (6 * MU_0 * r_g * L_eff * Ns ** 2 * windingFactor ** 2) /
        (Math.PI * polePairs ** 2 * g_eff_m)
      : 0;

  let inductanceSlot_H = 0;
  let inductanceEnd_H: number;

  if (inputs.topology === "slotted") {
    // Slot leakage: 3-region semi-closed model (isthmus + wedge + body)
    const Bs0 = inputs.slotOpeningWidth;
    const bodyDepth = Math.max(
      slotDepth - slotIsthmusHeight - slotWedgeHeight,
      0,
    );
    // Body region spans shoe -> slot bottom, so average its two true endpoint
    // widths. slotWidth is the width at the stator bore (outside the body) and
    // is only a fallback for degenerate geometry.
    const avgBodyWidth =
      slotWidthAtShoe > 0 || slotWidthAtBottom > 0
        ? (slotWidthAtShoe + slotWidthAtBottom) / 2
        : (slotWidthAtShoe + slotWidth) / 2;
    const lambda_isthmus = Bs0 > 0 ? slotIsthmusHeight / Bs0 : 0;
    const lambda_wedge =
      Bs0 + slotWidthAtShoe > 0
        ? (2 * slotWedgeHeight) / (Bs0 + slotWidthAtShoe)
        : 0;
    const lambda_body = avgBodyWidth > 0 ? bodyDepth / (3 * avgBodyWidth) : 0;
    const lambda_slot = lambda_isthmus + lambda_wedge + lambda_body;
    inductanceSlot_H =
      MU_0 *
      turnsPerTooth ** 2 *
      (inputs.stackLength / 1000) *
      lambda_slot *
      coilsPerPhase;

    // End-turn leakage: empirical ~15% of main + slot
    inductanceEnd_H = 0.15 * (inductanceGap_H + inductanceSlot_H);
  } else {
    inductanceEnd_H = 0.15 * inductanceGap_H;
  }

  const phaseInductance_H =
    inductanceGap_H + inductanceSlot_H + inductanceEnd_H;

  return {
    meanTurnLength,
    totalWireLength: totalWireLength_m,
    phaseResistance_Ohm,
    inductanceGap_H,
    inductanceSlot_H,
    inductanceEnd_H,
    phaseInductance_H,
    Km,
  };
}
