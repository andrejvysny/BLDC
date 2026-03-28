import { useEffect, useRef, useState } from "react";

interface DependencyGraphEdgeProps {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  strength: number; // 0-1
  sign: "positive" | "negative" | "variable";
  active: boolean;
}

const ARROW_SIZE = 6;

function strokeColor(sign: "positive" | "negative" | "variable"): string {
  switch (sign) {
    case "positive":
      return "#22c55e";
    case "negative":
      return "#ef4444";
    default:
      return "#3b82f6";
  }
}

// Cubic bezier path between two points
function cubicPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  // Control points: curve horizontally then vertically
  const cx1 = x1 + dx * 0.5;
  const cy1 = y1;
  const cx2 = x2 - dx * 0.5;
  const cy2 = y2;
  // Push control points toward target for inter-cluster curves
  const cx1f = Math.abs(dx) > Math.abs(dy) ? cx1 : x1 + dy * 0.3;
  const cy1f = Math.abs(dx) > Math.abs(dy) ? cy1 : y1 + dy * 0.3;
  const cx2f = Math.abs(dx) > Math.abs(dy) ? cx2 : x2 - dy * 0.3;
  const cy2f = Math.abs(dx) > Math.abs(dy) ? cy2 : y2 - dy * 0.3;
  return `M ${x1},${y1} C ${cx1f},${cy1f} ${cx2f},${cy2f} ${x2},${y2}`;
}

// Approximate path length for dash animation
function approxLength(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy) * 1.3; // 1.3 accounts for curve overshoot
}

// Offset target point slightly toward source so arrowhead sits on edge of node
function offsetTarget(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  offset: number,
): [number, number] {
  const dx = tx - sx;
  const dy = ty - sy;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return [tx, ty];
  return [tx - (dx / len) * offset, ty - (dy / len) * offset];
}

export function DependencyGraphEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  strength,
  sign,
  active,
}: DependencyGraphEdgeProps) {
  const [dashOffset, setDashOffset] = useState<number | null>(null);
  const rafRef = useRef<number>(0);

  const color = strokeColor(sign);
  const strokeW = 1 + strength * 2;
  const opacity = 0.15 + strength * 0.7;

  const [tx, ty] = offsetTarget(sourceX, sourceY, targetX, targetY, 18);
  const pathD = cubicPath(sourceX, sourceY, tx, ty);
  const pathLen = approxLength(sourceX, sourceY, tx, ty);

  // Draw-in animation when active becomes true
  useEffect(() => {
    if (!active) {
      setDashOffset(null);
      return;
    }

    // Start fully hidden, animate to fully visible
    setDashOffset(pathLen);

    let start: number | null = null;
    const duration = 300;

    const step = (ts: number) => {
      if (start === null) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      setDashOffset(pathLen * (1 - progress));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [active, pathLen]);

  // Arrowhead direction angle
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  return (
    <g opacity={opacity}>
      <path
        d={pathD}
        stroke={color}
        strokeWidth={strokeW}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={dashOffset !== null ? pathLen : undefined}
        strokeDashoffset={dashOffset !== null ? dashOffset : undefined}
      />
      {/* Arrowhead at target */}
      <g transform={`translate(${tx}, ${ty}) rotate(${angle})`}>
        <polygon
          points={`0,0 ${-ARROW_SIZE},${ARROW_SIZE / 2} ${-ARROW_SIZE},${-ARROW_SIZE / 2}`}
          fill={color}
        />
      </g>
    </g>
  );
}
