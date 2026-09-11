/**
 * motor-3d-builder.ts
 *
 * Pure function that constructs a THREE.Group hierarchy for a BLDC motor.
 * Supports: outrunner/inrunner × slotted/slotless.
 * All coordinates are in mm (matching MotorInputs/MotorDerived).
 */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { computeMotorGeometry2D } from "@/engine/geometry-2d";
import type { Contour, Segment } from "@/engine/geometry-2d-types";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface MotorBuildResult {
  group: THREE.Group;
  /** Named sub-groups for targeted animation / highlight */
  parts: Record<string, THREE.Group>;
  /** Target world-space Z offset per group for exploded view (multiplied by factor) */
  explodeTargets: Map<THREE.Group, THREE.Vector3>;
  /** Anchors for CSS2D labels */
  labelAnchors: Array<{ name: string; object: THREE.Object3D }>;
  /** Clipping planes to assign per material when cutaway is active */
  clippingPlanes: THREE.Plane[];
}

// ---------------------------------------------------------------------------
// Shared clipping planes (quarter cutaway: +X normal and -Y normal)
// ---------------------------------------------------------------------------
export const CUTAWAY_PLANES: THREE.Plane[] = [
  new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), // remove x > 0 half
  new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),  // remove y < 0 half
];

// ---------------------------------------------------------------------------
// Material helpers
// ---------------------------------------------------------------------------

function mat(
  color: number | string,
  metalness: number,
  roughness: number,
  extra?: Partial<THREE.MeshStandardMaterialParameters>,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    side: THREE.DoubleSide,
    ...extra,
  });
}

// Material catalogue — brightened for studio product-shot look
const MAT = {
  // Stator laminations: medium steel gray, slight metalness
  steel:       () => mat(0x7c8694, 0.55, 0.45),
  // Polished shaft steel: bright, high metalness
  shaft:       () => mat(0xc9d2dc, 0.95, 0.12),
  // Aluminum bell/housing: light metallic gray
  aluminum:    () => mat(0xaab4c0, 0.75, 0.35),
  // Bearing ring
  bearing:     () => mat(0x5a6472, 0.88, 0.22),
  // Rubber bearing seal
  bearingSeal: () => mat(0x2a2a3e, 0.1, 0.9),
  // North magnet: saturated crimson
  magN:        () => mat(0xd64550, 0.4, 0.5, {
    emissive: new THREE.Color(0x7a1520),
    emissiveIntensity: 0.4,
  }),
  // South magnet: saturated steel-blue
  magS:        () => mat(0x4878c8, 0.4, 0.5, {
    emissive: new THREE.Color(0x102a6a),
    emissiveIntensity: 0.4,
  }),
  // Copper windings: saturated enamel copper (reference: machine-wound
  // drone stators — deep orange-brown, glossy but not chrome-like)
  copperA:     () => mat(0xb85c1a, 0.55, 0.42, {
    emissive: new THREE.Color(0x3a1a05),
    emissiveIntensity: 0.25,
  }),
  copperB:     () => mat(0xc96a20, 0.55, 0.42, {
    emissive: new THREE.Color(0x3a1a05),
    emissiveIntensity: 0.25,
  }),
  copperC:     () => mat(0xa85416, 0.55, 0.42, {
    emissive: new THREE.Color(0x3a1a05),
    emissiveIntensity: 0.25,
  }),
  // Air gap: near-invisible
  airgap:      () => mat(0x0d2035, 0.0, 0.95, { transparent: true, opacity: 0.18 }),
  // Green epoxy insulation coating on lamination end faces (drone-stator look)
  insulation:  () => mat(0x4e7a52, 0.15, 0.72),
};

/**
 * Striated steel for lamination stack SIDE walls: thin dark seam every
 * ~0.35 mm along Z reads as the individual stacked plates.
 * ExtrudeGeometry side-wall UVs carry world-ish coordinates (v tracks the
 * extrusion depth), so a texture with one seam per texture-period and
 * repeat.y = 1/0.35 yields a plate line every 0.35 mm.
 */
function laminationSideMat(): THREE.MeshStandardMaterial {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 16;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#7c8694";
  ctx.fillRect(0, 0, 4, 16);
  ctx.fillStyle = "#6b7480";
  ctx.fillRect(0, 0, 4, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.02, 1 / 0.35);
  return new THREE.MeshStandardMaterial({
    map: tex,
    metalness: 0.5,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });
}

/** Lamination material pair: [end caps = green insulation, sides = striated steel] */
function laminationMats(): THREE.MeshStandardMaterial[] {
  return [MAT.insulation(), laminationSideMat()];
}

const PHASE_MATS: Array<() => THREE.MeshStandardMaterial> = [MAT.copperA, MAT.copperB, MAT.copperC];

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

