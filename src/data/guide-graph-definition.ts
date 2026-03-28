import type { GraphNode, GraphEdge } from "@/types/guide-types";

// Viewbox: 900 x 560. Top-to-bottom flow:
//   Top row: Geometry (left) | Magnetics + Electrical (right)
//   Bottom:  Performance spanning full width (5 cols × 3 rows)
// All edges flow downward → minimal crossings.

// --- Geometry cluster (top-left): 5 nodes, 3+2 ---
const GEO_X = 70;
const GEO_Y = 50;

// --- Magnetics cluster (top-right): 3 nodes in 1 row ---
const MAG_X = 440;
const MAG_Y = 50;

// --- Electrical cluster (below magnetics): 7 nodes, 3+4 ---
const ELE_X = 440;
const ELE_Y = 130;

// --- Performance cluster (bottom, full width): 15 nodes, 5+5+5 ---
const PERF_X = 70;
const PERF_Y = 310;
const PERF_COL = 155;

const COL_SPACE = 120;
const ROW_SPACE = 50;

export const GRAPH_NODES: GraphNode[] = [
  // Geometry inputs
  {
    id: "motorOD",
    label: "Motor OD",
    cluster: "geometry",
    paramKey: "motorOD",
    x: GEO_X,
    y: GEO_Y,
  },
  {
    id: "stackLength",
    label: "Stack Length",
    cluster: "geometry",
    paramKey: "stackLength",
    x: GEO_X + COL_SPACE,
    y: GEO_Y,
  },
  {
    id: "airGap",
    label: "Air Gap",
    cluster: "geometry",
    paramKey: "airGap",
    x: GEO_X + COL_SPACE * 2,
    y: GEO_Y,
  },
  {
    id: "slotCount",
    label: "Slots",
    cluster: "geometry",
    paramKey: "slotCount",
    x: GEO_X,
    y: GEO_Y + ROW_SPACE,
  },
  {
    id: "poleCount",
    label: "Poles",
    cluster: "geometry",
    paramKey: "poleCount",
    x: GEO_X + COL_SPACE,
    y: GEO_Y + ROW_SPACE,
  },

  // Magnetics inputs
  {
    id: "magnetGrade",
    label: "Magnet Grade",
    cluster: "magnetics",
    paramKey: "magnetGrade",
    x: MAG_X,
    y: MAG_Y,
  },
  {
    id: "magnetThickness",
    label: "Mag. Thick.",
    cluster: "magnetics",
    paramKey: "magnetThickness",
    x: MAG_X + COL_SPACE,
    y: MAG_Y,
  },
  {
    id: "magnetEmbrace",
    label: "Embrace",
    cluster: "magnetics",
    paramKey: "magnetEmbrace",
    x: MAG_X + COL_SPACE * 2,
    y: MAG_Y,
  },

  // Electrical inputs
  {
    id: "wireGauge",
    label: "Wire Gauge",
    cluster: "electrical",
    paramKey: "wireGauge",
    x: ELE_X,
    y: ELE_Y,
  },
  {
    id: "windingLayers",
    label: "Layers",
    cluster: "electrical",
    paramKey: "windingLayers",
    x: ELE_X + COL_SPACE,
    y: ELE_Y,
  },
  {
    id: "windingTermination",
    label: "Term.",
    cluster: "electrical",
    paramKey: "windingTermination",
    x: ELE_X + COL_SPACE * 2,
    y: ELE_Y,
  },
  {
    id: "targetKv",
    label: "Target Kv",
    cluster: "electrical",
    paramKey: "targetKv",
    x: ELE_X,
    y: ELE_Y + ROW_SPACE,
  },
  {
    id: "supplyVoltage",
    label: "Supply V",
    cluster: "electrical",
    paramKey: "supplyVoltage",
    x: ELE_X + COL_SPACE,
    y: ELE_Y + ROW_SPACE,
  },
  {
    id: "currentDensity",
    label: "J density",
    cluster: "electrical",
    paramKey: "currentDensity",
    x: ELE_X + COL_SPACE * 2,
    y: ELE_Y + ROW_SPACE,
  },
  {
    id: "operatingTemp",
    label: "Op. Temp",
    cluster: "electrical",
    paramKey: "operatingTemp",
    x: ELE_X + COL_SPACE * 3,
    y: ELE_Y + ROW_SPACE,
  },

  // Performance outputs — 3 rows × 5 cols
  {
    id: "efficiency_pct",
    label: "Efficiency",
    cluster: "performance",
    metricKey: "efficiency_pct",
    x: PERF_X,
    y: PERF_Y,
  },
  {
    id: "maxTorque_Nm",
    label: "Max Torque",
    cluster: "performance",
    metricKey: "maxTorque_Nm",
    x: PERF_X + PERF_COL,
    y: PERF_Y,
  },
  {
    id: "peakPower_W",
    label: "Peak Power",
    cluster: "performance",
    metricKey: "peakPower_W",
    x: PERF_X + PERF_COL * 2,
    y: PERF_Y,
  },
  {
    id: "kvLlRpmPerV",
    label: "Kv",
    cluster: "performance",
    metricKey: "kvLlRpmPerV",
    x: PERF_X + PERF_COL * 3,
    y: PERF_Y,
  },
  {
    id: "Km",
    label: "Km",
    cluster: "performance",
    metricKey: "Km",
    x: PERF_X + PERF_COL * 4,
    y: PERF_Y,
  },

  {
    id: "phaseResistance_Ohm",
    label: "Phase R",
    cluster: "performance",
    metricKey: "phaseResistance_Ohm",
    x: PERF_X,
    y: PERF_Y + ROW_SPACE,
  },
  {
    id: "phaseInductance_H",
    label: "Phase L",
    cluster: "performance",
    metricKey: "phaseInductance_H",
    x: PERF_X + PERF_COL,
    y: PERF_Y + ROW_SPACE,
  },
  {
    id: "fillFactorRequired",
    label: "Fill Factor",
    cluster: "performance",
    metricKey: "fillFactorRequired",
    x: PERF_X + PERF_COL * 2,
    y: PERF_Y + ROW_SPACE,
  },
  {
    id: "copperLoss_W",
    label: "Cu Loss",
    cluster: "performance",
    metricKey: "copperLoss_W",
    x: PERF_X + PERF_COL * 3,
    y: PERF_Y + ROW_SPACE,
  },
  {
    id: "ironLoss_W",
    label: "Fe Loss",
    cluster: "performance",
    metricKey: "ironLoss_W",
    x: PERF_X + PERF_COL * 4,
    y: PERF_Y + ROW_SPACE,
  },

  {
    id: "tempRise_C",
    label: "Temp Rise",
    cluster: "performance",
    metricKey: "tempRise_C",
    x: PERF_X,
    y: PERF_Y + ROW_SPACE * 2,
  },
  {
    id: "coggingTorque_Nm",
    label: "Cogging",
    cluster: "performance",
    metricKey: "coggingTorque_Nm",
    x: PERF_X + PERF_COL,
    y: PERF_Y + ROW_SPACE * 2,
  },
  {
    id: "demagMargin_pct",
    label: "Demag Margin",
    cluster: "performance",
    metricKey: "demagMargin_pct",
    x: PERF_X + PERF_COL * 2,
    y: PERF_Y + ROW_SPACE * 2,
  },
  {
    id: "noLoadRPM",
    label: "No-Load RPM",
    cluster: "performance",
    metricKey: "noLoadRPM",
    x: PERF_X + PERF_COL * 3,
    y: PERF_Y + ROW_SPACE * 2,
  },
  {
    id: "operatingPointTorque_Nm",
    label: "Op. Torque",
    cluster: "performance",
    metricKey: "operatingPointTorque_Nm",
    x: PERF_X + PERF_COL * 4,
    y: PERF_Y + ROW_SPACE * 2,
  },
];

