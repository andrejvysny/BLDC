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

// Finiteness + sign guard only — NaN/Infinity/impossible-negative falls back
// to the default. Range clamping into slider min/max is a separate concern
// handled downstream by clampInputsToConstraints (reducer/clamp-inputs.ts).
function normalizeFiniteNumber(
  value: unknown,
  fallback: number,
  { min }: { min?: number } = {},
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  if (min !== undefined && value < min) return fallback;
  return value;
}

function normalizeMagnetArrangement(value: unknown): MagnetArrangement {
  return value === "halbach" ? "halbach" : "conventional";
}

function normalizeRotorConfig(value: unknown): MotorInputs["rotorConfig"] {
  return value === "inrunner" ? "inrunner" : "outrunner";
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
    motorOD: normalizeFiniteNumber(partial.motorOD, DEFAULT_INPUTS.motorOD, {
      min: 0,
    }),
    targetKv: normalizeFiniteNumber(
      partial.targetKv,
      DEFAULT_INPUTS.targetKv,
      { min: 0 },
    ),
    slotCount: normalizeFiniteNumber(
      partial.slotCount,
      DEFAULT_INPUTS.slotCount,
      { min: 0 },
    ),
    poleCount: normalizeFiniteNumber(
      partial.poleCount,
      DEFAULT_INPUTS.poleCount,
      { min: 0 },
    ),
    // Not in the task's field list, but the same class of unguarded numeric
    // field — negative supply voltage is just as impossible as negative Kv.
    supplyVoltage: normalizeFiniteNumber(
      partial.supplyVoltage,
      DEFAULT_INPUTS.supplyVoltage,
      { min: 0 },
    ),
    magnetThickness: normalizeFiniteNumber(
      partial.magnetThickness,
      DEFAULT_INPUTS.magnetThickness,
      { min: 0 },
    ),
    magnetEmbrace: normalizeFiniteNumber(
      partial.magnetEmbrace,
      DEFAULT_INPUTS.magnetEmbrace,
      { min: 0 },
    ),
    airGap: normalizeFiniteNumber(partial.airGap, DEFAULT_INPUTS.airGap, {
      min: 0,
    }),
    stackLength: normalizeFiniteNumber(
      partial.stackLength,
      DEFAULT_INPUTS.stackLength,
      { min: 0 },
    ),
    bellThickness: normalizeFiniteNumber(
      partial.bellThickness,
      DEFAULT_INPUTS.bellThickness,
      { min: 0 },
    ),
    wireDiameterOverride: normalizeFiniteNumber(
      partial.wireDiameterOverride,
      DEFAULT_INPUTS.wireDiameterOverride,
      { min: 0 },
    ),
    slotOpeningWidth: normalizeFiniteNumber(
      partial.slotOpeningWidth,
      DEFAULT_INPUTS.slotOpeningWidth,
      { min: 0 },
    ),
    windingThickness: normalizeFiniteNumber(
      partial.windingThickness,
      DEFAULT_INPUTS.windingThickness,
      { min: 0 },
    ),
    currentDensity: normalizeFiniteNumber(
      partial.currentDensity,
      DEFAULT_INPUTS.currentDensity,
      { min: 0 },
    ),
    // Temperatures may legitimately be negative (e.g. sub-zero ambient) — no
    // sign guard, finiteness only.
    ambientTemp: normalizeFiniteNumber(
      partial.ambientTemp,
      DEFAULT_INPUTS.ambientTemp,
    ),
    operatingTemp: normalizeFiniteNumber(
      partial.operatingTemp,
      DEFAULT_INPUTS.operatingTemp,
    ),
    slotBottomFilletRadius: normalizeFiniteNumber(
      partial.slotBottomFilletRadius,
      DEFAULT_INPUTS.slotBottomFilletRadius,
      { min: 0 },
    ),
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
    slotIsthmusHeightOverride: normalizeNullableNumber(
      partial.slotIsthmusHeightOverride,
    ),
    slotWedgeHeightOverride: normalizeNullableNumber(
      partial.slotWedgeHeightOverride,
    ),
    rotorConfig: normalizeRotorConfig(partial.rotorConfig),
    rotorODOverride: normalizeNullableNumber(partial.rotorODOverride),
  };
}
