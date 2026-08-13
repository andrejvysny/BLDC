import { describe, it, expect } from "vitest";
import { computeAll } from "@/engine/compute-all";
import { computeMotorGeometry2D } from "@/engine/geometry-2d";
import { presetToInputs, PRESETS } from "@/data/presets";
import { DEFAULT_INPUTS } from "@/state/defaults";
import type { Contour, Point2D } from "@/engine/geometry-2d-types";

function contourEndpoint(contour: Contour, segIndex: number): Point2D {
  const seg = contour.segments[segIndex]!;
  if (seg.type === "line") return seg.end;
  return {
    x: seg.center.x + seg.radius * Math.cos(seg.endAngle),
    y: seg.center.y + seg.radius * Math.sin(seg.endAngle),
  };
}

function contourStartpoint(contour: Contour, segIndex: number): Point2D {
  const seg = contour.segments[segIndex]!;
  if (seg.type === "line") return seg.start;
  return {
    x: seg.center.x + seg.radius * Math.cos(seg.startAngle),
    y: seg.center.y + seg.radius * Math.sin(seg.startAngle),
  };
}

function dist(a: Point2D, b: Point2D): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

describe("2D Geometry Engine", () => {
  const inputs = presetToInputs(PRESETS.small_drone);
  const derived = computeAll(inputs);
  const geometry = computeMotorGeometry2D(inputs, derived);

  it("produces correct number of slots and teeth", () => {
    expect(geometry.statorSlots).toHaveLength(inputs.slotCount);
    expect(geometry.toothProfiles).toHaveLength(inputs.slotCount);
  });

  it("produces correct number of magnets", () => {
    expect(geometry.magnetProfiles).toHaveLength(inputs.poleCount);
  });

  it("slot contours have no NaN coordinates", () => {
    for (const slot of geometry.statorSlots) {
      for (const seg of slot.segments) {
        if (seg.type === "line") {
          expect(Number.isFinite(seg.start.x)).toBe(true);
          expect(Number.isFinite(seg.start.y)).toBe(true);
          expect(Number.isFinite(seg.end.x)).toBe(true);
          expect(Number.isFinite(seg.end.y)).toBe(true);
        } else {
          expect(Number.isFinite(seg.radius)).toBe(true);
          expect(Number.isFinite(seg.startAngle)).toBe(true);
          expect(Number.isFinite(seg.endAngle)).toBe(true);
        }
      }
    }
  });

  it("tooth contours have no NaN coordinates", () => {
    for (const tooth of geometry.toothProfiles) {
      for (const seg of tooth.segments) {
        if (seg.type === "line") {
          expect(Number.isFinite(seg.start.x)).toBe(true);
          expect(Number.isFinite(seg.end.x)).toBe(true);
        } else {
          expect(Number.isFinite(seg.radius)).toBe(true);
        }
      }
    }
  });

  it("slot contour segments are connected (closure test)", () => {
    for (const slot of geometry.statorSlots) {
      const n = slot.segments.length;
      for (let i = 0; i < n; i++) {
        const end = contourEndpoint(slot, i);
        const start = contourStartpoint(slot, (i + 1) % n);
        expect(dist(end, start)).toBeLessThan(0.1); // 0.1mm tolerance
      }
    }
  });

  it("tooth contour segments are connected (closure test)", () => {
    for (const tooth of geometry.toothProfiles) {
      const n = tooth.segments.length;
      for (let i = 0; i < n; i++) {
        const end = contourEndpoint(tooth, i);
        const start = contourStartpoint(tooth, (i + 1) % n);
        expect(dist(end, start)).toBeLessThan(0.1);
      }
    }
  });

  it("magnet contour segments are connected (closure test)", () => {
    for (const mag of geometry.magnetProfiles) {
      const n = mag.segments.length;
      for (let i = 0; i < n; i++) {
        const end = contourEndpoint(mag, i);
        const start = contourStartpoint(mag, (i + 1) % n);
        expect(dist(end, start)).toBeLessThan(0.1);
      }
    }
  });

  it("radii are positive and ordered correctly", () => {
    expect(geometry.statorCenterBoreRadius).toBeGreaterThan(0);
    expect(geometry.yokeOuterRadius).toBeGreaterThan(
      geometry.statorCenterBoreRadius,
    );
    expect(geometry.statorBoreRadius).toBeGreaterThan(geometry.yokeOuterRadius);
    expect(geometry.magnetInnerRadius).toBeGreaterThan(
      geometry.statorBoreRadius,
    );
    expect(geometry.rotorBackIronInnerRadius).toBeGreaterThan(
      geometry.magnetInnerRadius,
    );
    expect(geometry.bellOuterRadius).toBeGreaterThan(
      geometry.rotorBackIronOuterRadius,
    );
  });

  it("all layers are valid strings", () => {
    for (const slot of geometry.statorSlots) {
      expect(slot.layer).toBe("STATOR_LAMI");
    }
    for (const mag of geometry.magnetProfiles) {
      expect(mag.layer).toBe("MAGNETS");
    }
  });
});

