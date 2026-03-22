import type { SteelGradeKey, SteelGrade } from "../types/data-types";

export const STEEL_GRADES: Record<SteelGradeKey, SteelGrade> = {
  M19_035: {
    name: "M19 0.35mm",
    Bsat: 1.8,
    lossFactor_kh: 0.015,
    lossFactor_ke: 0.000025,
    thickness_mm: 0.35,
    stackingFactor: 0.95,
  },
  M19_050: {
    name: "M19 0.50mm",
    Bsat: 1.8,
    lossFactor_kh: 0.018,
    lossFactor_ke: 0.000045,
    thickness_mm: 0.5,
    stackingFactor: 0.95,
  },
  M27: {
    name: "M27 0.35mm",
    Bsat: 1.75,
    lossFactor_kh: 0.02,
    lossFactor_ke: 0.00003,
    thickness_mm: 0.35,
    stackingFactor: 0.95,
  },
  M36: {
    name: "M36 0.50mm",
    Bsat: 1.7,
    lossFactor_kh: 0.025,
    lossFactor_ke: 0.00005,
    thickness_mm: 0.5,
    stackingFactor: 0.94,
  },
  Arnon5: {
    name: "Arnon 5 (0.127mm)",
    Bsat: 1.6,
    lossFactor_kh: 0.012,
    lossFactor_ke: 0.000008,
    thickness_mm: 0.127,
    stackingFactor: 0.9,
  },
  Arnon7: {
    name: "Arnon 7 (0.178mm)",
    Bsat: 1.65,
    lossFactor_kh: 0.013,
    lossFactor_ke: 0.000012,
    thickness_mm: 0.178,
    stackingFactor: 0.92,
  },
};
