import type { MotorDerived } from "@/types/motor-derived";
import { PrintSection } from "../PrintSection";

interface Props {
  derived: MotorDerived;
}

export function WarningsSection({ derived }: Props) {
  const { warnings } = derived;

  if (warnings.length === 0) {
    return (
      <PrintSection title="Warnings & Design Notes">
        <p style={{ color: "#16a34a", fontSize: 12 }}>
          No warnings — all design parameters within acceptable limits.
        </p>
      </PrintSection>
    );
  }

  const errors = warnings.filter((w) => w.level === "error");
  const warns = warnings.filter((w) => w.level === "warning");
  const infos = warnings.filter((w) => w.level === "info");

  return (
    <PrintSection title="Warnings & Design Notes">
      {errors.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          {errors.map((w, i) => (
            <div
              key={`e-${i}`}
              style={{
                display: "flex",
                gap: 8,
                alignItems: "baseline",
                marginBottom: 4,
              }}
            >
              <span className="warning-badge warning-error">ERROR</span>
              <span style={{ fontSize: 12, color: "#111827" }}>
                {w.message}
              </span>
            </div>
          ))}
        </div>
      )}
      {warns.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          {warns.map((w, i) => (
            <div
              key={`w-${i}`}
              style={{
                display: "flex",
                gap: 8,
                alignItems: "baseline",
                marginBottom: 4,
              }}
            >
              <span className="warning-badge warning-warning">WARN</span>
              <span style={{ fontSize: 12, color: "#111827" }}>
                {w.message}
              </span>
            </div>
          ))}
        </div>
      )}
      {infos.length > 0 && (
        <div>
          {infos.map((w, i) => (
            <div
              key={`i-${i}`}
              style={{
                display: "flex",
                gap: 8,
                alignItems: "baseline",
                marginBottom: 4,
              }}
            >
              <span className="warning-badge warning-info">INFO</span>
              <span style={{ fontSize: 12, color: "#111827" }}>
                {w.message}
              </span>
            </div>
          ))}
        </div>
      )}
    </PrintSection>
  );
}
