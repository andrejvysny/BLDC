/**
 * DXF Export using Maker.js
 *
 * Converts MotorGeometry2D primitives to DXF via Maker.js.
 * All coordinates in mm, origin at motor center.
 */
import makerjs from "makerjs";
import type { MotorGeometry2D, Contour } from "@/engine/geometry-2d-types";

export type DxfPreset = "stator_lamination" | "full_cross_section";

/** Radians (any winding) to degrees in [0, 360) as DXF group 50/51 expects. */
function toDxfDegrees(radians: number): number {
  const deg = ((radians * 180) / Math.PI) % 360;
  return deg < 0 ? deg + 360 : deg;
}

function contourToMakerModel(contour: Contour, prefix: string): makerjs.IModel {
  const model: makerjs.IModel = { paths: {} };

  for (let i = 0; i < contour.segments.length; i++) {
    const seg = contour.segments[i]!;
    const key = `${prefix}_${i}`;

    if (seg.type === "line") {
      model.paths![key] = new makerjs.paths.Line(
        [seg.start.x, seg.start.y],
        [seg.end.x, seg.end.y],
      );
    } else {
      // Maker.js/DXF arcs always sweep CCW from startAngle to endAngle. The
      // engine encodes direction in the sign of (endAngle - startAngle), so a
      // CW segment must be emitted with its angles swapped — same geometric
      // arc, CCW encoding. Emitting it as-is would export the major-arc
      // complement instead.
      const startDeg = toDxfDegrees(seg.startAngle);
      const endDeg = toDxfDegrees(seg.endAngle);
      const isClockwise = seg.endAngle < seg.startAngle;
      model.paths![key] = new makerjs.paths.Arc(
        [seg.center.x, seg.center.y],
        seg.radius,
        isClockwise ? endDeg : startDeg,
        isClockwise ? startDeg : endDeg,
      );
    }
  }

  model.layer = contour.layer;
  return model;
}

export function exportMotorDxf(
  geometry: MotorGeometry2D,
  preset: DxfPreset,
): string {
  const model: makerjs.IModel = { models: {} };

  // STATOR_LAMI layer: bore circle, center bore circle, slot profiles
  const stator: makerjs.IModel = { models: {}, paths: {} };

  stator.paths!["bore"] = new makerjs.paths.Circle(
    [0, 0],
    geometry.statorBoreRadius,
  );
  stator.paths!["center_bore"] = new makerjs.paths.Circle(
    [0, 0],
    geometry.statorCenterBoreRadius,
  );

  // Slot profiles (the cutouts in the lamination)
  for (let i = 0; i < geometry.statorSlots.length; i++) {
    stator.models![`slot_${i}`] = contourToMakerModel(
      geometry.statorSlots[i]!,
      `s${i}`,
    );
  }

  stator.layer = "STATOR_LAMI";
  model.models!["stator"] = stator;

  // The tooth-root circle is the internal slot-bottom/yoke interface, not a
  // physical boundary — on a cut layer it would sever every tooth from the
  // yoke, so it lives on a non-cut REFERENCE layer.
  const reference: makerjs.IModel = { paths: {} };
  reference.paths!["tooth_root"] = new makerjs.paths.Circle(
    [0, 0],
    geometry.yokeOuterRadius,
  );
  reference.layer = "REFERENCE";
  model.models!["reference"] = reference;

  if (preset === "full_cross_section") {
    // ROTOR_LAMI layer: back iron ring
    const rotor: makerjs.IModel = { paths: {} };
    rotor.paths!["back_iron_inner"] = new makerjs.paths.Circle(
      [0, 0],
      geometry.rotorBackIronInnerRadius,
    );
    rotor.paths!["back_iron_outer"] = new makerjs.paths.Circle(
      [0, 0],
      geometry.rotorBackIronOuterRadius,
    );
    rotor.layer = "ROTOR_LAMI";
    model.models!["rotor"] = rotor;

    // MAGNETS layer
    for (let i = 0; i < geometry.magnetProfiles.length; i++) {
      const magModel = contourToMakerModel(
        geometry.magnetProfiles[i]!,
        `m${i}`,
      );
      magModel.layer = "MAGNETS";
      model.models![`magnet_${i}`] = magModel;
    }

    // BELL layer
    const bell: makerjs.IModel = { paths: {} };
    bell.paths!["bell_inner"] = new makerjs.paths.Circle(
      [0, 0],
      geometry.bellInnerRadius,
    );
    bell.paths!["bell_outer"] = new makerjs.paths.Circle(
      [0, 0],
      geometry.bellOuterRadius,
    );
    bell.layer = "BELL";
    model.models!["bell"] = bell;

    // AIRGAP reference circle at the gap mid-radius. The gap spans the stator
    // outer surface to the magnet INNER surface (rotorBackIronInnerRadius is
    // the magnet outer surface, which sits beyond the magnets).
    const airgapR =
      (geometry.statorBoreRadius + geometry.magnetInnerRadius) / 2;
    const airgap: makerjs.IModel = { paths: {} };
    airgap.paths!["airgap_mean"] = new makerjs.paths.Circle([0, 0], airgapR);
    airgap.layer = "AIRGAP";
    model.models!["airgap"] = airgap;
  }

  return makerjs.exporter.toDXF(model, {
    units: makerjs.unitType.Millimeter,
  });
}

export function downloadDxf(dxfContent: string, filename: string): void {
  const blob = new Blob([dxfContent], { type: "application/dxf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
