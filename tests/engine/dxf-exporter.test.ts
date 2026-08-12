import { describe, expect, it } from "vitest";
import { PRESETS, presetToInputs } from "@/data";
import { computeAll } from "@/engine";
import { computeMotorGeometry2D } from "@/engine/geometry-2d";
import { exportMotorDxf, type DxfPreset } from "@/export/dxf-exporter";

interface DxfEntity {
  type: string;
  layer: string;
  /** DXF group code -> last value seen for this entity */
  groups: Map<number, number>;
}

/**
 * Minimal DXF entity reader: the file is a flat stream of (code, value) pairs
 * and a group code of 0 starts a new entity.
 */
function parseEntities(dxf: string): DxfEntity[] {
  const lines = dxf.split("\n").map((l) => l.trim());
  const entities: DxfEntity[] = [];
  let current: DxfEntity | null = null;

  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number(lines[i]);
    const value = lines[i + 1]!;
    if (!Number.isFinite(code)) continue;

    if (code === 0) {
      current = ["ARC", "CIRCLE", "LINE"].includes(value)
        ? { type: value, layer: "", groups: new Map() }
        : null;
      if (current) entities.push(current);
      continue;
    }
    if (!current) continue;
    if (code === 8) {
      current.layer = value;
    } else {
      const n = Number(value);
      if (Number.isFinite(n)) current.groups.set(code, n);
    }
  }

  return entities;
}

/** DXF arcs always sweep CCW from group 50 to group 51. */
function arcSweepDegrees(entity: DxfEntity): number {
  const start = entity.groups.get(50) ?? 0;
  const end = entity.groups.get(51) ?? 0;
  return ((end - start) % 360 + 360) % 360;
}

const PRESET_MODES: DxfPreset[] = ["stator_lamination", "full_cross_section"];

describe("DXF export", () => {
  const inputs = presetToInputs(PRESETS.small_drone);
  const derived = computeAll(inputs);
  const geometry = computeMotorGeometry2D(inputs, derived);

  for (const mode of PRESET_MODES) {
    describe(mode, () => {
      const dxf = exportMotorDxf(geometry, mode);
      const entities = parseEntities(dxf);

      it("produces a non-empty DXF with entities", () => {
        expect(dxf).toContain("ENTITIES");
        expect(entities.length).toBeGreaterThan(0);
      });

      it("emits no major arcs (CW segments must be angle-swapped, not complemented)", () => {
        const arcs = entities.filter((e) => e.type === "ARC");
        expect(arcs.length).toBeGreaterThan(0);
        for (const a of arcs) {
          expect(arcSweepDegrees(a)).toBeLessThan(200);
        }
      });

      it("keeps arc angles in [0, 360)", () => {
        for (const a of entities.filter((e) => e.type === "ARC")) {
          for (const code of [50, 51]) {
            const v = a.groups.get(code)!;
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThan(360);
          }
        }
      });

      it("has no tooth-root circle on the cut layer STATOR_LAMI", () => {
        const rootCircles = entities.filter(
          (e) =>
            e.type === "CIRCLE" &&
            e.layer === "STATOR_LAMI" &&
            Math.abs((e.groups.get(40) ?? 0) - geometry.yokeOuterRadius) < 1e-3,
        );
        expect(rootCircles).toHaveLength(0);
      });

      it("keeps the tooth-root circle as a REFERENCE-layer annotation", () => {
        const ref = entities.filter(
          (e) => e.type === "CIRCLE" && e.layer === "REFERENCE",
        );
        expect(ref).toHaveLength(1);
        expect(ref[0]!.groups.get(40)).toBeCloseTo(geometry.yokeOuterRadius, 5);
      });

      it("puts the stator bore and center bore on STATOR_LAMI", () => {
        const radii = entities
          .filter((e) => e.type === "CIRCLE" && e.layer === "STATOR_LAMI")
          .map((e) => e.groups.get(40)!);
        const has = (target: number) =>
          radii.some((r) => Math.abs(r - target) < 1e-6);
        expect(has(geometry.statorBoreRadius)).toBe(true);
        expect(has(geometry.statorCenterBoreRadius)).toBe(true);
      });
    });
  }

  it("draws the AIRGAP circle inside the actual gap", () => {
    const entities = parseEntities(
      exportMotorDxf(geometry, "full_cross_section"),
    );
    const airgap = entities.filter(
      (e) => e.type === "CIRCLE" && e.layer === "AIRGAP",
    );
    expect(airgap).toHaveLength(1);

    const r = airgap[0]!.groups.get(40)!;
    expect(r).toBeGreaterThan(geometry.statorBoreRadius);
    expect(r).toBeLessThan(geometry.magnetInnerRadius);
    // Mid-gap, i.e. never displaced into the magnets
    expect(r).toBeCloseTo(
      (geometry.statorBoreRadius + geometry.magnetInnerRadius) / 2,
      6,
    );
  });

  it("omits rotor layers from the lamination-only preset", () => {
    const layers = new Set(
      parseEntities(exportMotorDxf(geometry, "stator_lamination")).map(
        (e) => e.layer,
      ),
    );
    expect(layers.has("MAGNETS")).toBe(false);
    expect(layers.has("AIRGAP")).toBe(false);
  });

  it("exports every preset without degenerate arcs", () => {
    for (const preset of Object.values(PRESETS)) {
      const pInputs = presetToInputs(preset);
      const pGeometry = computeMotorGeometry2D(pInputs, computeAll(pInputs));
      const entities = parseEntities(
        exportMotorDxf(pGeometry, "full_cross_section"),
      );

      for (const a of entities.filter((e) => e.type === "ARC")) {
        expect(arcSweepDegrees(a)).toBeLessThan(200);
        expect(a.groups.get(40)).toBeGreaterThan(0);
      }
    }
  });
});
