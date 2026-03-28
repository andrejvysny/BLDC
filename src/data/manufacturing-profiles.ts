import type { ManufacturingProfile } from "@/types/guide-types";

export const MANUFACTURING_PROFILES: ManufacturingProfile[] = [
  {
    id: "3d-printed",
    name: "3D-Printed",
    description: "Resin/FDM stator, loose tolerances, no laminated steel",
    constraints: {
      airGap: { min: 0.8, max: 3.0 },
      motorOD: { max: 80 },
      magnetThickness: { min: 1.5, max: 5 },
    },
    allowedWireGauges: ["AWG20", "AWG22", "AWG24", "AWG26", "AWG28", "AWG30"],
    allowedLayers: [1],
    allowedTopologies: ["slotless"],
  },
  {
    id: "hand-wound",
    name: "Hand-wound",
    description: "Manual winding, standard tolerances",
    constraints: {
      airGap: { min: 0.5, max: 2.0 },
    },
    allowedWireGauges: [
      "AWG18",
      "AWG20",
      "AWG22",
      "AWG24",
      "AWG26",
      "AWG28",
      "AWG30",
      "AWG32",
      "AWG34",
    ],
    allowedLayers: [1, 2],
  },
  {
    id: "machine-wound",
    name: "Machine-wound",
    description: "Automated winding, tight tolerances, high fill factor",
    constraints: {
      airGap: { min: 0.3, max: 1.5 },
    },
    allowedWireGauges: [
      "AWG22",
      "AWG24",
      "AWG26",
      "AWG28",
      "AWG30",
      "AWG32",
      "AWG34",
      "AWG36",
    ],
    allowedLayers: [1, 2],
  },
  {
    id: "professional-cnc",
    name: "Professional CNC",
    description: "Full manufacturing capability, finest tolerances",
    constraints: {},
    // No restrictions — all options available
  },
];

export const PROFILE_MAP = Object.fromEntries(
  MANUFACTURING_PROFILES.map((p) => [p.id, p]),
) as Record<string, ManufacturingProfile>;
