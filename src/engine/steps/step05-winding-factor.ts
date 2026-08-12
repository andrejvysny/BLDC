/**
 * Step 05 - Winding Factor
 *
 * Looks up the fundamental winding factor from precomputed tables
 * based on slot/pole combination and winding layers. Untabulated combos fall
 * back to the star-of-slots phasor summation rather than a flat constant.
 * Also computes the LCM for cogging-torque estimation.
 */
import type { MotorInputs } from "@/types";
import { SLOT_POLE_DATA, SLOT_POLE_SINGLE_LAYER } from "@/data";
import { computeWindingFactor as phasorWindingFactor } from "../winding-layout";
import { lcm } from "../helpers";

export interface WindingFactorResult {
  windingFactor: number;
  LCM_cogging: number;
  windingFactorWarning: string | null;
}

export function computeWindingFactor(inputs: MotorInputs): WindingFactorResult {
  // 3-phase motors require slotCount divisible by 3
  if (inputs.slotCount % 3 !== 0) {
    return { windingFactor: 0, LCM_cogging: 0, windingFactorWarning: null };
  }

  const key = `${inputs.slotCount}S${inputs.poleCount}P`;
  const table =
    inputs.windingLayers === 1 ? SLOT_POLE_SINGLE_LAYER : SLOT_POLE_DATA;

  const entry = table[key];
  let windingFactor: number;
  let windingFactorWarning: string | null = null;

  if (entry && !entry.viable) {
    // e.g. single-layer on an odd slot count — winding not constructible
    windingFactor = 0;
    windingFactorWarning =
      `${key} is not constructible as a ${inputs.windingLayers}-layer ` +
      `concentrated winding`;
  } else if (entry) {
    windingFactor = entry.kw;
  } else {
    windingFactor = phasorWindingFactor(
      inputs.slotCount,
      inputs.poleCount,
      inputs.windingLayers,
      1,
    );
    windingFactorWarning =
      `${key} is not in the winding-factor table; kw = ${windingFactor.toFixed(3)} ` +
      `was computed analytically by star-of-slots phasor summation`;
  }

  const LCM_cogging =
    inputs.slotCount > 0 && inputs.poleCount > 0
      ? lcm(inputs.slotCount, inputs.poleCount)
      : 0;

  return { windingFactor, LCM_cogging, windingFactorWarning };
}
