/**
 * AnimationLab — the live commutation / torque / flux playground.
 *
 * One requestAnimationFrame loop advances the electrical angle; everything
 * (cross-section overlays, rotor rotation, waveform cursor) derives from it.
 *
 * Display convention: the rotor is driven with rotorAngle = −thetaE so the
 * machine spins toward increasing math angle (counter-clockwise on screen),
 * which keeps the overlay physics self-consistent (see overlays.tsx).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { MotorInputs, MotorDerived } from "@/types";
import { MotorCrossSection } from "@/components/visualizations/MotorCrossSection";
import {
  computeElectricalState,
  describeSector,
  wrap360,
} from "@/engine/electrical-state";
import type { DriveMode } from "@/engine/electrical-state";
import {
  CommutationGlow,
  FieldVectors,
  RotorAxisArrow,
  ForceArrows,
  FluxOverlay,
  GapFieldRing,
} from "./overlays";
import { WaveformScope } from "./WaveformScope";
import {
  Play,
  Pause,
  SkipForward,
  Zap,
  Magnet,
  MoveRight,
  Waves,
} from "lucide-react";

export interface AnimationLayers {
  glow: boolean;
  vectors: boolean;
  forces: boolean;
  flux: boolean;
  gapField: boolean;
}

interface Props {
  inputs: MotorInputs;
  derived: MotorDerived;
  /** Compact single-column layout (Learn mode embeds) */
  compact?: boolean;
  initialMode?: DriveMode;
  initialLayers?: Partial<AnimationLayers>;
  /** Hide the layer toggle row (Learn chapters preset the layers) */
  lockLayers?: boolean;
}

const DEFAULT_LAYERS: AnimationLayers = {
  glow: true,
  vectors: true,
  forces: false,
  flux: false,
  gapField: false,
};

const SPEEDS = [0.25, 0.5, 1, 2, 4] as const;
/** Electrical degrees per second at speed 1 */
const BASE_DEG_PER_S = 60;

