import { useReducer, useMemo, useState } from "react";
import { inputReducer } from "@/state/reducer";
import { DEFAULT_INPUTS } from "@/state/defaults";
import { computeAll } from "@/engine";
import { computeConstraints } from "@/engine/constraints";
import { computeLossesAt } from "@/engine/compute-losses-at";

import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

import { GeometryModule } from "@/components/dashboard/GeometryModule";
import { PerformanceModule } from "@/components/dashboard/PerformanceModule";
import { DiagnosticsModule } from "@/components/dashboard/DiagnosticsModule";
import { KPIStrip } from "@/components/dashboard/KPIStrip";
import { WarningBanner } from "@/components/results/WarningBanner";

export default function App() {
  const [inputs, dispatch] = useReducer(inputReducer, DEFAULT_INPUTS);
  const derived = useMemo(() => computeAll(inputs), [inputs]);
  const constraints = useMemo(() => computeConstraints(inputs), [inputs]);
  const [rotorAngle, setRotorAngle] = useState(0);
  const [operatingSpeedFraction, setOperatingSpeedFraction] = useState(0.75);

  const operatingPointLosses = useMemo(
    () => computeLossesAt(derived, operatingSpeedFraction),
    [derived, operatingSpeedFraction],
  );

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      <Header inputs={inputs} derived={derived} dispatch={dispatch} />

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1920px] space-y-6 px-4 py-4">
          <KPIStrip inputs={inputs} derived={derived} />
          <WarningBanner derived={derived} />

          <GeometryModule
            inputs={inputs}
            derived={derived}
            constraints={constraints}
            dispatch={dispatch}
            rotorAngle={rotorAngle}
          />
          <PerformanceModule
            inputs={inputs}
            derived={derived}
            constraints={constraints}
            dispatch={dispatch}
            operatingSpeedFraction={operatingSpeedFraction}
            onOperatingPointChange={setOperatingSpeedFraction}
          />

          <DiagnosticsModule
            inputs={inputs}
            derived={derived}
            rotorAngle={rotorAngle}
            onRotorAngleChange={setRotorAngle}
            onTerminationChange={(value) =>
              dispatch({
                type: "SET_FIELD",
                field: "windingTermination",
                value,
              })
            }
            operatingPointLosses={operatingPointLosses}
          />
        </div>
      </main>

      <Footer inputs={inputs} derived={derived} />
    </div>
  );
}
