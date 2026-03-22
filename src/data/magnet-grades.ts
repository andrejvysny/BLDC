import type { MagnetGradeKey, MagnetGrade } from "../types/data-types";

export const MAGNET_GRADES: Record<MagnetGradeKey, MagnetGrade> = {
  N35: { Br: 1.17, Hcb: 867, Hci: 955, BHmax: 263, maxTemp: 80 },
  N42: { Br: 1.28, Hcb: 923, Hci: 955, BHmax: 318, maxTemp: 80 },
  N48: { Br: 1.38, Hcb: 836, Hci: 875, BHmax: 366, maxTemp: 80 },
  N52: { Br: 1.43, Hcb: 796, Hci: 875, BHmax: 398, maxTemp: 80 },
  N35SH: { Br: 1.17, Hcb: 867, Hci: 1592, BHmax: 263, maxTemp: 150 },
  N42SH: { Br: 1.28, Hcb: 923, Hci: 1592, BHmax: 318, maxTemp: 150 },
  N45SH: { Br: 1.32, Hcb: 950, Hci: 1592, BHmax: 342, maxTemp: 150 },
  N52H: { Br: 1.43, Hcb: 796, Hci: 1353, BHmax: 398, maxTemp: 120 },
  N52SH: { Br: 1.43, Hcb: 796, Hci: 1592, BHmax: 398, maxTemp: 150 },
};
