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
  wireDiameter: number;
  windingLayers: 1 | 2;
  fillFactorRequired: number;
  slotFillOK: boolean;
  wireGauge: string;
  scale: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

// Must match StatorTeeth.tsx
const TOOTH_VISUAL_FACTOR = 0.65;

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
  statorBoreOD,
  turnsPerTooth,
  wireDiameter,
  windingLayers,
  fillFactorRequired,
  slotFillOK,
  wireGauge,
  onHover,
  onLeave,
}: Props) {
  const slotPitch = (2 * Math.PI) / slotCount;
  const rawBodyHalf = toothWidth / (statorBoreOD / 2) / 2;
  const bodyHalfAngle = rawBodyHalf * TOOTH_VISUAL_FACTOR;
  const slotGapHalf = slotPitch / 2 - bodyHalfAngle;
  // Band width driven by computed fillFactorRequired
  const overlapAngle =
    slotGapHalf * Math.max(Math.min(fillFactorRequired, 1.0), 0.1);
  const copperFill = slotFillOK ? COPPER_COLOR : COPPER_OVERFILL;

  const innerR = radii.statorYokeOuter;
  const outerR = radii.toothTip;

  return (
    <g>
      {/* Slot backgrounds */}
      {Array.from({ length: slotCount }, (_, g) => {
        const gapStart = g * slotPitch + bodyHalfAngle;
        const gapEnd = (g + 1) * slotPitch - bodyHalfAngle;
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

      {/* Per-tooth copper band — simple arc over each tooth */}
      {windingLayout.map((slot, t) => {
        const toothCenter = t * slotPitch;
        const bandStart = toothCenter - bodyHalfAngle - overlapAngle;
        const bandEnd = toothCenter + bodyHalfAngle + overlapAngle;

        const tooltipData: TooltipData = {
          title: `Tooth ${t + 1} \u2014 Phase ${slot.phase}`,
          rows: [
            { label: "Phase", value: slot.phase },
            {
              label: "Direction",
              value: slot.direction === "out" ? "Out \u2299" : "In \u2297",
            },
            { label: "Turns/tooth", value: `${turnsPerTooth}` },
            { label: "Wire", value: wireGauge },
            {
              label: "Wire \u00d8",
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
            d={createArcPath(innerR, outerR, bandStart, bandEnd)}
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
        const centerAngle = i * slotPitch;
        const arrowR = (innerR + outerR) / 2;
        const tx = arrowR * Math.sin(centerAngle);
        const ty = -arrowR * Math.cos(centerAngle);
        const angleDeg =
          (centerAngle * 180) / Math.PI + (slot.direction === "out" ? 90 : -90);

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
        const centerAngle = i * slotPitch;
        const labelR = innerR + 4;
        const lx = labelR * Math.sin(centerAngle);
        const ly = -labelR * Math.cos(centerAngle);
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
