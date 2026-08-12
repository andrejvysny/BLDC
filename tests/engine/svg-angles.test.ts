import { describe, it, expect } from "vitest";
import { computeAll } from "@/engine/compute-all";
import { computeMotorGeometry2D } from "@/engine/geometry-2d";
import { DEFAULT_INPUTS } from "@/state/defaults";
import type { Contour, Point2D } from "@/engine/geometry-2d-types";
import {
  TWO_PI,
  computeCoilBand,
  contourToSvgPath,
  createArcPath,
  createTShapedToothPath,
  poleCenterAngle,
  polar,
  toothCenterAngle,
} from "@/components/visualizations/cross-section/utils";

const ARC_SAMPLES = 8;

/** Sample every segment of a contour into plain points (mm, math frame). */
function contourPoints(contour: Contour): Point2D[] {
  const points: Point2D[] = [];
  for (const seg of contour.segments) {
    if (seg.type === "line") {
      points.push(seg.start, seg.end);
    } else {
      for (let i = 0; i <= ARC_SAMPLES; i++) {
        const a =
          seg.startAngle + ((seg.endAngle - seg.startAngle) * i) / ARC_SAMPLES;
        points.push({
          x: seg.center.x + seg.radius * Math.cos(a),
          y: seg.center.y + seg.radius * Math.sin(a),
        });
      }
    }
  }
  return points;
}

/** Angular position of a contour's centroid, normalized to [0, 2*PI). */
function centroidAngle(contour: Contour): number {
  const points = contourPoints(contour);
  const sum = points.reduce(
    (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
    { x: 0, y: 0 },
  );
  return normalize(Math.atan2(sum.y / points.length, sum.x / points.length));
}

function normalize(angle: number): number {
  return ((angle % TWO_PI) + TWO_PI) % TWO_PI;
}

/**
 * Recover the center and radius of every "A" command in a path via the SVG
 * endpoint-to-center parameterization (SVG 1.1 F.6.5). Every arc drawn by the
 * cross-section helpers is concentric with the motor axis, so a wrong
 * sweep-flag shows up immediately as an off-origin center.
 */
function arcCenters(path: string): (Point2D & { r: number })[] {
  const tokens = path
    .replace(/([MLAZ])/g, " $1 ")
    .replace(/,/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  const centers: (Point2D & { r: number })[] = [];
  let cur: Point2D = { x: 0, y: 0 };
  let sub: Point2D = { x: 0, y: 0 };
  let i = 0;
  const num = () => Number(tokens[i++]);

  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === "M") {
      cur = { x: num(), y: num() };
      sub = cur;
    } else if (cmd === "L") {
      cur = { x: num(), y: num() };
    } else if (cmd === "Z") {
      cur = sub;
    } else if (cmd === "A") {
      const rx = num();
      const ry = num();
      num(); // x-axis rotation (always 0 here)
      const fa = num();
      const fs = num();
      const end = { x: num(), y: num() };

      const dx2 = (cur.x - end.x) / 2;
      const dy2 = (cur.y - end.y) / 2;
      const denom = rx * rx * dy2 * dy2 + ry * ry * dx2 * dx2;
      const numer = Math.max(rx * rx * ry * ry - denom, 0);
      const coef = (fa !== fs ? 1 : -1) * Math.sqrt(numer / denom);
      centers.push({
        x: coef * ((rx * dy2) / ry) + (cur.x + end.x) / 2,
        y: coef * ((-ry * dx2) / rx) + (cur.y + end.y) / 2,
        r: rx,
      });
      cur = end;
    } else {
      throw new Error(`unexpected path token: ${cmd}`);
    }
  }
  return centers;
}

function expectConcentric(path: string, minArcs: number): void {
  const centers = arcCenters(path);
  expect(centers.length).toBeGreaterThanOrEqual(minArcs);
  for (const c of centers) {
    expect(c.x).toBeCloseTo(0, 3);
    expect(c.y).toBeCloseTo(0, 3);
  }
}

/**
 * Same check for stator laminations, whose contours also carry the slot-bottom
 * fillet arcs. Those are tangent roundings about an offset center by
 * construction, so they are identified by their radius and excluded from the
 * concentricity assertion; everything else must still be on-axis.
 */
function expectConcentricExceptFillets(
  path: string,
  minArcs: number,
  filletRadius: number,
  expectedFillets: number,
): void {
  const centers = arcCenters(path);
  expect(centers.length).toBeGreaterThanOrEqual(minArcs);
  // Path coordinates are rounded to 1e-4; every concentric radius here is
  // orders of magnitude larger than the fillet, so 1e-3 separates them cleanly.
  const isFillet = (r: number) => Math.abs(r - filletRadius) < 1e-3;
  expect(centers.filter((c) => isFillet(c.r))).toHaveLength(expectedFillets);
  for (const c of centers) {
    if (isFillet(c.r)) continue;
    expect(c.x).toBeCloseTo(0, 3);
    expect(c.y).toBeCloseTo(0, 3);
  }
}

