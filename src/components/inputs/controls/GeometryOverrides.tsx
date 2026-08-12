import { useState } from "react";
import type { Dispatch } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { MotorInputs, InputConstraints } from "@/types";
import type { InputAction } from "@/types/input-action";
import { SliderInput } from "./SliderInput";

interface GeometryOverridesProps {
  inputs: MotorInputs;
  derived: {
    statorCenterBoreODAuto: number;
    slotDepthAuto: number;
    toothWidthAuto: number;
    statorYokeAuto: number;
    rotorBackIronAuto: number;
    slotIsthmusHeightAuto: number;
    slotWedgeHeightAuto: number;
  };
  dispatch: Dispatch<InputAction>;
  constraints: InputConstraints;
}

interface OverrideRowProps {
  label: string;
  autoValue: number;
  overrideValue: number | null;
  unit: string;
  decimals: number;
  constraintRange: { min: number; max: number; step: number };
  onToggleAuto: (auto: boolean) => void;
  onChangeValue: (value: number) => void;
}

function OverrideRow({
  label,
  autoValue,
  overrideValue,
  unit,
  decimals,
  constraintRange,
  onToggleAuto,
  onChangeValue,
}: OverrideRowProps) {
  const isAuto = overrideValue === null;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id={`auto-${label}`}
          checked={isAuto}
          onChange={(e) => onToggleAuto(e.target.checked)}
          className="w-3 h-3 accent-blue-500"
          aria-label={`Auto-calculate ${label}`}
        />
        <label
          htmlFor={`auto-${label}`}
          className="text-xs text-slate-400 cursor-pointer"
        >
          Auto
        </label>
        {isAuto && (
          <span className="text-xs font-mono text-slate-500 ml-auto">
            {autoValue.toFixed(decimals)} {unit}
          </span>
        )}
      </div>
      {isAuto ? (
        <div className="opacity-40 pointer-events-none">
          <SliderInput
            label={label}
            value={autoValue}
            min={constraintRange.min}
            max={constraintRange.max}
            step={constraintRange.step}
            unit={unit}
            decimals={decimals}
            onChange={() => undefined}
          />
        </div>
      ) : (
        <SliderInput
          label={label}
          value={overrideValue ?? autoValue}
          min={constraintRange.min}
          max={constraintRange.max}
          step={constraintRange.step}
          unit={unit}
          decimals={decimals}
          onChange={onChangeValue}
        />
      )}
    </div>
  );
}

export function GeometryOverrides({
  inputs,
  derived,
  dispatch,
  constraints,
}: GeometryOverridesProps) {
  const [open, setOpen] = useState(false);

  function setOverride(
    field:
      | "statorCenterBoreOD"
      | "slotDepthOverride"
      | "toothWidthOverride"
      | "statorYokeOverride"
      | "rotorYokeOverride"
      | "slotIsthmusHeightOverride"
      | "slotWedgeHeightOverride",
    value: number | null,
  ) {
    dispatch({ type: "SET_FIELD", field, value });
  }

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-slate-300 hover:bg-slate-750 transition-colors focus:outline-none focus:ring-1 focus:ring-inset focus:ring-blue-500"
        aria-expanded={open}
      >
        <span>Advanced Geometry</span>
        {open ? (
          <ChevronDown size={14} className="text-slate-500" />
        ) : (
          <ChevronRight size={14} className="text-slate-500" />
        )}
      </button>

      {open && (
        <div className="px-3 pb-3 flex flex-col gap-4 border-t border-slate-700">
          <OverrideRow
            label="Center Bore OD"
            autoValue={derived.statorCenterBoreODAuto}
            overrideValue={inputs.statorCenterBoreOD}
            unit="mm"
            decimals={2}
            constraintRange={constraints.statorCenterBoreOD}
            onToggleAuto={(auto) =>
              setOverride(
                "statorCenterBoreOD",
                auto ? null : derived.statorCenterBoreODAuto,
              )
            }
            onChangeValue={(v) => setOverride("statorCenterBoreOD", v)}
          />
          <OverrideRow
            label="Slot Depth"
            autoValue={derived.slotDepthAuto}
            overrideValue={inputs.slotDepthOverride}
            unit="mm"
            decimals={2}
            constraintRange={constraints.slotDepthOverride}
            onToggleAuto={(auto) =>
              setOverride(
                "slotDepthOverride",
                auto ? null : derived.slotDepthAuto,
              )
            }
            onChangeValue={(v) => setOverride("slotDepthOverride", v)}
          />
          <OverrideRow
            label="Tooth Width"
            autoValue={derived.toothWidthAuto}
            overrideValue={inputs.toothWidthOverride}
            unit="mm"
            decimals={2}
            constraintRange={constraints.toothWidthOverride}
            onToggleAuto={(auto) =>
              setOverride(
                "toothWidthOverride",
                auto ? null : derived.toothWidthAuto,
              )
            }
            onChangeValue={(v) => setOverride("toothWidthOverride", v)}
          />
          <OverrideRow
            label="Stator Yoke"
            autoValue={derived.statorYokeAuto}
            overrideValue={inputs.statorYokeOverride}
            unit="mm"
            decimals={2}
            constraintRange={constraints.statorYokeOverride}
            onToggleAuto={(auto) =>
              setOverride(
                "statorYokeOverride",
                auto ? null : derived.statorYokeAuto,
              )
            }
            onChangeValue={(v) => setOverride("statorYokeOverride", v)}
          />
          <OverrideRow
            label="Rotor Back Iron"
            autoValue={derived.rotorBackIronAuto}
            overrideValue={inputs.rotorYokeOverride}
            unit="mm"
            decimals={2}
            constraintRange={constraints.rotorYokeOverride}
            onToggleAuto={(auto) =>
              setOverride(
                "rotorYokeOverride",
                auto ? null : derived.rotorBackIronAuto,
              )
            }
            onChangeValue={(v) => setOverride("rotorYokeOverride", v)}
          />
          {inputs.topology === "slotted" && (
            <>
              <OverrideRow
                label="Slot Isthmus (Hs0)"
                autoValue={derived.slotIsthmusHeightAuto}
                overrideValue={inputs.slotIsthmusHeightOverride}
                unit="mm"
                decimals={2}
                constraintRange={constraints.slotIsthmusHeightOverride}
                onToggleAuto={(auto) =>
                  setOverride(
                    "slotIsthmusHeightOverride",
                    auto ? null : derived.slotIsthmusHeightAuto,
                  )
                }
                onChangeValue={(v) =>
                  setOverride("slotIsthmusHeightOverride", v)
                }
              />
              <OverrideRow
                label="Slot Wedge (Hs1)"
                autoValue={derived.slotWedgeHeightAuto}
                overrideValue={inputs.slotWedgeHeightOverride}
                unit="mm"
                decimals={2}
                constraintRange={constraints.slotWedgeHeightOverride}
                onToggleAuto={(auto) =>
                  setOverride(
                    "slotWedgeHeightOverride",
                    auto ? null : derived.slotWedgeHeightAuto,
                  )
                }
                onChangeValue={(v) => setOverride("slotWedgeHeightOverride", v)}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
