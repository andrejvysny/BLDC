import type { MotorInputs } from "./motor-inputs";
import type { MagnetGradeKey, AWGKey, SteelGradeKey } from "./data-types";

// --- Guide parameter keys (subset of MotorInputs) ---

export const GUIDE_CONTINUOUS_PARAMS = [
  "motorOD",
  "stackLength",
  "magnetThickness",
  "magnetEmbrace",
  "airGap",
  "targetKv",
  "supplyVoltage",
  "currentDensity",
  "operatingTemp",
] as const;

export const GUIDE_DISCRETE_PARAMS = [
  "slotCount",
  "poleCount",
  "magnetGrade",
  "wireGauge",
  "windingLayers",
  "windingTermination",
] as const;

export type GuideContinuousParam = (typeof GUIDE_CONTINUOUS_PARAMS)[number];
export type GuideDiscreteParam = (typeof GUIDE_DISCRETE_PARAMS)[number];
export type GuideParamKey = GuideContinuousParam | GuideDiscreteParam;

// --- Output metrics ---

export const OUTPUT_METRIC_KEYS = [
  "efficiency_pct",
  "maxTorque_Nm",
  "peakPower_W",
  "kvLlRpmPerV",
  "Km",
  "phaseResistance_Ohm",
  "phaseInductance_H",
  "fillFactorRequired",
  "coggingTorque_Nm",
  "demagMargin_pct",
  "copperLoss_W",
  "ironLoss_W",
  "tempRise_C",
  "noLoadRPM",
  "operatingPointTorque_Nm",
] as const;

export type OutputMetricKey = (typeof OUTPUT_METRIC_KEYS)[number];

// --- Sensitivity ---

export interface ContinuousSensitivityEntry {
  kind: "continuous";
  param: GuideContinuousParam;
  /** % change in output per 10% change in input */
  deltas: Record<OutputMetricKey, number>;
}

export interface DiscreteSensitivityEntry {
  kind: "discrete";
  param: GuideDiscreteParam;
  stepLabel: string; // e.g. "12→18 slots"
  /** % change in output per step */
  deltas: Record<OutputMetricKey, number>;
}

export type SensitivityEntry =
  | ContinuousSensitivityEntry
  | DiscreteSensitivityEntry;

export interface SensitivityMatrix {
  continuous: ContinuousSensitivityEntry[];
  discrete: DiscreteSensitivityEntry[];
}

// --- Dependency graph ---

export type GraphCluster =
  | "geometry"
  | "magnetics"
  | "electrical"
  | "performance";

export interface GraphNode {
  id: string;
  label: string;
  cluster: GraphCluster;
  /** If this node maps to a tunable input */
  paramKey?: GuideParamKey;
  /** If this node maps to a derived output metric */
  metricKey?: OutputMetricKey;
  x: number;
  y: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  /** Base relationship — overridden at render time by sensitivity magnitude */
  sign: "positive" | "negative" | "variable";
}

export type NodeAnimState =
  | "idle"
  | "pulse"
  | "flash-positive"
  | "flash-negative";

// --- Snapshots ---

export interface GuideSnapshot {
  id: string;
  name: string;
  timestamp: number;
  inputs: MotorInputs;
  metrics: Record<OutputMetricKey, number>;
}

// --- Manufacturing profiles ---

export interface ParamConstraint {
  min?: number;
  max?: number;
  step?: number;
}

export interface ManufacturingProfile {
  id: string;
  name: string;
  description: string;
  constraints: Partial<Record<GuideParamKey, ParamConstraint>>;
  allowedMagnetGrades?: MagnetGradeKey[];
  allowedWireGauges?: AWGKey[];
  allowedSteelGrades?: SteelGradeKey[];
  allowedLayers?: (1 | 2)[];
  allowedTopologies?: ("slotted" | "slotless")[];
}

// --- Radar config ---

export interface RadarConfig {
  selectedAxes: OutputMetricKey[];
}

// --- Metric metadata ---

export interface MetricInfo {
  key: OutputMetricKey;
  label: string;
  unit: string;
  fixedMin: number;
  fixedMax: number;
  higherIsBetter: boolean;
}

// --- Guide param metadata ---

export interface GuideParamInfo {
  key: GuideParamKey;
  label: string;
  unit: string;
  cluster: GraphCluster;
  continuous: boolean;
}
