/**
 * 2D Geometry Engine
 *
 * Produces arc/line primitives in real mm coordinates from motor parameters.
 * Shared by SVG visualization and DXF export.
 * Coordinate system: origin at motor center, CCW from +X (standard math).
 */
import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type {
  Point2D,
  LineSegment,
  ArcSegment,
  Segment,
  Contour,
  MotorGeometry2D,
} from "./geometry-2d-types";

function polar(r: number, angle: number): Point2D {
  return { x: r * Math.cos(angle), y: r * Math.sin(angle) };
}

function line(start: Point2D, end: Point2D): LineSegment {
  return { type: "line", start, end };
}

function arc(radius: number, startAngle: number, endAngle: number): ArcSegment {
  return {
    type: "arc",
    center: { x: 0, y: 0 },
    radius,
    startAngle,
    endAngle,
  };
}

function wrapToPi(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** Minor arc about an arbitrary center, from `from` to `to` (|sweep| <= pi). */
function minorArc(
  center: Point2D,
  radius: number,
  from: Point2D,
  to: Point2D,
): ArcSegment {
  const startAngle = Math.atan2(from.y - center.y, from.x - center.x);
  const rawEnd = Math.atan2(to.y - center.y, to.x - center.x);
  return {
    type: "arc",
    center,
    radius,
    startAngle,
    endAngle: startAngle + wrapToPi(rawEnd - startAngle),
  };
}

interface SlotBottomFillet {
  center: Point2D;
  wallTangent: Point2D;
  bottomTangent: Point2D;
}

/**
 * Solve the fillet of radius Rs tangent to both a straight slot side wall and
 * the concentric slot-bottom arc.
 *
 * Derivation: build the orthonormal basis (u, n) of the wall, u along
 * P_bottom -> P_shoe and n the wall normal pointing into the slot cavity. The
 * wall line is { p : n·p = d } with d = n·P_bottom. Tangency to the wall puts
 * the fillet center at n·C = d + Rs; tangency to the bottom arc puts it at
 * |C| = R_bottom ± Rs — PLUS when the slot cavity lies radially OUTSIDE the
 * bottom arc (outrunner: slots open outward, bottom is the innermost radius),
 * MINUS when the cavity lies INSIDE it (inrunner: slots open inward, bottom is
 * the outermost radius). The sign is derived from the radii ordering
 * (|P_shoe| vs R_bottom), so one solver serves both rotor configurations.
 * Decomposing C in (n, u) gives C = (d + Rs)·n + t·u with
 * t = sqrt(rc^2 - (d + Rs)^2), taking the positive root because the corner
 * sits on the +u side of the wall's foot of perpendicular.
 */
function solveSlotBottomFillet(
  P_shoe: Point2D,
  P_bottom: Point2D,
  insideSlot: Point2D,
  R_bottom: number,
  Rs: number,
): SlotBottomFillet | null {
  const wx = P_shoe.x - P_bottom.x;
  const wy = P_shoe.y - P_bottom.y;
  const wallLength = Math.hypot(wx, wy);
  if (!(wallLength > 1e-9)) return null;

  const ux = wx / wallLength;
  const uy = wy / wallLength;
  let nx = -uy;
  let ny = ux;
  if (nx * (insideSlot.x - P_bottom.x) + ny * (insideSlot.y - P_bottom.y) < 0) {
    nx = -nx;
    ny = -ny;
  }

  const d = nx * P_bottom.x + ny * P_bottom.y;
  const h = d + Rs;
  const cavityOutsideBottom = Math.hypot(P_shoe.x, P_shoe.y) > R_bottom;
  const rc = cavityOutsideBottom ? R_bottom + Rs : R_bottom - Rs;
  if (!(rc > 0)) return null;
  const disc = rc * rc - h * h;
  if (!(disc > 0)) return null;

  // The corner may sit on either side of the wall's foot of perpendicular
  // depending on rotor configuration (outrunner slots open outward, inrunner
  // slots open inward), so try both decomposition roots and keep the one
  // whose wall tangent point actually lands on the drawn wall segment.
  const tMag = Math.sqrt(disc);
  for (const t of [tMag, -tMag]) {
    const center = { x: h * nx + t * ux, y: h * ny + t * uy };
    const wallTangent = { x: center.x - Rs * nx, y: center.y - Rs * ny };

    // Tangent point must land on the drawn wall segment, not past its ends.
    const along =
      (wallTangent.x - P_bottom.x) * ux + (wallTangent.y - P_bottom.y) * uy;
    if (along <= 0 || along >= wallLength) continue;

    const centerRadius = Math.hypot(center.x, center.y);
    if (!(centerRadius > 1e-9)) continue;
    const k = R_bottom / centerRadius;

    return {
      center,
      wallTangent,
      bottomTangent: { x: center.x * k, y: center.y * k },
    };
  }
  return null;
}

/** Below ~0.02mm the fillet arcs degenerate; draw sharp corners instead. */
const MIN_FILLET_RADIUS = 0.02;

/** Angle of `p` unwrapped onto the branch centred on `centerAngle`. */
function angleAbout(centerAngle: number, p: Point2D): number {
  return centerAngle + wrapToPi(Math.atan2(p.y, p.x) - centerAngle);
}

/**
 * Solve the pair of slot-bottom fillets flanking one straight-walled cavity.
 *
 * `halfShoe`/`halfBottom` are the angular half-widths of the wall pair at
 * R_shoe and R_bottom. `cavityOffset` points from `centerAngle` toward the
 * cavity each wall borders: 0 for a slot (both walls face its own centre-line),
 * half a slot pitch for a tooth (each wall faces the neighbouring slot). Slot
 * and tooth builders call this with the SAME wall endpoints, so the arcs they
 * emit are the one steel/air boundary traversed from opposite sides.
 */
function solveCornerFillets(
  centerAngle: number,
  R_shoe: number,
  R_bottom: number,
  halfShoe: number,
  halfBottom: number,
  cavityOffset: number,
  Rs: number,
): { low: SlotBottomFillet; high: SlotBottomFillet } | null {
  if (!(Rs > MIN_FILLET_RADIUS)) return null;

  const low = solveSlotBottomFillet(
    polar(R_shoe, centerAngle - halfShoe),
    polar(R_bottom, centerAngle - halfBottom),
    polar(R_bottom, centerAngle - cavityOffset),
    R_bottom,
    Rs,
  );
  const high = solveSlotBottomFillet(
    polar(R_shoe, centerAngle + halfShoe),
    polar(R_bottom, centerAngle + halfBottom),
    polar(R_bottom, centerAngle + cavityOffset),
    R_bottom,
    Rs,
  );
  if (!low || !high) return null;
  return { low, high };
}

/**
 * Build one slot profile contour for an outrunner stator (slot opens outward).
 *
 * Slot centered at `centerAngle`. Profile goes CW around the slot boundary:
 * bore opening arc -> right isthmus wall -> right wedge taper ->
 * right body wall -> bottom arc (with fillets) ->
 * left body wall -> left wedge taper -> left isthmus wall -> close
 */
function buildSlotContour(
  centerAngle: number,
  R_bore: number,
  R_isthmus: number,
  R_shoe: number,
  R_bottom: number,
  Bs0: number,
  toothWidth: number,
  slotPitchAngle: number,
  Rs: number,
  layer: string,
): Contour {
  // Angular half-widths at each radius
  const openingHalf = Bs0 / (2 * R_bore);
  const openingHalfIsthmus = Bs0 / (2 * R_isthmus);
  const bodyHalf = (r: number) => slotPitchAngle / 2 - toothWidth / (2 * r);

  const bodyHalfShoe = bodyHalf(R_shoe);
  const bodyHalfBottom = bodyHalf(R_bottom);

  const segments: Segment[] = [];

  // 1. Bore opening arc (right to left, CW = negative direction)
  const boreRight = centerAngle + openingHalf;
  const boreLeft = centerAngle - openingHalf;
  segments.push(arc(R_bore, boreRight, boreLeft));

  // 2. Left isthmus wall (radially inward from bore to isthmus bottom)
  segments.push(
    line(
      polar(R_bore, boreLeft),
      polar(R_isthmus, centerAngle - openingHalfIsthmus),
    ),
  );

  // 3. Left wedge taper (from isthmus to shoe/body junction)
  segments.push(
    line(
      polar(R_isthmus, centerAngle - openingHalfIsthmus),
      polar(R_shoe, centerAngle - bodyHalfShoe),
    ),
  );

  // 4-6. Left body wall -> slot bottom (with corner fillets) -> right body wall
  const P_shoeLeft = polar(R_shoe, centerAngle - bodyHalfShoe);
  const P_bottomLeft = polar(R_bottom, centerAngle - bodyHalfBottom);
  const P_bottomRight = polar(R_bottom, centerAngle + bodyHalfBottom);
  const P_shoeRight = polar(R_shoe, centerAngle + bodyHalfShoe);

  // The slot cavity lies on its own centre-line side of both walls.
  const fillets =
    bodyHalfBottom > 0
      ? solveCornerFillets(
          centerAngle,
          R_shoe,
          R_bottom,
          bodyHalfShoe,
          bodyHalfBottom,
          0,
          Rs,
        )
      : null;

  const bottomStart = fillets
    ? angleAbout(centerAngle, fillets.low.bottomTangent)
    : 0;
  const bottomEnd = fillets
    ? angleAbout(centerAngle, fillets.high.bottomTangent)
    : 0;

  if (fillets && bottomEnd > bottomStart) {
    const { low: filletLeft, high: filletRight } = fillets;
    segments.push(line(P_shoeLeft, filletLeft.wallTangent));
    segments.push(
      minorArc(
        filletLeft.center,
        Rs,
        filletLeft.wallTangent,
        filletLeft.bottomTangent,
      ),
    );
    segments.push(arc(R_bottom, bottomStart, bottomEnd));
    segments.push(
      minorArc(
        filletRight.center,
        Rs,
        filletRight.bottomTangent,
        filletRight.wallTangent,
      ),
    );
    segments.push(line(filletRight.wallTangent, P_shoeRight));
  } else {
    segments.push(line(P_shoeLeft, P_bottomLeft));
    segments.push(
      arc(R_bottom, centerAngle - bodyHalfBottom, centerAngle + bodyHalfBottom),
    );
    segments.push(line(P_bottomRight, P_shoeRight));
  }

  // 7. Right wedge taper
  segments.push(
    line(
      polar(R_shoe, centerAngle + bodyHalfShoe),
      polar(R_isthmus, centerAngle + openingHalfIsthmus),
    ),
  );

  // 8. Right isthmus wall (radially outward to bore)
  segments.push(
    line(
      polar(R_isthmus, centerAngle + openingHalfIsthmus),
      polar(R_bore, boreRight),
    ),
  );

  return { segments, layer };
}

/**
 * Build one tooth profile contour for an outrunner stator.
 * The tooth sits between two adjacent slots.
 *
 * Its two side walls ARE the facing walls of those slots, so the tooth root
 * carries the same fillet arcs the slot contours cut — traversed the other way
 * round, and widening the tooth foot past `toothWidth` before it meets the yoke.
 */
function buildToothContour(
  centerAngle: number,
  R_bore: number,
  R_isthmus: number,
  R_shoe: number,
  R_yokeOuter: number,
  Bs0: number,
  toothWidth: number,
  slotPitchAngle: number,
  Rs: number,
  layer: string,
): Contour {
  // Tooth tip extends to the bore, body extends to the yoke
  const tipHalf = slotPitchAngle / 2 - Bs0 / (2 * R_bore);
  const tipHalfIsthmus = slotPitchAngle / 2 - Bs0 / (2 * R_isthmus);
  const bodyHalf = (r: number) => toothWidth / (2 * r);
  const bodyHalfShoe = bodyHalf(R_shoe);
  const bodyHalfYoke = bodyHalf(R_yokeOuter);

  const P_shoeLeft = polar(R_shoe, centerAngle - bodyHalfShoe);
  const P_shoeRight = polar(R_shoe, centerAngle + bodyHalfShoe);

  // Each wall borders the neighbouring slot, half a slot pitch away.
  const fillets = solveCornerFillets(
    centerAngle,
    R_shoe,
    R_yokeOuter,
    bodyHalfShoe,
    bodyHalfYoke,
    slotPitchAngle / 2,
    Rs,
  );
  const yokeStart = fillets
    ? angleAbout(centerAngle, fillets.high.bottomTangent)
    : 0;
  const yokeEnd = fillets
    ? angleAbout(centerAngle, fillets.low.bottomTangent)
    : 0;
  const filleted = fillets !== null && yokeStart > yokeEnd;

  const segments: Segment[] = [];

  // Bore tip arc (left to right)
  segments.push(arc(R_bore, centerAngle - tipHalf, centerAngle + tipHalf));

  // Right side: bore -> isthmus -> shoe -> yoke
  segments.push(
    line(
      polar(R_bore, centerAngle + tipHalf),
      polar(R_isthmus, centerAngle + tipHalfIsthmus),
    ),
  );
  segments.push(
    line(polar(R_isthmus, centerAngle + tipHalfIsthmus), P_shoeRight),
  );

  if (filleted && fillets) {
    // Right wall stops at its tangent point, then rolls onto the root fillet.
    segments.push(line(P_shoeRight, fillets.high.wallTangent));
    segments.push(
      minorArc(
        fillets.high.center,
        Rs,
        fillets.high.wallTangent,
        fillets.high.bottomTangent,
      ),
    );
    segments.push(arc(R_yokeOuter, yokeStart, yokeEnd));
    segments.push(
      minorArc(
        fillets.low.center,
        Rs,
        fillets.low.bottomTangent,
        fillets.low.wallTangent,
      ),
    );
    segments.push(line(fillets.low.wallTangent, P_shoeLeft));
  } else {
    segments.push(
      line(P_shoeRight, polar(R_yokeOuter, centerAngle + bodyHalfYoke)),
    );
    segments.push(
      arc(R_yokeOuter, centerAngle + bodyHalfYoke, centerAngle - bodyHalfYoke),
    );
    segments.push(
      line(polar(R_yokeOuter, centerAngle - bodyHalfYoke), P_shoeLeft),
    );
  }

  // Left side: shoe -> isthmus -> bore
  segments.push(
    line(P_shoeLeft, polar(R_isthmus, centerAngle - tipHalfIsthmus)),
  );
  segments.push(
    line(
      polar(R_isthmus, centerAngle - tipHalfIsthmus),
      polar(R_bore, centerAngle - tipHalf),
    ),
  );

  return { segments, layer };
}

/**
 * Build one magnet profile (2 arcs + 2 radial lines).
 */
function buildMagnetContour(
  centerAngle: number,
  arcHalf: number,
  R_inner: number,
  R_outer: number,
  layer: string,
): Contour {
  const startAngle = centerAngle - arcHalf;
  const endAngle = centerAngle + arcHalf;

  return {
    segments: [
      arc(R_outer, startAngle, endAngle),
      line(polar(R_outer, endAngle), polar(R_inner, endAngle)),
      arc(R_inner, endAngle, startAngle),
      line(polar(R_inner, startAngle), polar(R_outer, startAngle)),
    ],
    layer,
  };
}

export function computeMotorGeometry2D(
  inputs: MotorInputs,
  derived: MotorDerived,
): MotorGeometry2D {
  const inrunner = inputs.rotorConfig === "inrunner";

  // Gap-side stator radius (tooth tips / winding surface)
  const R_bore = derived.statorBoreDiameter / 2;
  // Radius where the slots end and the yoke begins
  const R_slotEnd = inrunner
    ? R_bore + derived.slotDepth
    : R_bore - derived.slotDepth;
  const R_yokeInner = inrunner
    ? R_slotEnd
    : derived.statorCenterBoreOD / 2;
  const R_statorOuter = inrunner
    ? derived.statorOuterDiameter / 2
    : R_bore;
  const R_magnetInner = derived.magnetInnerDiameter / 2;
  const R_magnetOuter = derived.magnetOuterDiameter / 2;
  const R_backIronOuter = derived.rotorBackIronOD / 2;
  const R_backIronInner = inrunner
    ? derived.shaftDiameter / 2
    : R_magnetOuter;
  const R_bellInner = (inputs.motorOD - 2 * inputs.bellThickness) / 2;
  const R_bellOuter = inputs.motorOD / 2;
  const R_shaft = derived.shaftDiameter / 2;

  const slotPitchAngle =
    inputs.slotCount > 0 ? (2 * Math.PI) / inputs.slotCount : 0;
  const poleSpan = (2 * Math.PI) / inputs.poleCount;
  const embrace =
    inputs.magnetArrangement === "halbach" ? 1.0 : inputs.magnetEmbrace;

  // Slot profile radii — isthmus/shoe/bottom step AWAY from the gap:
  // inward for outrunners (slots open outward), outward for inrunners.
  const Hs0 = derived.slotIsthmusHeight;
  const Hs1 = derived.slotWedgeHeight;
  const dir = inrunner ? 1 : -1;
  const R_isthmus = R_bore + dir * Hs0;
  const R_shoe = R_bore + dir * (Hs0 + Hs1);
  const R_bottom = R_slotEnd;
  const Bs0 = derived.slotOpeningWidth;
  const Rs = derived.slotBottomFilletRadius;

  // Build slot and tooth contours
  const statorSlots: Contour[] = [];
  const toothProfiles: Contour[] = [];

  if (inputs.topology === "slotted" && inputs.slotCount > 0) {
    for (let i = 0; i < inputs.slotCount; i++) {
      // Slots are between teeth; slot[i] sits at angle (i + 0.5) * slotPitch
      const slotCenter = (i + 0.5) * slotPitchAngle;
      statorSlots.push(
        buildSlotContour(
          slotCenter,
          R_bore,
          R_isthmus,
          R_shoe,
          R_bottom,
          Bs0,
          derived.toothWidth,
          slotPitchAngle,
          Rs,
          "STATOR_LAMI",
        ),
      );

      // Tooth[i] centered at i * slotPitch
      const toothCenter = i * slotPitchAngle;
      toothProfiles.push(
        buildToothContour(
          toothCenter,
          R_bore,
          R_isthmus,
          R_shoe,
          R_slotEnd,
          Bs0,
          derived.toothWidth,
          slotPitchAngle,
          Rs,
          "STATOR_LAMI",
        ),
      );
    }
  }

  // Build magnet contours
  const magnetProfiles: Contour[] = [];
  if (inputs.magnetArrangement === "halbach") {
    const segArc = poleSpan / inputs.halbachSegmentsPerPole;
    for (let pole = 0; pole < inputs.poleCount; pole++) {
      for (let seg = 0; seg < inputs.halbachSegmentsPerPole; seg++) {
        const segCenter = pole * poleSpan + (seg + 0.5) * segArc - poleSpan / 2;
        magnetProfiles.push(
          buildMagnetContour(
            segCenter,
            segArc / 2,
            R_magnetInner,
            R_magnetOuter,
            "MAGNETS",
          ),
        );
      }
    }
  } else {
    const arcHalf = (embrace * poleSpan) / 2;
    for (let i = 0; i < inputs.poleCount; i++) {
      magnetProfiles.push(
        buildMagnetContour(
          i * poleSpan,
          arcHalf,
          R_magnetInner,
          R_magnetOuter,
          "MAGNETS",
        ),
      );
    }
  }

  return {
    rotorConfig: inputs.rotorConfig,
    statorSlots,
    toothProfiles,
    statorBoreRadius: R_bore,
    statorCenterBoreRadius: inrunner ? R_shaft : R_yokeInner,
    yokeOuterRadius: R_slotEnd,
    rotorBackIronInnerRadius: R_backIronInner,
    rotorBackIronOuterRadius: R_backIronOuter,
    magnetInnerRadius: R_magnetInner,
    magnetProfiles,
    bellInnerRadius: R_bellInner,
    bellOuterRadius: R_bellOuter,
    centerBoreRadius: inrunner ? R_shaft : R_yokeInner,
    statorOuterRadius: R_statorOuter,
    motorOuterRadius: R_bellOuter,
    shaftRadius: R_shaft,
  };
}
