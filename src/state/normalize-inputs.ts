import type { MotorInputs } from "@/types";
import { DEFAULT_INPUTS } from "./defaults";

function normalizeWindingTermination(
  value: unknown,
): MotorInputs["windingTermination"] {
  return value === "delta" ? "delta" : "wye";
}

function normalizeWindingLayers(value: unknown): MotorInputs["windingLayers"] {
  return typeof value === "number" && value >= 2 ? 2 : 1;
}

function normalizeNullableNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function normalizeMotorInputs(
  partial: Partial<MotorInputs>,
): MotorInputs {
  return {
    ...DEFAULT_INPUTS,
    ...partial,
    windingLayers: normalizeWindingLayers(partial.windingLayers),
    windingTermination: normalizeWindingTermination(partial.windingTermination),
    statorCenterBoreOD: normalizeNullableNumber(partial.statorCenterBoreOD),
    slotDepthOverride: normalizeNullableNumber(partial.slotDepthOverride),
    toothWidthOverride: normalizeNullableNumber(partial.toothWidthOverride),
    statorYokeOverride: normalizeNullableNumber(partial.statorYokeOverride),
    rotorYokeOverride: normalizeNullableNumber(partial.rotorYokeOverride),
  };
}
