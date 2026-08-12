import { useState } from "react";
import type { Dispatch } from "react";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type { InputConstraints } from "@/types/constraints";
import type { InputAction } from "@/state/reducer";

import { ToggleSwitch } from "@/components/inputs/controls/ToggleSwitch";
import { ChangePreviewDialog } from "@/components/inputs/controls/ChangePreviewDialog";
import { DimensionsSection } from "@/components/inputs/DimensionsSection";
import { MagnetSection } from "@/components/inputs/MagnetSection";
import { WindingSection } from "@/components/inputs/WindingSection";
import { StatorSection } from "@/components/inputs/StatorSection";
import { GeometryOverrides } from "@/components/inputs/controls/GeometryOverrides";

import { MotorCrossSection } from "@/components/visualizations/MotorCrossSection";
import { GeometrySummary } from "@/components/results/GeometrySummary";
import { DxfExportButton } from "@/components/export/DxfExportButton";
import { computeAll } from "@/engine";

const TOPOLOGY_OPTIONS = [
  { value: "slotted", label: "Slotted" },
  { value: "slotless", label: "Slotless" },
];

const LAYER_OPTIONS = [
  { value: "1", label: "1-Layer" },
  { value: "2", label: "2-Layer" },
];

function formatVal(n: number, decimals: number): string {
  return n.toFixed(decimals);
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
  ];
}

interface GeometryModuleProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  constraints: InputConstraints;
  dispatch: Dispatch<InputAction>;
  rotorAngle: number;
}

export function GeometryModule({
  inputs,
  derived,
  constraints,
  dispatch,
  rotorAngle,
}: GeometryModuleProps) {
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );

  function handleTopologyChange(value: string) {
    const nextInputs: MotorInputs = {
      ...inputs,
      topology: value as MotorInputs["topology"],
    };
    const nextDerived = computeAll(nextInputs);
    setPendingAction({
      title: `Switch topology to ${value}`,
      changes: buildDerivedChanges(derived, nextDerived),
      action: () =>
        dispatch({
          type: "SET_FIELD",
          field: "topology",
          value: value as MotorInputs["topology"],
        }),
    });
  }

  function handleLayersChange(value: string) {
    const layers = parseInt(value, 10) as MotorInputs["windingLayers"];
    const nextInputs: MotorInputs = { ...inputs, windingLayers: layers };
    const nextDerived = computeAll(nextInputs);
    setPendingAction({
      title: `Switch to ${value}-layer winding`,
      changes: buildDerivedChanges(derived, nextDerived),
      action: () =>
        dispatch({ type: "SET_FIELD", field: "windingLayers", value: layers }),
    });
  }

  function applyPending() {
    pendingAction?.action();
    setPendingAction(null);
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg">
      <div className="border-b border-slate-800 pb-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Motor Geometry
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Primary rotor/stator workspace for topology, magnets, winding, and
              geometry overrides.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2">
            <div className="flex flex-wrap items-center gap-3">
              <ToggleSwitch
                options={TOPOLOGY_OPTIONS}
                value={inputs.topology}
                onChange={handleTopologyChange}
                label="Topology"
              />
              <ToggleSwitch
                options={LAYER_OPTIONS}
                value={String(inputs.windingLayers)}
                onChange={handleLayersChange}
                label="Layers"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] xl:items-stretch">
        <div className="min-w-0">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 sm:p-5">
            <div className="mx-auto flex aspect-square min-h-[320px] w-full max-w-[900px] items-center justify-center sm:min-h-[420px] 2xl:min-h-[600px]">
              <MotorCrossSection
                inputs={inputs}
                derived={derived}
                rotorAngle={rotorAngle}
              />
            </div>
            <div className="mt-2 flex justify-end">
              <DxfExportButton inputs={inputs} derived={derived} />
            </div>
          </div>
        </div>

        <div className="min-h-0">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-slate-200">
                Geometry Controls
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Scroll this rail independently when the geometry form exceeds
                the visible height.
              </p>
            </div>
            <div className="space-y-3 xl:max-h-[calc(100vh-10rem)] xl:overflow-y-auto xl:pr-2">
              <DimensionsSection
                inputs={inputs}
                constraints={constraints}
                dispatch={dispatch}
              />
              <MagnetSection
                inputs={inputs}
                constraints={constraints}
                dispatch={dispatch}
              />
              <WindingSection
                inputs={inputs}
                constraints={constraints}
                dispatch={dispatch}
              />
              <StatorSection
                inputs={inputs}
                constraints={constraints}
                dispatch={dispatch}
              />
              <GeometryOverrides
                inputs={inputs}
                derived={{
                  statorCenterBoreODAuto: derived.statorCenterBoreODAuto,
                  slotDepthAuto: derived.slotDepthAuto,
                  toothWidthAuto: derived.toothWidthAuto,
                  statorYokeAuto: derived.statorYokeAuto,
                  rotorBackIronAuto: derived.rotorBackIronAuto,
                  slotIsthmusHeightAuto: derived.slotIsthmusHeightAuto,
                  slotWedgeHeightAuto: derived.slotWedgeHeightAuto,
                }}
                dispatch={dispatch}
                constraints={constraints}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <GeometrySummary derived={derived} variant="inline" />
      </div>

      <ChangePreviewDialog
        isOpen={pendingAction !== null}
        title={pendingAction?.title ?? ""}
        changes={pendingAction?.changes ?? []}
        onApply={applyPending}
        onCancel={() => setPendingAction(null)}
      />
    </section>
  );
}
