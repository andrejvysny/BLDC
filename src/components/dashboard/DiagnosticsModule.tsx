import { useState } from "react";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type { OperatingPointResult } from "@/engine/compute-losses-at";
import { BHCurve } from "@/components/visualizations/BHCurve";
import { ReluctanceNetwork } from "@/components/visualizations/ReluctanceNetwork";
import { SystemBlockDiagram } from "@/components/visualizations/SystemBlockDiagram";
import { CommutationTimingDiagram } from "@/components/visualizations/CommutationTimingDiagram";
import { LossBreakdown } from "@/components/visualizations/LossBreakdown";
import { TerminationSchematic } from "@/components/visualizations/TerminationSchematic";
import { WindingConnectionDiagram } from "@/components/visualizations/WindingConnectionDiagram";
import { TerminationComparisonCard } from "@/components/visualizations/TerminationComparisonCard";
import { MagneticsSummary } from "@/components/results/MagneticsSummary";
import { ToggleSwitch } from "@/components/inputs/controls/ToggleSwitch";
import { PerformanceSummary } from "../results/PerformanceSummary";
import { KeyMotorConstants } from "../results/KeyMotorConstants";

interface DiagnosticsModuleProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  rotorAngle: number;
  onRotorAngleChange: (angle: number) => void;
  onTerminationChange: (termination: "wye" | "delta") => void;
  operatingPointLosses: OperatingPointResult;
}

const cardClass =
  "rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg";
const innerClass = "rounded-2xl border border-slate-800 bg-slate-950/70 p-4";

const TIMING_OPTIONS = [
  { value: "6step", label: "6-step" },
  { value: "sine", label: "Sine / FOC" },
];

export function DiagnosticsModule({
  inputs,
  derived,
  rotorAngle,
  onRotorAngleChange,
  onTerminationChange,
  operatingPointLosses,
}: DiagnosticsModuleProps) {
  const [timingMode, setTimingMode] = useState<"6step" | "sine">("6step");

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-slate-100">
          Diagnostics Board
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Engineering diagnostics at equal prominence.
        </p>
      </div>

      {/* Row 1: Star/Delta (2/3) + B-H Curve (1/3) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className={`xl:col-span-2 ${cardClass}`}>
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-200">
              Star vs Delta Comparison
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Analytical comparison for the same physical winding re-terminated
              as Y or Δ.
            </p>
          </div>
          <div className={`h-[420px] ${innerClass}`}>
            <TerminationComparisonCard
              derived={derived}
              onTerminationChange={onTerminationChange}
            />
          </div>
        </div>

        <div className={cardClass}>
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-200">B-H Curve</h3>
            <p className="mt-1 text-xs text-slate-500">
              Recoil line, operating point, and demag warning at a glance.
            </p>
          </div>
          <div className={`h-[420px] ${innerClass}`}>
            <BHCurve inputs={inputs} derived={derived} />
          </div>
        </div>
      </div>

      {/* Row 3: 2-col — Termination Schematic, Winding Connection */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className={cardClass}>
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-200">
              Termination Schematic
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Active star/delta wiring shown separately so the branch topology
              stays readable.
            </p>
          </div>
          <div className={`h-[520px] ${innerClass}`}>
            <TerminationSchematic derived={derived} />
          </div>
        </div>

        <div className={cardClass}>
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-200">
              Winding Connection
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Unrolled slot occupancy plus ordered branch paths sized so every
              phase remains fully visible.
            </p>
          </div>
          <div className={`min-h-[520px] ${innerClass}`}>
            <WindingConnectionDiagram derived={derived} />
          </div>
        </div>
      </div>

      {/* Row 3: Drive Electronics (1/2) + Commutation Timing (1/2) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className={cardClass}>
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-200">
              Drive Electronics
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              System block diagram with controller relationships.
            </p>
          </div>
          <div className={`h-[400px] ${innerClass}`}>
            <SystemBlockDiagram inputs={inputs} derived={derived} />
          </div>
        </div>

        <div className={cardClass}>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-200">
                Commutation Timing
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Hall signals and commanded phase states.
              </p>
            </div>
            <ToggleSwitch
              label="Mode"
              options={TIMING_OPTIONS}
              value={timingMode}
              onChange={(value) => setTimingMode(value as "6step" | "sine")}
            />
          </div>
          <div className={`h-[420px] ${innerClass}`}>
            <CommutationTimingDiagram
              rotorAngle={rotorAngle}
              onRotorAngleChange={onRotorAngleChange}
              timingMode={timingMode}
            />
          </div>
        </div>
      </div>

      {/* Row 2: Reluctance Network (2/3) + Loss Breakdown (1/3) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className={`xl:col-span-2 ${cardClass}`}>
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-200">
              Reluctance Network
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Per-pole magnetic path equivalent circuit.
            </p>
          </div>
          <div className={`h-[520px] ${innerClass}`}>
            <ReluctanceNetwork inputs={inputs} derived={derived} />
          </div>
        </div>

        <div className={cardClass}>
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-200">
              Loss Breakdown
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Uses the currently selected operating point from the main
              performance chart.
            </p>
          </div>
          <div className={`h-[520px] ${innerClass}`}>
            <LossBreakdown
              inputs={inputs}
              derived={derived}
              operatingPointLosses={operatingPointLosses}
              chartHeight={300}
            />
          </div>
        </div>
      </div>
      {/* Inline magnetics summary */}
      <MagneticsSummary derived={derived} variant="inline" />
      <div className="mt-4 space-y-3">
        <KeyMotorConstants inputs={inputs} derived={derived} variant="inline" />
        <PerformanceSummary derived={derived} variant="inline" />
      </div>
    </section>
  );
}