describe("cross-section angle convention", () => {
  const inputs = DEFAULT_INPUTS;
  const derived = computeAll(inputs);
  const geometry = computeMotorGeometry2D(inputs, derived);

  it("coil band i is centered on engine tooth profile i", () => {
    const toothWidthSvg = derived.toothWidth * 4; // arbitrary mm -> SVG scale
    const bandInnerR = (derived.statorOuterDiameter / 2 - derived.slotDepth) * 4;

    expect(geometry.toothProfiles.length).toBe(inputs.slotCount);

    geometry.toothProfiles.forEach((contour, i) => {
      const band = computeCoilBand(
        i,
        inputs.slotCount,
        toothWidthSvg,
        bandInnerR,
        derived.fillFactorRequired,
      );
      expect(normalize(band.center)).toBeCloseTo(centroidAngle(contour), 6);
      expect(normalize(toothCenterAngle(i, inputs.slotCount))).toBeCloseTo(
        centroidAngle(contour),
        6,
      );
      // Band stays inside its own slot pitch: neighbours never overlap
      const half = (band.end - band.start) / 2;
      expect(half).toBeLessThanOrEqual(Math.PI / inputs.slotCount + 1e-12);
    });
  });

  it("pole center angle i matches engine magnet profile i", () => {
    geometry.magnetProfiles.forEach((contour, i) => {
      expect(normalize(poleCenterAngle(i, inputs.poleCount))).toBeCloseTo(
        centroidAngle(contour),
        6,
      );
    });
  });

  it("polar() puts angle 0 at +X and increasing angles CCW on screen", () => {
    const [x0, y0] = polar(10, 0);
    expect(x0).toBeCloseTo(10, 12);
    expect(y0).toBeCloseTo(0, 12);

    // +90 deg (math CCW) must render upward, i.e. negative SVG y
    const [x90, y90] = polar(10, Math.PI / 2);
    expect(x90).toBeCloseTo(0, 12);
    expect(y90).toBeCloseTo(-10, 12);
  });

  it("createArcPath sweeps increasing angles with SVG sweep-flag 0", () => {
    const path = createArcPath(5, 10, 0, Math.PI / 2);
    // Outer arc: from (10,0) to (0,-10), minor arc, negative SVG angle direction
    expect(path.startsWith("M10,0 A10,10 0 0,0 0,-10")).toBe(true);
    // Inner arc returns the other way
    expect(path).toContain("A5,5 0 0,1 5,0");
  });

  it("every emitted arc stays concentric with the motor axis", () => {
    // Annular sectors, both sweep directions
    expectConcentric(createArcPath(5, 10, 0, Math.PI / 2), 2);
    expectConcentric(createArcPath(5, 10, Math.PI / 2, 0), 2);
    expectConcentric(createArcPath(5, 10, 0.4, 0.4 + (5 * Math.PI) / 4), 2);
    expectConcentric(createArcPath(0, 10, 0, Math.PI / 3), 1);
    expectConcentric(createArcPath(5, 10, 0, TWO_PI), 4);

    // Schematic tooth (T-shape)
    for (let i = 0; i < inputs.slotCount; i++) {
      expectConcentric(
        createTShapedToothPath(
          60,
          78,
          82,
          6,
          Math.PI / inputs.slotCount,
          toothCenterAngle(i, inputs.slotCount),
        ),
        4,
      );
    }

    // Engine contours. Tooth profiles now carry the two slot-bottom fillet
    // arcs at their root (the same arcs the slot contours cut, traversed the
    // other way), which are deliberately off-axis.
    const scale = 8;
    for (const contour of geometry.toothProfiles) {
      expectConcentricExceptFillets(
        contourToSvgPath(contour, scale),
        2,
        derived.slotBottomFilletRadius * scale,
        2,
      );
    }
    for (const contour of geometry.magnetProfiles) {
      expectConcentric(contourToSvgPath(contour, scale), 2);
    }
  });

  it("createArcPath renders a full ring with a hole", () => {
    const ring = createArcPath(5, 10, 0, TWO_PI);
    expect(ring).toContain("M10,0");
    expect(ring).toContain("M5,0");
    // Outer CCW (sweep 0) + inner CW (sweep 1) punches the hole
    expect(ring).toContain("A10,10 0 1,0");
    expect(ring).toContain("A5,5 0 1,1");
  });
});
