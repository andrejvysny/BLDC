import type { GuideSnapshot, OutputMetricKey } from "@/types/guide-types";
import type { MotorInputs } from "@/types";
import type { MotorDerived } from "@/types/motor-derived";
import { OUTPUT_METRIC_KEYS } from "@/types/guide-types";
import { normalizeMotorInputs } from "./normalize-inputs";

const STORAGE_KEY = "bldc-sim-guide-snapshots";

export function loadGuideSnapshots(): GuideSnapshot[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GuideSnapshot[];
    return parsed
      .filter(
        (s) =>
          typeof s.id === "string" && typeof s.name === "string" && s.inputs,
      )
      .map((s) => ({
        ...s,
        inputs: normalizeMotorInputs(s.inputs),
      }));
  } catch {
    return [];
  }
}

export function saveGuideSnapshot(
  name: string,
  inputs: MotorInputs,
  derived: MotorDerived,
): GuideSnapshot {
  const snapshots = loadGuideSnapshots();
  const metrics = extractMetrics(derived);
  const snapshot: GuideSnapshot = {
    id: crypto.randomUUID(),
    name,
    timestamp: Date.now(),
    inputs: { ...inputs },
    metrics,
  };
  snapshots.push(snapshot);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshots));
  return snapshot;
}

export function deleteGuideSnapshot(id: string): void {
  const snapshots = loadGuideSnapshots().filter((s) => s.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshots));
}

export function extractMetrics(
  derived: MotorDerived,
): Record<OutputMetricKey, number> {
  const result = {} as Record<OutputMetricKey, number>;
  for (const key of OUTPUT_METRIC_KEYS) {
    result[key] = (derived as unknown as Record<string, number>)[key] ?? 0;
  }
  return result;
}
