import type { Dispatch } from "react";
import type { MotorInputs } from "@/types/motor-inputs";
import type { GuideParamKey, GraphCluster } from "@/types/guide-types";
import type { InputAction } from "@/state/reducer";
import type { AWGKey, MagnetGradeKey } from "@/types/data-types";
import { GUIDE_PARAM_INFO } from "@/data/guide-metrics";
import { PROFILE_MAP } from "@/data/manufacturing-profiles";
import { SliderInput } from "@/components/inputs/controls/SliderInput";
import { SelectInput } from "@/components/inputs/controls/SelectInput";

interface GuideParameterRailProps {
  inputs: MotorInputs;
  dispatch: Dispatch<InputAction>;
  constraintProfileId: string;
  highlightedParam: GuideParamKey | null;
  onParamFocus: (param: GuideParamKey) => void;
}

interface SliderRange {
  min: number;
  max: number;
  step: number;
  decimals?: number;
}

const DEFAULT_RANGES: Partial<Record<GuideParamKey, SliderRange>> = {
  motorOD: { min: 20, max: 80, step: 0.5, decimals: 1 },
  stackLength: { min: 3, max: 30, step: 0.5, decimals: 1 },
  airGap: { min: 0.2, max: 3, step: 0.05, decimals: 2 },
  magnetThickness: { min: 1, max: 6, step: 0.1, decimals: 1 },
  magnetEmbrace: { min: 0.5, max: 0.98, step: 0.01, decimals: 2 },
  targetKv: { min: 50, max: 3000, step: 10, decimals: 0 },
  supplyVoltage: { min: 3.7, max: 51.8, step: 0.1, decimals: 1 },
  currentDensity: { min: 2, max: 20, step: 0.5, decimals: 1 },
  operatingTemp: { min: 25, max: 150, step: 5, decimals: 0 },
};

const SLOT_OPTIONS = [6, 9, 12, 18, 24, 36].map((v) => ({
  value: String(v),
  label: String(v),
}));

const POLE_OPTIONS = [4, 6, 8, 10, 12, 14, 16, 20, 22, 28, 42].map((v) => ({
  value: String(v),
  label: String(v),
}));

const ALL_MAGNET_GRADES: MagnetGradeKey[] = [
  "N35",
  "N42",
  "N48",
  "N52",
  "N35SH",
  "N42SH",
  "N45SH",
  "N52H",
  "N52SH",
];

const ALL_AWG_KEYS: AWGKey[] = [
  "AWG10",
  "AWG12",
  "AWG14",
  "AWG16",
  "AWG18",
  "AWG20",
  "AWG22",
  "AWG24",
  "AWG26",
  "AWG28",
  "AWG30",
  "AWG32",
  "AWG34",
  "AWG36",
];

const CLUSTER_LABELS: Record<GraphCluster, string> = {
  geometry: "Geometry",
  magnetics: "Magnetics",
  electrical: "Electrical",
  performance: "Performance",
};

const CLUSTER_ORDER: GraphCluster[] = ["geometry", "magnetics", "electrical"];

