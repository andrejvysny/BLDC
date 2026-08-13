/**
 * Visual audit gallery — renders every visualization state side by side for
 * systematic review. Activated via #gallery in the URL. Not linked in the UI.
 */
import { useMemo } from "react";
import { computeAll } from "@/engine";
import { PRESETS, presetToInputs } from "@/data/presets";
import { normalizeMotorInputs } from "@/state/normalize-inputs";
import type { MotorInputs } from "@/types";
import { MotorCrossSection } from "@/components/visualizations/MotorCrossSection";
import { Motor3DView } from "@/components/three";
import { WaveformScope } from "@/components/animations/WaveformScope";
import { computeElectricalState } from "@/engine/electrical-state";
import {
  CommutationGlow,
  FieldVectors,
  RotorAxisArrow,
  ForceArrows,
  FluxOverlay,
  GapFieldRing,
} from "@/components/animations/overlays";

function Cell({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border border-slate-700 bg-slate-900/80 p-2 ${wide ? "col-span-2" : ""}`}
    >
      <p className="mb-1 text-[11px] font-semibold text-cyan-300">{title}</p>
      <div className="aspect-square w-full">{children}</div>
    </div>
  );
}

export default function GalleryApp() {
  const states = useMemo(() => {
    const outr = presetToInputs(PRESETS.small_drone!);
    const outrSlotless = normalizeMotorInputs({
      ...outr,
      topology: "slotless",
      windingThickness: 2.0,
    });
    const inr = presetToInputs(PRESETS.inrunner_540!);
    const inrSlotless = presetToInputs(PRESETS.slotless_inrunner!);
    const build = (inputs: MotorInputs) => ({ inputs, derived: computeAll(inputs) });
    return {
      outr: build(outr),
      outrSlotless: build(outrSlotless),
      inr: build(inr),
      inrSlotless: build(inrSlotless),
    };
  }, []);

  const thetaE = 35;
  const elec = computeElectricalState(thetaE, "six-step");

  const mk = (
    s: { inputs: MotorInputs; derived: ReturnType<typeof computeAll> },
    extra?: object,
  ) => ({
    inputs: s.inputs,
    derived: s.derived,
    scale: 190 / (s.inputs.motorOD / 2),
    state: elec,
    ...extra,
  });

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-slate-100">
      <h1 className="mb-3 text-lg font-bold">Visual Audit Gallery</h1>

      <h2 className="mb-2 text-sm font-semibold text-slate-300">2D cross-sections</h2>
      <div className="grid grid-cols-4 gap-3">
        <Cell title="Outrunner slotted (2205)">
          <MotorCrossSection {...states.outr} />
        </Cell>
        <Cell title="Outrunner SLOTLESS">
          <MotorCrossSection {...states.outrSlotless} />
        </Cell>
        <Cell title="Inrunner slotted (3650, 9S6P)">
          <MotorCrossSection {...states.inr} />
        </Cell>
        <Cell title="Inrunner SLOTLESS (EC-22)">
          <MotorCrossSection {...states.inrSlotless} />
        </Cell>
      </div>

      <h2 className="mb-2 mt-5 text-sm font-semibold text-slate-300">
        Animation overlays @ θe=35° six-step
      </h2>
      <div className="grid grid-cols-4 gap-3">
        <Cell title="Outrunner: flux + gap field">
          <MotorCrossSection
            {...states.outr}
            rotorAngle={-thetaE}
            hideDimensions
            hideModeToggle
            overlayStator={
              <GapFieldRing {...mk(states.outr)} />
            }
            overlayRotor={
              <FluxOverlay
                inputs={states.outr.inputs}
                derived={states.outr.derived}
                scale={190 / (states.outr.inputs.motorOD / 2)}
                dashOffset={0}
              />
            }
          />
        </Cell>
        <Cell title="Outrunner: glow + vectors + forces">
          <MotorCrossSection
            {...states.outr}
            rotorAngle={-thetaE}
            hideDimensions
            hideModeToggle
            overlayStator={
              <>
                <CommutationGlow {...mk(states.outr)} />
                <ForceArrows {...mk(states.outr)} />
                <FieldVectors {...mk(states.outr)} />
              </>
            }
            overlayRotor={
              <RotorAxisArrow
                inputs={states.outr.inputs}
                derived={states.outr.derived}
                scale={190 / (states.outr.inputs.motorOD / 2)}
              />
            }
          />
        </Cell>
        <Cell title="Inrunner: glow + vectors + forces">
          <MotorCrossSection
            {...states.inr}
            rotorAngle={-thetaE}
            hideDimensions
            hideModeToggle
            overlayStator={
              <>
                <CommutationGlow {...mk(states.inr)} />
                <ForceArrows {...mk(states.inr)} />
                <FieldVectors {...mk(states.inr)} />
              </>
            }
            overlayRotor={
              <RotorAxisArrow
                inputs={states.inr.inputs}
                derived={states.inr.derived}
                scale={190 / (states.inr.inputs.motorOD / 2)}
              />
            }
          />
        </Cell>
        <Cell title="Scope six-step @120° / sinusoidal @120°">
          <div className="flex h-full flex-col justify-between gap-2 overflow-hidden">
            <WaveformScope thetaE_deg={120} mode="six-step" />
            <WaveformScope thetaE_deg={120} mode="sinusoidal" />
          </div>
        </Cell>
      </div>

      <h2 className="mb-2 mt-5 text-sm font-semibold text-slate-300">3D states</h2>
      <div className="grid grid-cols-3 gap-3">
        <Cell title="3D Outrunner closed (labels)">
          <Motor3DView {...states.outr} showLabels className="h-full w-full" />
        </Cell>
        <Cell title="3D Outrunner EXPLODE 0.7">
          <Motor3DView {...states.outr} explode={0.7} showLabels className="h-full w-full" />
        </Cell>
        <Cell title="3D Outrunner CUTAWAY">
          <Motor3DView {...states.outr} cutaway className="h-full w-full" />
        </Cell>
        <Cell title="3D Inrunner closed">
          <Motor3DView {...states.inr} showLabels className="h-full w-full" />
        </Cell>
        <Cell title="3D Inrunner CUTAWAY">
          <Motor3DView {...states.inr} cutaway className="h-full w-full" />
        </Cell>
        <Cell title="3D Slotless inrunner EXPLODE 0.5">
          <Motor3DView {...states.inrSlotless} explode={0.5} showLabels className="h-full w-full" />
        </Cell>
      </div>
    </div>
  );
}
