import { COLORS } from "@/utils/color";
import { createArcPath, poleCenterAngle, polar } from "./utils";
import type { Radii } from "./utils";
import type { TooltipData } from "./SVGTooltip";
import type { MagnetArrangement } from "@/types/data-types";

interface Props {
  radii: Radii;
  poleCount: number;
  /** Which radial side faces the air gap (drives polarity arrows) */
  rotorConfig?: "outrunner" | "inrunner";
  embrace: number;
  magnetGrade: string;
  magnetThickness: number;
  Br_temp: number;
  magnetArrangement: MagnetArrangement;
  halbachSegmentsPerPole: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

const PI2 = 2 * Math.PI;

// Magnetization angle is relative to radial-out, in the math frame
// (CCW positive), so +90 deg points counter-clockwise on screen.
function halbachSegmentColor(magnetizationAngle: number): string {
  const a = ((magnetizationAngle % PI2) + PI2) % PI2;
  if (a < Math.PI / 4 || a > (7 * Math.PI) / 4) return COLORS.magnetN;
  if (a > (3 * Math.PI) / 4 && a < (5 * Math.PI) / 4) return COLORS.magnetS;
  if (a >= Math.PI / 4 && a <= (3 * Math.PI) / 4)
    return COLORS.magnetTangentialCCW;
  return COLORS.magnetTangentialCW;
}

function directionLabel(magnetizationAngle: number): string {
  const a = ((magnetizationAngle % PI2) + PI2) % PI2;
  if (a < Math.PI / 4 || a > (7 * Math.PI) / 4) return "Radial Out";
  if (a > (3 * Math.PI) / 4 && a < (5 * Math.PI) / 4) return "Radial In";
  if (a >= Math.PI / 4 && a <= (3 * Math.PI) / 4) return "Tangential CCW";
  return "Tangential CW";
}

export function Magnets({
  radii,
  poleCount,
  rotorConfig = "outrunner",
  embrace,
  magnetGrade,
  magnetThickness,
  Br_temp,
  magnetArrangement,
  halbachSegmentsPerPole,
  onHover,
  onLeave,
}: Props) {
  const poleSpan = PI2 / poleCount;

  if (magnetArrangement === "halbach") {
    return (
      <g>
        {renderHalbachMagnets(
          radii,
          poleCount,
          poleSpan,
          halbachSegmentsPerPole,
          magnetGrade,
          magnetThickness,
          Br_temp,
          onHover,
          onLeave,
        )}
      </g>
    );
  }

  // Conventional rendering
  const arcSpan = embrace * poleSpan;
  const ringMidR = (radii.magnetInner + radii.magnetOuter) / 2;
  const ringThick = radii.magnetOuter - radii.magnetInner;
  // N pole: flux exits toward the air gap (inward for outrunners, outward
  // for inrunners); S pole: flux enters from the gap.
  const gapDir = rotorConfig === "inrunner" ? 1 : -1;
  const labelSize = Math.max(
    Math.min(ringThick * 0.52, arcSpan * ringMidR * 0.28, 13),
    5,
  );
  const showMarks = ringThick > 9 && arcSpan * ringMidR > 16;
  return (
    <g>
      {Array.from({ length: poleCount }, (_, i) => {
        const centerAngle = poleCenterAngle(i, poleCount);
        const startAngle = centerAngle - arcSpan / 2;
        const endAngle = centerAngle + arcSpan / 2;
        const color = i % 2 === 0 ? COLORS.magnetN : COLORS.magnetS;
        const polarity = i % 2 === 0 ? "N" : "S";
        const path = createArcPath(
          radii.magnetInner,
          radii.magnetOuter,
          startAngle,
          endAngle,
        );
        return (
          <path
            key={i}
            d={path}
            fill={color}
            opacity={0.9}
            stroke="#0f172a"
            strokeWidth={0.5}
            style={{ cursor: onHover ? "pointer" : "default" }}
            onMouseEnter={
              onHover
                ? (e) =>
                    onHover(e, {
                      title: `Magnet ${i + 1} (${polarity})`,
                      rows: [
                        { label: "Grade", value: magnetGrade },
                        {
                          label: "Thickness",
                          value: `${magnetThickness.toFixed(1)} mm`,
                        },
                        {
                          label: "Br (temp)",
                          value: `${Br_temp.toFixed(3)} T`,
                        },
                        { label: "Pole", value: polarity },
                      ],
                    })
                : undefined
            }
            onMouseLeave={onLeave}
          />
        );
      })}
      {/* Polarity marks: N/S letter + magnetization arrow toward/away
          from the air gap */}
      {showMarks &&
        Array.from({ length: poleCount }, (_, i) => {
          const centerAngle = poleCenterAngle(i, poleCount);
          const isN = i % 2 === 0;
          const [lx, ly] = polar(ringMidR, centerAngle);
          // Arrow: short radial segment at the pole edge region
          const aBase = ringMidR - gapDir * (isN ? 1 : -1) * ringThick * 0.26;
          const aTip = ringMidR + gapDir * (isN ? 1 : -1) * ringThick * 0.26;
          const off = arcSpan * 0.28;
          const [ax0, ay0] = polar(aBase, centerAngle + off);
          const [ax1, ay1] = polar(aTip, centerAngle + off);
          const dx = ax1 - ax0;
          const dy = ay1 - ay0;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const px = -uy;
          const py = ux;
          const hw = Math.max(labelSize * 0.22, 1.6);
          const bx = ax1 - ux * hw * 1.7;
          const by = ay1 - uy * hw * 1.7;
          return (
            <g key={`pol-${i}`} pointerEvents="none">
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#f8fafc"
                fontSize={labelSize}
                fontWeight={700}
                stroke="#0f172a"
                strokeWidth={labelSize * 0.12}
                paintOrder="stroke"
              >
                {isN ? "N" : "S"}
              </text>
              <line
                x1={ax0}
                y1={ay0}
                x2={bx}
                y2={by}
                stroke="#f8fafc"
                strokeWidth={Math.max(labelSize * 0.12, 0.9)}
                opacity={0.85}
              />
              <polygon
                points={`${ax1},${ay1} ${bx + px * hw},${by + py * hw} ${bx - px * hw},${by - py * hw}`}
                fill="#f8fafc"
                opacity={0.85}
              />
            </g>
          );
        })}
    </g>
  );
}

function renderHalbachMagnets(
  radii: Radii,
  poleCount: number,
  poleSpan: number,
  segmentsPerPole: number,
  magnetGrade: string,
  magnetThickness: number,
  Br_temp: number,
  onHover?: (e: React.MouseEvent, data: TooltipData) => void,
  onLeave?: () => void,
) {
  const elements: React.ReactElement[] = [];
  const segPerPolePair = segmentsPerPole * 2;
  const segArc = poleSpan / segmentsPerPole;
  const midR = (radii.magnetInner + radii.magnetOuter) / 2;
  const arrowLen = (radii.magnetOuter - radii.magnetInner) * 0.3;

  for (let pole = 0; pole < poleCount; pole++) {
    const poleStart = poleCenterAngle(pole, poleCount) - poleSpan / 2;
    const isNorthPole = pole % 2 === 0;

    for (let seg = 0; seg < segmentsPerPole; seg++) {
      const globalSegIndex = pole * segmentsPerPole + seg;
      // k within the pole-pair (0-indexed within the pair)
      const kInPair = isNorthPole ? seg : segmentsPerPole + seg;
      // Magnetization angle: alpha_k = (2*k + 1) * pi / s
      const magAngle = ((2 * kInPair + 1) * Math.PI) / segPerPolePair;

      const segStart = poleStart + seg * segArc;
      const segEnd = segStart + segArc;

      const color = halbachSegmentColor(magAngle);
      const path = createArcPath(
        radii.magnetInner,
        radii.magnetOuter,
        segStart,
        segEnd,
      );

      const label = directionLabel(magAngle);
      const angleDeg = ((magAngle * 180) / Math.PI).toFixed(0);

      elements.push(
        <path
          key={`seg-${globalSegIndex}`}
          d={path}
          fill={color}
          opacity={0.9}
          stroke="#0f172a"
          strokeWidth={0.4}
          style={{ cursor: onHover ? "pointer" : "default" }}
          onMouseEnter={
            onHover
              ? (e) =>
                  onHover(e, {
                    title: `Segment ${globalSegIndex + 1}`,
                    rows: [
                      { label: "Grade", value: magnetGrade },
                      {
                        label: "Thickness",
                        value: `${magnetThickness.toFixed(1)} mm`,
                      },
                      {
                        label: "Br (temp)",
                        value: `${Br_temp.toFixed(3)} T`,
                      },
                      { label: "Direction", value: label },
                      { label: "Mag. Angle", value: `${angleDeg}\u00B0` },
                    ],
                  })
              : undefined
          }
          onMouseLeave={onLeave}
        />,
      );

      // Arrow showing magnetization direction
      const segMidAngle = (segStart + segEnd) / 2;
      const [cx, cy] = polar(midR, segMidAngle);
      // magAngle is relative to radial-out; rotate it into the global frame
      const globalMagDir = segMidAngle + magAngle;
      const [dx, dy] = polar(arrowLen, globalMagDir);

      elements.push(
        <line
          key={`arrow-${globalSegIndex}`}
          x1={cx - dx * 0.5}
          y1={cy - dy * 0.5}
          x2={cx + dx * 0.5}
          y2={cy + dy * 0.5}
          stroke="white"
          strokeWidth={0.8}
          strokeLinecap="round"
          markerEnd="url(#halbach-arrow)"
          pointerEvents="none"
        />,
      );
    }
  }

  // Arrow marker definition
  elements.unshift(
    <defs key="halbach-defs">
      <marker
        id="halbach-arrow"
        markerWidth="4"
        markerHeight="4"
        refX="3"
        refY="2"
        orient="auto"
      >
        <path d="M0,0 L4,2 L0,4 Z" fill="white" />
      </marker>
    </defs>,
  );

  return elements;
}
