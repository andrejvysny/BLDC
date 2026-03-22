import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import type { BOMItem } from "@/types/report-types";
import { PrintSection } from "../PrintSection";
import { computeBOM } from "@/utils/bom";
import { fmt } from "@/utils/format";

interface Props {
  inputs: MotorInputs;
  derived: MotorDerived;
}

const CATEGORY_LABELS: Record<BOMItem["category"], string> = {
  magnetics: "Magnetics",
  winding: "Winding",
  stator: "Stator",
  rotor: "Rotor",
  mechanical: "Mechanical",
  other: "Other",
};

export function BOMSection({ inputs, derived }: Props) {
  const items = computeBOM(inputs, derived);

  // Group by category
  const grouped = new Map<BOMItem["category"], BOMItem[]>();
  for (const item of items) {
    const existing = grouped.get(item.category) ?? [];
    existing.push(item);
    grouped.set(item.category, existing);
  }

  // Total weight
  const totalWeight = items.reduce((sum, i) => sum + (i.weight_g ?? 0), 0);

  return (
    <PrintSection title="Bill of Materials">
      <table className="report-table">
        <thead>
          <tr>
            <th>Part</th>
            <th>Specification</th>
            <th style={{ textAlign: "right" }}>Qty</th>
            <th style={{ textAlign: "right" }}>Weight</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {Array.from(grouped.entries()).map(([category, catItems]) => (
            <>
              <tr key={`cat-${category}`}>
                <td colSpan={5} className="bom-category">
                  {CATEGORY_LABELS[category]}
                </td>
              </tr>
              {catItems.map((item, idx) => (
                <tr key={`${category}-${idx}`}>
                  <td style={{ fontWeight: 500 }}>{item.partName}</td>
                  <td style={{ fontSize: 10 }}>{item.specification}</td>
                  <td className="mono" style={{ textAlign: "right" }}>
                    {typeof item.quantity === "number"
                      ? `${item.quantity} ${item.unit}`
                      : item.quantity}
                  </td>
                  <td className="mono" style={{ textAlign: "right" }}>
                    {item.weight_g != null ? `${fmt(item.weight_g, 1)} g` : "—"}
                  </td>
                  <td style={{ fontSize: 10, color: "#6b7280" }}>
                    {item.notes}
                  </td>
                </tr>
              ))}
            </>
          ))}
          <tr>
            <td
              colSpan={3}
              style={{
                fontWeight: 600,
                textAlign: "right",
                borderTop: "2px solid #d1d5db",
              }}
            >
              Estimated total weight (calculated items):
            </td>
            <td
              className="mono"
              style={{
                fontWeight: 600,
                textAlign: "right",
                borderTop: "2px solid #d1d5db",
              }}
            >
              {fmt(totalWeight, 1)} g
            </td>
            <td style={{ borderTop: "2px solid #d1d5db" }} />
          </tr>
        </tbody>
      </table>
    </PrintSection>
  );
}
