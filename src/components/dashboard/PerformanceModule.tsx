import type { Dispatch } from "react";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type { InputConstraints } from "@/types/constraints";
import type { InputAction } from "@/state/reducer";

import { PerformanceCurves } from "@/components/visualizations/PerformanceCurves";
import { EfficiencyCurve } from "@/components/visualizations/EfficiencyCurve";
import { OperatingSection } from "@/components/inputs/OperatingSection";
interface PerformanceModuleProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  constraints: InputConstraints;
  dispatch: Dispatch<InputAction>;
  operatingSpeedFraction: number;
  onOperatingPointChange: (val: number) => void;
}

export function PerformanceModule({
  inputs,
  derived,
  constraints,
  dispatch,
  operatingSpeedFraction,
  onOperatingPointChange,
}: PerformanceModuleProps) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg">
      <div className="border-b border-slate-800 pb-4">
        <h2 className="text-base font-semibold text-slate-100">
          Operating Performance
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Compare the continuous operating point against the full speed range
          without leaving the main design workspace.
        </p>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-200">
              Torque-Speed &amp; Current-Speed
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Click anywhere on the curve to move the operating point and
              refresh the downstream diagnostics.
            </p>
          </div>
          <PerformanceCurves
            inputs={inputs}
            derived={derived}
            operatingSpeedFraction={operatingSpeedFraction}
            onOperatingPointChange={onOperatingPointChange}
            chartHeight={480}
          />
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-slate-200">
              Efficiency vs Speed
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Peak efficiency is highlighted so the chart stays legible at a
              glance.
            </p>
          </div>
          <EfficiencyCurve
            inputs={inputs}
            derived={derived}
            chartHeight={480}
          />
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-slate-200">
            Operating Conditions
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Battery, current density, and thermal assumptions.
          </p>
        </div>
        <OperatingSection
          inputs={inputs}
          constraints={constraints}
          dispatch={dispatch}
          compact
        />
      </div>

   
    </section>
  );
}