/** Ring (annulus) in XY plane, extruded along Z */
function ringGeom(
  innerR: number,
  outerR: number,
  height: number,
  thetaSegments = 64,
): THREE.CylinderGeometry {
  // CylinderGeometry with inner/outer = open torus style – use RingGeometry for flat,
  // but for extrusion we use LatheGeometry or manual shape.
  // Here we use a custom THREE.Shape + ExtrudeGeometry.
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: thetaSegments,
  });
  // ExtrudeGeometry extrudes along Z; center around Z=0
  geom.translate(0, 0, -height / 2);
  return geom as unknown as THREE.CylinderGeometry;
}

/** Solid cylinder extruded along Z */
function cylinderGeom(radius: number, height: number, segs = 48): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: segs,
  });
  geom.translate(0, 0, -height / 2);
  return geom;
}

/** Thin disc (end cap) */
function discGeom(outerR: number, innerR: number, thick: number, segs = 64) {
  return ringGeom(innerR, outerR, thick, segs);
}

// ---------------------------------------------------------------------------
// Convert a 2D Contour (mm, math CCW) → THREE.Shape
// ---------------------------------------------------------------------------

const ARC_SEGS = 24; // subdivisions per arc

function contourToShape(contour: Contour): THREE.Shape {
  const shape = new THREE.Shape();
  let started = false;

  for (const seg of contour.segments) {
    if (seg.type === "line") {
      if (!started) {
        shape.moveTo(seg.start.x, seg.start.y);
        started = true;
      }
      shape.lineTo(seg.end.x, seg.end.y);
    } else {
      // Arc segment
      const arcSeg = seg as Extract<Segment, { type: "arc" }>;
      const { center, radius, startAngle, endAngle } = arcSeg;

      // Determine if this arc goes CCW (positive diff) or CW (negative diff)
      let diff = endAngle - startAngle;
      // normalise to (-2π, 2π)
      while (diff > Math.PI * 2) diff -= Math.PI * 2;
      while (diff < -Math.PI * 2) diff += Math.PI * 2;

      const ccw = diff >= 0;

      if (!started) {
        const sx = center.x + radius * Math.cos(startAngle);
        const sy = center.y + radius * Math.sin(startAngle);
        shape.moveTo(sx, sy);
        started = true;
      }

      // THREE.Shape.absarc: angles are standard math CCW convention
      shape.absarc(center.x, center.y, radius, startAngle, endAngle, !ccw);
    }
  }

  shape.closePath();
  return shape;
}

/** Build ExtrudeGeometry from a Contour, extruded depth along Z, centred at z=0 */
function extrudeContour(contour: Contour, depth: number): THREE.ExtrudeGeometry {
  const shape = contourToShape(contour);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: ARC_SEGS,
  });
  geom.translate(0, 0, -depth / 2);
  return geom;
}

// ---------------------------------------------------------------------------
// Winding racetrack coil helpers
// ---------------------------------------------------------------------------

/**
 * Build a racetrack coil bundle (3 stacked tubes) around a tooth.
 * The tooth sits at `toothAngle` (rad) in XY, body along XY radially.
 * We construct the coil in local space then rotate it into place.
 */
/**
 * Realistic tooth-wound coil: individual enamel-wire turns wrapped around the
 * tooth body (reference: machine-wound 12N14P drone stators — parallel wire
 * turns at wire-gauge pitch running from the tooth root to just short of the
 * shoe, with a partial second layer winding back).
 *
 * Each turn is a rounded-rectangle TubeGeometry hugging the tooth
 * cross-section (toothWidth x stackLength); all turns of a coil are merged
 * into ONE geometry to keep draw calls low.
 */
