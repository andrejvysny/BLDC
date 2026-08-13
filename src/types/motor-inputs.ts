import type {
  MagnetGradeKey,
  SteelGradeKey,
  AWGKey,
  WindingTermination,
  MagnetArrangement,
  RotorBackIronMode,
} from "./data-types";

export type RotorConfig = "outrunner" | "inrunner";

export interface MotorInputs {
  topology: "slotted" | "slotless";
  /** Rotor position: outrunner (rotor outside stator) or inrunner (rotor inside). */
  rotorConfig: RotorConfig;
  motorOD: number;
  targetKv: number;
  slotCount: number;
  poleCount: number;
  supplyVoltage: number;
  magnetGrade: MagnetGradeKey;
  magnetThickness: number;
  magnetEmbrace: number;
  airGap: number;
  stackLength: number;
  bellThickness: number;
  wireGauge: AWGKey;
  wireOverrideEnabled: boolean;
  wireDiameterOverride: number;
  windingLayers: 1 | 2;
  windingTermination: WindingTermination;
  steelGrade: SteelGradeKey;
  slotOpeningWidth: number;
  windingThickness: number;
  currentDensity: number;
  ambientTemp: number;
  operatingTemp: number;
  statorCenterBoreOD: number | null;
  slotDepthOverride: number | null;
  toothWidthOverride: number | null;
  statorYokeOverride: number | null;
  rotorYokeOverride: number | null;
  magnetArrangement: MagnetArrangement;
  halbachSegmentsPerPole: number;
  rotorBackIronMode: RotorBackIronMode;
  slotIsthmusHeightOverride: number | null;
  slotWedgeHeightOverride: number | null;
  slotBottomFilletRadius: number;
  /**
   * Inrunner only: rotor outer diameter (magnet surface) override in mm.
   * null = auto from pole-count-aware split ratio. Ignored for outrunners
   * and for slotless inrunners (rotor size derives from the yoke chain).
   */
  rotorODOverride: number | null;
}
