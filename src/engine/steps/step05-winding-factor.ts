/**
 * Step 05 - Winding Factor
 *
 * Looks up the fundamental winding factor from precomputed tables
 * based on slot/pole combination and winding layers.
 * Also computes the LCM for cogging-torque estimation.
 */
import type { MotorInputs } from "@/types";
import { SLOT_POLE_DATA, SLOT_POLE_SINGLE_LAYER } from "@/data";
import { lcm } from "../helpers";

export interface WindingFactorResult {
  windingFactor: number;
  LCM_cogging: number;
}

export function computeWindingFactor(inputs: MotorInputs): WindingFactorResult {
  // 3-phase motors require slotCount divisible by 3
  if (inputs.slotCount % 3 !== 0) {
    return { windingFactor: 0, LCM_cogging: 0 };
  }

  const key = `${inputs.slotCount}S${inputs.poleCount}P`;
  const table =
    inputs.windingLayers === 1 ? SLOT_POLE_SINGLE_LAYER : SLOT_POLE_DATA;

  const entry = table[key];
  const windingFactor = entry ? entry.kw : 0.866; // fallback

  const LCM_cogging =
    inputs.slotCount > 0 && inputs.poleCount > 0
      ? lcm(inputs.slotCount, inputs.poleCount)
      : 0;

  return { windingFactor, LCM_cogging };
}
