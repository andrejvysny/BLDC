/**
 * Step 15 - Electrical and Mechanical Time Constants
 *
 * tau_e = L/R, tau_m = J*R/Kt^2.
 * Rotor inertia estimated from bell, magnets, and back-iron geometry.
 */
import { ALUMINUM_DENSITY, NDFEB_DENSITY, STEEL_DENSITY } from "@/data";

export interface TimeConstantResult {
  tau_electrical: number;
  tau_mechanical: number;
  J_rotor: number;
}

export function computeTimeConstants(partial: {
  phaseInductance_H: number;
  phaseResistance_Ohm: number;
  torqueConstantPhaseRms_NmPerA: number;
  motorOD: number;
  magnetOuterDiameter: number;
  magnetInnerDiameter: number;
  magnetEmbrace: number;
  stackLength: number;
  bellThickness: number;
  rotorBackIronOD: number;
  rotorConfig: "outrunner" | "inrunner";
  /** Inrunner only: shaft diameter (mm). */
  shaftDiameter: number;
}): TimeConstantResult {
  const {
    phaseInductance_H,
    phaseResistance_Ohm,
    torqueConstantPhaseRms_NmPerA,
    motorOD,
    magnetOuterDiameter,
    magnetInnerDiameter,
    magnetEmbrace,
    stackLength,
    bellThickness,
    rotorBackIronOD,
    rotorConfig,
    shaftDiameter,
  } = partial;

  // Electrical time constant
  const tau_electrical =
    phaseResistance_Ohm > 0
      ? phaseInductance_H / phaseResistance_Ohm
      : 0;

  // Convert mm to m
  const Lstk = stackLength / 1000;
  const r_mag_outer = magnetOuterDiameter / 2 / 1000;
  const r_mag_inner = magnetInnerDiameter / 2 / 1000;

  let J_rotor: number;

  if (rotorConfig === "inrunner") {
    // Inrunner rotor: magnets ring + back-iron ring + solid steel shaft core.
    // Per-component inertia J = 0.5 * m * (r_o² + r_i²).
    const r_bi_outer = rotorBackIronOD / 2 / 1000; // = magnet ID
    const r_shaft = shaftDiameter / 2 / 1000;

    const mass_magnets =
      NDFEB_DENSITY *
      Math.PI *
      Math.max(r_mag_outer ** 2 - r_mag_inner ** 2, 0) *
      Lstk *
      magnetEmbrace;
    const J_magnets = 0.5 * mass_magnets * (r_mag_outer ** 2 + r_mag_inner ** 2);

    const mass_backiron =
      STEEL_DENSITY *
      Math.PI *
      Math.max(r_bi_outer ** 2 - r_shaft ** 2, 0) *
      Lstk;
    const J_backiron = 0.5 * mass_backiron * (r_bi_outer ** 2 + r_shaft ** 2);

    // Shaft core through the stack (solid steel cylinder)
    const mass_shaft = STEEL_DENSITY * Math.PI * r_shaft ** 2 * Lstk;
    const J_shaft = 0.5 * mass_shaft * r_shaft ** 2;

    J_rotor = J_magnets + J_backiron + J_shaft;
  } else {
    const r_outer = motorOD / 2 / 1000;
    const r_inner = magnetInnerDiameter / 2 / 1000;
    const r_bell_inner = (motorOD / 2 - bellThickness) / 1000;
    const r_bi_outer = rotorBackIronOD / 2 / 1000;

    // Bell (aluminum shell)
    const mass_bell =
      ALUMINUM_DENSITY *
      Math.PI *
      Math.max(r_outer * r_outer - r_bell_inner * r_bell_inner, 0) *
      Lstk;

    // Magnets (partial arc coverage)
    const mass_magnets =
      NDFEB_DENSITY *
      Math.PI *
      Math.max(r_mag_outer * r_mag_outer - r_mag_inner * r_mag_inner, 0) *
      Lstk *
      magnetEmbrace;

    // Rotor back-iron (steel ring between magnets and bell)
    const mass_backiron =
      STEEL_DENSITY *
      Math.PI *
      Math.max(r_bi_outer * r_bi_outer - r_mag_outer * r_mag_outer, 0) *
      Lstk;

    const rotor_mass = mass_bell + mass_magnets + mass_backiron;

    // Hollow cylinder moment of inertia: J = 0.5 * m * (r_o^2 + r_i^2)
    J_rotor = 0.5 * rotor_mass * (r_outer * r_outer + r_inner * r_inner);
  }

  // Mechanical time constant
  const tau_mechanical =
    torqueConstantPhaseRms_NmPerA > 0
      ? (J_rotor * phaseResistance_Ohm) /
        (torqueConstantPhaseRms_NmPerA * torqueConstantPhaseRms_NmPerA)
      : 0;

  return { tau_electrical, tau_mechanical, J_rotor };
}
