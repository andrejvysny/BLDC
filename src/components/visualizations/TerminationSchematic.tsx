import type { MotorDerived } from "@/types/motor-derived";
import { getTerminationLongLabel } from "@/utils/termination";
import {
  fontSize,
  useDiagramLayout,
  wrapDiagramText,
} from "./shared/diagram-layout";
import { DiagramTerminal, MultilineText } from "./shared/diagram-primitives";

interface TerminationSchematicProps {
  derived: MotorDerived;
}

interface Point {
  x: number;
  y: number;
}

const VIEWBOX_W = 600;
const VIEWBOX_H = 360;
const BRANCH_COLORS = {
  A: "#ef4444",
  B: "#22c55e",
  C: "#3b82f6",
} as const;
const ARROW_ID = "termination-arrow";

function interpolate(a: Point, b: Point, t: number): Point {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

function normal(a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.sqrt(dx * dx + dy * dy) || 1;
  return {
    x: -dy / length,
    y: dx / length,
  };
}

function coilPath(
  start: Point,
  end: Point,
  loops: number,
  amplitude: number,
): string {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.sqrt(dx * dx + dy * dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const nx = -uy;
  const ny = ux;
  const lead = Math.min(18, length * 0.12);
  const coilStart = {
    x: start.x + ux * lead,
    y: start.y + uy * lead,
  };
  const coilEnd = {
    x: end.x - ux * lead,
    y: end.y - uy * lead,
  };
  const coilLength = Math.sqrt(
    (coilEnd.x - coilStart.x) ** 2 + (coilEnd.y - coilStart.y) ** 2,
  );
  const step = coilLength / loops;
  const points: string[] = [
    `M ${start.x},${start.y}`,
    `L ${coilStart.x},${coilStart.y}`,
  ];

  for (let index = 0; index < loops; index += 1) {
    const p1 = interpolate(coilStart, coilEnd, (index + 1) / loops);
    const mid = interpolate(coilStart, coilEnd, (index + 0.5) / loops);
    const control = {
      x: mid.x + nx * amplitude,
      y: mid.y + ny * amplitude,
    };
    void step;
    points.push(`Q ${control.x},${control.y} ${p1.x},${p1.y}`);
  }

  points.push(`L ${end.x},${end.y}`);
  return points.join(" ");
}

function branchLabelPosition(
  start: Point,
  end: Point,
  offset: number,
  t = 0.5,
): Point {
  const base = interpolate(start, end, t);
  const n = normal(start, end);
  return {
    x: base.x + n.x * offset,
    y: base.y + n.y * offset,
  };
}

function Branch({
  start,
  end,
  label,
  color,
  labelOffset,
  scale,
}: {
  start: Point;
  end: Point;
  label: string;
  color: string;
  labelOffset: number;
  scale: number;
}) {
  const labelPos = branchLabelPosition(start, end, labelOffset * scale);

  return (
    <g>
      <path
        d={coilPath(start, end, 4, 8 * scale)}
        fill="none"
        stroke={color}
        strokeWidth={2.5 * scale}
        strokeLinecap="round"
      />
      <text
        x={labelPos.x}
        y={labelPos.y}
        textAnchor="middle"
        fill={color}
        fontSize={fontSize(12, scale)}
        fontWeight="700"
      >
        {label}
      </text>
    </g>
  );
}

function LineArrow({
  start,
  end,
  labelLines,
  scale,
  markerEnd = true,
}: {
  start: Point;
  end: Point;
  labelLines: string[];
  scale: number;
  markerEnd?: boolean;
}) {
  const labelPos = branchLabelPosition(start, end, 14 * scale, 0.55);

  return (
    <g>
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke="#475569"
        strokeWidth={2 * scale}
        markerEnd={markerEnd ? `url(#${ARROW_ID})` : undefined}
      />
      <MultilineText
        x={labelPos.x}
        y={labelPos.y}
        lines={labelLines}
        fill="#475569"
        baseFontSize={12}
        scale={scale}
        lineHeight={14}
      />
    </g>
  );
}

export function TerminationSchematic({ derived }: TerminationSchematicProps) {
  const { containerRef, size, labelScale, headerHeight } = useDiagramLayout({
    compactWidth: 560,
    wideWidth: 880,
    compactHeight: 240,
    wideAspect: 1.75,
  });
  const activeTermination = derived.terminationAnalysis.active;
  const compact = size === "compact";
  const label = getTerminationLongLabel(activeTermination.termination);
  const branchInfo = [
    `Vbranch,pk,max ${activeTermination.branchVoltagePeakAvailable_V.toFixed(2)} V`,
    `Ibranch,rms ${activeTermination.phaseCurrentRms_A.toFixed(2)} A`,
    `Iline,rms ${activeTermination.lineCurrentRms_A.toFixed(2)} A`,
  ];

  const star = {
    neutral: { x: 260, y: compact ? 180 : 185 },
    u: { x: compact ? 208 : 205, y: compact ? 89 : 90 },
    w: { x: compact ? 208 : 205, y: compact ? 271 : 280 },
    v: { x: compact ? 365 : 370, y: compact ? 180 : 185 },
  };
  const delta = {
    top: { x: 265, y: compact ? 85 : 83 },
    left: { x: compact ? 187 : 183, y: compact ? 220 : 226 },
    right: { x: compact ? 343 : 347, y: compact ? 220 : 226 },
  };

  return (
    <div ref={containerRef} className="h-full w-full">
      <svg
        viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
        className="h-full w-full"
        role="img"
        aria-label={`${label} termination schematic`}
      >
        <defs>
          <marker
            id={ARROW_ID}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 Z" fill="#475569" />
          </marker>
        </defs>

        <text
          x="18"
          y={headerHeight - 16}
          fill="#e2e8f0"
          fontSize={fontSize(15, labelScale)}
          fontWeight="700"
        >
          {label}
        </text>
        <MultilineText
          x={18}
          y={headerHeight + 4}
          lines={wrapDiagramText(
            activeTermination.termination === "delta"
              ? "Angled branch schematic for the same winding reterminated as a delta loop."
              : "Angled branch schematic for the same winding returned to a shared neutral node.",
            compact ? 54 : 82,
          )}
          fill="#64748b"
          baseFontSize={12}
          scale={labelScale}
          textAnchor="start"
          lineHeight={14}
        />

        {activeTermination.termination === "delta" ? (
          <>
            <Branch
              start={delta.left}
              end={delta.top}
              label="Phase C"
              color={BRANCH_COLORS.C}
              labelOffset={-20}
              scale={labelScale}
            />
            <Branch
              start={delta.top}
              end={delta.right}
              label="Phase A"
              color={BRANCH_COLORS.A}
              labelOffset={22}
              scale={labelScale}
            />
            <Branch
              start={delta.left}
              end={delta.right}
              label="Phase B"
              color={BRANCH_COLORS.B}
              labelOffset={-18}
              scale={labelScale}
            />

            <DiagramTerminal
              x={delta.top.x}
              y={delta.top.y}
              label="U"
              scale={labelScale}
            />
            <DiagramTerminal
              x={delta.right.x}
              y={delta.right.y}
              label="V"
              scale={labelScale}
            />
            <DiagramTerminal
              x={delta.left.x}
              y={delta.left.y}
              label="W"
              scale={labelScale}
            />

            <LineArrow
              start={{ x: delta.top.x, y: delta.top.y - 24 }}
              end={{ x: delta.right.x + 42, y: delta.top.y - 24 }}
              labelLines={["U_line-line", "I_line"]}
              scale={labelScale}
            />
            <LineArrow
              start={{ x: delta.left.x - 6, y: delta.left.y + 24 }}
              end={{ x: delta.right.x + 42, y: delta.left.y + 24 }}
              labelLines={[]}
              scale={labelScale}
            />
            <LineArrow
              start={{ x: 370, y: 125 }}
              end={{ x: 390, y: 168 }}
              labelLines={["U_ph", "I_ph"]}
              scale={labelScale}
            />
          </>
        ) : (
          <>
            <Branch
              start={star.u}
              end={star.neutral}
              label="Phase U"
              color={BRANCH_COLORS.A}
              labelOffset={-20}
              scale={labelScale}
            />
            <Branch
              start={star.w}
              end={star.neutral}
              label="Phase W"
              color={BRANCH_COLORS.C}
              labelOffset={20}
              scale={labelScale}
            />
            <Branch
              start={star.neutral}
              end={star.v}
              label="Phase V"
              color={BRANCH_COLORS.B}
              labelOffset={-18}
              scale={labelScale}
            />

            <DiagramTerminal
              x={star.u.x}
              y={star.u.y}
              label="U"
              scale={labelScale}
            />
            <DiagramTerminal
              x={star.w.x}
              y={star.w.y}
              label="W"
              scale={labelScale}
            />
            <DiagramTerminal
              x={star.v.x}
              y={star.v.y}
              label="V"
              scale={labelScale}
            />
            <DiagramTerminal
              x={star.neutral.x}
              y={star.neutral.y}
              label="N"
              scale={labelScale}
              accent="#cbd5e1"
            />

            <LineArrow
              start={{ x: star.u.x, y: star.u.y - 24 }}
              end={{ x: 430, y: star.u.y - 24 }}
              labelLines={["U_line-line", "I_line"]}
              scale={labelScale}
            />
            <LineArrow
              start={{ x: star.w.x - 4, y: star.w.y + 24 }}
              end={{ x: 430, y: star.w.y + 24 }}
              labelLines={[]}
              scale={labelScale}
            />
            <LineArrow
              start={{ x: 295, y: star.neutral.y + 27 }}
              end={{ x: 355, y: star.neutral.y + 27 }}
              labelLines={["U_ph", "I_ph"]}
              scale={labelScale}
            />
          </>
        )}

        <MultilineText
          x={18}
          y={318}
          lines={wrapDiagramText(
            activeTermination.termination === "delta"
              ? "Closed three-branch loop; line quantities differ from branch quantities."
              : "Three branches meet at the neutral node; line current equals branch current.",
            compact ? 52 : 64,
          )}
          fill="#64748b"
          baseFontSize={12}
          scale={labelScale}
          textAnchor="start"
          lineHeight={14}
        />

        <MultilineText
          x={VIEWBOX_W - 18}
          y={318}
          lines={branchInfo}
          fill="#cbd5e1"
          baseFontSize={12}
          scale={labelScale}
          fontFamily="monospace"
          textAnchor="end"
          lineHeight={14}
        />
      </svg>
    </div>
  );
}
