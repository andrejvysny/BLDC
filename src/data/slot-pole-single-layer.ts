import type { SlotPoleEntry } from "../types/data-types";

// Single-layer winding factor data
// Known values: 12S/14P=0.966, 12S/10P=0.966
// For unknown combos, same value as double-layer (conservative)
export const SLOT_POLE_SINGLE_LAYER: Record<string, SlotPoleEntry> = {
  "6S4P": { kw: 0.866, lcm: 12, spp: 0.5, symmetry: 3, viable: true },
  "6S8P": { kw: 0.866, lcm: 24, spp: 0.25, symmetry: 3, viable: true },
  "9S6P": { kw: 0.866, lcm: 18, spp: 0.5, symmetry: 3, viable: true },
  "9S8P": { kw: 0.945, lcm: 72, spp: 0.375, symmetry: 3, viable: true },
  "9S10P": { kw: 0.945, lcm: 90, spp: 0.3, symmetry: 3, viable: true },
  "9S12P": { kw: 0.866, lcm: 36, spp: 0.25, symmetry: 3, viable: true },
  "12S8P": { kw: 0.866, lcm: 24, spp: 0.5, symmetry: 3, viable: true },
  "12S10P": { kw: 0.966, lcm: 60, spp: 0.4, symmetry: 3, viable: true },
  "12S14P": { kw: 0.966, lcm: 84, spp: 2 / 7, symmetry: 3, viable: true },
  "12S16P": { kw: 0.866, lcm: 48, spp: 0.25, symmetry: 3, viable: true },
  "18S16P": { kw: 0.945, lcm: 144, spp: 0.375, symmetry: 3, viable: true },
  "18S20P": { kw: 0.945, lcm: 180, spp: 0.3, symmetry: 3, viable: true },
  "24S20P": { kw: 0.933, lcm: 120, spp: 0.4, symmetry: 3, viable: true },
  "24S22P": { kw: 0.949, lcm: 264, spp: 4 / 11, symmetry: 3, viable: true },
  "24S28P": { kw: 0.933, lcm: 168, spp: 2 / 7, symmetry: 3, viable: true },
  "36S42P": { kw: 0.933, lcm: 252, spp: 2 / 7, symmetry: 3, viable: true },
};
