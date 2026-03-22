import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { fmt, fmtSI } from "@/utils/format";
import { getTerminationLongLabel } from "@/utils/termination";
import { ResultRow } from "./ResultRow";
import { ResultsSection } from "./ResultsSection";

interface KeyMotorConstantsProps {
  inputs: MotorInputs;
  derived: MotorDerived;
  variant?: "card" | "plain" | "inline";
}

function kvColor(actual: number, target: number): "green" | "yellow" | "red" {
  const pct = Math.abs(actual - target) / target;
  if (pct <= 0.05) return "green";
  if (pct <= 0.1) return "yellow";
  return "red";
}

export function KeyMotorConstants({
  inputs,
  derived,
  variant = "card",
}: KeyMotorConstantsProps) {
  const activeTermination = derived.terminationAnalysis.active;
  const activeNoLoadMeta = derived.metricMeta.noLoadRPM
    ? {
        ...derived.metricMeta.noLoadRPM,
        basis: `Zero-current voltage limit using the ${activeTermination.displayLabel} branch-voltage ceiling`,
      }
    : undefined;

  return (
    <ResultsSection title="Key Constants" variant={variant}>
      <ResultRow
        label="Termination"
        value={getTerminationLongLabel(activeTermination.termination)}
      />
      <ResultRow
        label="Kv (active, L-L RMS)"
        value={fmt(activeTermination.kvLlRpmPerV, 0)}
        unit="RPM/V"
        color={kvColor(activeTermination.kvLlRpmPerV, inputs.targetKv)}
        meta={derived.metricMeta.kvLlRpmPerV}
      />
      <ResultRow
        label="Kv (target, Y basis)"
        value={fmt(inputs.targetKv, 0)}
        unit="RPM/V"
      />
      <ResultRow
        label="lambda_m"
        value={fmtSI(derived.lambdaM_WbTurn, "Wb-turn", 3)}
        meta={derived.metricMeta.lambdaM_WbTurn}
      />
      <ResultRow
        label="Ke (branch phase peak)"
        value={fmtSI(derived.kePhasePeak_VsPerRadMech, "V·s/rad", 3)}
        meta={derived.metricMeta.kePhasePeak_VsPerRadMech}
      />
      <ResultRow
        label="Ke (active L-L RMS)"
        value={fmtSI(activeTermination.keLlRms_VsPerRadMech, "V·s/rad", 3)}
        meta={derived.metricMeta.keLlRms_VsPerRadMech}
      />
      <ResultRow
        label="Kt (branch / phase RMS)"
        value={fmtSI(derived.torqueConstantPhaseRms_NmPerA, "Nm/A", 3)}
      />
      <ResultRow
        label="Kt (active line RMS)"
        value={fmtSI(activeTermination.ktLineRms_NmPerA, "Nm/A", 3)}
      />
      <ResultRow label="Km" value={fmtSI(derived.Km, "Nm/√W", 3)} />
      <ResultRow
        label="R (branch phase)"
        value={fmtSI(derived.phaseResistance_Ohm, "Ω", 3)}
        meta={derived.metricMeta.phaseResistance_Ohm}
      />
      <ResultRow
        label="R (terminal L-L)"
        value={fmtSI(activeTermination.terminalResistanceLl_Ohm, "Ω", 3)}
      />
      <ResultRow
        label="L (branch phase)"
        value={fmtSI(derived.phaseInductance_H, "H", 3)}
        meta={derived.metricMeta.phaseInductance_H}
      />
      <ResultRow
        label="η (active op point)"
        value={fmt(activeTermination.efficiency_pct, 1)}
        unit="%"
        meta={derived.metricMeta.efficiency_pct}
      />
      <ResultRow
        label="No-load RPM (active)"
        value={fmt(activeTermination.noLoadRPM, 0)}
        unit="RPM"
        meta={activeNoLoadMeta}
      />
    </ResultsSection>
  );
}
