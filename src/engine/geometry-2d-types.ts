/** Point in 2D space (mm) */
export interface Point2D {
  x: number;
  y: number;
}

/** Line segment between two points */
export interface LineSegment {
  type: "line";
  start: Point2D;
  end: Point2D;
}

/** Circular arc: center, radius, start/end angles (radians, CCW from +X) */
export interface ArcSegment {
  type: "arc";
  center: Point2D;
  radius: number;
  startAngle: number;
  endAngle: number;
}

export type Segment = LineSegment | ArcSegment;

/** Closed contour (connected segments forming a loop) */
export interface Contour {
  segments: Segment[];
  layer: string;
}

/** Full 2D motor cross-section geometry in mm coordinates */
export interface MotorGeometry2D {
  /** Rotor configuration these contours were built for. */
  rotorConfig: "outrunner" | "inrunner";
  statorSlots: Contour[];
  toothProfiles: Contour[];
  statorBoreRadius: number;
  statorCenterBoreRadius: number;
  /**
   * Radius of the slot-bottom / yoke boundary. Outrunner: yoke lies INSIDE
   * this radius (down to the center bore). Inrunner: yoke lies OUTSIDE it
   * (up to statorOuterRadius).
   */
  yokeOuterRadius: number;

  rotorBackIronInnerRadius: number;
  rotorBackIronOuterRadius: number;
  /** Magnet inner surface — the air-gap facing boundary of the rotor */
  magnetInnerRadius: number;
  magnetProfiles: Contour[];
  bellInnerRadius: number;
  bellOuterRadius: number;

  centerBoreRadius: number;
  statorOuterRadius: number;
  motorOuterRadius: number;
  /** Inrunner: shaft radius. 0 for outrunners. */
  shaftRadius: number;
}
