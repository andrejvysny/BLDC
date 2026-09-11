/**
 * Inrunner topology regression tests.
 *
 * The inrunner geometry chain is new (the original engine was outrunner-only).
 * These tests pin the radial ordering invariants, chain consistency, preset
 * health, and a couple of hand-checkable anchors so future changes cannot
 * silently break the mirrored geometry.
 */
import { describe, it, expect } from "vitest";
import { computeAll } from "@/engine/compute-all";
import { computeMotorGeometry2D } from "@/engine/geometry-2d";
import { computeConstraints } from "@/engine/constraints";
import { normalizeMotorInputs } from "@/state/normalize-inputs";
import { DEFAULT_INPUTS } from "@/state/defaults";
import { PRESETS, presetToInputs } from "@/data/presets";
import type { MotorInputs } from "@/types";

const slottedInrunner: MotorInputs = normalizeMotorInputs({
  ...presetToInputs(PRESETS.inrunner_540!),
});

const slotlessInrunner: MotorInputs = normalizeMotorInputs({
  ...presetToInputs(PRESETS.slotless_inrunner!),
});

describe("Inrunner geometry chain — radial ordering invariants", () => {
  for (const [name, inputs] of [
    ["slotted", slottedInrunner],
    ["slotless", slotlessInrunner],
  ] as const) {
    it(`${name} inrunner: shaft < rotor yoke < magnets < gap < stator bore < stator OD`, () => {
      const d = computeAll(inputs);
      expect(d.rotorConfig).toBe("inrunner");
      // Rotor stack from the center out
      expect(d.shaftDiameter).toBeGreaterThanOrEqual(0);
      expect(d.rotorBackIronOD).toBeGreaterThan(d.shaftDiameter);
      expect(d.magnetInnerDiameter).toBe(d.rotorBackIronOD);
      expect(d.magnetOuterDiameter).toBeGreaterThan(d.magnetInnerDiameter);
      // Air gap between magnet OD and stator bore
      expect(d.statorBoreDiameter).toBeGreaterThan(d.magnetOuterDiameter);
      // Stator bore < stator OD (yoke at the outside)
      expect(d.statorOuterDiameter).toBeGreaterThan(d.statorBoreDiameter);
      // Gap mean sits between magnet OD and bore
      expect(d.gapMeanDiameter).toBeGreaterThan(d.magnetOuterDiameter);
      expect(d.gapMeanDiameter).toBeLessThan(d.statorBoreDiameter);
      // Rotor yoke mean inside the magnets
      expect(d.rotorYokeMeanDiameter).toBeLessThan(d.magnetInnerDiameter);
      expect(d.rotorYokeMeanDiameter).toBeGreaterThan(d.shaftDiameter / 2);
    });
  }

  it("slotted inrunner: slots + yoke exactly fill the stator annulus", () => {
    const d = computeAll(slottedInrunner);
    const annulus = (d.statorOuterDiameter - d.statorBoreDiameter) / 2;
    expect(d.slotDepth + d.statorYokeThickness).toBeCloseTo(annulus, 6);
  });

  it("slotted inrunner: mechanical air gap is preserved through the chain", () => {
    const d = computeAll(slottedInrunner);
    const gap = (d.statorBoreDiameter - d.magnetOuterDiameter) / 2;
    expect(gap).toBeCloseTo(slottedInrunner.airGap, 6);
  });

  it("slotless inrunner: magnetic gap = mech gap + winding thickness", () => {
    const d = computeAll(slotlessInrunner);
    const totalGap = (d.statorBoreDiameter - d.magnetOuterDiameter) / 2;
    expect(totalGap).toBeCloseTo(
      slotlessInrunner.airGap + slotlessInrunner.windingThickness,
      6,
    );
  });

  it("slot widths grow outward (slots widen away from the bore)", () => {
    const d = computeAll(slottedInrunner);
    expect(d.slotWidthAtBottom).toBeGreaterThan(d.slotWidthAtShoe);
    expect(d.slotArea).toBeGreaterThan(0);
  });

  it("rotorODOverride drives the magnet OD directly", () => {
    const overridden = normalizeMotorInputs({
      ...slottedInrunner,
      rotorODOverride: 15,
    });
    const d = computeAll(overridden);
    expect(d.magnetOuterDiameter).toBeCloseTo(15, 6);
    expect(d.statorBoreDiameter).toBeCloseTo(15 + 2 * overridden.airGap, 6);
  });
});

