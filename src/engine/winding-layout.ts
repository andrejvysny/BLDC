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
 * Compute winding factor using phasor summation method.
 * Works for any slot/pole combination and harmonic order.
 */
export function computeWindingFactor(
  slots: number,
  poles: number,
  _layers: 1 | 2 | 3,
  harmonicOrder?: number,
): number {
  const p = poles / 2;
  // alpha_e already includes pole-pair factor, so h=1 is the fundamental
  const h = harmonicOrder ?? 1;
  const alpha_e = (2 * Math.PI * p) / slots; // electrical angle per slot in radians

  // Determine which slots belong to phase A
  const phaseASlots: number[] = [];
  for (let k = 0; k < slots; k++) {
    const angle = ((((k * alpha_e * 180) / Math.PI) % 360) + 360) % 360;
    const sector = Math.floor(((angle + 30) % 360) / 60);
    if (sector === 0 || sector === 3) {
      // Phase A sectors
      phaseASlots.push(k);
    }
  }

  if (phaseASlots.length === 0) return 0;

  // Phasor summation — negative-direction slots get negated phasors
  let realSum = 0;
  let imagSum = 0;

  for (const k of phaseASlots) {
    const angle = ((((k * alpha_e * 180) / Math.PI) % 360) + 360) % 360;
    const sector = Math.floor(((angle + 30) % 360) / 60);
    // Sector 0 = A+ (positive), sector 3 = A- (negative, negate phasor)
    const sign = sector === 3 ? -1 : 1;
    const phasorAngle = h * k * alpha_e;
    realSum += sign * Math.cos(phasorAngle);
    imagSum += sign * Math.sin(phasorAngle);
  }

  const magnitude = Math.sqrt(realSum * realSum + imagSum * imagSum);
  const kw = magnitude / phaseASlots.length;

  return kw;
}
