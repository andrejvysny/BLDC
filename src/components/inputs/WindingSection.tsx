import type { MotorInputs } from "@/types/motor-inputs";
import type { InputConstraints } from "@/types/constraints";
import type { InputAction } from "@/types/input-action";
import type { AWGKey } from "@/types/data-types";
import { AWG_TABLE } from "@/data/awg-table";
import { SLOT_POLE_DATA } from "@/data/slot-pole-data";
import { SLOT_POLE_SINGLE_LAYER } from "@/data/slot-pole-single-layer";
import { SliderInput } from "./controls/SliderInput";
import { SelectInput } from "./controls/SelectInput";
import { SectionCard } from "./controls/SectionCard";
import { ToggleSwitch } from "./controls/ToggleSwitch";

interface InputSectionProps {
  inputs: MotorInputs;
  constraints: InputConstraints;
  dispatch: React.Dispatch<InputAction>;
}

const SLOT_OPTIONS = [3, 6, 9, 12, 15, 18, 24].map((n) => ({
  value: String(n),
  label: String(n),
}));

const POLE_OPTIONS = [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28].map((n) => ({
  value: String(n),
  label: String(n),
}));

const AWG_OPTIONS = (Object.keys(AWG_TABLE) as AWGKey[]).map((key) => ({
  value: key,
  label: `${key} (${AWG_TABLE[key].diameter_mm}mm)`,
}));

const LAYER_OPTIONS = [1, 2].map((n) => ({
  value: String(n),
  label: String(n),
}));

const TERMINATION_OPTIONS = [
  { value: "wye", label: "Star / Y" },
  { value: "delta", label: "Delta / Δ" },
];

function SlotPoleIndicator({
  slots,
  poles,
  layers,
}: {
  slots: number;
  poles: number;
  layers: number;
}) {
  const key = `${slots}S${poles}P`;
  // Same table selection as engine step05 so the chip matches computed kw
  const table = layers === 1 ? SLOT_POLE_SINGLE_LAYER : SLOT_POLE_DATA;
  const entry = table[key];
  const notDivisibleBy3 = slots % 3 !== 0;

  if (notDivisibleBy3) {
    return (
      <span className="flex items-center gap-1 text-xs text-red-400">
        <span
          className="inline-block w-2 h-2 rounded-full bg-red-500"
          aria-hidden="true"
        />
        Slots not div by 3
      </span>
    );
  }

  if (entry && !entry.viable) {
    return (
      <span className="flex items-center gap-1 text-xs text-red-400">
        <span
          className="inline-block w-2 h-2 rounded-full bg-red-500"
          aria-hidden="true"
        />
        Not windable ({layers}-layer)
      </span>
    );
  }

  if (entry) {
    return (
      <span className="flex items-center gap-1 text-xs text-green-400">
        <span
          className="inline-block w-2 h-2 rounded-full bg-green-500"
          aria-hidden="true"
        />
        kw={entry.kw.toFixed(3)}
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1 text-xs text-yellow-400">
      <span
        className="inline-block w-2 h-2 rounded-full bg-yellow-500"
        aria-hidden="true"
      />
      Non-standard
    </span>
  );
}

export function WindingSection({
  inputs,
  constraints,
  dispatch,
}: InputSectionProps) {
  return (
    <SectionCard title="WINDING">
      <SliderInput
        label="Target Kv"
        unit="RPM/V"
        value={inputs.targetKv}
        min={constraints.targetKv.min}
        max={constraints.targetKv.max}
        step={constraints.targetKv.step}
        hint="Y design basis"
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "targetKv", value })
        }
      />

      <ToggleSwitch
        label="Termination"
        options={TERMINATION_OPTIONS}
        value={inputs.windingTermination}
        onChange={(value) =>
          dispatch({
            type: "SET_FIELD",
            field: "windingTermination",
            value: value as MotorInputs["windingTermination"],
          })
        }
      />

      <div className="flex items-end gap-2">
        <div className="flex-1">
          <SelectInput
            label="Slots"
            value={String(inputs.slotCount)}
            options={SLOT_OPTIONS}
            onChange={(value) =>
              dispatch({
                type: "SET_FIELD",
                field: "slotCount",
                value: Number(value),
              })
            }
          />
        </div>
        <div className="flex-1">
          <SelectInput
            label="Poles"
            value={String(inputs.poleCount)}
            options={POLE_OPTIONS}
            onChange={(value) =>
              dispatch({
                type: "SET_FIELD",
                field: "poleCount",
                value: Number(value),
              })
            }
          />
        </div>
      </div>

      <div className="mt-1">
        <SlotPoleIndicator
          slots={inputs.slotCount}
          poles={inputs.poleCount}
          layers={inputs.windingLayers}
        />
      </div>

      <div className="flex items-center gap-2 mt-2">
        <label className="flex items-center gap-1.5 cursor-pointer select-none text-xs text-zinc-400">
          <input
            type="checkbox"
            className="w-3.5 h-3.5 rounded border-zinc-600 bg-zinc-800 accent-indigo-500"
            checked={inputs.wireOverrideEnabled}
            onChange={(e) =>
              dispatch({
                type: "SET_FIELD",
                field: "wireOverrideEnabled",
                value: e.target.checked,
              })
            }
            aria-label="Override wire diameter"
          />
          Override
        </label>
      </div>

      {inputs.wireOverrideEnabled ? (
        <div className="mt-1">
          <label className="block text-xs text-zinc-400 mb-1">
            Wire Diameter (mm)
          </label>
          <input
            type="number"
            className="w-full rounded bg-zinc-800 border border-zinc-700 text-zinc-100 text-sm px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={inputs.wireDiameterOverride}
            min={constraints.wireDiameterOverride.min}
            max={constraints.wireDiameterOverride.max}
            step={constraints.wireDiameterOverride.step}
            onChange={(e) =>
              dispatch({
                type: "SET_FIELD",
                field: "wireDiameterOverride",
                value: parseFloat(e.target.value),
              })
            }
            aria-label="Wire diameter override in millimetres"
          />
        </div>
      ) : (
        <SelectInput
          label="Wire Gauge"
          value={inputs.wireGauge}
          options={AWG_OPTIONS}
          onChange={(value) =>
            dispatch({
              type: "SET_FIELD",
              field: "wireGauge",
              value: value as AWGKey,
            })
          }
        />
      )}

      <SelectInput
        label="Winding Layers"
        value={String(inputs.windingLayers)}
        options={LAYER_OPTIONS}
        onChange={(value) =>
          dispatch({
            type: "SET_FIELD",
            field: "windingLayers",
            value: Number(value) as 1 | 2,
          })
        }
      />
    </SectionCard>
  );
}
