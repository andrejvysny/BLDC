/**
 * Step 14 - Lumped Thermal Model
 *
 * Two-node thermal resistance: winding-to-iron and iron-to-ambient.
 * Estimates steady-state temperature rise and max continuous power.
 */
import type { MotorInputs } from "@/types";

export interface ThermalResult {
  R_thermal: number;
  tempRise: number;
  estimatedWindingTemp: number;
  maxContinuousPower: number;
}

export function computeThermal(
  inputs: MotorInputs,
  partial: {
    statorOuterDiameter: number;
    stackLength: number;
    motorOD: number;
    totalLoss_W: number;
    windingThickness: number;
  },
): ThermalResult {
  const Lstk = partial.stackLength / 1000;
  const D_bore = partial.statorOuterDiameter / 1000;
  const D_motor = partial.motorOD / 1000;

  // Winding-to-iron thermal resistance
  let R_th_cu_to_iron: number;
  if (inputs.topology === "slotted") {
    // ~0.5mm slot insulation, k ~ 0.8 W/mK
    const A_contact = Math.PI * D_bore * Lstk;
    R_th_cu_to_iron = A_contact > 0 ? 0.5e-3 / (0.8 * A_contact) : 0;
  } else {
    // Slotless: epoxy-potted winding, k ~ 0.5 W/mK
    const t_winding = partial.windingThickness / 1000;
    const A_contact = Math.PI * D_bore * Lstk;
    R_th_cu_to_iron = A_contact > 0 ? t_winding / (0.5 * A_contact) : 0;
  }

  // Iron-to-ambient via convection (prop wash h ~ 50 W/m2K)
  const h_conv = 50;
  const A_outer = Math.PI * D_motor * (Lstk + D_motor / 2);
  const R_th_iron_to_air = A_outer > 0 ? 1 / (h_conv * A_outer) : 0;

  const R_thermal = R_th_cu_to_iron + R_th_iron_to_air;
  const tempRise = partial.totalLoss_W * R_thermal;
  const estimatedWindingTemp = inputs.ambientTemp + tempRise;

  // Max continuous power dissipation before reaching operating temp limit
  const maxContinuousPower =
    R_thermal > 0 ? (inputs.operatingTemp - inputs.ambientTemp) / R_thermal : 0;

  return { R_thermal, tempRise, estimatedWindingTemp, maxContinuousPower };
}
