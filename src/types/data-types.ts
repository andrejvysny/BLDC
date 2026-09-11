export interface MagnetGrade {
  Br: number;
  Hcb: number;
  Hci: number;
  BHmax: number;
  maxTemp: number;
}

export interface AWGEntry {
  diameter_mm: number;
  area_mm2: number;
}

export interface SteelGrade {
  name: string;
  /** Saturation polarization Js used by the mu_r(B) knee model (T). */
  Bsat_T: number;
  lossFactor_kh: number;
  lossFactor_ke: number;
  thickness_mm: number;
  stackingFactor: number;
}

export interface SlotPoleEntry {
  kw: number;
  lcm: number;
  spp: number;
  symmetry: number;
  viable: boolean;
}

export type WindingTermination = "wye" | "delta";
export type MagnetArrangement = "conventional" | "halbach";
export type RotorBackIronMode = "auto" | "reduced" | "none";

export interface MotorPreset {
  label: string;
  motorOD: number;
  stackLength: number;
  airGap: number;
  bellThickness: number;
  targetKv: number;
  slotCount: number;
  poleCount: number;
  magnetGrade: MagnetGradeKey;
  magnetThickness: number;
  magnetEmbrace: number;
  wireGauge: AWGKey;
  windingLayers: 1 | 2;
  steelGrade: SteelGradeKey;
  slotOpeningWidth?: number;
  windingThickness?: number;
  statorCenterBoreOD?: number | null;
  supplyVoltage: number;
  currentDensity: number;
  operatingTemp: number;
  topology: "slotted" | "slotless";
  rotorConfig?: "outrunner" | "inrunner";
  rotorODOverride?: number | null;
  windingTermination?: WindingTermination;
  magnetArrangement?: MagnetArrangement;
  halbachSegmentsPerPole?: number;
  rotorBackIronMode?: RotorBackIronMode;
}

export type MagnetGradeKey =
  | "N35"
  | "N42"
  | "N48"
  | "N52"
  | "N35SH"
  | "N42SH"
  | "N45SH"
  | "N52H"
  | "N52SH";
export type SteelGradeKey =
  | "M19_035"
  | "M19_050"
  | "M27"
  | "M36"
  | "Arnon5"
  | "Arnon7";
export type AWGKey =
  | "AWG10"
  | "AWG12"
  | "AWG14"
  | "AWG16"
  | "AWG18"
  | "AWG20"
  | "AWG22"
  | "AWG24"
  | "AWG26"
  | "AWG28"
  | "AWG30"
  | "AWG32"
  | "AWG34"
  | "AWG36";

export interface WindingSlot {
  phase: "A" | "B" | "C";
  direction: "in" | "out";
}

export interface WindingConnectionSlotSide {
  slot: number | null;
  layer: 1 | 2;
  phase: "A" | "B" | "C";
  direction: "in" | "out";
  polarity: "+" | "-";
  order: number;
  label: string;
  coilId: string;
}

export interface WindingConnectionPhasePath {
  phase: "A" | "B" | "C";
  branchLabel: string;
  startTerminal: string;
  endTerminal: string;
  coilIds: string[];
}

export interface WindingConnectionNode {
  id: string;
  label: string;
  kind: "terminal" | "junction";
  phase?: "A" | "B" | "C";
}

export interface WindingConnectionModel {
  supported: boolean;
  approximate: boolean;
  topology: "slotted" | "slotless";
  termination: WindingTermination;
  laneCount: 1 | 2;
  slotSides: WindingConnectionSlotSide[];
  phasePaths: WindingConnectionPhasePath[];
  nodes: WindingConnectionNode[];
  note?: string;
}