/** Flatten a contour into a dense polyline for area integration. */
function samplePolyline(contour: Contour, samplesPerArc = 256): Point2D[] {
  const pts: Point2D[] = [];
  for (const seg of contour.segments) {
    if (seg.type === "line") {
      pts.push(seg.start);
      continue;
    }
    const sweep = seg.endAngle - seg.startAngle;
    for (let k = 0; k < samplesPerArc; k++) {
      const a = seg.startAngle + (sweep * k) / samplesPerArc;
      pts.push({
        x: seg.center.x + seg.radius * Math.cos(a),
        y: seg.center.y + seg.radius * Math.sin(a),
      });
    }
  }
  return pts;
}

function polygonArea(pts: Point2D[]): number {
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    acc += a.x * b.y - b.x * a.y;
  }
  return Math.abs(acc) / 2;
}

describe("Slot-bottom fillets", () => {
  const withFillet = { ...DEFAULT_INPUTS, slotBottomFilletRadius: 0.5 };
  const noFillet = { ...DEFAULT_INPUTS, slotBottomFilletRadius: 0 };

  const derivedWith = computeAll(withFillet);
  const derivedNo = computeAll(noFillet);
  const geoWith = computeMotorGeometry2D(withFillet, derivedWith);
  const geoNo = computeMotorGeometry2D(noFillet, derivedNo);

  const Rs = derivedWith.slotBottomFilletRadius;

  it("adds two arc segments per slot", () => {
    for (let i = 0; i < geoWith.statorSlots.length; i++) {
      const arcsWith = geoWith.statorSlots[i]!.segments.filter(
        (s) => s.type === "arc",
      );
      const arcsNo = geoNo.statorSlots[i]!.segments.filter(
        (s) => s.type === "arc",
      );
      expect(arcsWith.length).toBe(arcsNo.length + 2);
      expect(arcsWith.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("places fillet arcs tangent to the slot-bottom circle", () => {
    expect(Rs).toBeGreaterThan(0.02);
    const R_bottom = geoWith.yokeOuterRadius;

    for (const slot of geoWith.statorSlots) {
      const fillets = slot.segments.filter(
        (s) => s.type === "arc" && Math.abs(s.radius - Rs) < 1e-9,
      );
      expect(fillets).toHaveLength(2);

      for (const f of fillets) {
        if (f.type !== "arc") continue;
        // Tangency to a concentric circle: center sits Rs outside R_bottom
        expect(Math.hypot(f.center.x, f.center.y)).toBeCloseTo(
          R_bottom + Rs,
          9,
        );
        // Quarter-ish corner turn, never a full or degenerate sweep
        const sweep = Math.abs(f.endAngle - f.startAngle);
        expect(sweep).toBeGreaterThan(0.5);
        expect(sweep).toBeLessThan(Math.PI / 2 + 0.2);
      }
    }
  });

  it("places fillet arcs tangent to the straight slot walls", () => {
    for (const slot of geoWith.statorSlots) {
      for (let i = 0; i < slot.segments.length; i++) {
        const seg = slot.segments[i]!;
        if (seg.type !== "arc" || Math.abs(seg.radius - Rs) > 1e-9) continue;

        // The fillet touches exactly one straight wall; find it by adjacency
        const neighbours = [
          slot.segments[(i - 1 + slot.segments.length) % slot.segments.length]!,
          slot.segments[(i + 1) % slot.segments.length]!,
        ];
        const wall = neighbours.find((n) => n.type === "line");
        expect(wall).toBeDefined();
        if (!wall || wall.type !== "line") continue;

        const wx = wall.end.x - wall.start.x;
        const wy = wall.end.y - wall.start.y;
        const len = Math.hypot(wx, wy);
        // The wall endpoint shared with the fillet is the tangent point, so
        // the radius to it must be perpendicular to the wall.
        const tx =
          seg.center.x + seg.radius * Math.cos(seg.startAngle) - seg.center.x;
        const ty =
          seg.center.y + seg.radius * Math.sin(seg.startAngle) - seg.center.y;
        const tx2 =
          seg.center.x + seg.radius * Math.cos(seg.endAngle) - seg.center.x;
        const ty2 =
          seg.center.y + seg.radius * Math.sin(seg.endAngle) - seg.center.y;
        const dot = Math.min(
          Math.abs((tx * wx + ty * wy) / (len * seg.radius)),
          Math.abs((tx2 * wx + ty2 * wy) / (len * seg.radius)),
        );
        expect(dot).toBeLessThan(1e-9);
      }
    }
  });

  it("keeps the contour closed to machine precision", () => {
    for (const slot of geoWith.statorSlots) {
      const n = slot.segments.length;
      for (let i = 0; i < n; i++) {
        const end = contourEndpoint(slot, i);
        const start = contourStartpoint(slot, (i + 1) % n);
        expect(dist(end, start)).toBeLessThan(1e-9);
      }
    }
  });

  it("removes area at the slot bottom", () => {
    const areaWith = polygonArea(samplePolyline(geoWith.statorSlots[0]!));
    const areaNo = polygonArea(samplePolyline(geoNo.statorSlots[0]!));
    expect(areaWith).toBeLessThan(areaNo);
  });

  it("matches the engine slot area", () => {
    // derived.slotArea is the winding area: body + wedge - fillets. The drawn
    // contour also encloses the isthmus (opening) region, which has a constant
    // arc width of Bs0 over its height Hs0.
    const drawn = polygonArea(samplePolyline(geoWith.statorSlots[0]!));
    const expected =
      derivedWith.slotArea +
      derivedWith.slotOpeningWidth * derivedWith.slotIsthmusHeight;
    expect(Math.abs(drawn - expected) / expected).toBeLessThan(0.05);
  });

  it("falls back to sharp corners for a negligible fillet radius", () => {
    const tiny = { ...DEFAULT_INPUTS, slotBottomFilletRadius: 0.001 };
    const geo = computeMotorGeometry2D(tiny, computeAll(tiny));
    for (const slot of geo.statorSlots) {
      expect(slot.segments.filter((s) => s.type === "arc")).toHaveLength(2);
    }
  });

  it("fillets every preset without degenerate segments", () => {
    for (const preset of Object.values(PRESETS)) {
      const inputs = presetToInputs(preset);
      const geo = computeMotorGeometry2D(inputs, computeAll(inputs));
      for (const slot of geo.statorSlots) {
        expect(slot.segments.filter((s) => s.type === "arc")).toHaveLength(4);
        for (const seg of slot.segments) {
          if (seg.type !== "arc") continue;
          expect(seg.radius).toBeGreaterThan(0);
          expect(Math.abs(seg.endAngle - seg.startAngle)).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("2D Geometry - all presets produce valid geometry", () => {
  for (const [name, preset] of Object.entries(PRESETS)) {
    it(`${name} produces valid contours`, () => {
      const inputs = presetToInputs(preset);
      const derived = computeAll(inputs);
      const geometry = computeMotorGeometry2D(inputs, derived);

      if (inputs.topology === "slotted") {
        expect(geometry.statorSlots.length).toBeGreaterThan(0);
        expect(geometry.toothProfiles.length).toBeGreaterThan(0);
      } else {
        // Slotless: air-gap winding, no slot or tooth contours
        expect(geometry.statorSlots.length).toBe(0);
        expect(geometry.toothProfiles.length).toBe(0);
      }
      expect(geometry.magnetProfiles.length).toBeGreaterThan(0);
      expect(geometry.statorBoreRadius).toBeGreaterThan(0);
      expect(geometry.motorOuterRadius).toBeGreaterThan(0);
    });
  }
});
