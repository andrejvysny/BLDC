import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type { BOMItem } from "@/types/report-types";
import { STEEL_GRADES } from "@/data/steel-grades";
import { fmt } from "./format";

const NDFEB_DENSITY = 7500; // kg/m³
const COPPER_DENSITY = 8960; // kg/m³
const ALUMINUM_DENSITY = 2700; // kg/m³
const STEEL_DENSITY = 7650; // kg/m³

export function computeBOM(
  inputs: MotorInputs,
  derived: MotorDerived,
): BOMItem[] {
  const items: BOMItem[] = [];
  const steel = STEEL_GRADES[inputs.steelGrade];

  // Magnet arc width (mm)
  const magnetArcWidth =
    (inputs.magnetEmbrace * Math.PI * derived.magnetOuterDiameter) /
    inputs.poleCount;

  // Magnet volume per piece (m³)
  const magnetVolume_m3 =
    (magnetArcWidth / 1000) *
    (inputs.magnetThickness / 1000) *
    (inputs.stackLength / 1000);
  const magnetWeight_g = magnetVolume_m3 * NDFEB_DENSITY * 1000;
  const totalMagnetWeight_g = magnetWeight_g * inputs.poleCount;

  items.push({
    category: "magnetics",
    partName: "Permanent magnets",
    specification: `${inputs.magnetGrade}, ${fmt(inputs.magnetThickness, 1)} mm thick, arc ${fmt(magnetArcWidth, 1)} mm × ${fmt(inputs.stackLength, 1)} mm`,
    quantity: inputs.poleCount,
    unit: "pcs",
    weight_g: totalMagnetWeight_g,
    notes: `Alternating N/S poles, ${fmt(magnetWeight_g, 1)} g each`,
  });

  // Wire
  const wireLengthM = derived.totalWireLength / 1000;
  const wireWeight_g =
    (derived.totalWireLength / 1000) *
    (derived.wireArea / 1e6) *
    COPPER_DENSITY *
    1000;

  items.push({
    category: "winding",
    partName: "Magnet wire",
    specification: inputs.wireOverrideEnabled
      ? `${fmt(derived.wireDiameter, 3)} mm dia (custom)`
      : `${inputs.wireGauge} (${fmt(derived.wireDiameter, 3)} mm dia)`,
    quantity: `${fmt(wireLengthM, 1)} m`,
    unit: "",
    weight_g: wireWeight_g,
    notes: `${derived.turnsPerTooth} turns/tooth × ${derived.coilsPerPhase * 3} coils, fill ${fmt(derived.fillFactorRequired * 100, 0)}%`,
  });

  // Stator laminations
  const lamCount = Math.ceil(inputs.stackLength / steel.thickness_mm);
  const statorSteelWeight_g =
    (derived.massTeeth_kg + derived.massYoke_kg) * 1000;

  items.push({
    category: "stator",
    partName: "Stator laminations",
    specification: `${steel.name}, OD ${fmt(derived.statorOuterDiameter, 2)} mm, ID ${fmt(derived.statorCenterBoreOD, 2)} mm`,
    quantity: lamCount,
    unit: "pcs",
    weight_g: statorSteelWeight_g,
    notes: `${inputs.slotCount} slots, ${fmt(steel.thickness_mm, 3)} mm per lamination`,
  });

  // Rotor back-iron
  const rbiOD = derived.rotorBackIronOD / 1000;
  const rbiID = derived.magnetOuterDiameter / 1000;
  const rbiVolume =
    Math.PI *
    (rbiOD * rbiOD - rbiID * rbiID) *
    0.25 *
    (inputs.stackLength / 1000);
  const rbiWeight_g = rbiVolume * STEEL_DENSITY * 1000;

  items.push({
    category: "rotor",
    partName: "Rotor back-iron",
    specification: `OD ${fmt(derived.rotorBackIronOD, 2)} mm, ID ${fmt(derived.magnetOuterDiameter, 2)} mm, thickness ${fmt(derived.rotorBackIronThickness, 2)} mm`,
    quantity: 1,
    unit: "pc",
    weight_g: rbiWeight_g,
    notes: "Laminated or solid ring",
  });

  // Rotor bell
  const bellOD = inputs.motorOD / 1000;
  const bellID = (inputs.motorOD - 2 * inputs.bellThickness) / 1000;
  const bellVolume =
    Math.PI *
    (bellOD * bellOD - bellID * bellID) *
    0.25 *
    (inputs.stackLength / 1000);
  const bellWeight_g = bellVolume * ALUMINUM_DENSITY * 1000;

  items.push({
    category: "rotor",
    partName: "Rotor bell / housing",
    specification: `Aluminum, OD ${fmt(inputs.motorOD, 1)} mm, wall ${fmt(inputs.bellThickness, 1)} mm, length ${fmt(inputs.stackLength, 1)} mm`,
    quantity: 1,
    unit: "pc",
    weight_g: bellWeight_g,
    notes: "CNC machined or stamped",
  });

  // Slot insulation
  if (inputs.topology === "slotted") {
    items.push({
      category: "stator",
      partName: "Slot insulation",
      specification: "Nomex or Kapton liner",
      quantity: inputs.slotCount,
      unit: "pcs",
      weight_g: null,
      notes: `Slot depth ${fmt(derived.slotDepth, 1)} mm × stack ${fmt(inputs.stackLength, 1)} mm`,
    });
  }

  // Bearings
  items.push({
    category: "mechanical",
    partName: "Bearings",
    specification: `Bore ~${fmt(derived.statorCenterBoreOD, 1)} mm — size to shaft`,
    quantity: 2,
    unit: "pcs",
    weight_g: null,
    notes: "Deep groove ball bearings recommended",
  });

  // Shaft
  items.push({
    category: "mechanical",
    partName: "Shaft",
    specification: `Diameter to match bearing bore ~${fmt(derived.statorCenterBoreOD, 1)} mm`,
    quantity: 1,
    unit: "pc",
    weight_g: null,
    notes: "Steel or titanium",
  });

  // Hall sensors
  items.push({
    category: "other",
    partName: "Hall sensors",
    specification: "120° electrical spacing, mount at stator face",
    quantity: 3,
    unit: "pcs",
    weight_g: null,
    notes: `${inputs.poleCount} poles → ${inputs.poleCount / 2} pole pairs`,
  });

  // Adhesive
  items.push({
    category: "other",
    partName: "Magnet adhesive",
    specification: `Epoxy or cyanoacrylate for ${inputs.poleCount} magnets`,
    quantity: "as needed",
    unit: "",
    weight_g: null,
    notes: "High-temp rated if operating > 80°C",
  });

  return items;
}
