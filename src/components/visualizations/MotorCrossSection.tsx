import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { CX, CY, computeRadii, contourToSvgPath } from "./cross-section/utils";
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
  /** Hide dimension callouts (used when overlays need a clean canvas) */
  hideDimensions?: boolean;
  /** Extra SVG rendered in the STATOR (stationary) frame, above the motor */
  overlayStator?: ReactNode;
  /** Extra SVG rendered in the ROTOR (rotating) frame */
  overlayRotor?: ReactNode;
  /** Hide the accurate/schematic toggle button */
  hideModeToggle?: boolean;
}

export function MotorCrossSection({
  inputs,
  derived,
  rotorAngle = 0,
  hideDimensions = false,
  overlayStator,
  overlayRotor,
  hideModeToggle = false,
}: Props) {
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
  const inrunner = inputs.rotorConfig === "inrunner";

  const geometry = useMemo(
    () => computeMotorGeometry2D(inputs, derived),
    [inputs, derived],
  );
  const slotPaths = useMemo(
    () => geometry.statorSlots.map((c) => contourToSvgPath(c, scale)),
    [geometry, scale],
  );

  // Convert electrical angle to mechanical angle (degrees): theta_m = theta_e / polePairs
  const rotorRotation =
    inputs.poleCount > 0 ? rotorAngle / (inputs.poleCount / 2) : 0;
  const B_tooth = derived.B_tooth_T;

  const statorParts = (
    <>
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
            slotPaths={slotPaths}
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
      {/* Outrunner: fixed axle + bearing inside the stator center bore */}
      {!inrunner && radii.statorYokeInner > 14 && (
        <g pointerEvents="none">
          <circle
            r={radii.statorYokeInner * 0.72}
            fill="none"
            stroke="#5a6472"
            strokeWidth={radii.statorYokeInner * 0.14}
          />
          <circle r={radii.statorYokeInner * 0.42} fill="#94a3b8" />
          <circle
            r={radii.statorYokeInner * 0.42}
            fill="none"
            stroke="#475569"
            strokeWidth={1}
          />
          <line
            x1={0}
            y1={0}
            x2={radii.statorYokeInner * 0.36}
            y2={0}
            stroke="#334155"
            strokeWidth={1.2}
          />
        </g>
      )}
    </>
  );

  const rotorParts = (
    <>
      {!inrunner && <RotorBell radii={radii} />}
      <RotorBackIron radii={radii} />
      <Magnets
        radii={radii}
        poleCount={inputs.poleCount}
        rotorConfig={inputs.rotorConfig}
        embrace={inputs.magnetEmbrace}
        magnetGrade={inputs.magnetGrade}
        magnetThickness={inputs.magnetThickness}
        Br_temp={derived.Br_temp}
        magnetArrangement={inputs.magnetArrangement}
        halbachSegmentsPerPole={inputs.halbachSegmentsPerPole}
        onHover={show}
        onLeave={hide}
      />
      {inrunner && radii.backIronInner > 0.5 && (
        <>
          {/* Shaft: solid steel core with a keyway mark so rotation is visible */}
          <circle r={radii.backIronInner} fill="#94a3b8" />
          <circle
            r={radii.backIronInner}
            fill="none"
            stroke="#475569"
            strokeWidth={1}
          />
          <line
            x1={0}
            y1={0}
            x2={radii.backIronInner * 0.9}
            y2={0}
            stroke="#334155"
            strokeWidth={1.5}
          />
        </>
      )}
    </>
  );

  return (
    <div ref={containerRef} className="h-full w-full relative">
      <svg viewBox="0 0 480 480" className="w-full h-full">
        <g transform={`translate(${CX}, ${CY})`}>
          {inrunner ? (
            <>
              {/* Stationary housing sleeve */}
              <RotorBell radii={radii} />
              {statorParts}
              {/* Rotating rotor assembly in the middle */}
              <g transform={`rotate(${rotorRotation})`}>
                {rotorParts}
                {overlayRotor}
              </g>
            </>
          ) : (
            <>
              <g transform={`rotate(${rotorRotation})`}>
                {rotorParts}
                {overlayRotor}
              </g>
              {statorParts}
            </>
          )}
          {overlayStator}
        </g>

        {/* Dimension annotations: in absolute SVG coordinates */}
        {!hideDimensions && (
          <DimensionLines
            inputs={inputs}
            derived={derived}
            scale={scale}
            layoutSize={size}
          />
        )}

        {/* Tooltip overlay: renders on top of all elements */}
        <SVGTooltipOverlay tooltip={tooltip} />
      </svg>
      {inputs.topology === "slotted" && !hideModeToggle && (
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
