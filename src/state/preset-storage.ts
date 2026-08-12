import type { MotorInputs } from "@/types";
import { normalizeMotorInputs } from "./normalize-inputs";

const STORAGE_KEY = "bldc-sim-custom-presets";
const CURRENT_VERSION = 1;

interface CustomPreset {
  name: string;
  inputs: MotorInputs;
}

// On-disk shape: legacy entries have no `version` field at all; version 1 is
// the current shape. An entry with a version we don't recognize (newer than
// this build knows about) is skipped rather than risking a bad parse.
interface StoredPresetEntry {
  name?: unknown;
  inputs?: Partial<MotorInputs>;
  version?: unknown;
}

function isSupportedVersion(version: unknown): boolean {
  return version === undefined || version === CURRENT_VERSION;
}

export function loadCustomPresets(): CustomPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredPresetEntry[];
    return parsed
      .filter(
        (preset) =>
          typeof preset.name === "string" &&
          !!preset.inputs &&
          isSupportedVersion(preset.version),
      )
      .map((preset) => ({
        name: preset.name as string,
        inputs: normalizeMotorInputs(preset.inputs ?? {}),
      }));
  } catch {
    return [];
  }
}

function persist(presets: CustomPreset[]): void {
  const payload = presets.map((preset) => ({
    ...preset,
    version: CURRENT_VERSION,
  }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export function saveCustomPreset(name: string, inputs: MotorInputs): void {
  const presets = loadCustomPresets();
  const idx = presets.findIndex((p) => p.name === name);
  const normalizedInputs = normalizeMotorInputs(inputs);
  if (idx >= 0) {
    presets[idx] = { name, inputs: normalizedInputs };
  } else {
    presets.push({ name, inputs: normalizedInputs });
  }
  persist(presets);
}

export function deleteCustomPreset(name: string): void {
  const presets = loadCustomPresets().filter((p) => p.name !== name);
  persist(presets);
}
