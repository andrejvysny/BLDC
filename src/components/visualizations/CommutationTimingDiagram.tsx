import { useCallback, useRef } from "react";
import {
  fontSize,
  useDiagramLayout,
  wrapDiagramText,
} from "./shared/diagram-layout";
import { MultilineText } from "./shared/diagram-primitives";

export interface CommutationTimingDiagramProps {
  rotorAngle: number;
  onRotorAngleChange: (angle: number) => void;
  timingMode: "6step" | "sine";
}

const COLOR_A = "#ef4444";
const COLOR_B = "#22c55e";
const COLOR_C = "#3b82f6";
const VIEWBOX_W = 760;
const VIEWBOX_H = 280;

function trapezoidalPath(
  phaseOffset: number,
  x0: number,
  y0: number,
  width: number,
  height: number,
): string {
  const mid = y0 + height / 2;
  const high = y0 + 2;
  const low = y0 + height - 2;
  const segments: [number, number, number][] = [
    [0, 120, 1],
    [120, 180, 0],
    [180, 300, -1],
    [300, 360, 0],
  ];

  function levelToY(level: number): number {
    if (level === 1) return high;
    if (level === -1) return low;
    return mid;
  }

  const shifted = segments.map(([start, end, level]) => [
    (start + phaseOffset) % 360,
    (end + phaseOffset) % 360,
    level,
  ]) as Array<[number, number, number]>;

  const breakpoints = new Set<number>([0, 360]);
  for (const [start, end] of shifted) {
    breakpoints.add(start);
    breakpoints.add(end);
  }

  function segmentLevelAt(angle: number): number {
    for (const [start, end, level] of shifted) {
      if (start <= end) {
        if (angle >= start && angle < end) return level;
      } else if (angle >= start || angle < end) {
        return level;
      }
    }
    return 0;
  }

  const points: Array<[number, number]> = [];
  let previousY: number | null = null;
  for (const angle of Array.from(breakpoints).sort((a, b) => a - b)) {
    const x = x0 + (angle / 360) * width;
    const y = levelToY(segmentLevelAt(angle));
    if (previousY !== null && Math.abs(previousY - y) > 0.5) {
      points.push([x, previousY]);
    }
    points.push([x, y]);
    previousY = y;
  }

  const [first, ...rest] = points;
  if (!first) return "";
  return `M ${first[0]},${first[1]} ${rest.map(([x, y]) => `L ${x},${y}`).join(" ")}`;
}

function hallPath(
  startDeg: number,
  x0: number,
  y0: number,
  width: number,
  height: number,
): string {
  const high = y0 + 2;
  const low = y0 + height - 2;
  const rise = startDeg % 360;
  const fall = (startDeg + 180) % 360;
  const xRise = x0 + (rise / 360) * width;
  const xFall = x0 + (fall / 360) * width;

  if (rise < fall) {
    return `M ${x0},${low} L ${xRise},${low} L ${xRise},${high} L ${xFall},${high} L ${xFall},${low} L ${x0 + width},${low}`;
  }

  return `M ${x0},${high} L ${xFall},${high} L ${xFall},${low} L ${xRise},${low} L ${xRise},${high} L ${x0 + width},${high}`;
}

function sinPath(
  phaseOffsetDeg: number,
  x0: number,
  y0: number,
  width: number,
  height: number,
  points = 120,
): string {
  const mid = y0 + height / 2;
  const amplitude = (height / 2) * 0.85;
  const pathPoints: string[] = [];

  for (let index = 0; index <= points; index += 1) {
    const angle = (index / points) * 360;
    const radians = ((angle + phaseOffsetDeg) * Math.PI) / 180;
    const x = x0 + (angle / 360) * width;
    const y = mid - Math.sin(radians) * amplitude;
    pathPoints.push(
      `${index === 0 ? "M" : "L"} ${x.toFixed(1)},${y.toFixed(1)}`,
    );
  }

  return pathPoints.join(" ");
}

