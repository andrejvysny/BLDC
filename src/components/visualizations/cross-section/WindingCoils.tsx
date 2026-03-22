import { COLORS } from "@/utils/color";
import { createArcPath } from "./utils";
import type { Radii } from "./utils";
import type { WindingSlot } from "@/types/data-types";
import type { TooltipData } from "./SVGTooltip";

interface Props {
  radii: Radii;
  slotCount: number;
  windingLayout: WindingSlot[];
  toothWidth: number;
  statorBoreOD: number;
  turnsPerTooth: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

const PHASE_COLORS: Record<"A" | "B" | "C", string> = {
  A: COLORS.phaseA,
  B: COLORS.phaseB,
  C: COLORS.phaseC,
};

// Number of visible wire bands (separated by gaps)
const WIRE_BAND_COUNT = 4;
const WIRE_GAP = 1.4; // SVG units gap between bands
// Winding visual thinning must match StatorTeeth (0.65)
const TOOTH_VISUAL_FACTOR = 0.65;
// Winding is wider than the visual tooth body
const WINDING_OVERHANG = 1.5;

export function WindingCoils({
  radii,
  slotCount,
  windingLayout,
  toothWidth,
  statorBoreOD,
  turnsPerTooth,
  onHover,
  onLeave,
}: Props) {
  const slotPitch = (2 * Math.PI) / slotCount;
  const rawBodyHalf = toothWidth / (statorBoreOD / 2) / 2;
  const visualBodyHalf = rawBodyHalf * TOOTH_VISUAL_FACTOR;
  // Winding wraps around tooth — slightly wider than visual body
  const windingHalfAngle = visualBodyHalf * WINDING_OVERHANG;

  // Winding sits from yoke to under the shoe
  const innerR = radii.statorYokeOuter;
  const outerR = radii.toothTip;

  return (
    <g>
      {windingLayout.map((slot, i) => {
        // Center on TOOTH (not slot gap)
        const centerAngle = i * slotPitch;
        const startAngle = centerAngle - windingHalfAngle;
        const endAngle = centerAngle + windingHalfAngle;
        const phaseColor = PHASE_COLORS[slot.phase];

        // Arrow at center of winding — tangential to show winding direction
        const midR = (innerR + outerR) / 2;
        const tx = midR * Math.sin(centerAngle);
        const ty = -midR * Math.cos(centerAngle);
        // Tangential arrow: CW for "out", CCW for "in"
        const angleDeg =
          (centerAngle * 180) / Math.PI + (slot.direction === "out" ? 90 : -90);

        // Compute wire bands: split radial span into bands with gaps
        const totalSpan = outerR - innerR;
        const totalGaps = (WIRE_BAND_COUNT - 1) * WIRE_GAP;
        const bandHeight = Math.max(
          (totalSpan - totalGaps) / WIRE_BAND_COUNT,
          0.5,
        );
        const wireBands: { bInner: number; bOuter: number; key: number }[] = [];
        for (let b = 0; b < WIRE_BAND_COUNT; b++) {
          const bInner = innerR + b * (bandHeight + WIRE_GAP);
          const bOuter = bInner + bandHeight;
          if (bOuter <= outerR + 0.1) {
            wireBands.push({ bInner, bOuter, key: b });
          }
        }

        return (
          <g
            key={i}
            style={{ cursor: onHover ? "pointer" : "default" }}
            onMouseEnter={
              onHover
                ? (e) =>
                    onHover(e, {
                      title: `Tooth ${i + 1} — Phase ${slot.phase}`,
                      rows: [
                        { label: "Phase", value: slot.phase },
                        {
                          label: "Winding",
                          value:
                            slot.direction === "out"
                              ? "Clockwise"
                              : "Counter-clockwise",
                        },
                        { label: "Turns/tooth", value: `${turnsPerTooth}` },
                      ],
                    })
                : undefined
            }
            onMouseLeave={onLeave}
          >
            {/* Wire bands — separate arcs with gaps between them */}
            {wireBands.map(({ bInner, bOuter, key }) => (
              <path
                key={key}
                d={createArcPath(bInner, bOuter, startAngle, endAngle)}
                fill={COLORS.copper}
                opacity={0.55}
                stroke="#0f172a"
                strokeWidth={0.2}
              />
            ))}
            {/* Phase-colored tangential winding direction arrow */}
            <g transform={`translate(${tx},${ty}) rotate(${angleDeg})`}>
              <path
                d="M0,-5.5 L3.5,2.5 L0,1 L-3.5,2.5 Z"
                fill={phaseColor}
                stroke="#0f172a"
                strokeWidth={0.4}
                strokeLinejoin="round"
              />
            </g>
          </g>
        );
      })}
    </g>
  );
}
