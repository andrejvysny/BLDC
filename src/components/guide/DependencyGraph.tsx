import { useMemo } from "react";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type {
  GuideParamKey,
  NodeAnimState,
  SensitivityMatrix,
} from "@/types/guide-types";
import {
  GRAPH_NODES,
  GRAPH_EDGES,
  CLUSTER_BOUNDS,
  GRAPH_NODE_MAP,
  VIEWBOX_W,
  VIEWBOX_H,
} from "@/data/guide-graph-definition";
import { useDiagramLayout } from "@/components/visualizations/shared/diagram-layout";
import { formatTorqueNm } from "@/utils/format-number";
import { DependencyGraphNode } from "./DependencyGraphNode";
import { DependencyGraphEdge } from "./DependencyGraphEdge";

interface DependencyGraphProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  sensitivity: SensitivityMatrix;
  highlightedParam: GuideParamKey | null;
  onNodeClick: (paramKey: GuideParamKey) => void;
}

// Map OutputMetricKey values from derived
function getDerivedValue(
  derived: MotorDerived,
  metricKey: string,
): number | undefined {
  return (derived as unknown as Record<string, number>)[metricKey];
}

// Format a metric value with appropriate units
function formatMetricValue(metricKey: string, value: number): string {
  const fmt: Record<string, (v: number) => string> = {
    efficiency_pct: (v) => `${v.toFixed(1)}%`,
    maxTorque_Nm: (v) => formatTorqueNm(v),
    peakPower_W: (v) => `${v.toFixed(0)} W`,
    kvLlRpmPerV: (v) => `${v.toFixed(0)} rpm/V`,
    Km: (v) => `${v.toFixed(3)}`,
    phaseResistance_Ohm: (v) => `${v.toFixed(3)} Ω`,
    phaseInductance_H: (v) => {
      if (v < 0.001) return `${(v * 1e6).toFixed(1)} µH`;
      return `${(v * 1000).toFixed(2)} mH`;
    },
    fillFactorRequired: (v) => `${(v * 100).toFixed(1)}%`,
    coggingTorque_Nm: (v) => formatTorqueNm(v),
    demagMargin_pct: (v) => `${v.toFixed(1)}%`,
    copperLoss_W: (v) => `${v.toFixed(1)} W`,
    ironLoss_W: (v) => `${v.toFixed(1)} W`,
    tempRise_C: (v) => `${v.toFixed(1)} °C`,
    noLoadRPM: (v) => `${v.toFixed(0)} rpm`,
    operatingPointTorque_Nm: (v) => formatTorqueNm(v),
  };
  return fmt[metricKey]?.(value) ?? value.toFixed(2);
}

// Format an input param value with appropriate units
function formatInputValue(paramKey: string, inputs: MotorInputs): string {
  const v = (inputs as unknown as Record<string, unknown>)[paramKey];
  if (v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v !== "number") return String(v);

  const fmt: Record<string, (n: number) => string> = {
    motorOD: (n) => `${n} mm`,
    stackLength: (n) => `${n} mm`,
    magnetThickness: (n) => `${n} mm`,
    magnetEmbrace: (n) => `${(n * 100).toFixed(0)}%`,
    airGap: (n) => `${n} mm`,
    targetKv: (n) => `${n} rpm/V`,
    supplyVoltage: (n) => `${n} V`,
    currentDensity: (n) => `${n} A/mm²`,
    operatingTemp: (n) => `${n} °C`,
    slotCount: (n) => `${n}`,
    poleCount: (n) => `${n}`,
    windingLayers: (n) => `${n}L`,
  };
  return fmt[paramKey]?.(v) ?? `${v}`;
}

// Derive edge strength from sensitivity matrix (0-1)
const DELTA_CAP = 50; // % change cap for normalization

function edgeStrength(
  sensitivity: SensitivityMatrix,
  sourceParamKey: GuideParamKey | undefined,
  targetMetricKey: string | undefined,
): number {
  if (!sourceParamKey || !targetMetricKey) return 0.2;

  const entry =
    sensitivity.continuous.find((e) => e.param === sourceParamKey) ??
    sensitivity.discrete.find((e) => e.param === sourceParamKey);

  if (!entry) return 0.2;

  const delta = Math.abs(
    entry.deltas[targetMetricKey as keyof typeof entry.deltas] ?? 0,
  );
  return Math.min(delta / DELTA_CAP, 1);
}

// Sensitivity sign for a specific edge
function sensitivitySign(
  sensitivity: SensitivityMatrix,
  sourceParamKey: GuideParamKey | undefined,
  targetMetricKey: string | undefined,
  baseSign: "positive" | "negative" | "variable",
): "positive" | "negative" | "variable" {
  if (!sourceParamKey || !targetMetricKey) return baseSign;
  if (baseSign !== "variable") return baseSign;

  const entry =
    sensitivity.continuous.find((e) => e.param === sourceParamKey) ??
    sensitivity.discrete.find((e) => e.param === sourceParamKey);

  if (!entry) return baseSign;

  const delta = entry.deltas[targetMetricKey as keyof typeof entry.deltas] ?? 0;
  if (delta > 0) return "positive";
  if (delta < 0) return "negative";
  return "variable";
}