function buildWoundCoil(
  toothAngle: number,
  toothWidth: number,
  stackLength: number,
  phaseMat: THREE.MeshStandardMaterial,
  innerR: number, // inner radial end of the tooth body
  outerR: number, // outer radial end of the tooth body
  shoeAtOuter: boolean, // outrunner: shoe (gap side) at outerR; inrunner: at innerR
  shoeDepth: number, // isthmus + wedge height — the wire must stay off the shoe
  wireDia: number, // real wire diameter (mm)
  slotCount: number,
): THREE.Group {
  const group = new THREE.Group();

  // Winding span along the tooth body, keeping clear of shoe and root fillet
  const rootMargin = 0.25;
  const tipMargin = 0.35;
  const start = shoeAtOuter
    ? innerR + rootMargin
    : innerR + shoeDepth + tipMargin;
  const end = shoeAtOuter
    ? outerR - shoeDepth - tipMargin
    : outerR - rootMargin;
  const span = end - start;
  if (span < 0.8) return group;

  // Visible turn count: real wire pitch when reasonable, clamped for legibility
  // and triangle budget (dense stators render fewer, thicker-looking turns).
  const maxTurns = slotCount > 12 ? 10 : 16;
  let nTurns = Math.floor(span / Math.max(wireDia, 0.2));
  nTurns = Math.max(4, Math.min(nTurns, maxTurns));
  const dd = span / nTurns; // display wire pitch

  const wireR = (dd / 2) * 0.94; // slight gap so turns read as separate wires
  const hw1 = toothWidth / 2 + dd * 0.55; // layer-1 half width (against tooth sides)
  const hl1 = stackLength / 2 + dd * 0.55; // layer-1 half length (over stack ends)

  const geoms: THREE.BufferGeometry[] = [];

  const addTurn = (rMid: number, hw: number, hl: number) => {
    const cr = Math.min(dd * 1.6, hw * 0.6, hl * 0.35);
    const segsN = 5;
    const pts: THREE.Vector3[] = [];
    const addArc = (cy: number, cz: number, sa: number, ea: number) => {
      for (let k = 0; k <= segsN; k++) {
        const a = sa + (ea - sa) * (k / segsN);
        pts.push(
          new THREE.Vector3(rMid, cy + cr * Math.cos(a), cz + cr * Math.sin(a)),
        );
      }
    };
    const cw = hw - cr;
    const cl = hl - cr;
    addArc(cw, cl, 0, Math.PI / 2);
    addArc(-cw, cl, Math.PI / 2, Math.PI);
    addArc(-cw, -cl, Math.PI, (3 * Math.PI) / 2);
    addArc(cw, -cl, (3 * Math.PI) / 2, 2 * Math.PI);

    const curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.1);
    geoms.push(new THREE.TubeGeometry(curve, 40, wireR, 5, true));
  };

  // Layer 1: full span, root -> shoe
  for (let i = 0; i < nTurns; i++) {
    addTurn(start + (i + 0.5) * dd, hw1, hl1);
  }
  // Layer 2: winds back over ~55% of the span from the root side, nestled
  // between layer-1 turns (radially offset by half a pitch)
  const n2 = Math.floor(nTurns * 0.55);
  const layer2FromOuter = !shoeAtOuter; // wind back starts at the root
  for (let i = 0; i < n2; i++) {
    const idx = layer2FromOuter ? nTurns - 1 - i : i;
    addTurn(start + (idx + 1.0) * dd, hw1 + dd * 0.95, hl1 + dd * 0.95);
  }

  const merged = mergeGeometries(geoms);
  for (const g of geoms) g.dispose();
  if (merged) {
    group.add(new THREE.Mesh(merged, phaseMat));
  }

  group.rotation.z = toothAngle;
  return group;
}

// ---------------------------------------------------------------------------
// Slotless winding ring (canvas-textured copper cylinder)
// ---------------------------------------------------------------------------

function buildSlotlessWindingRing(
  innerR: number,
  outerR: number,
  stackLength: number,
): THREE.Mesh {
  // Canvas texture: crossing helix/rhombic lines
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  // Brighter copper base
  ctx.fillStyle = "#c26f2f";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(80,40,10,0.55)";
  ctx.lineWidth = 2.5;
  // forward diagonal lines
  for (let x = -size; x < size * 2; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + size, size);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(220,150,80,0.4)";
  // backward diagonal lines
  for (let x = -size; x < size * 2; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, size);
    ctx.lineTo(x + size, 0);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);

  const windMat = new THREE.MeshStandardMaterial({
    map: tex,
    metalness: 0.8,
    roughness: 0.3,
    side: THREE.DoubleSide,
  });

  const geom = ringGeom(innerR, outerR, stackLength, 64) as unknown as THREE.ExtrudeGeometry;
  return new THREE.Mesh(geom, windMat);
}

// ---------------------------------------------------------------------------
// Bearing helper
// ---------------------------------------------------------------------------

function buildBearing(shaftR: number, outerR: number, zPos: number): THREE.Group {
  const g = new THREE.Group();
  const thick = Math.min(shaftR * 1.2, 3);
  const ringW = Math.min((outerR - shaftR) * 0.35, 2.5);

  // Outer ring
  const outerGeom = ringGeom(outerR - ringW, outerR, thick, 32);
  g.add(new THREE.Mesh(outerGeom, MAT.bearing()));

  // Inner ring
  const innerGeom = ringGeom(shaftR, shaftR + ringW, thick, 32);
  g.add(new THREE.Mesh(innerGeom, MAT.bearing()));

  // Seal disc
  const sealGeom = discGeom(outerR - ringW, shaftR + ringW, thick * 0.3, 32);
  g.add(new THREE.Mesh(sealGeom, MAT.bearingSeal()));

  g.position.z = zPos;
  return g;
}

// ---------------------------------------------------------------------------
// Label anchor helper
// ---------------------------------------------------------------------------

