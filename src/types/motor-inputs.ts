import type {
  MagnetGradeKey,
  SteelGradeKey,
  AWGKey,
  WindingTermination,
  MagnetArrangement,
  RotorBackIronMode,
} from "./data-types";

export interface MotorInputs {
  topology: "slotted" | "slotless";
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
}