describe("Inrunner presets — health", () => {
  for (const key of ["inrunner_540", "slotless_inrunner"] as const) {
    it(`${key} computes without NaN and without any warnings`, () => {
      const d = computeAll(presetToInputs(PRESETS[key]!));
      expect(d.warnings).toHaveLength(0);
      for (const [field, value] of Object.entries(d)) {
        if (typeof value === "number") {
          expect(Number.isFinite(value), `${field} finite`).toBe(true);
        }
      }
    });
  }

  it("inrunner_540 (3650-class, 9S6P double layer) anchors", () => {
    const d = computeAll(presetToInputs(PRESETS.inrunner_540!));
    expect(d.windingFactor).toBeCloseTo(0.866, 2);
    expect(d.kvLlRpmPerV).toBeGreaterThan(2500);
    expect(d.kvLlRpmPerV).toBeLessThan(3300);
    // Single-strand wire model: expect tens of mOhm (real motors with
    // parallel strands measure ~10-20 mOhm — documented model limitation)
    expect(d.phaseResistance_Ohm).toBeGreaterThan(0.01);
    expect(d.phaseResistance_Ohm).toBeLessThan(0.1);
  });

  it("slotless_inrunner lands near the Maxon EC-max 22 class anchor", () => {
    // Maxon EC-max 22 (283839): ~701 rpm/V, terminal R 6.93 Ohm, slotless.
    const d = computeAll(presetToInputs(PRESETS.slotless_inrunner!));
    expect(d.kvLlRpmPerV).toBeGreaterThan(600);
    expect(d.kvLlRpmPerV).toBeLessThan(800);
    expect(d.coggingTorque_Nm).toBe(0);
    expect(d.windingFactor).toBeCloseTo(0.866, 2);
    // Phase R same order of magnitude as the datasheet terminal resistance
    expect(d.phaseResistance_Ohm).toBeGreaterThan(1);
    expect(d.phaseResistance_Ohm).toBeLessThan(10);
  });
});

describe("Inrunner 2D contours", () => {
  it("slotted inrunner: slots/teeth built with 4 fillet+boundary arcs each", () => {
    const inputs = slottedInrunner;
    const geo = computeMotorGeometry2D(inputs, computeAll(inputs));
    expect(geo.rotorConfig).toBe("inrunner");
    expect(geo.statorSlots).toHaveLength(inputs.slotCount);
    expect(geo.toothProfiles).toHaveLength(inputs.slotCount);
    for (const slot of geo.statorSlots) {
      expect(slot.segments.filter((s) => s.type === "arc")).toHaveLength(4);
    }
    // Slot-boundary radii ordering: bore < yoke boundary < stator outer
    expect(geo.statorBoreRadius).toBeLessThan(geo.yokeOuterRadius);
    expect(geo.yokeOuterRadius).toBeLessThan(geo.statorOuterRadius);
    // Rotor: magnets outside the back-iron, shaft in the middle
    expect(geo.shaftRadius).toBeGreaterThan(0);
    expect(geo.rotorBackIronInnerRadius).toBeCloseTo(geo.shaftRadius, 9);
    expect(geo.rotorBackIronOuterRadius).toBeCloseTo(geo.magnetInnerRadius, 9);
  });

  it("all slot contour points stay within [bore, yoke boundary] radially", () => {
    const inputs = slottedInrunner;
    const geo = computeMotorGeometry2D(inputs, computeAll(inputs));
    for (const slot of geo.statorSlots) {
      for (const seg of slot.segments) {
        const pts =
          seg.type === "line"
            ? [seg.start, seg.end]
            : [
                {
                  x: seg.center.x + seg.radius * Math.cos(seg.startAngle),
                  y: seg.center.y + seg.radius * Math.sin(seg.startAngle),
                },
                {
                  x: seg.center.x + seg.radius * Math.cos(seg.endAngle),
                  y: seg.center.y + seg.radius * Math.sin(seg.endAngle),
                },
              ];
        for (const p of pts) {
          const r = Math.hypot(p.x, p.y);
          expect(r).toBeGreaterThanOrEqual(geo.statorBoreRadius - 1e-6);
          expect(r).toBeLessThanOrEqual(geo.yokeOuterRadius + 1e-6);
        }
      }
    }
  });
});

describe("Inrunner constraints & sweep robustness", () => {
  it("constraints stay finite and ordered for inrunner inputs", () => {
    const c = computeConstraints(slottedInrunner);
    for (const [field, range] of Object.entries(c)) {
      expect(Number.isFinite(range.min), `${field}.min finite`).toBe(true);
      expect(Number.isFinite(range.max), `${field}.max finite`).toBe(true);
      expect(range.max, `${field} max >= min`).toBeGreaterThanOrEqual(
        range.min,
      );
    }
  });

  it("computeAll never produces NaN across an inrunner parameter sweep", () => {
    for (const poleCount of [2, 4, 6, 10, 14]) {
      for (const slotCount of [3, 6, 9, 12]) {
        for (const topology of ["slotted", "slotless"] as const) {
          const inputs = normalizeMotorInputs({
            ...DEFAULT_INPUTS,
            rotorConfig: "inrunner",
            topology,
            slotCount,
            poleCount,
            motorOD: 30,
            magnetThickness: 1.5,
            airGap: 0.3,
          });
          const d = computeAll(inputs);
          for (const [field, value] of Object.entries(d)) {
            if (typeof value === "number") {
              expect(
                Number.isNaN(value),
                `${slotCount}S${poleCount}P ${topology} ${field} is NaN`,
              ).toBe(false);
            }
          }
        }
      }
    }
  });
});
