export const MU_0 = 4 * Math.PI * 1e-7; // H/m
export const RHO_CU_20 = 1.724e-8; // Ohm·m at 20°C
export const ALPHA_CU = 0.00393; // copper temp coefficient /°C
export const ALPHA_BR = -0.0011; // Br temp coefficient /°C
export const BETA_HCI = -0.0055; // Hci temp coefficient /°C
export const STEEL_DENSITY = 7650; // kg/m³
export const MU_R_NDFEB = 1.05; // recoil permeability
// Inter-pole leakage permeance ratio Phi_magnet / Phi_gap. Typical 1.05-1.15
// for surface-PM rotors; the flux that shorts pole-to-pole never reaches the
// gap. Saturation is no longer a constant — step10 iterates mu_r(B) instead.
export const K_LEAK = 1.1;
export const B_TOOTH_MAX = 1.5; // T
export const B_YOKE_MAX = 1.5; // T
export const B_ROTOR_YOKE_MAX = 1.2; // T
export const MU_IRON_APPROX = 3000; // approximate relative permeability
export const ALUMINUM_DENSITY = 2700; // kg/m³
export const NDFEB_DENSITY = 7500; // kg/m³
export const MAX_PRACTICAL_FILL = 0.78; // max feasible copper fill factor
