import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { mmToSvg, CX, CY } from "./utils";
import { fmt } from "@/utils/format";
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
  const statorBoreR = mmToSvg(derived.statorOuterDiameter / 2, scale);
  const fontSize = layoutSize === "compact" ? FONT_SIZE - 1 : FONT_SIZE;
  const odYOffset = layoutSize === "compact" ? 20 : 12;
  const gapTextDx = layoutSize === "compact" ? 40 : 32;
  const gapTextDy = layoutSize === "compact" ? 22 : 16;
  const magTextDx = layoutSize === "compact" ? 40 : 32;
  const magTextDy = layoutSize === "compact" ? 34 : 30;

  // Motor OD: horizontal line above motor
  const odY = CY - motorR - odYOffset;
  // Air gap midpoint (right side, horizontal)
  const agMidR = (statorBoreR + magnetInnerR) / 2;
  const agX = CX + agMidR;
  // Magnet thickness midpoint
  const magMidR = (magnetInnerR + magnetOuterR) / 2;
  const magX = CX + magMidR;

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
        OD {fmt(inputs.motorOD, 0)} mm
      </text>

      {/* Air gap callout (right side) */}
      {statorBoreR < magnetInnerR && (
        <>
          <line
            x1={CX + statorBoreR}
            y1={CY}
            x2={CX + magnetInnerR}
            y2={CY}
            stroke={STROKE}
            strokeWidth={0.5}
            markerStart={`url(#${ARROW_ID})`}
            markerEnd={`url(#${ARROW_ID})`}
          />
          <line
            x1={agX + 8}
            y1={CY}
            x2={agX + gapTextDx - 8}
            y2={CY - gapTextDy + 6}
            stroke={STROKE}
            strokeWidth={0.5}
          />
          <text
            x={agX + gapTextDx}
            y={CY - gapTextDy}
            fontSize={fontSize}
            fill={TEXT_FILL}
          >
            Gap {fmt(inputs.airGap, 2)} mm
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
        x1={magX + 8}
        y1={CY + 14}
        x2={magX + magTextDx - 2}
        y2={CY + magTextDy - 4}
        stroke={STROKE}
        strokeWidth={0.5}
      />
      <text
        x={magX + magTextDx}
        y={CY + magTextDy}
        fontSize={fontSize}
        fill={TEXT_FILL}
      >
        Mag {fmt(inputs.magnetThickness, 1)} mm
      </text>
    </g>
  );
}
