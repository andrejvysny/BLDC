import { useState } from "react";
import type { Dispatch } from "react";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type { InputAction } from "@/state/reducer";

import { ChangePreviewDialog } from "@/components/inputs/controls/ChangePreviewDialog";
import { PRESETS, presetToInputs } from "@/data/presets";
import { computeAll } from "@/engine";
import {
  loadCustomPresets,
  saveCustomPreset,
  deleteCustomPreset,
} from "@/state/preset-storage";
import { ReportLauncher } from "@/components/report/ReportLauncher";

interface HeaderProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  dispatch: Dispatch<InputAction>;
  activeTab: "learn" | "simulator" | "guide";
  onTabChange: (tab: "learn" | "simulator" | "guide") => void;
}

interface ChangeEntry {
  label: string;
  before: string;
  after: string;
  delta?: string;
}

interface PendingAction {
  title: string;
  changes: ChangeEntry[];
  action: () => void;
}

function formatVal(n: number, decimals: number): string {
  return n.toFixed(decimals);
}

function buildDerivedChanges(
  before: MotorDerived,
  after: MotorDerived,
): ChangeEntry[] {
  return [
    {
      label: "Bg (T)",
      before: formatVal(before.Bg, 3),
      after: formatVal(after.Bg, 3),
      delta: formatVal(after.Bg - before.Bg, 3),
    },
    {
      label: "L_phase (uH)",
      before: formatVal(before.phaseInductance_H * 1e6, 2) + " µH",
      after: formatVal(after.phaseInductance_H * 1e6, 2) + " µH",
      delta: formatVal(
        (after.phaseInductance_H - before.phaseInductance_H) * 1e6,
        2,
      ),
    },
    {
      label: "Kv_ll (rpm/V)",
      before: formatVal(before.kvLlRpmPerV, 1),
      after: formatVal(after.kvLlRpmPerV, 1),
      delta: formatVal(after.kvLlRpmPerV - before.kvLlRpmPerV, 1),
    },
    {
      label: "Efficiency (%)",
      before: formatVal(before.efficiency_pct, 1),
      after: formatVal(after.efficiency_pct, 1),
      delta: formatVal(after.efficiency_pct - before.efficiency_pct, 1),
    },
    {
      label: "Cogging (mNm)",
      before: formatVal(before.coggingTorque_Nm * 1000, 2),
      after: formatVal(after.coggingTorque_Nm * 1000, 2),
      delta: formatVal(
        (after.coggingTorque_Nm - before.coggingTorque_Nm) * 1000,
        2,
      ),
    },
  ];
}

export function Header({
  inputs,
  derived,
  dispatch,
  activeTab,
  onTabChange,
}: HeaderProps) {
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );
  const [customPresets, setCustomPresets] = useState(() => loadCustomPresets());

  function handlePresetChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const key = e.target.value;
    if (key === "custom") return;

    // Check built-in presets first
    const builtIn = PRESETS[key];
    if (builtIn) {
      const presetInputs = presetToInputs(builtIn);
      const nextDerived = computeAll(presetInputs);
      setPendingAction({
        title: `Load preset: ${builtIn.label}`,
        changes: buildDerivedChanges(derived, nextDerived),
        action: () => dispatch({ type: "LOAD_PRESET", preset: presetInputs }),
      });
      return;
    }

    // Check custom presets
    const custom = customPresets.find((p) => p.name === key);
    if (custom) {
      const nextDerived = computeAll(custom.inputs);
      setPendingAction({
        title: `Load preset: ${custom.name}`,
        changes: buildDerivedChanges(derived, nextDerived),
        action: () => dispatch({ type: "LOAD_PRESET", preset: custom.inputs }),
      });
    }
  }

  function handleSaveCustom() {
    const name = window.prompt("Preset name:");
    if (!name || !name.trim()) return;
    saveCustomPreset(name.trim(), inputs);
    setCustomPresets(loadCustomPresets());
  }

  function handleDeleteCustom(name: string, e: React.MouseEvent) {
    e.stopPropagation();
    deleteCustomPreset(name);
    setCustomPresets(loadCustomPresets());
  }

  function applyPending() {
    pendingAction?.action();
    setPendingAction(null);
  }

  return (
    <>
      <header className="flex items-center justify-between bg-slate-800 border-b border-slate-700 px-4 py-2 gap-4 flex-wrap">
        <h1 className="text-lg font-bold text-slate-100 shrink-0">
          BLDC Motor Design Simulator
        </h1>

        {/* Tab toggle */}
        <div className="flex items-center rounded-full bg-slate-900/70 p-0.5 border border-slate-700">
          <button
            type="button"
            onClick={() => onTabChange("learn")}
            className={`px-4 py-1 text-xs font-medium rounded-full transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 ${
              activeTab === "learn"
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
            aria-pressed={activeTab === "learn"}
          >
            Learn
          </button>
          <button
            type="button"
            onClick={() => onTabChange("simulator")}
            className={`px-4 py-1 text-xs font-medium rounded-full transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 ${
              activeTab === "simulator"
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
            aria-pressed={activeTab === "simulator"}
          >
            Design
          </button>
          <button
            type="button"
            onClick={() => onTabChange("guide")}
            className={`px-4 py-1 text-xs font-medium rounded-full transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 ${
              activeTab === "guide"
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
            aria-pressed={activeTab === "guide"}
          >
            Design Guide
          </button>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1">
            <select
              className="bg-slate-700 border border-slate-600 text-slate-200 text-xs rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
              onChange={handlePresetChange}
              defaultValue="custom"
              aria-label="Load preset"
            >
              <option value="custom">Custom</option>
              {Object.entries(PRESETS).map(([key, preset]) => (
                <option key={key} value={key}>
                  {preset.label}
                </option>
              ))}
              {customPresets.length > 0 && (
                <optgroup label="Saved">
                  {customPresets.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <button
              type="button"
              onClick={handleSaveCustom}
              className="px-2 py-1 text-xs rounded bg-slate-700 border border-slate-600 text-slate-300 hover:bg-slate-600 transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500"
              aria-label="Save current settings as preset"
              title="Save current settings as preset"
            >
              Save
            </button>
            {customPresets.length > 0 && (
              <div className="flex flex-col gap-0.5">
                {customPresets.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={(e) => handleDeleteCustom(p.name, e)}
                    className="px-1 py-0.5 text-xs rounded bg-slate-700 border border-slate-600 text-red-400 hover:bg-slate-600 transition-colors focus:outline-none focus:ring-1 focus:ring-red-500"
                    aria-label={`Delete preset ${p.name}`}
                    title={`Delete preset: ${p.name}`}
                  >
                    × {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <ReportLauncher inputs={inputs} derived={derived} />
        </div>
      </header>

      <ChangePreviewDialog
        isOpen={pendingAction !== null}
        title={pendingAction?.title ?? ""}
        changes={pendingAction?.changes ?? []}
        onApply={applyPending}
        onCancel={() => setPendingAction(null)}
      />
    </>
  );
}
