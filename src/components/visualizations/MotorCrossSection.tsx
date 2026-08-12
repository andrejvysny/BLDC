import { useMemo, useState } from "react";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { CX, CY, computeRadii } from "./cross-section/utils";
import { AccurateStatorTeeth } from "./cross-section/AccurateStatorTeeth";
import { computeMotorGeometry2D } from "@/engine/geometry-2d";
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
  const [accurateMode, setAccurateMode] = useState(true);

  const geometry = useMemo(
    () => computeMotorGeometry2D(inputs, derived),
    [inputs, derived],
  );

  // Convert electrical angle to mechanical angle (degrees): theta_m = theta_e / polePairs
  const rotorRotation =
    inputs.poleCount > 0 ? rotorAngle / (inputs.poleCount / 2) : 0;
  const B_tooth = derived.B_tooth_T;

  return (
    <div ref={containerRef} className="h-full w-full relative">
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
              {accurateMode ? (
                <AccurateStatorTeeth
                  geometry={geometry}
                  scale={scale}
                  B_tooth={B_tooth}
                  onHover={show}
                  onLeave={hide}
                />
              ) : (
                <StatorTeeth
                  radii={radii}
                  slotCount={inputs.slotCount}
                  toothWidth={derived.toothWidth}
                  slotOpeningWidth={derived.slotOpeningWidth}
                  scale={scale}
                  B_tooth={B_tooth}
                  onHover={show}
                  onLeave={hide}
                />
              )}
              <WindingCoils
                radii={radii}
                slotCount={inputs.slotCount}
                windingLayout={derived.windingLayout}
                toothWidth={derived.toothWidth}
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
            <SlotlessWinding
              radii={radii}
              poleCount={inputs.poleCount}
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
              windingThickness={inputs.windingThickness}
              scale={scale}
              onHover={show}
              onLeave={hide}
            />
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
      {inputs.topology === "slotted" && (
        <button
          type="button"
          onClick={() => setAccurateMode((m) => !m)}
          className="absolute top-1 right-1 px-2 py-0.5 text-[10px] rounded bg-slate-700 text-slate-400 hover:text-slate-200 hover:bg-slate-600 transition-colors"
        >
          {accurateMode ? "Accurate" : "Schematic"}
        </button>
      )}
    </div>
  );
}
