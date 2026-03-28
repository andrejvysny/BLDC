import type { MotorDerived } from "@/types/motor-derived";
import { fmt, fmtSI } from "@/utils/format";
import { ResultRow } from "./ResultRow";
import { ResultsSection } from "./ResultsSection";

interface MagneticsSummaryProps {
  derived: MotorDerived;
  variant?: "card" | "plain" | "inline";
  title?: string;
}

export function MagneticsSummary({
  derived,
  variant = "card",
  title = "Magnetics",
}: MagneticsSummaryProps) {
  const demagColor =
    derived.demagMargin_pct < 15
      ? "red"
      : derived.demagMargin_pct < 25
        ? "yellow"
        : "default";

  return (
    <ResultsSection title={title} variant={variant}>
      <ResultRow
        label="Br (at temp)"
        value={fmt(derived.Br_temp, 3)}
        unit="T"
      />
      <ResultRow
        label="Hci (at temp)"
        value={fmt(derived.Hci_temp, 0)}
        unit="kA/m"
      />
      <ResultRow label="Bg (peak)" value={fmt(derived.Bg, 3)} unit="T" />
      <ResultRow
        label="Bg1 (fundamental)"
        value={fmt(derived.Bg1, 3)}
        unit="T"
        meta={derived.metricMeta.Bg1}
      />
      <ResultRow
        label="Flux / Pole"
        value={fmtSI(derived.fluxPerPole, "Wb", 3)}
        meta={derived.metricMeta.fluxPerPole}
      />
      <ResultRow label="Winding Factor" value={fmt(derived.windingFactor, 3)} />
      {derived.K_halbach !== 1.0 && (
        <ResultRow
          label="Halbach Factor"
          value={fmt(derived.K_halbach, 3)}
          unit="x"
          meta={derived.metricMeta.K_halbach}
        />
      )}
      <ResultRow
        label="Skin Depth"
        value={fmt(derived.skinDepth_mm, 3)}
        unit="mm"
        meta={derived.metricMeta.skinDepth_mm}
      />
      <ResultRow
        label="Demag Margin"
        value={fmt(derived.demagMargin_pct, 1)}
        unit="%"
        color={demagColor}
        meta={derived.metricMeta.demagMargin_pct}
      />
      <ResultRow
        label="Cogging Torque"
        value={fmtSI(derived.coggingTorque_Nm, "Nm", 3)}
        meta={derived.metricMeta.coggingTorque_Nm}
      />
    </ResultsSection>
  );
}
