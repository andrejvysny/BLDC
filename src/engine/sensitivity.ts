import type { MotorInputs } from "@/types";
import type { MotorDerived } from "@/types/motor-derived";
import type {
  SensitivityMatrix,
  ContinuousSensitivityEntry,
  DiscreteSensitivityEntry,
  GuideDiscreteParam,
  OutputMetricKey,
} from "@/types/guide-types";
import {
  GUIDE_CONTINUOUS_PARAMS,
  GUIDE_DISCRETE_PARAMS,
  OUTPUT_METRIC_KEYS,
} from "@/types/guide-types";
import { computeAll } from "./index";
import { MAGNET_GRADES } from "@/data/magnet-grades";
import { AWG_TABLE } from "@/data/awg-table";
import type { MagnetGradeKey, AWGKey } from "@/types/data-types";

const MAGNET_GRADE_ORDER: MagnetGradeKey[] = Object.keys(
  MAGNET_GRADES,
) as MagnetGradeKey[];
const AWG_ORDER: AWGKey[] = Object.keys(AWG_TABLE) as AWGKey[];

function getMetricValue(derived: MotorDerived, key: OutputMetricKey): number {
  return (derived as unknown as Record<string, number>)[key] ?? 0;
}

function computeDeltas(
  base: MotorDerived,
  perturbed: MotorDerived,
): Record<OutputMetricKey, number> {
  const result = {} as Record<OutputMetricKey, number>;
  for (const key of OUTPUT_METRIC_KEYS) {
    const baseVal = getMetricValue(base, key);
    const pertVal = getMetricValue(perturbed, key);
    if (baseVal === 0) {
      result[key] = pertVal === 0 ? 0 : 100;
    } else {
      result[key] = ((pertVal - baseVal) / Math.abs(baseVal)) * 100;
    }
  }
  return result;
}

function computeContinuous(
  inputs: MotorInputs,
  baseDerived: MotorDerived,
): ContinuousSensitivityEntry[] {
  return GUIDE_CONTINUOUS_PARAMS.map((param) => {
    const baseVal = inputs[param] as number;
    const h = Math.max(baseVal * 0.05, 0.001);

    const inputsPlus = { ...inputs, [param]: baseVal + h };
    const inputsMinus = { ...inputs, [param]: baseVal - h };

    let derivedPlus: MotorDerived;
    let derivedMinus: MotorDerived;
    try {
      derivedPlus = computeAll(inputsPlus);
    } catch {
      derivedPlus = baseDerived;
    }
    try {
      derivedMinus = computeAll(inputsMinus);
    } catch {
      derivedMinus = baseDerived;
    }

    // Central difference, normalized to "% change per 10% input change"
    const deltas = {} as Record<OutputMetricKey, number>;
    for (const key of OUTPUT_METRIC_KEYS) {
      const valPlus = getMetricValue(derivedPlus, key);
      const valMinus = getMetricValue(derivedMinus, key);
      const baseMetric = getMetricValue(baseDerived, key);
      if (baseMetric === 0 || baseVal === 0) {
        deltas[key] = 0;
      } else {
        const dOutput = valPlus - valMinus;
        const dInput = 2 * h;
        // Elasticity: (dO/O) / (dI/I) * 10% = percentage output change per 10% input change
        deltas[key] =
          (dOutput / Math.abs(baseMetric) / (dInput / Math.abs(baseVal))) * 10;
      }
    }

    return { kind: "continuous" as const, param, deltas };
  });
}

function stepDiscrete(
  inputs: MotorInputs,
  param: GuideDiscreteParam,
): { stepped: MotorInputs; label: string } | null {
  switch (param) {
    case "slotCount": {
      const options = [6, 9, 12, 18, 24, 36];
      const idx = options.indexOf(inputs.slotCount);
      const nextIdx = idx < options.length - 1 ? idx + 1 : idx - 1;
      if (nextIdx === idx) return null;
      return {
        stepped: { ...inputs, slotCount: options[nextIdx]! },
        label: `${inputs.slotCount}→${options[nextIdx]!} slots`,
      };
    }
    case "poleCount": {
      const options = [4, 6, 8, 10, 12, 14, 16, 20, 22, 28, 42];
      const idx = options.indexOf(inputs.poleCount);
      const nextIdx = idx < options.length - 1 ? idx + 1 : idx - 1;
      if (nextIdx === idx) return null;
      return {
        stepped: { ...inputs, poleCount: options[nextIdx]! },
        label: `${inputs.poleCount}→${options[nextIdx]!} poles`,
      };
    }
    case "magnetGrade": {
      const idx = MAGNET_GRADE_ORDER.indexOf(inputs.magnetGrade);
      const nextIdx = idx < MAGNET_GRADE_ORDER.length - 1 ? idx + 1 : idx - 1;
      if (nextIdx === idx) return null;
      return {
        stepped: { ...inputs, magnetGrade: MAGNET_GRADE_ORDER[nextIdx]! },
        label: `${inputs.magnetGrade}→${MAGNET_GRADE_ORDER[nextIdx]!}`,
      };
    }
    case "wireGauge": {
      const idx = AWG_ORDER.indexOf(inputs.wireGauge);
      const nextIdx = idx < AWG_ORDER.length - 1 ? idx + 1 : idx - 1;
      if (nextIdx === idx) return null;
      return {
        stepped: { ...inputs, wireGauge: AWG_ORDER[nextIdx]! },
        label: `${inputs.wireGauge}→${AWG_ORDER[nextIdx]!}`,
      };
    }
    case "windingLayers": {
      const next = inputs.windingLayers === 1 ? 2 : 1;
      return {
        stepped: { ...inputs, windingLayers: next as 1 | 2 },
        label: `${inputs.windingLayers}→${next} layers`,
      };
    }
    case "windingTermination": {
      const next = inputs.windingTermination === "wye" ? "delta" : "wye";
      return {
        stepped: { ...inputs, windingTermination: next },
        label: `${inputs.windingTermination}→${next}`,
      };
    }
    default:
      return null;
  }
}

function computeDiscrete(
  inputs: MotorInputs,
  baseDerived: MotorDerived,
): DiscreteSensitivityEntry[] {
  const results: DiscreteSensitivityEntry[] = [];

  for (const param of GUIDE_DISCRETE_PARAMS) {
    const step = stepDiscrete(inputs, param);
    if (!step) continue;

    let steppedDerived: MotorDerived;
    try {
      steppedDerived = computeAll(step.stepped);
    } catch {
      continue;
    }

    results.push({
      kind: "discrete",
      param,
      stepLabel: step.label,
      deltas: computeDeltas(baseDerived, steppedDerived),
    });
  }

  return results;
}

export function computeSensitivityMatrix(
  inputs: MotorInputs,
  baseDerived: MotorDerived,
): SensitivityMatrix {
  return {
    continuous: computeContinuous(inputs, baseDerived),
    discrete: computeDiscrete(inputs, baseDerived),
  };
}
