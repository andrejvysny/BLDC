/**
 * Electrical State — commutation & waveform model for the animations.
 *
 * Pure functions mapping an electrical rotor angle to normalized phase
 * quantities. Two drive modes:
 *
 *  - "six-step": classic 120°-conduction trapezoidal BLDC drive. At any
 *    instant two phases conduct a flat block of current, one floats.
 *  - "sinusoidal": three-phase sine currents (FOC-style), current space
 *    vector held 90° electrical ahead of the rotor flux.
 *
 * Back-EMF is modeled as a 120°-flat-top trapezoid per phase (the classic
 * concentrated-winding, high-embrace shape) regardless of drive mode; with
 * sinusoidal drive the fundamental is what matters and the trapezoid is
 * close enough for educational display.
 *
 * All outputs are normalized to [-1, 1]; multiply by the operating-point
 * peak values (iqPeak_A, kePhasePeak·ω) for real units.
 */

export type DriveMode = "six-step" | "sinusoidal";

export interface PhaseTriple {
  a: number;
  b: number;
  c: number;
}

export interface ElectricalState {
  /** Electrical angle, wrapped to [0, 360) degrees */
  thetaE_deg: number;
  /** Six-step commutation sector 0-5 (also defined for sinusoidal mode) */
  sector: number;
  /** Normalized phase currents [-1, 1] */
  currents: PhaseTriple;
  /** Normalized phase back-EMFs [-1, 1] (trapezoidal, 120° flat top) */
  backEmf: PhaseTriple;
  /**
   * Stator current space-vector angle in ELECTRICAL degrees (0° = phase-A
   * magnetic axis). NaN when all currents are zero.
   */
  mmfAngleE_deg: number;
  /** Normalized instantaneous torque Σ e·i (1 = ideal flat-top value) */
  torqueNorm: number;
  /** Per-phase conduction state for six-step: -1, 0, +1 */
  conduction: PhaseTriple;
  /** Hall sensor states (120° placement), for display */
  halls: [boolean, boolean, boolean];
}

const DEG = Math.PI / 180;

export function wrap360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Trapezoidal back-EMF, 120° flat top, unit amplitude.
 * Aligned so that the waveform is the derivative-of-flux convention:
 * peak positive plateau centered at 90° (like sin), linear transitions 60° wide.
 */
export function trapezoid(thetaDeg: number): number {
  const t = wrap360(thetaDeg);
  if (t < 60) return t / 60; // rising ramp
  if (t < 120) return 1; // positive plateau
  if (t < 180) return (180 - t) / 60; // falling ramp... to 0 at 180
  if (t < 240) return -(t - 180) / 60; // falling to -1
  if (t < 300) return -1; // negative plateau
  return -(360 - t) / 60; // rising back to 0
}

/**
 * Six-step conduction table (120° conduction).
 * Sector k spans [k·60°, (k+1)·60°) of electrical angle, with the sector
 * boundaries placed so current blocks overlap the back-EMF plateaus
 * (current in phase with EMF → positive torque).
 */
const SIX_STEP_TABLE: ReadonlyArray<PhaseTriple> = [
  { a: 1, b: -1, c: 0 }, // sector 0
  { a: 1, b: 0, c: -1 }, // sector 1
  { a: 0, b: 1, c: -1 }, // sector 2
  { a: -1, b: 1, c: 0 }, // sector 3
  { a: -1, b: 0, c: 1 }, // sector 4
  { a: 0, b: -1, c: 1 }, // sector 5
];

export function computeElectricalState(
  thetaEDegRaw: number,
  mode: DriveMode,
): ElectricalState {
  const thetaE = wrap360(thetaEDegRaw);

  // Back-EMF: phase A plateau centered at 90°/270°; B and C shifted ±120°.
  const backEmf: PhaseTriple = {
    a: trapezoid(thetaE),
    b: trapezoid(thetaE - 120),
    c: trapezoid(thetaE - 240),
  };

  // Sector: aligned so that within sector k the six-step currents sit on the
  // EMF plateaus. Phase-A EMF plateau spans 60°-120°; the A(+),B(-) block
  // (sector 0 row) should be active while both A's plateau and B's negative
  // plateau overlap → offset the sector counter by -30° so boundaries land
  // at 30°, 90°, 150°, ...
  const sector = Math.floor(wrap360(thetaE - 30) / 60);

  const conduction = SIX_STEP_TABLE[sector] ?? { a: 0, b: 0, c: 0 };

  let currents: PhaseTriple;
  if (mode === "six-step") {
    currents = { ...conduction };
  } else {
    // Sinusoidal: current vector 90°e ahead of rotor flux axis.
    // With EMF ∝ sin-like trapezoid peaking at 90°, in-phase sinusoidal
    // currents are sin(θ), sin(θ-120°), sin(θ-240°).
    currents = {
      a: Math.sin(thetaE * DEG),
      b: Math.sin((thetaE - 120) * DEG),
      c: Math.sin((thetaE - 240) * DEG),
    };
  }

  // Current space vector: 2/3 (ia + ib·e^{j120°} + ic·e^{j240°}),
  // angle measured from the phase-A magnetic axis.
  const re =
    (2 / 3) *
    (currents.a +
      currents.b * Math.cos(120 * DEG) +
      currents.c * Math.cos(240 * DEG));
  const im =
    (2 / 3) *
    (currents.b * Math.sin(120 * DEG) + currents.c * Math.sin(240 * DEG));
  const mag = Math.hypot(re, im);
  const mmfAngleE_deg = mag > 1e-9 ? wrap360(Math.atan2(im, re) / DEG) : NaN;

  // Normalized torque: Σ e·i / 2 (six-step ideal: two phases × 1·1 = 2).
  const torqueNorm =
    (backEmf.a * currents.a +
      backEmf.b * currents.b +
      backEmf.c * currents.c) /
    2;

  // Hall sensors at 0°, 120°, 240° electrical: high while their axis sees N.
  const halls: [boolean, boolean, boolean] = [
    wrap360(thetaE) < 180,
    wrap360(thetaE - 120) < 180,
    wrap360(thetaE - 240) < 180,
  ];

  return {
    thetaE_deg: thetaE,
    sector,
    currents,
    backEmf,
    mmfAngleE_deg,
    torqueNorm,
    conduction,
    halls,
  };
}

/** Human-readable six-step sector description, e.g. "A+ → B−  (C floats)". */
export function describeSector(sector: number): string {
  const t = SIX_STEP_TABLE[sector];
  if (!t) return "";
  const entries = Object.entries(t) as ["a" | "b" | "c", number][];
  const from = entries.find(([, v]) => v > 0)?.[0].toUpperCase() ?? "?";
  const to = entries.find(([, v]) => v < 0)?.[0].toUpperCase() ?? "?";
  const float = entries.find(([, v]) => v === 0)?.[0].toUpperCase() ?? "?";
  return `${from}+ → ${to}−  (${float} floats)`;
}

export const PHASE_COLORS: Record<"A" | "B" | "C", string> = {
  A: "#fbbf24", // amber
  B: "#38bdf8", // sky
  C: "#fb7185", // rose
};
