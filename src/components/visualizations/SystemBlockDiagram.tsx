import type { MotorDerived } from "@/types/motor-derived";
import type { MotorInputs } from "@/types/motor-inputs";
import { getTerminationLongLabel } from "@/utils/termination";
import { fontSize, useDiagramLayout } from "./shared/diagram-layout";
import { DiagramArrow, DiagramNodeBox } from "./shared/diagram-primitives";

interface SystemBlockDiagramProps {
  inputs: MotorInputs;
  derived: MotorDerived;
}

const VIEWBOX_W = 900;
const VIEWBOX_H = 360;
const ARROW_ID = "system-arrow";

export function SystemBlockDiagram({
  inputs,
  derived,
}: SystemBlockDiagramProps) {
  const { containerRef, size, labelScale, strokeScale } = useDiagramLayout({
    compactWidth: 620,
    wideWidth: 900,
    compactHeight: 240,
    wideAspect: 1.7,
  });
  const activeTermination = derived.terminationAnalysis.active;
  const seriesCells = Math.max(1, Math.round(inputs.supplyVoltage / 3.7));
  const compact = size === "compact";

  const batteryLines = compact
    ? [
        `${inputs.supplyVoltage.toFixed(1)} V`,
        `${seriesCells}S LiPo / bench`,
        "DC source",
      ]
    : [
        `${inputs.supplyVoltage.toFixed(1)} V (${seriesCells}S)`,
        "LiPo / bench DC",
      ];

  const inverterLines = compact
    ? [
        "3-phase bridge",
        `f_e ${activeTermination.operatingPointElectricalHz.toFixed(0)} Hz`,
      ]
    : [
        "3-phase bridge",
        `f_e = ${activeTermination.operatingPointElectricalHz.toFixed(0)} Hz`,
      ];

  const motorLines = compact
    ? [
        getTerminationLongLabel(activeTermination.termination),
        `Kv_ll ${activeTermination.kvLlRpmPerV.toFixed(0)} RPM/V`,
        `Kt_line ${(activeTermination.ktLineRms_NmPerA * 1000).toFixed(1)} mNm/A`,
      ]
    : [
        getTerminationLongLabel(activeTermination.termination),
        `Kv_ll ${activeTermination.kvLlRpmPerV.toFixed(0)} RPM/V`,
        `Kt_line ${(activeTermination.ktLineRms_NmPerA * 1000).toFixed(1)} mNm/A`,
      ];

  const sensorLines = compact
    ? [
        "Hall 3×120° elec",
        `I_line,max ${activeTermination.maxLineCurrentRms_A.toFixed(2)} A`,
      ]
    : [
        "Hall 3×120° elec",
        `I_line,max = ${activeTermination.maxLineCurrentRms_A.toFixed(2)} A`,
      ];

  const controllerLines = compact
    ? ["FOC / 6-step", "duty + timing"]
    : ["FOC / 6-step logic", "duty + timing"];

  const topY = compact ? 24 : 28;
  const boxHeight = compact ? 92 : 100;
  const lowerY = compact ? topY + boxHeight + 40 : topY + boxHeight + 56;
  const secondaryHeight = compact ? 74 : 80;

  const batteryBox = compact
    ? { x: 24, y: topY, width: 168, height: boxHeight }
    : { x: 16, y: topY, width: 190, height: boxHeight };
  const inverterBox = compact
    ? { x: 220, y: topY, width: 184, height: boxHeight }
    : { x: 250, y: topY, width: 200, height: boxHeight };
  const motorBox = compact
    ? { x: 432, y: topY, width: 216, height: boxHeight }
    : { x: 500, y: topY, width: 250, height: boxHeight };
  const controllerBox = compact
    ? { x: 254, y: lowerY, width: 188, height: secondaryHeight }
    : { x: 270, y: lowerY, width: 220, height: secondaryHeight };
  const sensorBox = compact
    ? { x: 500, y: lowerY, width: 188, height: secondaryHeight }
    : { x: 540, y: lowerY, width: 220, height: secondaryHeight };

  const captionY = lowerY + secondaryHeight + 18;

  const captionText =
    "Branch winding model stays canonical; displayed line quantities track the active terminal wiring.";

  return (
    <div ref={containerRef} className="h-full w-full">
      <svg
        viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
        className="h-full w-full"
        role="img"
        aria-label="BLDC system block diagram"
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
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#3b82f6" />
          </marker>
          <marker
            id="feedback-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
          </marker>
        </defs>

        <DiagramNodeBox
          {...batteryBox}
          title="Battery / PSU"
          lines={batteryLines}
          scale={labelScale}
        />
        <DiagramNodeBox
          {...inverterBox}
          title="ESC / Inverter"
          lines={inverterLines}
          scale={labelScale}
        />
        <DiagramNodeBox
          {...motorBox}
          title="BLDC Motor"
          lines={motorLines}
          scale={labelScale}
          accent="#3b82f6"
        />
        <DiagramNodeBox
          {...controllerBox}
          title="MCU / Controller"
          lines={controllerLines}
          scale={labelScale}
        />
        <DiagramNodeBox
          {...sensorBox}
          title="Sensors / Feedback"
          lines={sensorLines}
          scale={labelScale}
        />

        {/* Arrows */}
        <DiagramArrow
          x1={batteryBox.x + batteryBox.width}
          y1={batteryBox.y + batteryBox.height / 2}
          x2={inverterBox.x}
          y2={inverterBox.y + inverterBox.height / 2}
          color="#ef4444"
          scale={strokeScale}
          markerId={ARROW_ID}
        />
        <DiagramArrow
          x1={inverterBox.x + inverterBox.width}
          y1={inverterBox.y + inverterBox.height / 2}
          x2={motorBox.x}
          y2={motorBox.y + motorBox.height / 2}
          color="#ef4444"
          scale={strokeScale}
          markerId={ARROW_ID}
        />
        <DiagramArrow
          x1={controllerBox.x + controllerBox.width / 2}
          y1={controllerBox.y}
          x2={inverterBox.x + inverterBox.width / 2}
          y2={inverterBox.y + inverterBox.height}
          color="#3b82f6"
          scale={strokeScale}
          markerId={ARROW_ID}
        />
        <DiagramArrow
          x1={sensorBox.x}
          y1={sensorBox.y + sensorBox.height / 2}
          x2={controllerBox.x + controllerBox.width}
          y2={controllerBox.y + controllerBox.height / 2}
          color="#3b82f6"
          scale={strokeScale}
          markerId={ARROW_ID}
        />

        {/* Dashed feedback path from motor to sensor */}
        {(() => {
          const motorCenterX = motorBox.x + motorBox.width / 2;
          const sensorCenterX = sensorBox.x + sensorBox.width / 2;
          const feedbackMidY =
            motorBox.y +
            motorBox.height +
            (lowerY - motorBox.y - motorBox.height) / 2;
          return (
            <path
              d={`M ${motorCenterX} ${motorBox.y + motorBox.height} L ${motorCenterX} ${feedbackMidY} L ${sensorCenterX} ${feedbackMidY} L ${sensorCenterX} ${sensorBox.y}`}
              stroke="#64748b"
              strokeWidth={2 * strokeScale}
              strokeDasharray="6 4"
              fill="none"
              markerEnd="url(#feedback-arrow)"
            />
          );
        })()}

        {/* Caption + active termination */}
        <text
          x={20}
          y={captionY}
          fill="#64748b"
          fontSize={fontSize(11, labelScale)}
        >
          {captionText}
        </text>
        <text
          x={VIEWBOX_W - 20}
          y={captionY}
          textAnchor="end"
          fill="#7c8ca6"
          fontSize={fontSize(11, labelScale)}
          fontWeight="600"
        >
          Active: {activeTermination.displayLabel}
        </text>
      </svg>
    </div>
  );
}
