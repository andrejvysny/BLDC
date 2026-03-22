/**
 * Step 01 - Magnet Temperature Derating
 *
 * Resolves remanence (Br) and intrinsic coercivity (Hci) at the
 * specified operating temperature using linear temperature coefficients.
 */
import type { MotorInputs } from "@/types";
import { MAGNET_GRADES, ALPHA_BR, BETA_HCI } from "@/data";

export interface MagnetTempResult {
  Br_temp: number;
  Hci_temp: number;
}

export function resolveMagnetProperties(inputs: MotorInputs): MagnetTempResult {
  const grade = MAGNET_GRADES[inputs.magnetGrade];
  const dT = inputs.operatingTemp - 20;

  const Br_temp = grade.Br * (1 + ALPHA_BR * dT);
  const Hci_temp = grade.Hci * (1 + BETA_HCI * dT);

  return { Br_temp, Hci_temp };
}
