import type { Dispatch } from "react";
import type { MotorInputs, MotorDerived } from "@/types";
import type { InputAction } from "@/state/reducer";
import { useSensitivity } from "@/hooks/useSensitivity";
import { useGuideState } from "@/hooks/useGuideState";
import { DependencyGraph } from "./DependencyGraph";
import { RadarCompare } from "./RadarCompare";
import { SensitivityBars } from "./SensitivityBars";
import { GuideCrossSection } from "./GuideCrossSection";
import { GuideParameterRail } from "./GuideParameterRail";
import { ConstraintProfileSelector } from "./ConstraintProfileSelector";
import { SnapshotPanel } from "./SnapshotPanel";

interface DesignGuideViewProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  dispatch: Dispatch<InputAction>;
}

export function DesignGuideView({
  inputs,
  derived,
  dispatch,
}: DesignGuideViewProps) {
  const sensitivity = useSensitivity(inputs, derived);
  const guide = useGuideState();

  function handleSaveSnapshot() {
    const name = window.prompt("Snapshot name:");
    if (!name?.trim()) return;
    guide.addSnapshot(name.trim(), inputs, derived);
  }

  return (
    <div className="flex flex-1 overflow-hidden h-[calc(100vh-48px)]">
      {/* Left sidebar — profile selector, params, snapshot panel */}
      <aside className="w-[260px] shrink-0 flex flex-col border-r border-slate-700">
        <div className="p-3 shrink-0">
          <ConstraintProfileSelector
            profileId={guide.constraintProfileId}
            onChange={guide.setConstraintProfileId}
          />
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          <GuideParameterRail
            inputs={inputs}
            dispatch={dispatch}
            constraintProfileId={guide.constraintProfileId}
            highlightedParam={guide.highlightedParam}
            onParamFocus={guide.setHighlightedParam}
          />
        </div>
        <div className="p-3 shrink-0 border-t border-slate-700">
          <SnapshotPanel
            snapshots={guide.snapshots}
            overlayIds={guide.overlayIds}
            onSave={handleSaveSnapshot}
            onDelete={guide.removeSnapshot}
            onToggleOverlay={guide.toggleOverlay}
          />
        </div>
      </aside>

      {/* Center — graph + bottom panels */}
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        {/* Dependency graph (large) */}
        <div className="flex-1 p-3 min-h-0">
          <DependencyGraph
            inputs={inputs}
            derived={derived}
            sensitivity={sensitivity}
            highlightedParam={guide.highlightedParam}
            onNodeClick={(param) => {
              // Toggle: click same node deselects, click different node switches
              const next = guide.highlightedParam === param ? null : param;
              guide.setHighlightedParam(next);
              if (next) guide.setSelectedSensitivityParam(next);
            }}
          />
        </div>

        {/* Bottom row: radar | sensitivity | cross-section */}
        <div className="grid grid-cols-3 gap-3 p-3 border-t border-slate-700 h-[380px] shrink-0">
          <div className="overflow-auto">
            <RadarCompare
              derived={derived}
              snapshots={guide.snapshots}
              overlayIds={guide.overlayIds}
              radarConfig={guide.radarConfig}
              onAxesChange={guide.updateRadarAxes}
            />
          </div>
          <div className="overflow-auto">
            <SensitivityBars
              sensitivity={sensitivity}
              selectedParam={guide.selectedSensitivityParam}
            />
          </div>
          <GuideCrossSection inputs={inputs} derived={derived} />
        </div>
      </div>
    </div>
  );
}
