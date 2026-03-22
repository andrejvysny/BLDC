import type { MotorDerived } from "@/types/motor-derived";
import { getTerminationLongLabel } from "@/utils/termination";

const BRANCH_COLORS = {
  A: "#ef4444",
  B: "#22c55e",
  C: "#3b82f6",
} as const;

interface Props {
  derived: MotorDerived;
}

interface Point {
  x: number;
  y: number;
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
  const coilStart = { x: start.x + ux * lead, y: start.y + uy * lead };
  const coilEnd = { x: end.x - ux * lead, y: end.y - uy * lead };
  const points: string[] = [
    `M ${start.x},${start.y}`,
    `L ${coilStart.x},${coilStart.y}`,
  ];

  for (let i = 0; i < loops; i++) {
    const p1x = coilStart.x + ((coilEnd.x - coilStart.x) * (i + 1)) / loops;
    const p1y = coilStart.y + ((coilEnd.y - coilStart.y) * (i + 1)) / loops;
    const midX = coilStart.x + ((coilEnd.x - coilStart.x) * (i + 0.5)) / loops;
    const midY = coilStart.y + ((coilEnd.y - coilStart.y) * (i + 0.5)) / loops;
    const cx = midX + nx * amplitude;
    const cy = midY + ny * amplitude;
    points.push(`Q ${cx},${cy} ${p1x},${p1y}`);
  }

  points.push(`L ${end.x},${end.y}`);
  return points.join(" ");
}

function interpolate(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function normal(a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  return { x: -dy / len, y: dx / len };
}

function Terminal({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={12}
        fill="#ffffff"
        stroke="#9ca3af"
        strokeWidth={2}
      />
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        fill="#111827"
        fontSize={12}
        fontWeight={700}
      >
        {label}
      </text>
    </g>
  );
}

function Branch({
  start,
  end,
  label,
  color,
  labelOffset,
}: {
  start: Point;
  end: Point;
  label: string;
  color: string;
  labelOffset: number;
}) {
  const mid = interpolate(start, end, 0.5);
  const n = normal(start, end);
  const lx = mid.x + n.x * labelOffset;
  const ly = mid.y + n.y * labelOffset;

  return (
    <g>
      <path
        d={coilPath(start, end, 4, 8)}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <text
        x={lx}
        y={ly}
        textAnchor="middle"
        fill={color}
        fontSize={12}
        fontWeight={700}
      >
        {label}
      </text>
    </g>
  );
}

export function PrintTerminationSchematic({ derived }: Props) {
  const at = derived.terminationAnalysis.active;
  const label = getTerminationLongLabel(at.termination);

  const W = 520;
  const H = 260;

  const star = {
    neutral: { x: 230, y: 130 },
    u: { x: 120, y: 80 },
    w: { x: 120, y: 185 },
    v: { x: 380, y: 130 },
  };
  const delta = {
    top: { x: 160, y: 75 },
    left: { x: 110, y: 185 },
    right: { x: 370, y: 185 },
  };

  const branchInfo = [
    `Vbranch,pk ${at.branchVoltagePeakAvailable_V.toFixed(2)} V`,
    `Ibranch,rms ${at.phaseCurrentRms_A.toFixed(2)} A`,
    `Iline,rms ${at.lineCurrentRms_A.toFixed(2)} A`,
  ];

  return (
    <div>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 8,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>
          {label}
        </span>
        <span
          style={{ fontSize: 11, color: "#6b7280", fontFamily: "monospace" }}
        >
          {branchInfo.join("  ·  ")}
        </span>
      </div>

      {/* SVG */}
      <div
        style={{
          border: "1px solid #d1d5db",
          borderRadius: 8,
          padding: 8,
          background: "#f9fafb",
        }}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: "100%", height: "auto" }}
        >
          {at.termination === "delta" ? (
            <>
              <Branch
                start={delta.left}
                end={delta.top}
                label="Phase C"
                color={BRANCH_COLORS.C}
                labelOffset={-20}
              />
              <Branch
                start={delta.top}
                end={delta.right}
                label="Phase A"
                color={BRANCH_COLORS.A}
                labelOffset={22}
              />
              <Branch
                start={delta.left}
                end={delta.right}
                label="Phase B"
                color={BRANCH_COLORS.B}
                labelOffset={-18}
              />
              <Terminal x={delta.top.x} y={delta.top.y} label="U" />
              <Terminal x={delta.right.x} y={delta.right.y} label="V" />
              <Terminal x={delta.left.x} y={delta.left.y} label="W" />
            </>
          ) : (
            <>
              <Branch
                start={star.u}
                end={star.neutral}
                label="Phase U"
                color={BRANCH_COLORS.A}
                labelOffset={-20}
              />
              <Branch
                start={star.w}
                end={star.neutral}
                label="Phase W"
                color={BRANCH_COLORS.C}
                labelOffset={20}
              />
              <Branch
                start={star.neutral}
                end={star.v}
                label="Phase V"
                color={BRANCH_COLORS.B}
                labelOffset={-18}
              />
              <Terminal x={star.u.x} y={star.u.y} label="U" />
              <Terminal x={star.w.x} y={star.w.y} label="W" />
              <Terminal x={star.v.x} y={star.v.y} label="V" />
              <Terminal x={star.neutral.x} y={star.neutral.y} label="N" />
            </>
          )}

          {/* Footer note */}
          <text
            x={W / 2}
            y={H - 10}
            textAnchor="middle"
            fill="#9ca3af"
            fontSize={10}
          >
            {at.termination === "delta"
              ? "Closed three-branch loop; line quantities differ from branch quantities."
              : "Three branches meet at the neutral node; line current equals branch current."}
          </text>
        </svg>
      </div>
    </div>
  );
}