export function CommutationTimingDiagram({
  rotorAngle,
  onRotorAngleChange,
  timingMode,
}: CommutationTimingDiagramProps) {
  const {
    containerRef,
    size,
    labelScale,
    strokeScale,
    headerHeight,
    footerHeight,
  } = useDiagramLayout({
    compactWidth: 640,
    wideWidth: 960,
    compactHeight: 240,
    wideAspect: 1.85,
  });
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const compact = size === "compact";
  const plotLeft = compact ? 112 : 118;
  const plotRight = 24;
  const plotTop = headerHeight + 14;
  const plotBottom = footerHeight + 20;
  const plotWidth = VIEWBOX_W - plotLeft - plotRight;
  const plotHeight = VIEWBOX_H - plotTop - plotBottom;
  const rowHeight = plotHeight / 6;

  const computeAngleFromClientX = useCallback(
    (clientX: number) => {
      const bounds = svgRef.current?.getBoundingClientRect();
      if (!bounds || bounds.width <= 0) return rotorAngle;
      const x = ((clientX - bounds.left) / bounds.width) * VIEWBOX_W;
      const clamped = Math.max(plotLeft, Math.min(plotLeft + plotWidth, x));
      return ((clamped - plotLeft) / plotWidth) * 360;
    },
    [plotLeft, plotWidth, rotorAngle],
  );

  const handlePointerDown = (clientX: number) => {
    dragging.current = true;
    onRotorAngleChange(computeAngleFromClientX(clientX));
  };

  const playheadX = plotLeft + (rotorAngle / 360) * plotWidth;
  const labels = [
    { name: "Hall A", color: COLOR_A },
    { name: "Hall B", color: COLOR_B },
    { name: "Hall C", color: COLOR_C },
    { name: "Phase A", color: COLOR_A },
    { name: "Phase B", color: COLOR_B },
    { name: "Phase C", color: COLOR_C },
  ];

  return (
    <div ref={containerRef} className="h-full w-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
        className="h-full w-full cursor-crosshair"
        onMouseDown={(event) => handlePointerDown(event.clientX)}
        onMouseMove={(event) => {
          if (dragging.current) {
            onRotorAngleChange(computeAngleFromClientX(event.clientX));
          }
        }}
        onMouseUp={() => {
          dragging.current = false;
        }}
        onMouseLeave={() => {
          dragging.current = false;
        }}
        role="img"
        aria-label="Hall and phase commutation timing diagram"
      >
        <MultilineText
          x={10}
          y={headerHeight - 14}
          lines={wrapDiagramText(
            "Electrical angle sweep (0-360°). Drag the playhead to inspect Hall transitions and commanded phase states.",
            compact ? 58 : 88,
          )}
          fill="#64748b"
          baseFontSize={12}
          scale={labelScale}
          textAnchor="start"
          lineHeight={14}
        />

        {Array.from({ length: 7 }, (_, index) => {
          const y = plotTop + index * rowHeight;
          return (
            <line
              key={`row-${index}`}
              x1={plotLeft}
              y1={y}
              x2={plotLeft + plotWidth}
              y2={y}
              stroke="#1e293b"
              strokeWidth={1 * strokeScale}
            />
          );
        })}

        {Array.from({ length: 7 }, (_, index) => {
          const x = plotLeft + (index / 6) * plotWidth;
          const angle = index * 60;
          return (
            <g key={`tick-${angle}`}>
              <line
                x1={x}
                y1={plotTop}
                x2={x}
                y2={plotTop + plotHeight}
                stroke="#334155"
                strokeDasharray={index === 0 || index === 6 ? "0" : "4 4"}
              />
              <text
                x={x}
                y={VIEWBOX_H - footerHeight + 4}
                textAnchor="middle"
                fill="#64748b"
                fontSize={fontSize(12, labelScale)}
              >
                {angle}°
              </text>
            </g>
          );
        })}

        {labels.map((entry, index) => (
          <text
            key={entry.name}
            x={plotLeft - 14}
            y={plotTop + index * rowHeight + rowHeight / 2 + 4}
            textAnchor="end"
            fill={entry.color}
            fontSize={fontSize(13, labelScale)}
            fontWeight="600"
          >
            {entry.name}
          </text>
        ))}

        <path
          d={hallPath(0, plotLeft, plotTop + 2, plotWidth, rowHeight - 4)}
          fill="none"
          stroke={COLOR_A}
          strokeWidth={3 * strokeScale}
        />
        <path
          d={hallPath(120, plotLeft, plotTop + rowHeight + 2, plotWidth, rowHeight - 4)}
          fill="none"
          stroke={COLOR_B}
          strokeWidth={3 * strokeScale}
        />
        <path
          d={hallPath(240, plotLeft, plotTop + rowHeight * 2 + 2, plotWidth, rowHeight - 4)}
          fill="none"
          stroke={COLOR_C}
          strokeWidth={3 * strokeScale}
        />

        <path
          d={
            timingMode === "sine"
              ? sinPath(0, plotLeft, plotTop + rowHeight * 3 + 2, plotWidth, rowHeight - 4)
              : trapezoidalPath(0, plotLeft, plotTop + rowHeight * 3 + 2, plotWidth, rowHeight - 4)
          }
          fill="none"
          stroke={COLOR_A}
          strokeWidth={3 * strokeScale}
        />
        <path
          d={
            timingMode === "sine"
              ? sinPath(-120, plotLeft, plotTop + rowHeight * 4 + 2, plotWidth, rowHeight - 4)
              : trapezoidalPath(120, plotLeft, plotTop + rowHeight * 4 + 2, plotWidth, rowHeight - 4)
          }
          fill="none"
          stroke={COLOR_B}
          strokeWidth={3 * strokeScale}
        />
        <path
          d={
            timingMode === "sine"
              ? sinPath(120, plotLeft, plotTop + rowHeight * 5 + 2, plotWidth, rowHeight - 4)
              : trapezoidalPath(240, plotLeft, plotTop + rowHeight * 5 + 2, plotWidth, rowHeight - 4)
          }
          fill="none"
          stroke={COLOR_C}
          strokeWidth={3 * strokeScale}
        />

        <line
          x1={playheadX}
          y1={plotTop - 6}
          x2={playheadX}
          y2={plotTop + plotHeight}
          stroke="#fbbf24"
          strokeWidth={2.5 * strokeScale}
          strokeDasharray="6 4"
        />
        <text
          x={playheadX}
          y={headerHeight + 2}
          textAnchor="middle"
          fill="#fbbf24"
          fontSize={fontSize(13, labelScale)}
          fontWeight="700"
        >
          {rotorAngle.toFixed(0)}°
        </text>
      </svg>
    </div>
  );
}
