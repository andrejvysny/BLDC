import type { GuideSnapshot, OutputMetricKey } from "@/types/guide-types";
import type { MotorInputs } from "@/types";
import type { MotorDerived } from "@/types/motor-derived";
import { OUTPUT_METRIC_KEYS } from "@/types/guide-types";
import { normalizeMotorInputs } from "./normalize-inputs";

const STORAGE_KEY = "bldc-sim-guide-snapshots";
const CURRENT_VERSION = 1;

// On-disk shape: legacy entries have no `version` field; version 1 is
// current. An entry with an unrecognized version is skipped safely.
interface StoredGuideSnapshot {
  id?: unknown;
  name?: unknown;
  timestamp?: unknown;
  inputs?: Partial<MotorInputs>;
  metrics?: Record<OutputMetricKey, number>;
  version?: unknown;
}

function isSupportedVersion(version: unknown): boolean {
  return version === undefined || version === CURRENT_VERSION;
}

export function loadGuideSnapshots(): GuideSnapshot[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredGuideSnapshot[];
    return parsed
      .filter(
        (s) =>
          typeof s.id === "string" &&
          typeof s.name === "string" &&
          !!s.inputs &&
          isSupportedVersion(s.version),
      )
      .map((s) => ({
        id: s.id as string,
        name: s.name as string,
        timestamp: typeof s.timestamp === "number" ? s.timestamp : Date.now(),
        inputs: normalizeMotorInputs(s.inputs ?? {}),
        metrics: s.metrics ?? ({} as Record<OutputMetricKey, number>),
      }));
  } catch {
    return [];
  }
}

function persist(snapshots: GuideSnapshot[]): void {
  const payload: (GuideSnapshot & { version: number })[] = snapshots.map(
    (s) => ({ ...s, version: CURRENT_VERSION }),
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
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
  persist(snapshots);
  return snapshot;
}

export function deleteGuideSnapshot(id: string): void {
  const snapshots = loadGuideSnapshots().filter((s) => s.id !== id);
  persist(snapshots);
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
