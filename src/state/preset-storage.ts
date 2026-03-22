import type { MotorInputs } from "@/types";
import { normalizeMotorInputs } from "./normalize-inputs";

const STORAGE_KEY = "bldc-sim-custom-presets";

interface CustomPreset {
  name: string;
  inputs: MotorInputs;
}

export function loadCustomPresets(): CustomPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{
      name?: unknown;
      inputs?: Partial<MotorInputs>;
    }>;
    return parsed
      .filter((preset) => typeof preset.name === "string" && preset.inputs)
      .map((preset) => ({
        name: preset.name as string,
        inputs: normalizeMotorInputs(preset.inputs ?? {}),
      }));
  } catch {
    return [];
  }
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
  localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
}

export function deleteCustomPreset(name: string): void {
  const presets = loadCustomPresets().filter((p) => p.name !== name);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
}
