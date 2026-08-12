import type { SlotPoleEntry } from "../types/data-types";

// Single-layer (alternate-tooth) fundamental winding factors.
// Values validated against the general coil-EMF phasor calculator in
// engine/winding-layout.ts (which reproduces every 2-layer table entry
// exactly); single-layer kw >= the 2-layer value for the same combo because
// the alternate-tooth coil subset aligns better.
// Odd slot counts cannot form a single-layer concentrated winding (a coil
// occupies two slots, so slots must be even) — 9S entries are marked
// non-viable; the engine falls back to the phasor calculator, which
// returns 0 and triggers the untabulated-combo warning.
export const SLOT_POLE_SINGLE_LAYER: Record<string, SlotPoleEntry> = {
  "6S4P": { kw: 0.866, lcm: 12, spp: 0.5, symmetry: 3, viable: true },
  "6S8P": { kw: 0.866, lcm: 24, spp: 0.25, symmetry: 3, viable: true },
  "9S6P": { kw: 0, lcm: 18, spp: 0.5, symmetry: 3, viable: false },
  "9S8P": { kw: 0, lcm: 72, spp: 0.375, symmetry: 3, viable: false },
  "9S10P": { kw: 0, lcm: 90, spp: 0.3, symmetry: 3, viable: false },
  "9S12P": { kw: 0, lcm: 36, spp: 0.25, symmetry: 3, viable: false },
  "12S8P": { kw: 0.866, lcm: 24, spp: 0.5, symmetry: 3, viable: true },
  "12S10P": { kw: 0.966, lcm: 60, spp: 0.4, symmetry: 3, viable: true },
  "12S14P": { kw: 0.966, lcm: 84, spp: 2 / 7, symmetry: 3, viable: true },
  "12S16P": { kw: 0.866, lcm: 48, spp: 0.25, symmetry: 3, viable: true },
  "18S16P": { kw: 0.945, lcm: 144, spp: 0.375, symmetry: 3, viable: true },
  "18S20P": { kw: 0.945, lcm: 180, spp: 0.3, symmetry: 3, viable: true },
  "24S20P": { kw: 0.966, lcm: 120, spp: 0.4, symmetry: 3, viable: true },
  "24S22P": { kw: 0.958, lcm: 264, spp: 4 / 11, symmetry: 3, viable: true },
  "24S28P": { kw: 0.966, lcm: 168, spp: 2 / 7, symmetry: 3, viable: true },
  "36S42P": { kw: 0.966, lcm: 252, spp: 2 / 7, symmetry: 3, viable: true },
};