function anchorAt(x: number, y: number, z: number): THREE.Object3D {
  const obj = new THREE.Object3D();
  obj.position.set(x, y, z);
  return obj;
}

// ---------------------------------------------------------------------------
// Label anchor positions staggered by azimuth angle to avoid overlap.
// Each label is placed at radius r, at the given azimuth (rad), height z.
// ---------------------------------------------------------------------------
function staggeredAnchor(
  r: number,
  azimuthRad: number,
  z: number,
): THREE.Object3D {
  return anchorAt(
    r * Math.cos(azimuthRad),
    r * Math.sin(azimuthRad),
    z,
  );
}

// ---------------------------------------------------------------------------
// Main builder
// ---------------------------------------------------------------------------

// Explode distances: 1.5× the original values for better visual separation
const EXPLODE_SCALE = 1.5;

export function buildMotorScene(
  inputs: MotorInputs,
  derived: MotorDerived,
): MotorBuildResult {
  const geo2d = computeMotorGeometry2D(inputs, derived);
  const isOutrunner = inputs.rotorConfig === "outrunner";
  const isSlotless = inputs.topology === "slotless";

  const sl = inputs.stackLength;           // stack length mm
  const halfSl = sl / 2;
  const motorR = inputs.motorOD / 2;

  // Rotor geometry
  const bellWall = inputs.bellThickness;
  const bellOuterR = motorR;
  const bellInnerR = geo2d.bellInnerRadius;
  const backIronInnerR = geo2d.rotorBackIronInnerRadius;
  const backIronOuterR = geo2d.rotorBackIronOuterRadius;
  const magInnerR = geo2d.magnetInnerRadius;
  const statorBoreR = geo2d.statorBoreRadius;

  // Shaft (inrunner) or central axle (outrunner)
  const shaftR = geo2d.shaftRadius > 0 ? geo2d.shaftRadius : Math.max(derived.statorCenterBoreOD / 2 - 0.5, 1.5);
  const statorCenterBoreR = derived.statorCenterBoreOD / 2;

  // Explode scale reference
  const explodeBase = motorR;

  const root = new THREE.Group();
  const parts: Record<string, THREE.Group> = {};
  const explodeTargets = new Map<THREE.Group, THREE.Vector3>();
  const labelAnchors: Array<{ name: string; object: THREE.Object3D }> = [];

  // -------------------------------------------------------------------------
  // Helper to add a mesh to a group with a material
  // -------------------------------------------------------------------------
  function addMesh(
    parent: THREE.Group,
    geom: THREE.BufferGeometry,
    material: THREE.MeshStandardMaterial,
  ): THREE.Mesh {
    const m = new THREE.Mesh(geom, material);
    parent.add(m);
    return m;
  }

  // -------------------------------------------------------------------------
  // STATOR GROUP (fixed)
  // -------------------------------------------------------------------------
  const statorGroup = new THREE.Group();
  statorGroup.name = "stator";
  parts["stator"] = statorGroup;
  root.add(statorGroup);

  // Stator lamination
  const laminationGroup = new THREE.Group();
  laminationGroup.name = "statorLamination";
  statorGroup.add(laminationGroup);

  const lamiMats = laminationMats();

  if (isSlotless) {
    // Plain yoke ring
    const yokeOuterR = isOutrunner ? geo2d.yokeOuterRadius : geo2d.statorOuterRadius;
    const yokeInnerR = isOutrunner ? geo2d.statorCenterBoreRadius : geo2d.yokeOuterRadius;
    const yokeGeom = ringGeom(
      Math.max(yokeInnerR, 0.5),
      yokeOuterR,
      sl,
      64,
    ) as unknown as THREE.ExtrudeGeometry;
    laminationGroup.add(new THREE.Mesh(yokeGeom, lamiMats));
  } else {
    // Slotted: extrude each tooth contour (green insulation caps, striated sides)
    for (let i = 0; i < geo2d.toothProfiles.length; i++) {
      const profile = geo2d.toothProfiles[i];
      if (!profile) continue;
      const geom = extrudeContour(profile, sl);
      laminationGroup.add(new THREE.Mesh(geom, lamiMats));
    }

    // Yoke ring (fill the yoke between teeth roots and center bore)
    const yokeOuterR = isOutrunner
      ? geo2d.yokeOuterRadius    // slot-bottom radius (outer edge of yoke for inrunner)
      : geo2d.yokeOuterRadius;
    const yokeInnerR = isOutrunner
      ? geo2d.statorCenterBoreRadius
      : geo2d.yokeOuterRadius;   // inrunner: yoke is outside slot-bottom, we handle differently

    if (isOutrunner) {
      // Outrunner: yoke is the annulus from center bore to slot bottom
      const yokeGeom = ringGeom(
        Math.max(yokeInnerR, 0.5),
        yokeOuterR,
        sl,
        64,
      ) as unknown as THREE.ExtrudeGeometry;
      laminationGroup.add(new THREE.Mesh(yokeGeom, lamiMats));
    } else {
      // Inrunner: yoke is the annulus from slot-bottom to stator outer diameter
      const inYokeOuterR = geo2d.statorOuterRadius;
      const inYokeInnerR = geo2d.yokeOuterRadius;
      if (inYokeOuterR > inYokeInnerR + 0.2) {
        const yokeGeom = ringGeom(inYokeInnerR, inYokeOuterR, sl, 64) as unknown as THREE.ExtrudeGeometry;
        laminationGroup.add(new THREE.Mesh(yokeGeom, lamiMats));
      }
    }
  }

  // Center bore for stator (hollow axle for outrunner, shaft bore for inrunner)
  // Represented as a visual bore hole — no geometry needed (geometry IS the absence)

  // Stator label — azimuth 0° (right side, +X)
  {
    const labelR = (isOutrunner ? geo2d.yokeOuterRadius * 0.6 : geo2d.statorOuterRadius * 0.85) * 1.15;
    const anchor = staggeredAnchor(labelR, 0, halfSl + 4);
    statorGroup.add(anchor);
    labelAnchors.push({
      name: isSlotless ? "Stator yoke" : "Stator teeth",
      object: anchor,
    });
  }

  // Explode stator: move down/back — 1.5× original
  explodeTargets.set(statorGroup, new THREE.Vector3(0, 0, -0.35 * explodeBase * EXPLODE_SCALE));

  // -------------------------------------------------------------------------
  // WINDINGS GROUP
  // -------------------------------------------------------------------------
  const windingsGroup = new THREE.Group();
  windingsGroup.name = "windings";
  parts["windings"] = windingsGroup;
  statorGroup.add(windingsGroup); // windings follow stator in explode

  if (isSlotless) {
    // Slotless: copper band ring
    // Outrunner: winding sits outside yoke (between yoke outer and magnets)
    // Inrunner: winding sits inside yoke bore (between bore and magnets)
    const windInnerR = isOutrunner
      ? geo2d.yokeOuterRadius + 0.2
      : statorBoreR - inputs.windingThickness;
    const windOuterR = isOutrunner
      ? magInnerR - inputs.airGap * 0.5
      : statorBoreR - 0.2;
    const safeInner = Math.max(windInnerR, 0.5);
    const safeOuter = Math.max(windOuterR, safeInner + 0.5);
    const windRing = buildSlotlessWindingRing(safeInner, safeOuter, sl);
    windingsGroup.add(windRing);
  } else {
    // Slotted: racetrack coil bundles per tooth
    const slotCount = inputs.slotCount;
    const slotPitch = slotCount > 0 ? (Math.PI * 2) / slotCount : 0;

    for (let i = 0; i < slotCount; i++) {
      const toothAngle = i * slotPitch;
      const wSlot = derived.windingLayout[i];
      const phase = wSlot?.phase ?? (["A", "B", "C"][i % 3] as "A" | "B" | "C");
      const phaseIdx = phase === "A" ? 0 : phase === "B" ? 1 : 2;
      const phaseMat = PHASE_MATS[phaseIdx]!();

      // tooth root = slot-bottom radius, tooth tip = bore radius
      const rootR = isOutrunner ? geo2d.yokeOuterRadius : statorBoreR;
      const tipR = isOutrunner ? statorBoreR : geo2d.yokeOuterRadius;
      const shoeDepth = derived.slotIsthmusHeight + derived.slotWedgeHeight;

      const coilGroup = buildWoundCoil(
        toothAngle,
        derived.toothWidth,
        sl,
        phaseMat,
        Math.min(rootR, tipR),
        Math.max(rootR, tipR),
        isOutrunner,
        shoeDepth,
        derived.wireDiameter,
        slotCount,
      );
      windingsGroup.add(coilGroup);
    }
  }

  // Windings label — azimuth 40° stagger from stator
  {
    const windR = isOutrunner
      ? (isSlotless ? geo2d.yokeOuterRadius + 1 : statorBoreR - 1)
      : statorBoreR + 1;
    const labelR = windR * 1.15;
    const anchor = staggeredAnchor(labelR, (40 * Math.PI) / 180, halfSl + 4);
    windingsGroup.add(anchor);
    labelAnchors.push({ name: "Windings", object: anchor });
  }

  // -------------------------------------------------------------------------
  // ROTOR GROUP (rotating)
  // -------------------------------------------------------------------------
  const rotorGroup = new THREE.Group();
  rotorGroup.name = "rotor";
  parts["rotor"] = rotorGroup;
  root.add(rotorGroup);

  // --- Magnet ring (arc segments) ---
  const magnetGroup = new THREE.Group();
  magnetGroup.name = "magnets";
  parts["magnets"] = magnetGroup;
  rotorGroup.add(magnetGroup);

  for (let i = 0; i < geo2d.magnetProfiles.length; i++) {
    const profile = geo2d.magnetProfiles[i];
    if (!profile) continue;
    const magGeom = extrudeContour(profile, sl);
    const magMat = i % 2 === 0 ? MAT.magN() : MAT.magS();
    addMesh(magnetGroup, magGeom, magMat);
  }

  // Magnets label — azimuth 80° stagger
  {
    const magR = (geo2d.magnetInnerRadius + geo2d.rotorBackIronOuterRadius) / 2;
    const labelR = magR * 1.15;
    const anchor = staggeredAnchor(labelR, (80 * Math.PI) / 180, halfSl + 4);
    magnetGroup.add(anchor);
    labelAnchors.push({ name: "Magnets", object: anchor });
  }

  // --- Rotor back-iron ring ---
  const backIronGroup = new THREE.Group();
  backIronGroup.name = "backIron";
  parts["backIron"] = backIronGroup;
  rotorGroup.add(backIronGroup);

  const backIronMat = new THREE.MeshStandardMaterial({
    color: 0x5a6472,
    metalness: 0.82,
    roughness: 0.28,
    side: THREE.DoubleSide,
  });

  if (backIronOuterR > backIronInnerR + 0.3) {
    const biGeom = ringGeom(backIronInnerR, backIronOuterR, sl, 64) as unknown as THREE.ExtrudeGeometry;
    addMesh(backIronGroup, biGeom, backIronMat);
  }

  // Back-iron label — azimuth 120° stagger
  {
    const biR = (backIronInnerR + backIronOuterR) / 2;
    const labelR = biR * 1.15;
    const anchor = staggeredAnchor(labelR, (120 * Math.PI) / 180, halfSl + 4);
    backIronGroup.add(anchor);
    labelAnchors.push({ name: "Rotor back-iron", object: anchor });
  }

  // -------------------------------------------------------------------------
  // Config-specific structures
  // -------------------------------------------------------------------------

  if (isOutrunner) {
    // ----- OUTRUNNER: aluminum bell + end cap -----
    const bellGroup = new THREE.Group();
    bellGroup.name = "bell";
    parts["bell"] = bellGroup;
    rotorGroup.add(bellGroup);

    const bellMat = MAT.aluminum();

    // Bell tube (open cylinder shell)
    const capThick = Math.min(bellWall * 1.2, 3);
    const bellTubeGeom = ringGeom(bellInnerR, bellOuterR, sl, 64) as unknown as THREE.ExtrudeGeometry;
    addMesh(bellGroup, bellTubeGeom, bellMat);

    // End cap with cooling vents (real drone bells have vent cutouts/spokes).
    // Shape: outer disc, center shaft hole, ring of circular vent holes.
    {
      const capShape = new THREE.Shape();
      capShape.absarc(0, 0, bellOuterR, 0, Math.PI * 2, false);
      const centerHole = new THREE.Path();
      centerHole.absarc(0, 0, Math.max(shaftR * 1.5, 1), 0, Math.PI * 2, true);
      capShape.holes.push(centerHole);
      // Vent ring: sized so spokes remain between holes
      const ventCount = 6;
      const ventRingR = bellOuterR * 0.55;
      const ventR = Math.min(
        bellOuterR * 0.17,
        (Math.PI * ventRingR) / ventCount * 0.62,
      );
      if (ventRingR - ventR > shaftR * 1.8 && ventR > 0.6) {
        for (let v = 0; v < ventCount; v++) {
          const a = (v / ventCount) * Math.PI * 2;
          const hole = new THREE.Path();
          hole.absarc(
            ventRingR * Math.cos(a),
            ventRingR * Math.sin(a),
            ventR,
            0,
            Math.PI * 2,
            true,
          );
          capShape.holes.push(hole);
        }
      }
      const capGeom = new THREE.ExtrudeGeometry(capShape, {
        depth: capThick,
        bevelEnabled: false,
        curveSegments: 48,
      });
      const capMesh = new THREE.Mesh(capGeom, bellMat);
      capMesh.position.z = -(halfSl + capThick);
      bellGroup.add(capMesh);

      // Hub boss around the shaft on the cap face
      const hubGeom = ringGeom(
        Math.max(shaftR * 1.05, 0.8),
        Math.max(shaftR * 2.0, 2),
        capThick * 1.3,
        32,
      ) as unknown as THREE.ExtrudeGeometry;
      const hubMesh = new THREE.Mesh(hubGeom, bellMat);
      hubMesh.position.z = -(halfSl + capThick * 1.4);
      bellGroup.add(hubMesh);
    }

    // Shaft stub on cap (protrudes outward past the cap)
    const stubLen = sl * 0.35;
    const stubGeom = cylinderGeom(shaftR, stubLen);
    const stubMesh = new THREE.Mesh(stubGeom, MAT.shaft());
    stubMesh.position.z = -(halfSl + capThick + stubLen / 2);
    bellGroup.add(stubMesh);

    // Bell label — azimuth 160° stagger
    {
      const anchor = staggeredAnchor(bellOuterR * 1.15, (160 * Math.PI) / 180, halfSl * 0.3);
      bellGroup.add(anchor);
      labelAnchors.push({ name: "Bell (rotating)", object: anchor });
    }

    // Explode targets for outrunner — 1.5× distances
    explodeTargets.set(bellGroup, new THREE.Vector3(0, 0, 0.9 * explodeBase * EXPLODE_SCALE));
    explodeTargets.set(magnetGroup, new THREE.Vector3(0, 0, 0.55 * explodeBase * EXPLODE_SCALE));
    explodeTargets.set(backIronGroup, new THREE.Vector3(0, 0, 0.3 * explodeBase * EXPLODE_SCALE));
    // statorGroup already set above at -0.35×OD×1.5

    // Fixed central axle (outrunner: stator center is fixed)
    const axleGroup = new THREE.Group();
    axleGroup.name = "axle";
    parts["axle"] = axleGroup;
    root.add(axleGroup);

    if (statorCenterBoreR > 0.5) {
      const axleGeom = cylinderGeom(statorCenterBoreR * 0.92, sl * 1.1);
      addMesh(axleGroup, axleGeom, MAT.shaft());
    }
    explodeTargets.set(axleGroup, new THREE.Vector3(0, 0, -0.7 * explodeBase * EXPLODE_SCALE));

    // Bearings (inside bell at each end, around shaft)
    const bearingR = Math.min(bellInnerR * 0.25, statorCenterBoreR * 2.5);
    const brg1 = buildBearing(shaftR, Math.max(shaftR * 2.5, bearingR), halfSl - 2);
    const brg2 = buildBearing(shaftR, Math.max(shaftR * 2.5, bearingR), -(halfSl - 2));
    bellGroup.add(brg1, brg2);

    // Axle label — azimuth 200° stagger
    {
      const anchor = staggeredAnchor(statorCenterBoreR * 1.5, (200 * Math.PI) / 180, -halfSl - 4);
      axleGroup.add(anchor);
      labelAnchors.push({ name: "Fixed axle", object: anchor });
    }

  } else {
    // ----- INRUNNER: outer housing + end plates with bearing boss + protruding shaft -----
    const housingGroup = new THREE.Group();
    housingGroup.name = "housing";
    parts["housing"] = housingGroup;
    root.add(housingGroup);

    const housingMat = MAT.aluminum();
    const housingInnerR = derived.statorOuterDiameter / 2 + 0.3;
    const housingOuterR = housingInnerR + bellWall;
    const plateTick = Math.min(bellWall * 1.5, 4);

    // Housing tube
    const houseGeom = ringGeom(housingInnerR, housingOuterR, sl, 64) as unknown as THREE.ExtrudeGeometry;
    addMesh(housingGroup, houseGeom, housingMat);

    // End plate 1 — full disc with center hole for shaft (bearing boss radius)
    const bossR = shaftR * 2.2;
    const plate1Geom = discGeom(housingOuterR, shaftR * 1.1, plateTick, 64);
    const plate1 = new THREE.Mesh(plate1Geom as unknown as THREE.BufferGeometry, housingMat);
    plate1.position.z = halfSl + plateTick / 2;
    housingGroup.add(plate1);

    // Bearing boss ring on plate 1 (raised collar around shaft exit)
    const bossThick = plateTick * 0.8;
    const bossGeom = ringGeom(shaftR * 1.1, bossR, bossThick, 32) as unknown as THREE.ExtrudeGeometry;
    const bossMesh1 = new THREE.Mesh(bossGeom as unknown as THREE.BufferGeometry, housingMat);
    bossMesh1.position.z = halfSl + plateTick + bossThick / 2;
    housingGroup.add(bossMesh1);

    // End plate 2 — same construction
    const plate2Geom = discGeom(housingOuterR, shaftR * 1.1, plateTick, 64);
    const plate2 = new THREE.Mesh(plate2Geom as unknown as THREE.BufferGeometry, housingMat);
    plate2.position.z = -(halfSl + plateTick / 2);
    housingGroup.add(plate2);

    // Bearing boss ring on plate 2
    const bossGeom2 = ringGeom(shaftR * 1.1, bossR, bossThick, 32) as unknown as THREE.ExtrudeGeometry;
    const bossMesh2 = new THREE.Mesh(bossGeom2 as unknown as THREE.BufferGeometry, housingMat);
    bossMesh2.position.z = -(halfSl + plateTick + bossThick / 2);
    housingGroup.add(bossMesh2);

    // Housing label — azimuth 160° stagger
    {
      const anchor = staggeredAnchor(housingOuterR * 1.15, (160 * Math.PI) / 180, halfSl * 0.3);
      housingGroup.add(anchor);
      labelAnchors.push({ name: "Housing", object: anchor });
    }

    // Bearings at end plates
    const brgOuter = Math.min(housingInnerR * 0.45, 8);
    const brg1 = buildBearing(shaftR, Math.max(shaftR * 2.2, brgOuter), halfSl + plateTick * 0.5);
    const brg2 = buildBearing(shaftR, Math.max(shaftR * 2.2, brgOuter), -(halfSl + plateTick * 0.5));
    housingGroup.add(brg1, brg2);

    // Explode housing upward — 1.5× distances
    explodeTargets.set(housingGroup, new THREE.Vector3(0, 0, 0.9 * explodeBase * EXPLODE_SCALE));
    explodeTargets.set(statorGroup, new THREE.Vector3(0, 0, 0.2 * explodeBase * EXPLODE_SCALE));
    explodeTargets.set(magnetGroup, new THREE.Vector3(0, 0, -0.3 * explodeBase * EXPLODE_SCALE));
    explodeTargets.set(backIronGroup, new THREE.Vector3(0, 0, -0.35 * explodeBase * EXPLODE_SCALE));

    // Shaft (protruding out one end)
    const shaftGroup = new THREE.Group();
    shaftGroup.name = "shaft";
    parts["shaft"] = shaftGroup;
    rotorGroup.add(shaftGroup);

    const totalShaftLen = sl + sl * 0.8 + plateTick * 2;
    const shaftGeom = cylinderGeom(shaftR, totalShaftLen);
    // offset so shaft protrudes from one end
    const shaftMesh = new THREE.Mesh(shaftGeom, MAT.shaft());
    shaftMesh.position.z = sl * 0.4 * 0.5; // shift toward protruding end
    shaftGroup.add(shaftMesh);

    // Shaft label — azimuth 200° stagger
    {
      const anchor = staggeredAnchor(shaftR * 3, (200 * Math.PI) / 180, -(sl + sl * 0.4 + plateTick));
      shaftGroup.add(anchor);
      labelAnchors.push({ name: "Shaft", object: anchor });
    }

    explodeTargets.set(shaftGroup, new THREE.Vector3(0, 0, -0.7 * explodeBase * EXPLODE_SCALE));
  }

  // -------------------------------------------------------------------------
  // Air gap indicator (faint ring, anchored for label)
  // -------------------------------------------------------------------------
  const gapR = derived.gapMeanDiameter / 2;
  const gapGroup = new THREE.Group();
  gapGroup.name = "airGap";
  root.add(gapGroup);
  // Air gap label — azimuth 240° stagger
  {
    const anchor = staggeredAnchor(gapR * 1.15, (240 * Math.PI) / 180, halfSl * 0.5);
    gapGroup.add(anchor);
    labelAnchors.push({ name: "Air gap", object: anchor });
  }

  // -------------------------------------------------------------------------
  // Shaft (outrunner): label on axle already covered above
  // For inrunner: shaft label already added inside shaftGroup
  // -------------------------------------------------------------------------

  return {
    group: root,
    parts,
    explodeTargets,
    labelAnchors,
    clippingPlanes: CUTAWAY_PLANES,
  };
}

