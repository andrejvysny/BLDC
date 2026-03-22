/**
 * Step 07 - Wire Fit Verification
 *
 * Selects wire parameters (from AWG table or manual override),
 * computes current capacity, and checks whether the required copper
 * area fits within the available slot area at the specified fill factor.
 */
import type { MotorInputs } from "@/types";
import { AWG_TABLE } from "@/data";

export interface WireCheckResult {
  wireDiameter: number;
  wireArea: number;
  effectiveWireArea: number;
  phaseCurrentCapacityRms_A: number;
  fillFactorRequired: number;
  slotFillOK: boolean;
}

export function checkWireFit(
  inputs: MotorInputs,
  turnsPerTooth: number,
  slotArea: number,
): WireCheckResult {
  let wireDiameter: number;
  let wireArea: number;

  if (inputs.wireOverrideEnabled) {
    wireDiameter = inputs.wireDiameterOverride;
    wireArea = Math.PI * (wireDiameter / 2) ** 2;
  } else {
    const entry = AWG_TABLE[inputs.wireGauge];
    wireDiameter = entry.diameter_mm;
    wireArea = entry.area_mm2;
  }

  if (inputs.topology === "slotless") {
    return {
      wireDiameter,
      wireArea,
      effectiveWireArea: wireArea,
      phaseCurrentCapacityRms_A: wireArea * inputs.currentDensity,
      fillFactorRequired: 0,
      slotFillOK: true,
    };
  }

  // Slotted: check copper area vs slot area
  const effectiveWireArea =
    slotArea > 0 && turnsPerTooth > 0
      ? (slotArea * inputs.fillFactor) / (turnsPerTooth * inputs.windingLayers)
      : wireArea;
  const copperAreaRequired =
    turnsPerTooth * inputs.windingLayers * (Math.PI / 4) * wireDiameter ** 2;
  const fillFactorRequired = slotArea > 0 ? copperAreaRequired / slotArea : 999;
  const slotFillOK = fillFactorRequired <= inputs.fillFactor;
  const phaseCurrentCapacityRms_A = effectiveWireArea * inputs.currentDensity;

  return {
    wireDiameter,
    wireArea,
    effectiveWireArea,
    phaseCurrentCapacityRms_A,
    fillFactorRequired,
    slotFillOK,
  };
}
