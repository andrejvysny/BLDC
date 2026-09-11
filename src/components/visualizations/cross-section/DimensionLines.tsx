import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { mmToSvg, CX, CY } from "./utils";
import { formatMm } from "@/utils/format-number";
import type { DiagramSize } from "../shared/diagram-layout";

interface Props {
  inputs: MotorInputs;
  derived: MotorDerived;
  scale: number;
  layoutSize?: DiagramSize;
}

const STROKE = "#64748b";
const TEXT_FILL = "#94a3b8";
const FONT_SIZE = 8;
const ARROW_ID = "dim-arrow";

export function DimensionLines({
  inputs,
  derived,
  scale,
  layoutSize = "standard",
}: Props) {
  const motorR = mmToSvg(inputs.motorOD / 2, scale);
  const magnetOuterR = mmToSvg(derived.magnetOuterDiameter / 2, scale);
  const magnetInnerR = mmToSvg(derived.magnetInnerDiameter / 2, scale);
  const statorGapR = mmToSvg(derived.statorBoreDiameter / 2, scale);
  const fontSize = layoutSize === "compact" ? FONT_SIZE - 1 : FONT_SIZE;
  const odYOffset = layoutSize === "compact" ? 20 : 12;

  // Air-gap radial extents (config-aware): outrunner has the stator inside
  // the magnets, inrunner has the magnets inside the stator bore.
  const gapInnerR =
    inputs.rotorConfig === "inrunner" ? magnetOuterR : statorGapR;
  const gapOuterR =
    inputs.rotorConfig === "inrunner" ? statorGapR : magnetInnerR;

  // Motor OD: horizontal line above motor
  const odY = CY - motorR - odYOffset;
  // Air gap midpoint (right side, horizontal)
  const agMidR = (gapInnerR + gapOuterR) / 2;
  const agX = CX + agMidR;
  // Magnet thickness midpoint
  const magMidR = (magnetInnerR + magnetOuterR) / 2;
  const magX = CX + magMidR;

  // Callout labels are stacked in the bottom-right corner, clear of the
  // drawing and inside the 480-wide viewBox (right-anchored so long values
  // never clip), joined to their features with leader lines.
  const calloutTextX = 476;
  const calloutLeaderX = 398;
  const calloutRowGap = layoutSize === "compact" ? 14 : 16;
  const magLabelY = 472;
  const gapLabelY = magLabelY - calloutRowGap;

  return (
    <g>
      <defs>
        <marker
          id={ARROW_ID}
          markerWidth={4}
          markerHeight={4}
          refX={2}
          refY={2}
          orient="auto"
        >
          <path d="M0,0 L4,2 L0,4 Z" fill={STROKE} />
        </marker>
      </defs>

      {/* Motor OD dimension line */}
      <line
        x1={CX - motorR}
        y1={odY}
        x2={CX + motorR}
        y2={odY}
        stroke={STROKE}
        strokeWidth={0.5}
        markerStart={`url(#${ARROW_ID})`}
        markerEnd={`url(#${ARROW_ID})`}
      />
      <line
        x1={CX - motorR}
        y1={odY - 4}
        x2={CX - motorR}
        y2={odY + 4}
        stroke={STROKE}
        strokeWidth={0.5}
      />
      <line
        x1={CX + motorR}
        y1={odY - 4}
        x2={CX + motorR}
        y2={odY + 4}
        stroke={STROKE}
        strokeWidth={0.5}
      />
      <text
        x={CX}
        y={odY - 4}
        textAnchor="middle"
        fontSize={fontSize}
        fill={TEXT_FILL}
      >
        OD {formatMm(inputs.motorOD)}
      </text>

      {/* Air gap callout (right side) */}
      {gapInnerR < gapOuterR && (
        <>
          <line
            x1={CX + gapInnerR}
            y1={CY}
            x2={CX + gapOuterR}
            y2={CY}
            stroke={STROKE}
            strokeWidth={0.5}
            markerStart={`url(#${ARROW_ID})`}
            markerEnd={`url(#${ARROW_ID})`}
          />
          <line
            x1={agX + 4}
            y1={CY}
            x2={calloutLeaderX}
            y2={gapLabelY - 3}
            stroke={STROKE}
            strokeWidth={0.5}
          />
          <text
            x={calloutTextX}
            y={gapLabelY}
            fontSize={fontSize}
            fill={TEXT_FILL}
            textAnchor="end"
          >
            Gap {formatMm(inputs.airGap, 2)}
          </text>
        </>
      )}

      {/* Magnet thickness callout */}
      <line
        x1={CX + magnetInnerR}
        y1={CY + 14}
        x2={CX + magnetOuterR}
        y2={CY + 14}
        stroke={STROKE}
        strokeWidth={0.5}
        markerStart={`url(#${ARROW_ID})`}
        markerEnd={`url(#${ARROW_ID})`}
      />
      <line
        x1={magX + 4}
        y1={CY + 14}
        x2={calloutLeaderX}
        y2={magLabelY - 3}
        stroke={STROKE}
        strokeWidth={0.5}
      />
      <text
        x={calloutTextX}
        y={magLabelY}
        fontSize={fontSize}
        fill={TEXT_FILL}
        textAnchor="end"
      >
        Mag {formatMm(inputs.magnetThickness)}
      </text>
    </g>
  );
}