// ---------------------------------------------------------------------------
// Apply explode factor (0..1) to all groups with targets
// ---------------------------------------------------------------------------
export function applyExplode(
  result: MotorBuildResult,
  factor: number,
): void {
  result.explodeTargets.forEach((target, grp) => {
    grp.position.set(
      target.x * factor,
      target.y * factor,
      target.z * factor,
    );
  });
}

// ---------------------------------------------------------------------------
// Apply / remove cutaway clipping planes to all materials in scene
// ---------------------------------------------------------------------------
export function applyCutaway(
  group: THREE.Group,
  active: boolean,
  planes: THREE.Plane[],
): void {
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mat = obj.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        if (m instanceof THREE.Material) {
          m.clippingPlanes = active ? planes : [];
          m.clipShadows = active;
          m.needsUpdate = true;
        }
      });
    } else if (mat instanceof THREE.Material) {
      (mat as THREE.MeshStandardMaterial).clippingPlanes = active ? planes : [];
      (mat as THREE.MeshStandardMaterial).clipShadows = active;
      mat.needsUpdate = true;
    }
  });
}

// ---------------------------------------------------------------------------
// Dispose all geometries and materials in a group tree
// ---------------------------------------------------------------------------
export function disposeGroup(group: THREE.Group): void {
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.geometry?.dispose();
    const mat = obj.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else if (mat) {
      (mat as THREE.Material).dispose();
    }
  });
}