export const GRAPH_NODE_MAP = Object.fromEntries(
  GRAPH_NODES.map((n) => [n.id, n]),
) as Record<string, GraphNode>;

// Static causal edges — sign indicates typical correlation direction.
export const GRAPH_EDGES: GraphEdge[] = [
  // Geometry → Performance
  { source: "motorOD", target: "maxTorque_Nm", sign: "positive" },
  { source: "motorOD", target: "peakPower_W", sign: "positive" },
  { source: "motorOD", target: "Km", sign: "positive" },
  { source: "motorOD", target: "phaseInductance_H", sign: "positive" },
  { source: "stackLength", target: "maxTorque_Nm", sign: "positive" },
  { source: "stackLength", target: "peakPower_W", sign: "positive" },
  { source: "stackLength", target: "phaseResistance_Ohm", sign: "positive" },
  { source: "airGap", target: "efficiency_pct", sign: "negative" },
  { source: "airGap", target: "maxTorque_Nm", sign: "negative" },
  { source: "airGap", target: "coggingTorque_Nm", sign: "negative" },
  { source: "slotCount", target: "coggingTorque_Nm", sign: "variable" },
  { source: "slotCount", target: "fillFactorRequired", sign: "variable" },
  { source: "poleCount", target: "ironLoss_W", sign: "positive" },
  { source: "poleCount", target: "coggingTorque_Nm", sign: "variable" },
  { source: "poleCount", target: "kvLlRpmPerV", sign: "negative" },

  // Magnetics → Performance
  { source: "magnetGrade", target: "maxTorque_Nm", sign: "positive" },
  { source: "magnetGrade", target: "Km", sign: "positive" },
  { source: "magnetGrade", target: "efficiency_pct", sign: "positive" },
  { source: "magnetThickness", target: "maxTorque_Nm", sign: "positive" },
  { source: "magnetThickness", target: "demagMargin_pct", sign: "positive" },
  { source: "magnetThickness", target: "kvLlRpmPerV", sign: "negative" },
  { source: "magnetEmbrace", target: "maxTorque_Nm", sign: "positive" },
  { source: "magnetEmbrace", target: "coggingTorque_Nm", sign: "positive" },

  // Electrical → Performance
  { source: "wireGauge", target: "phaseResistance_Ohm", sign: "variable" },
  { source: "wireGauge", target: "fillFactorRequired", sign: "variable" },
  { source: "wireGauge", target: "copperLoss_W", sign: "variable" },
  { source: "windingLayers", target: "fillFactorRequired", sign: "positive" },
  { source: "windingLayers", target: "phaseResistance_Ohm", sign: "positive" },
  { source: "windingTermination", target: "kvLlRpmPerV", sign: "variable" },
  {
    source: "windingTermination",
    target: "phaseResistance_Ohm",
    sign: "variable",
  },
  { source: "targetKv", target: "kvLlRpmPerV", sign: "positive" },
  { source: "targetKv", target: "phaseResistance_Ohm", sign: "negative" },
  { source: "targetKv", target: "maxTorque_Nm", sign: "negative" },
  { source: "targetKv", target: "noLoadRPM", sign: "positive" },
  { source: "supplyVoltage", target: "noLoadRPM", sign: "positive" },
  { source: "supplyVoltage", target: "peakPower_W", sign: "positive" },
  {
    source: "supplyVoltage",
    target: "operatingPointTorque_Nm",
    sign: "positive",
  },
  { source: "currentDensity", target: "copperLoss_W", sign: "positive" },
  { source: "currentDensity", target: "tempRise_C", sign: "positive" },
  { source: "operatingTemp", target: "phaseResistance_Ohm", sign: "positive" },
  { source: "operatingTemp", target: "demagMargin_pct", sign: "negative" },
  { source: "operatingTemp", target: "efficiency_pct", sign: "negative" },
];

// Cluster bounding boxes (24px padding around node edges)
// Nodes are 88×36px centered on x,y → half = 44×18
export const CLUSTER_BOUNDS = {
  // Geometry: nodes x∈[70,310], y∈[50,100] → box edges [26,6] to [354,118]
  geometry: { x: 6, y: 10, width: 368, height: 128, label: "Geometry" },
  // Magnetics: nodes x∈[440,680], y=50 → box edges [396,32] to [724,68]
  magnetics: { x: 376, y: 10, width: 368, height: 78, label: "Magnetics" },
  // Electrical: nodes x∈[440,920], y∈[130,180] → box edges [396,112] to [964,198]
  electrical: { x: 376, y: 94, width: 508, height: 128, label: "Electrical" },
  // Performance: nodes x∈[70,690], y∈[310,410] → box edges [26,292] to [734,428]
  performance: { x: 6, y: 268, width: 748, height: 180, label: "Performance" },
} as const;

export const VIEWBOX_W = 900;
export const VIEWBOX_H = 560;
