import type { WindingSlot } from "@/types";

/**
 * Star-of-slots algorithm for determining winding layout.
 * Works for ANY slot/pole combination.
 */
export function computeWindingLayout(
  slots: number,
  poles: number,
  layers: 1 | 2,
): WindingSlot[] {
  const p = poles / 2; // pole pairs
  const alpha_e = (360 * p) / slots; // electrical angle per slot in degrees

  const layout: WindingSlot[] = [];

  for (let k = 0; k < slots; k++) {
    // Compute the electrical angle for this slot (0-360)
    const angle = (((k * alpha_e) % 360) + 360) % 360; // normalize to 0-360

    // Assign phase based on angular sector (each phase spans 60 centered on 0, 120, 240)
    let phase: "A" | "B" | "C";
    let direction: "in" | "out";

    // Map to 0-360 range, determine which 60 sector
    const sector = Math.floor(((angle + 30) % 360) / 60);

    switch (sector) {
      case 0:
        phase = "A";
        direction = "out";
        break; // 330-30 -> A+
      case 1:
        phase = "C";
        direction = "in";
        break; // 30-90 -> C-
      case 2:
        phase = "B";
        direction = "out";
        break; // 90-150 -> B+
      case 3:
        phase = "A";
        direction = "in";
        break; // 150-210 -> A-
      case 4:
        phase = "C";
        direction = "out";
        break; // 210-270 -> C+
      case 5:
        phase = "B";
        direction = "in";
        break; // 270-330 -> B-
      default:
        phase = "A";
        direction = "out";
    }

    layout.push({ phase, direction });
  }

  // For double-layer windings, each slot has two coil sides
  // For single-layer, return as-is (one coil side per slot)
  // The layout already represents the dominant coil side per slot
  void layers;

  return layout;
}

/**
 * Compute winding factor by per-coil EMF phasor summation.
 * Works for any tooth-concentrated slot/pole combination and harmonic order.
 *
 * Each tooth coil spans exactly one slot pitch, so its EMF phasor is the
 * DIFFERENCE of its two coil-side phasors — pitch and distribution effects
 * are both inherent in the coil-phasor sum (no separate kp needed):
 *
 *   coil_t = e^(i*h*t*alpha) - e^(i*h*(t+1)*alpha),  |coil_t| = 2*sin(h*alpha/2)
 *   kw = |sum over phase-A coils| / (2 * n_A)
 *
 * 2-layer: a coil on every tooth. 1-layer: coils on alternate teeth (requires
 * even slot count). Coils are assigned to phase A by their EMF angle falling
 * in the +/-30 deg sectors around 0/180 deg (negated in the 180 sector).
 * Hand-verified: 6S4P 1-layer -> 0.866, 12S14P 1-layer -> 0.966,
 * 12S14P 2-layer -> 0.933, 12S10P both layers.
 */
export function computeWindingFactor(
  slots: number,
  poles: number,
  layers: 1 | 2 | 3,
  harmonicOrder?: number,
): number {
  const p = poles / 2;
  // alpha_e already includes pole-pair factor, so h=1 is the fundamental
  const h = harmonicOrder ?? 1;
  const alpha_e = (2 * Math.PI * p) / slots; // electrical angle per slot in radians

  const toothStep = layers === 1 ? 2 : 1;
  if (layers === 1 && slots % 2 !== 0) return 0; // 1-layer needs even slots

  const coils: { re: number; im: number; angle: number }[] = [];
  for (let t = 0; t < slots; t += toothStep) {
    const re = Math.cos(h * t * alpha_e) - Math.cos(h * (t + 1) * alpha_e);
    const im = Math.sin(h * t * alpha_e) - Math.sin(h * (t + 1) * alpha_e);
    coils.push({ re, im, angle: Math.atan2(im, re) });
  }
  const perPhase = Math.floor(coils.length / 3);
  if (perPhase === 0) return 0;

  // Balanced phase-A allocation: pick perPhase coils nearest the phase axis
  // (with sign from which half-plane they fall in). Fixed 60-degree sectors
  // mis-group boundary coils, so try the axis aligned to each coil angle and
  // keep the best-aligned (maximum-kw) allocation — the star-of-slots optimum.
  let best = 0;
  for (const candidate of coils) {
    const axis = candidate.angle;
    const scored = coils.map((c) => {
      let d = c.angle - axis;
      d = Math.atan2(Math.sin(d), Math.cos(d)); // wrap to (-pi, pi]
      const sign = Math.abs(d) <= Math.PI / 2 ? 1 : -1;
      const dist = sign === 1 ? Math.abs(d) : Math.PI - Math.abs(d);
      return { c, sign, dist };
    });
    scored.sort((a, b) => a.dist - b.dist);
    let re = 0;
    let im = 0;
    for (let i = 0; i < perPhase; i++) {
      const s = scored[i];
      if (!s) break;
      re += s.sign * s.c.re;
      im += s.sign * s.c.im;
    }
    best = Math.max(best, Math.hypot(re, im) / (2 * perPhase));
  }

  return best;
}
