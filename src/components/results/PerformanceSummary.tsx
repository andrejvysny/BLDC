import type { MotorDerived } from "@/types/motor-derived";
import { fmt, fmtSI } from "@/utils/format";
import { ResultRow } from "./ResultRow";
import { ResultsSection } from "./ResultsSection";

interface PerformanceSummaryProps {
  derived: MotorDerived;
  variant?: "card" | "plain" | "inline";
  title?: string;
}

export function PerformanceSummary({
  derived,
  variant = "card",
  title = "Performance",
}: PerformanceSummaryProps) {
  const activeTermination = derived.terminationAnalysis.active;

  return (
    <ResultsSection title={title} variant={variant}>
      <ResultRow
        label="Cont. Torque"
        value={fmtSI(activeTermination.maxTorque_Nm, "Nm", 3)}
      />
      <ResultRow
        label="Peak Power"
        value={fmtSI(activeTermination.peakPower_W, "W", 2)}
      />
      <ResultRow
        label="Max Branch Current"
        value={fmt(derived.maxPhaseCurrentRms_A, 2)}
        unit="A"
      />
      <ResultRow
        label="Max Line Current"
        value={fmt(activeTermination.maxLineCurrentRms_A, 2)}
        unit="A"
      />
      <ResultRow
        label="Copper Loss"
        value={fmt(activeTermination.copperLoss_W, 2)}
        unit="W"
        meta={derived.metricMeta.copperLoss_W}
      />
      <ResultRow
        label="Iron Loss"
        value={fmt(activeTermination.ironLoss_W, 2)}
        unit="W"
        meta={derived.metricMeta.ironLoss_W}
      />
      <ResultRow
        label="Mech Loss"
        value={fmt(activeTermination.mechLoss_W, 2)}
        unit="W"
        meta={derived.metricMeta.mechLoss_W}
      />
      <ResultRow
        label="Total Loss"
        value={fmt(activeTermination.totalLoss_W, 2)}
        unit="W"
        meta={derived.metricMeta.totalLoss_W}
      />
      <ResultRow
        label="τ electrical"
        value={fmtSI(derived.tauElectrical_s, "s", 3)}
        meta={derived.metricMeta.tauElectrical_s}
      />
      <ResultRow
        label="τ mechanical"
        value={fmtSI(derived.tauMechanical_s, "s", 3)}
        meta={derived.metricMeta.tauMechanical_s}
      />
      <ResultRow
        label="Temp Rise"
        value={fmt(derived.tempRise_C, 1)}
        unit="°C"
        meta={derived.metricMeta.tempRise_C}
      />
    </ResultsSection>
  );
}
