import { COLORS } from "@/utils/color";
import {
  TWO_PI,
  computeCoilBand,
  createArcPath,
  polar,
  tangentialRotationDeg,
  toothCenterAngle,
} from "./utils";
import type { Radii } from "./utils";
import type { WindingSlot } from "@/types/data-types";
import type { TooltipData } from "./SVGTooltip";

interface Props {
  radii: Radii;
  slotCount: number;
  windingLayout: WindingSlot[];
  /** True tooth width (mm) */
  toothWidth: number;
  turnsPerTooth: number;
  wireDiameter: number;
  windingLayers: 1 | 2;
  fillFactorRequired: number;
  slotFillOK: boolean;
  wireGauge: string;
  /** mm -> SVG units */
  scale: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

const COPPER_COLOR = "#e88030";
const COPPER_OVERFILL = "#cc3333";

const PHASE_ARROW: Record<"A" | "B" | "C", string> = {
  A: COLORS.phaseA,
  B: COLORS.phaseB,
  C: COLORS.phaseC,
};

export function WindingCoils({
  radii,
  slotCount,
  windingLayout,
  toothWidth,
  turnsPerTooth,
  wireDiameter,
  windingLayers,
  fillFactorRequired,
  slotFillOK,
  wireGauge,
  scale,
  onHover,
  onLeave,
}: Props) {
  const slotPitch = slotCount > 0 ? TWO_PI / slotCount : 0;
  const copperFill = slotFillOK ? COPPER_COLOR : COPPER_OVERFILL;

  const innerR = radii.statorYokeOuter;
  const outerR = radii.toothTip;
  const toothWidthSvg = toothWidth * scale;
  // Widest angular tooth half-width across the slot depth is at the slot bottom
  const bands = Array.from({ length: slotCount }, (_, i) =>
    computeCoilBand(i, slotCount, toothWidthSvg, innerR, fillFactorRequired),
  );
  const toothHalfAngle = bands[0]?.toothHalfAngle ?? 0;

  return (
    <g>
      {/* Slot backgrounds: the true gap between adjacent tooth flanks */}
      {Array.from({ length: slotCount }, (_, g) => {
        const gapStart = toothCenterAngle(g, slotCount) + toothHalfAngle;
        const gapEnd = gapStart + slotPitch - 2 * toothHalfAngle;
        return (
          <path
            key={`bg-${g}`}
            d={createArcPath(innerR, outerR, gapStart, gapEnd)}
            fill={COLORS.slotEmpty}
            stroke="#0f172a"
            strokeWidth={0.15}
          />
        );
      })}

      {/* Per-tooth copper band — straddles tooth t, same index as the engine */}
      {windingLayout.map((slot, t) => {
        const band = bands[t];
        if (!band) return null;

        const tooltipData: TooltipData = {
          title: `Tooth ${t + 1} — Phase ${slot.phase}`,
          rows: [
            { label: "Phase", value: slot.phase },
            {
              label: "Direction",
              value: slot.direction === "out" ? "Out ⊙" : "In ⊗",
            },
            { label: "Turns/tooth", value: `${turnsPerTooth}` },
            { label: "Wire", value: wireGauge },
            {
              label: "Wire Ø",
              value: `${wireDiameter.toFixed(3)} mm`,
            },
            { label: "Layers", value: `${windingLayers}` },
            {
              label: "Fill required",
              value: `${(fillFactorRequired * 100).toFixed(1)}%`,
            },
            {
              label: "Fill status",
              value: slotFillOK ? "OK" : "OVERFILL",
            },
          ],
        };

        return (
          <path
            key={`coil-${t}`}
            d={createArcPath(innerR, outerR, band.start, band.end)}
            fill={copperFill}
            opacity={0.45}
            stroke="#0f172a"
            strokeWidth={0.3}
            style={{ cursor: onHover ? "pointer" : "default" }}
            onMouseEnter={onHover ? (e) => onHover(e, tooltipData) : undefined}
            onMouseLeave={onLeave}
          />
        );
      })}

      {/* Direction arrows */}
      {windingLayout.map((slot, i) => {
        const centerAngle = toothCenterAngle(i, slotCount);
        const arrowR = (innerR + outerR) / 2;
        const [tx, ty] = polar(arrowR, centerAngle);
        const angleDeg = tangentialRotationDeg(
          centerAngle,
          slot.direction === "out" ? "cw" : "ccw",
        );

        return (
          <g
            key={`arrow-${i}`}
            transform={`translate(${tx},${ty}) rotate(${angleDeg})`}
          >
            <path
              d="M0,-8 L5,3.5 L0,1.5 L-5,3.5 Z"
              fill={PHASE_ARROW[slot.phase]}
              stroke="#0f172a"
              strokeWidth={0.6}
              strokeLinejoin="round"
            />
          </g>
        );
      })}

      {/* Phase labels */}
      {windingLayout.map((slot, i) => {
        const centerAngle = toothCenterAngle(i, slotCount);
        const [lx, ly] = polar(innerR + 4, centerAngle);
        return (
          <text
            key={`lbl-${i}`}
            x={lx}
            y={ly}
            textAnchor="middle"
            dominantBaseline="central"
            fill={PHASE_ARROW[slot.phase]}
            fontSize={4.5}
            fontWeight="bold"
            stroke="#0f172a"
            strokeWidth={0.4}
            paintOrder="stroke"
          >
            {slot.phase}
          </text>
        );
      })}
    </g>
  );
}
