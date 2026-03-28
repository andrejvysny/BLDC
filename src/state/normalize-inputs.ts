import type { MotorInputs } from "@/types";
import type { MagnetArrangement, RotorBackIronMode } from "@/types";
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

function normalizeMagnetArrangement(value: unknown): MagnetArrangement {
  return value === "halbach" ? "halbach" : "conventional";
}

function normalizeRotorBackIronMode(value: unknown): RotorBackIronMode {
  return value === "reduced" ? "reduced" : value === "none" ? "none" : "auto";
}

function normalizeHalbachSegments(value: unknown): number {
  const n = typeof value === "number" ? value : 4;
  return [2, 3, 4, 8].includes(n) ? n : 4;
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
    magnetArrangement: normalizeMagnetArrangement(partial.magnetArrangement),
    halbachSegmentsPerPole: normalizeHalbachSegments(
      partial.halbachSegmentsPerPole,
    ),
    rotorBackIronMode: normalizeRotorBackIronMode(partial.rotorBackIronMode),
  };
}
