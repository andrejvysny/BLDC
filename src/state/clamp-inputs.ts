import type { MotorInputs, InputConstraints } from "@/types";
import { computeConstraints } from "@/engine/constraints";
import { clamp } from "@/engine/helpers";

// Plain-number fields that have a computeConstraints() range.
const PLAIN_NUMERIC_FIELDS = [
  "motorOD",
  "targetKv",
  "supplyVoltage",
  "magnetThickness",
  "magnetEmbrace",
  "airGap",
  "stackLength",
  "bellThickness",
  "slotOpeningWidth",
  "windingThickness",
  "currentDensity",
  "ambientTemp",
  "operatingTemp",
  "wireDiameterOverride",
  "slotBottomFilletRadius",
] as const satisfies readonly (keyof MotorInputs & keyof InputConstraints)[];

// Nullable override fields that have a computeConstraints() range — clamped
// only when set (non-null means "user override active").
const NULLABLE_NUMERIC_FIELDS = [
  "statorCenterBoreOD",
  "slotDepthOverride",
  "toothWidthOverride",
  "statorYokeOverride",
  "rotorYokeOverride",
  "slotIsthmusHeightOverride",
  "slotWedgeHeightOverride",
  "rotorODOverride",
] as const satisfies readonly (keyof MotorInputs & keyof InputConstraints)[];

/**
 * Clamps every numeric field (and set nullable overrides) into the range
 * computeConstraints() derives from the given inputs. Since computeConstraints
 * only depends on {motorOD, bellThickness, magnetThickness, airGap,
 * windingThickness, topology, slotCount}, a full re-clamp after any SET_FIELD
 * both (a) self-clamps the field that was just changed and (b) re-validates
 * every other override against fresh ranges when one of those trigger fields
 * changed — a field change outside that set leaves ranges byte-identical, so
 * the "extra" clamping of unaffected fields is a no-op. One function covers
 * both cases without hand-maintaining a trigger-field whitelist that has to
 * stay in sync with computeConstraints' internals.
 *
 * TODO: clamping here is silent — no warning is surfaced to the user when a
 * value actually gets pulled back into range. Deferred; needs UI plumbing.
 */
export function clampInputsToConstraints(inputs: MotorInputs): MotorInputs {
  const constraints = computeConstraints(inputs);
  const next: MotorInputs = { ...inputs };

  for (const field of PLAIN_NUMERIC_FIELDS) {
    const range = constraints[field];
    next[field] = clamp(next[field], range.min, range.max);
  }

  for (const field of NULLABLE_NUMERIC_FIELDS) {
    const value = next[field];
    if (value !== null) {
      const range = constraints[field];
      next[field] = clamp(value, range.min, range.max);
    }
  }

  return next;
}
