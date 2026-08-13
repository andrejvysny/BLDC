import type { MotorInputs } from "@/types/motor-inputs";
import type { InputConstraints } from "@/types/constraints";
import type { InputAction } from "@/types/input-action";
import { SliderInput } from "./controls/SliderInput";
import { SectionCard } from "./controls/SectionCard";

interface InputSectionProps {
  inputs: MotorInputs;
  constraints: InputConstraints;
  dispatch: React.Dispatch<InputAction>;
  /** Auto-computed rotor OD (magnet surface) for the inrunner override row */
  rotorODAuto?: number;
}

export function DimensionsSection({
  inputs,
  constraints,
  dispatch,
  rotorODAuto,
}: InputSectionProps) {
  const inrunner = inputs.rotorConfig === "inrunner";
  const rotorODIsAuto = inputs.rotorODOverride === null;
  return (
    <SectionCard title="DIMENSIONS">
      <SliderInput
        label="Motor OD"
        unit="mm"
        hint="bigger = more torque"
        value={inputs.motorOD}
        min={constraints.motorOD.min}
        max={constraints.motorOD.max}
        step={constraints.motorOD.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "motorOD", value })
        }
      />
      <SliderInput
        label="Stack Length"
        unit="mm"
        hint="longer = more torque & copper"
        value={inputs.stackLength}
        min={constraints.stackLength.min}
        max={constraints.stackLength.max}
        step={constraints.stackLength.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "stackLength", value })
        }
      />
      <SliderInput
        label="Air Gap"
        unit="mm"
        hint="smaller = stronger field"
        value={inputs.airGap}
        min={constraints.airGap.min}
        max={constraints.airGap.max}
        step={constraints.airGap.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "airGap", value })
        }
      />
      <SliderInput
        label={inrunner ? "Housing Thickness" : "Bell Thickness"}
        unit="mm"
        value={inputs.bellThickness}
        min={constraints.bellThickness.min}
        max={constraints.bellThickness.max}
        step={constraints.bellThickness.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "bellThickness", value })
        }
      />
      {inrunner && inputs.topology === "slotted" && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="auto-rotor-od"
              checked={rotorODIsAuto}
              onChange={(e) =>
                dispatch({
                  type: "SET_FIELD",
                  field: "rotorODOverride",
                  value: e.target.checked
                    ? null
                    : (rotorODAuto ??
                      (constraints.rotorODOverride.min +
                        constraints.rotorODOverride.max) /
                        2),
                })
              }
              className="w-3 h-3 accent-blue-500"
              aria-label="Auto-size rotor diameter"
            />
            <label
              htmlFor="auto-rotor-od"
              className="text-xs text-slate-400 cursor-pointer"
            >
              Auto rotor size
            </label>
            {rotorODIsAuto && rotorODAuto !== undefined && (
              <span className="text-xs font-mono text-slate-500 ml-auto">
                {rotorODAuto.toFixed(1)} mm
              </span>
            )}
          </div>
          <div
            className={
              rotorODIsAuto ? "opacity-40 pointer-events-none" : undefined
            }
          >
            <SliderInput
              label="Rotor OD"
              unit="mm"
              value={inputs.rotorODOverride ?? rotorODAuto ?? 10}
              min={constraints.rotorODOverride.min}
              max={constraints.rotorODOverride.max}
              step={constraints.rotorODOverride.step}
              onChange={(value) =>
                dispatch({
                  type: "SET_FIELD",
                  field: "rotorODOverride",
                  value,
                })
              }
            />
          </div>
        </div>
      )}
    </SectionCard>
  );
}
