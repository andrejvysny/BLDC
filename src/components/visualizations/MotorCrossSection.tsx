import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { CX, CY, computeRadii } from "./cross-section/utils";
import { RotorBell } from "./cross-section/RotorBell";
import { RotorBackIron } from "./cross-section/RotorBackIron";
import { Magnets } from "./cross-section/Magnets";
import { StatorTeeth } from "./cross-section/StatorTeeth";
import { StatorYoke } from "./cross-section/StatorYoke";
import { WindingCoils } from "./cross-section/WindingCoils";
import { SlotlessWinding } from "./cross-section/SlotlessWinding";
import { DimensionLines } from "./cross-section/DimensionLines";
import { useTooltip, SVGTooltipOverlay } from "./cross-section/SVGTooltip";
import { useDiagramLayout } from "./shared/diagram-layout";

interface Props {
  inputs: MotorInputs;
  derived: MotorDerived;
  rotorAngle?: number;
}

export function MotorCrossSection({ inputs, derived, rotorAngle = 0 }: Props) {
  const { containerRef, size } = useDiagramLayout({
    compactWidth: 420,
    wideWidth: 760,
    compactHeight: 320,
    wideAspect: 1.2,
  });
  const scale = 190 / (inputs.motorOD / 2);
  const radii = computeRadii(inputs, derived, scale);
  const { tooltip, show, hide } = useTooltip();

  // Convert electrical angle to mechanical angle (degrees)
  const rotorRotation = rotorAngle * (inputs.poleCount / 2);
  const B_tooth = derived.B_tooth_T;

  return (
    <div ref={containerRef} className="h-full w-full">
      <svg viewBox="0 0 480 480" className="w-full h-full">
        <g transform={`translate(${CX}, ${CY})`}>
          {/* Rotor group: rotates with rotor angle */}
          <g transform={`rotate(${rotorRotation})`}>
            <RotorBell radii={radii} />
            <RotorBackIron radii={radii} />
            <Magnets
              radii={radii}
              poleCount={inputs.poleCount}
              embrace={inputs.magnetEmbrace}
              magnetGrade={inputs.magnetGrade}
              magnetThickness={inputs.magnetThickness}
              Br_temp={derived.Br_temp}
              magnetArrangement={inputs.magnetArrangement}
              halbachSegmentsPerPole={inputs.halbachSegmentsPerPole}
              onHover={show}
              onLeave={hide}
            />
          </g>

          {/* Stator group: stationary */}
          {inputs.topology === "slotted" ? (
            <>
              <StatorTeeth
                radii={radii}
                slotCount={inputs.slotCount}
                toothWidth={derived.toothWidth}
                statorBoreOD={derived.statorOuterDiameter}
                B_tooth={B_tooth}
                onHover={show}
                onLeave={hide}
              />
              <WindingCoils
                radii={radii}
                slotCount={inputs.slotCount}
                windingLayout={derived.windingLayout}
                toothWidth={derived.toothWidth}
                statorBoreOD={derived.statorOuterDiameter}
                turnsPerTooth={derived.turnsPerTooth}
                wireDiameter={derived.wireDiameter}
                windingLayers={inputs.windingLayers}
                fillFactorRequired={derived.fillFactorRequired}
                slotFillOK={derived.slotFillOK}
                wireGauge={
                  inputs.wireOverrideEnabled
                    ? `${derived.wireDiameter.toFixed(2)}mm`
                    : inputs.wireGauge
                }
                scale={scale}
                onHover={show}
                onLeave={hide}
              />
            </>
          ) : (
            <SlotlessWinding radii={radii} />
          )}
          <StatorYoke
            radii={radii}
            yokeThickness={derived.statorYokeThickness}
            onHover={show}
            onLeave={hide}
          />
        </g>

        {/* Dimension annotations: in absolute SVG coordinates */}
        <DimensionLines
          inputs={inputs}
          derived={derived}
          scale={scale}
          layoutSize={size}
        />

        {/* Tooltip overlay: renders on top of all elements */}
        <SVGTooltipOverlay tooltip={tooltip} />
      </svg>
    </div>
  );
}