type AnimMap = Record<string, NodeAnimState>;
type EdgeActiveMap = Record<string, boolean>;

export function DependencyGraph({
  inputs,
  derived,
  sensitivity,
  highlightedParam,
  onNodeClick,
}: DependencyGraphProps) {
  const { containerRef } = useDiagramLayout({
    compactWidth: 600,
    wideWidth: 960,
    wideAspect: 1.6,
  });

  // Persistent highlight state — stays active until user clicks another node
  const steadyAnims = useMemo<AnimMap>(() => {
    if (!highlightedParam) return {};
    const sourceNode = GRAPH_NODES.find((n) => n.paramKey === highlightedParam);
    if (!sourceNode) return {};

    const outEdges = GRAPH_EDGES.filter((e) => e.source === sourceNode.id);
    const entry =
      sensitivity.continuous.find((e) => e.param === highlightedParam) ??
      sensitivity.discrete.find((e) => e.param === highlightedParam);

    const result: AnimMap = { [sourceNode.id]: "pulse" };
    for (const edge of outEdges) {
      const targetNode = GRAPH_NODE_MAP[edge.target];
      if (!targetNode) continue;
      let state: NodeAnimState = "flash-positive";
      if (entry && targetNode.metricKey) {
        const delta = entry.deltas[targetNode.metricKey] ?? 0;
        if (delta < 0) state = "flash-negative";
      }
      result[edge.target] = state;
    }
    return result;
  }, [highlightedParam, sensitivity]);

  const steadyEdges = useMemo<EdgeActiveMap>(() => {
    if (!highlightedParam) return {};
    const sourceNode = GRAPH_NODES.find((n) => n.paramKey === highlightedParam);
    if (!sourceNode) return {};
    const outEdges = GRAPH_EDGES.filter((e) => e.source === sourceNode.id);
    return Object.fromEntries(
      outEdges.map((e) => [`${e.source}→${e.target}`, true]),
    );
  }, [highlightedParam]);

  const clusterColors: Record<string, { fill: string; stroke: string }> = {
    geometry: { fill: "#1e293b4c", stroke: "#334155" },
    magnetics: { fill: "#1e293b4c", stroke: "#334155" },
    electrical: { fill: "#1e293b4c", stroke: "#334155" },
    performance: { fill: "#0f172a4c", stroke: "#1e3a5f" },
  };

  return (
    <div ref={containerRef} className="h-full w-full">
      <svg
        viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
        className="h-full w-full"
        aria-label="BLDC motor parameter dependency graph"
      >
        {/* Cluster backgrounds */}
        {Object.entries(CLUSTER_BOUNDS).map(([key, bounds]) => {
          const c = clusterColors[key] ?? {
            fill: "#1e293b4c",
            stroke: "#334155",
          };
          return (
            <g key={key}>
              <rect
                x={bounds.x}
                y={bounds.y}
                width={bounds.width}
                height={bounds.height}
                rx={10}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={1}
              />
              <text
                x={bounds.x + 10}
                y={bounds.y + 12}
                fill="#475569"
                fontSize={10}
                fontWeight="600"
                letterSpacing="0.08em"
              >
                {bounds.label.toUpperCase()}
              </text>
            </g>
          );
        })}

        {/* Edges */}
        {GRAPH_EDGES.map((edge) => {
          const src = GRAPH_NODE_MAP[edge.source];
          const tgt = GRAPH_NODE_MAP[edge.target];
          if (!src || !tgt) return null;

          const edgeKey = `${edge.source}→${edge.target}`;
          const strength = edgeStrength(
            sensitivity,
            src.paramKey as GuideParamKey | undefined,
            tgt.metricKey,
          );
          const resolvedSign = sensitivitySign(
            sensitivity,
            src.paramKey as GuideParamKey | undefined,
            tgt.metricKey,
            edge.sign,
          );
          const active = steadyEdges[edgeKey] ?? false;

          return (
            <DependencyGraphEdge
              key={edgeKey}
              sourceX={src.x}
              sourceY={src.y}
              targetX={tgt.x}
              targetY={tgt.y}
              strength={strength}
              sign={resolvedSign}
              active={active}
            />
          );
        })}

        {/* Nodes */}
        {GRAPH_NODES.map((node) => {
          const animState: NodeAnimState = steadyAnims[node.id] ?? "idle";
          const isInput = node.paramKey !== undefined;

          let value: string | undefined;
          if (node.metricKey) {
            const raw = getDerivedValue(derived, node.metricKey);
            if (raw !== undefined) {
              value = formatMetricValue(node.metricKey, raw);
            }
          } else if (node.paramKey) {
            value = formatInputValue(node.paramKey, inputs);
          }

          return (
            <DependencyGraphNode
              key={node.id}
              node={node}
              value={value}
              animState={animState}
              isInput={isInput}
              onClick={
                node.paramKey
                  ? () => onNodeClick(node.paramKey as GuideParamKey)
                  : undefined
              }
            />
          );
        })}
      </svg>
    </div>
  );
}