export function AnimationLab({
  inputs,
  derived,
  compact = false,
  initialMode = "six-step",
  initialLayers,
  lockLayers = false,
}: Props) {
  const prefersReducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  const [thetaE, setThetaE] = useState(0);
  const [playing, setPlaying] = useState(!prefersReducedMotion);
  const [speed, setSpeed] = useState<number>(1);
  const [mode, setMode] = useState<DriveMode>(initialMode);
  const [layers, setLayers] = useState<AnimationLayers>({
    ...DEFAULT_LAYERS,
    ...initialLayers,
  });

  const playingRef = useRef(playing);
  playingRef.current = playing;
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (playingRef.current) {
        setThetaE((t) => t + dt * BASE_DEG_PER_S * speedRef.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const state = useMemo(
    () => computeElectricalState(thetaE, mode),
    [thetaE, mode],
  );

  const scale = 190 / (inputs.motorOD / 2);
  const slotless = inputs.topology === "slotless";

  const stepSector = () => {
    setPlaying(false);
    setThetaE((t) => {
      const inSector = wrap360(t - 30) % 60;
      return t + (60 - inSector) + 0.01;
    });
  };

  const toggle = (key: keyof AnimationLayers) =>
    setLayers((l) => ({ ...l, [key]: !l[key] }));

  const overlayStator = (
    <>
      {layers.gapField && (
        <GapFieldRing inputs={inputs} derived={derived} scale={scale} state={state} />
      )}
      {layers.glow && (
        <CommutationGlow inputs={inputs} derived={derived} scale={scale} state={state} />
      )}
      {layers.forces && (
        <ForceArrows inputs={inputs} derived={derived} scale={scale} state={state} />
      )}
      {layers.vectors && (
        <FieldVectors inputs={inputs} derived={derived} scale={scale} state={state} />
      )}
    </>
  );

  const overlayRotor = (
    <>
      {layers.flux && (
        <FluxOverlay
          inputs={inputs}
          derived={derived}
          scale={scale}
          dashOffset={-thetaE * 0.35}
        />
      )}
      {layers.vectors && (
        <RotorAxisArrow inputs={inputs} derived={derived} scale={scale} />
      )}
    </>
  );

  const layerButtons: {
    key: keyof AnimationLayers;
    label: string;
    icon: JSX.Element;
    hint: string;
  }[] = [
    {
      key: "glow",
      label: "Coil power",
      icon: <Zap size={12} />,
      hint: "Highlight which coils carry current right now",
    },
    {
      key: "vectors",
      label: "Field vectors",
      icon: <Magnet size={12} />,
      hint: "Stator field vector chasing the rotor's magnetic axis",
    },
    {
      key: "forces",
      label: "Forces",
      icon: <MoveRight size={12} />,
      hint: "Tangential force on each conductor (F = B·I·L) and net torque",
    },
    {
      key: "flux",
      label: "Flux paths",
      icon: <Waves size={12} />,
      hint: "Magnetic flux loops: magnet → gap → tooth → yoke → back",
    },
    {
      key: "gapField",
      label: "Gap field",
      icon: <Waves size={12} />,
      hint: "Radial field strength in the air gap (red = N out, blue = S in)",
    },
  ];

  const rpmEquivalent =
    derived.polePairs > 0
      ? (BASE_DEG_PER_S * speed) / 360 / derived.polePairs * 60
      : 0;

  return (
    <div className="space-y-3">
      {/* Transport bar */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="flex items-center gap-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 px-3 py-1.5 font-medium text-white transition-colors"
          aria-label={playing ? "Pause animation" : "Play animation"}
        >
          {playing ? <Pause size={13} /> : <Play size={13} />}
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          onClick={stepSector}
          className="flex items-center gap-1.5 rounded-md bg-slate-700 hover:bg-slate-600 px-3 py-1.5 text-slate-200 transition-colors"
          title="Advance one commutation step (60° electrical)"
        >
          <SkipForward size={13} />
          Step
        </button>
        <div className="flex items-center gap-1 rounded-md bg-slate-800 p-0.5">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              className={`rounded px-2 py-1 transition-colors ${
                speed === s
                  ? "bg-slate-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {s}×
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-md bg-slate-800 p-0.5">
          {(["six-step", "sinusoidal"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded px-2 py-1 transition-colors ${
                mode === m
                  ? "bg-slate-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title={
                m === "six-step"
                  ? "Classic trapezoidal drive: two phases on, one floats"
                  : "Field-oriented sinusoidal drive: smooth rotating field"
              }
            >
              {m === "six-step" ? "Six-step" : "Sinusoidal"}
            </button>
          ))}
        </div>
        <span className="ml-auto text-slate-400 tabular-nums">
          θe {wrap360(thetaE).toFixed(0)}° · slow-motion ≈{" "}
          {rpmEquivalent.toFixed(1)} RPM
        </span>
      </div>

      {/* Sector readout */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          {[0, 1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`h-1.5 w-6 rounded-full transition-colors ${
                mode === "six-step" && state.sector === s
                  ? "bg-cyan-400"
                  : "bg-slate-700"
              }`}
            />
          ))}
        </div>
        {mode === "six-step" ? (
          <span className="text-xs text-slate-300">
            Step {state.sector + 1}/6 —{" "}
            <span className="font-mono text-cyan-300">
              {describeSector(state.sector)}
            </span>
          </span>
        ) : (
          <span className="text-xs text-slate-300">
            Smooth rotating field — all three phases share the current
          </span>
        )}
      </div>

      {/* Viz + scope */}
      <div
        className={
          compact
            ? "space-y-3"
            : "grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start"
        }
      >
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 aspect-square max-h-[520px] mx-auto w-full">
          <MotorCrossSection
            inputs={inputs}
            derived={derived}
            rotorAngle={-thetaE}
            hideDimensions
            hideModeToggle
            overlayStator={overlayStator}
            overlayRotor={overlayRotor}
          />
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
          <WaveformScope thetaE_deg={thetaE} mode={mode} />
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            {mode === "six-step"
              ? "Six-step drive: at every instant exactly two phases conduct. Watch the torque trace (white) ripple at each 60° hand-off — that ripple is the price of simple electronics."
              : "Sinusoidal drive keeps the stator field turning smoothly, so the torque trace stays almost flat — this is what FOC controllers do."}
          </p>
        </div>
      </div>

      {/* Layer toggles */}
      {!lockLayers && (
        <div className="flex flex-wrap gap-1.5">
          {layerButtons.map(({ key, label, icon, hint }) => (
            <button
              key={key}
              type="button"
              onClick={() => toggle(key)}
              title={hint}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] border transition-colors ${
                layers[key]
                  ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200"
                  : "border-slate-700 bg-slate-800/60 text-slate-400 hover:text-slate-200"
              }`}
              aria-pressed={layers[key]}
            >
              {icon}
              {label}
            </button>
          ))}
          {slotless && (
            <span className="self-center text-[10px] text-slate-500">
              slotless: coils shown as phase belts
            </span>
          )}
        </div>
      )}
    </div>
  );
}
