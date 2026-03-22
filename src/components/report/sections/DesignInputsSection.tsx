import type { MotorInputs } from "@/types/motor-inputs";
import { PrintSection } from "../PrintSection";
import { fmt } from "@/utils/format";

interface Props {
  inputs: MotorInputs;
}

interface InputRow {
  label: string;
  value: string;
  unit: string;
}

function InputTable({ title, rows }: { title: string; rows: InputRow[] }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <h3 className="subsection-title">{title}</h3>
      <table className="report-table">
        <thead>
          <tr>
            <th>Parameter</th>
            <th>Value</th>
            <th>Unit</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td className="label">{r.label}</td>
              <td className="mono">{r.value}</td>
              <td className="label">{r.unit}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DesignInputsSection({ inputs }: Props) {
  const dimensions: InputRow[] = [
    {
      label: "Motor outer diameter",
      value: fmt(inputs.motorOD, 1),
      unit: "mm",
    },
    { label: "Stack length", value: fmt(inputs.stackLength, 1), unit: "mm" },
    { label: "Air gap", value: fmt(inputs.airGap, 2), unit: "mm" },
    {
      label: "Bell thickness",
      value: fmt(inputs.bellThickness, 1),
      unit: "mm",
    },
    { label: "Topology", value: inputs.topology, unit: "" },
  ];

  const magnets: InputRow[] = [
    { label: "Magnet grade", value: inputs.magnetGrade, unit: "" },
    {
      label: "Magnet thickness",
      value: fmt(inputs.magnetThickness, 1),
      unit: "mm",
    },
    { label: "Magnet embrace", value: fmt(inputs.magnetEmbrace, 2), unit: "" },
  ];

  const winding: InputRow[] = [
    { label: "Target Kv", value: fmt(inputs.targetKv, 0), unit: "RPM/V" },
    {
      label: "Winding termination",
      value: inputs.windingTermination === "wye" ? "Wye (Y)" : "Delta (Δ)",
      unit: "",
    },
    { label: "Slot count", value: String(inputs.slotCount), unit: "" },
    { label: "Pole count", value: String(inputs.poleCount), unit: "" },
    {
      label: "Wire gauge",
      value: inputs.wireOverrideEnabled
        ? `${fmt(inputs.wireDiameterOverride, 3)} mm (custom)`
        : inputs.wireGauge,
      unit: "",
    },
    { label: "Fill factor", value: fmt(inputs.fillFactor * 100, 0), unit: "%" },
    { label: "Winding layers", value: String(inputs.windingLayers), unit: "" },
  ];

  const stator: InputRow[] = [
    {
      label: "Steel grade",
      value: inputs.steelGrade.replace("_", " "),
      unit: "",
    },
    ...(inputs.topology === "slotted"
      ? [
          {
            label: "Slot opening width",
            value: fmt(inputs.slotOpeningWidth, 1),
            unit: "mm",
          },
        ]
      : [
          {
            label: "Winding thickness",
            value: fmt(inputs.windingThickness, 1),
            unit: "mm",
          },
        ]),
  ];

  const operating: InputRow[] = [
    { label: "Supply voltage", value: fmt(inputs.supplyVoltage, 1), unit: "V" },
    {
      label: "Current density",
      value: fmt(inputs.currentDensity, 0),
      unit: "A/mm²",
    },
    {
      label: "Ambient temperature",
      value: fmt(inputs.ambientTemp, 0),
      unit: "°C",
    },
    {
      label: "Operating temperature",
      value: fmt(inputs.operatingTemp, 0),
      unit: "°C",
    },
  ];

  const overrides: InputRow[] = [];
  if (inputs.statorCenterBoreOD != null)
    overrides.push({
      label: "Stator bore OD",
      value: fmt(inputs.statorCenterBoreOD, 2),
      unit: "mm",
    });
  if (inputs.slotDepthOverride != null)
    overrides.push({
      label: "Slot depth",
      value: fmt(inputs.slotDepthOverride, 2),
      unit: "mm",
    });
  if (inputs.toothWidthOverride != null)
    overrides.push({
      label: "Tooth width",
      value: fmt(inputs.toothWidthOverride, 2),
      unit: "mm",
    });
  if (inputs.statorYokeOverride != null)
    overrides.push({
      label: "Stator yoke",
      value: fmt(inputs.statorYokeOverride, 2),
      unit: "mm",
    });
  if (inputs.rotorYokeOverride != null)
    overrides.push({
      label: "Rotor yoke",
      value: fmt(inputs.rotorYokeOverride, 2),
      unit: "mm",
    });

  return (
    <PrintSection title="Design Input Parameters">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0 24px",
        }}
      >
        <div>
          <InputTable title="Dimensions" rows={dimensions} />
          <InputTable title="Magnets" rows={magnets} />
          <InputTable title="Stator" rows={stator} />
        </div>
        <div>
          <InputTable title="Winding" rows={winding} />
          <InputTable title="Operating Conditions" rows={operating} />
          {overrides.length > 0 && (
            <InputTable title="Geometry Overrides" rows={overrides} />
          )}
        </div>
      </div>
    </PrintSection>
  );
}
