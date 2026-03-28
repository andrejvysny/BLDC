import type { GraphNode, NodeAnimState } from "@/types/guide-types";

interface DependencyGraphNodeProps {
  node: GraphNode;
  value?: string;
  animState: NodeAnimState;
  isInput: boolean;
  onClick?: () => void;
}

const NODE_W = 88;
const NODE_H = 36;

function animStyle(state: NodeAnimState): React.CSSProperties {
  switch (state) {
    case "pulse":
      return {
        transform: "scale(1.1)",
        transformOrigin: "center",
        filter: "drop-shadow(0 0 6px #3b82f6)",
        transition: "transform 400ms ease-out, filter 400ms ease-out",
      };
    case "flash-positive":
      return {
        filter: "drop-shadow(0 0 4px #22c55e)",
        transition: "filter 300ms ease-out",
      };
    case "flash-negative":
      return {
        filter: "drop-shadow(0 0 4px #ef4444)",
        transition: "filter 300ms ease-out",
      };
    default:
      return {
        filter: "none",
        transition: "transform 300ms ease-out, filter 300ms ease-out",
      };
  }
}

function borderColor(state: NodeAnimState): string {
  switch (state) {
    case "flash-positive":
      return "#22c55e";
    case "flash-negative":
      return "#ef4444";
    case "pulse":
      return "#3b82f6";
    default:
      return "#475569";
  }
}

export function DependencyGraphNode({
  node,
  value,
  animState,
  isInput,
  onClick,
}: DependencyGraphNodeProps) {
  const fill = isInput ? "#1e293b" : "#0f172a";
  const border = borderColor(animState);
  const style = animStyle(animState);

  return (
    <g
      transform={`translate(${node.x}, ${node.y})`}
      style={style}
      onClick={onClick}
      cursor={onClick ? "pointer" : "default"}
      role={onClick ? "button" : undefined}
      aria-label={`${node.label}${value ? `: ${value}` : ""}`}
    >
      <rect
        x={-NODE_W / 2}
        y={-NODE_H / 2}
        width={NODE_W}
        height={NODE_H}
        rx={6}
        fill={fill}
        fillOpacity={isInput ? 0.8 : 0.6}
        stroke={border}
        strokeWidth={animState !== "idle" ? 1.5 : 1}
      />

      {/* Label */}
      <text
        x={0}
        y={value ? -5 : 4}
        textAnchor="middle"
        fill="#94a3b8"
        fontSize={10}
        fontWeight="500"
        letterSpacing="0.02em"
      >
        {node.label}
      </text>

      {/* Value */}
      {value && (
        <text
          x={0}
          y={9}
          textAnchor="middle"
          fill="#f1f5f9"
          fontSize={11}
          fontFamily="monospace"
          fontWeight="600"
        >
          {value}
        </text>
      )}
    </g>
  );
}