export function GuideParameterRail({
  inputs,
  dispatch,
  constraintProfileId,
  highlightedParam,
  onParamFocus,
}: GuideParameterRailProps) {
  const profile = PROFILE_MAP[constraintProfileId];

  function dispatchField(
    field: keyof MotorInputs,
    value: MotorInputs[keyof MotorInputs],
  ) {
    dispatch({ type: "SET_FIELD", field, value });
  }

  function resolveRange(key: GuideParamKey): SliderRange {
    const defaults = DEFAULT_RANGES[key] ?? { min: 0, max: 100, step: 1 };
    const override = profile?.constraints[key];
    return {
      min: override?.min ?? defaults.min,
      max: override?.max ?? defaults.max,
      step: override?.step ?? defaults.step,
      decimals: defaults.decimals,
    };
  }

  function magnetGradeOptions() {
    const allowed = profile?.allowedMagnetGrades ?? ALL_MAGNET_GRADES;
    return allowed.map((g) => ({ value: g, label: g }));
  }

  function wireGaugeOptions() {
    const allowed = profile?.allowedWireGauges ?? ALL_AWG_KEYS;
    return allowed.map((g) => ({ value: g, label: g }));
  }

  function layerOptions() {
    const allowed = profile?.allowedLayers ?? ([1, 2] as (1 | 2)[]);
    return allowed.map((l) => ({
      value: String(l),
      label: `${l} Layer${l > 1 ? "s" : ""}`,
    }));
  }

  const terminationOptions = [
    { value: "wye", label: "Wye (Y)" },
    { value: "delta", label: "Delta (Δ)" },
  ];

  const paramsByCluster = GUIDE_PARAM_INFO.reduce<
    Record<string, typeof GUIDE_PARAM_INFO>
  >((acc, p) => {
    if (!acc[p.cluster]) acc[p.cluster] = [];
    // acc[p.cluster] is guaranteed defined by the line above
    acc[p.cluster]!.push(p);
    return acc;
  }, {});

  function renderParam(info: (typeof GUIDE_PARAM_INFO)[number]) {
    const key = info.key;
    const isHighlighted = highlightedParam === key;
    const borderClass = isHighlighted
      ? "border-l-2 border-blue-500 pl-2"
      : "border-l-2 border-transparent pl-2";

    function wrapParam(child: React.ReactNode) {
      return (
        <div
          key={key}
          className={`${borderClass} transition-colors`}
          onClick={() => onParamFocus(key)}
        >
          {child}
        </div>
      );
    }

    if (info.continuous) {
      const range = resolveRange(key);
      return wrapParam(
        <SliderInput
          label={`${info.label}${info.unit ? ` (${info.unit})` : ""}`}
          value={inputs[key as keyof MotorInputs] as number}
          min={range.min}
          max={range.max}
          step={range.step}
          decimals={range.decimals}
          onChange={(v) => {
            onParamFocus(key);
            dispatchField(key as keyof MotorInputs, v);
          }}
        />,
      );
    }

    // Discrete params
    let options: { value: string; label: string }[];
    let currentValue: string;

    switch (key) {
      case "slotCount":
        options = SLOT_OPTIONS;
        currentValue = String(inputs.slotCount);
        break;
      case "poleCount":
        options = POLE_OPTIONS;
        currentValue = String(inputs.poleCount);
        break;
      case "magnetGrade":
        options = magnetGradeOptions();
        currentValue = inputs.magnetGrade;
        break;
      case "wireGauge":
        options = wireGaugeOptions();
        currentValue = inputs.wireGauge;
        break;
      case "windingLayers":
        options = layerOptions();
        currentValue = String(inputs.windingLayers);
        break;
      case "windingTermination":
        options = terminationOptions;
        currentValue = inputs.windingTermination;
        break;
      default:
        return null;
    }

    return wrapParam(
      <SelectInput
        label={info.label}
        value={currentValue}
        options={options}
        onChange={(v) => {
          onParamFocus(key);
          let parsed: MotorInputs[keyof MotorInputs];
          if (key === "slotCount" || key === "poleCount") {
            parsed = parseInt(v, 10) as MotorInputs[keyof MotorInputs];
          } else if (key === "windingLayers") {
            parsed = parseInt(v, 10) as 1 | 2;
          } else {
            parsed = v as MotorInputs[keyof MotorInputs];
          }
          dispatchField(key as keyof MotorInputs, parsed);
        }}
      />,
    );
  }

  return (
    <div className="flex flex-col gap-4 overflow-y-auto max-h-full bg-slate-800/50 rounded p-3">
      {CLUSTER_ORDER.map((cluster) => {
        const params = paramsByCluster[cluster];
        if (!params?.length) return null;
        return (
          <div key={cluster} className="flex flex-col gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {CLUSTER_LABELS[cluster]}
            </span>
            {params.map((p) => renderParam(p))}
          </div>
        );
      })}
    </div>
  );
}
