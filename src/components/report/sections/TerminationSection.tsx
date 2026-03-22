import type {
  MotorDerived,
  TerminationModeAnalysis,
} from "@/types/motor-derived";
import { PrintSection, PrintSubsection } from "../PrintSection";
import { PrintResultRow } from "../PrintResultRow";
import { PrintTerminationSchematic } from "./PrintTerminationSchematic";
import { fmt, fmtSI } from "@/utils/format";

interface Props {
  derived: MotorDerived;
  mode: "active-only" | "side-by-side";
}

function TerminationColumn({ t }: { t: TerminationModeAnalysis }) {
  return (
    <div>
      <PrintSubsection title={`${t.displayLabel} Termination`}>
        <PrintResultRow
          label="Kv (L-L)"
          value={fmt(t.kvLlRpmPerV, 1)}
          unit="RPM/V"
        />
        <PrintResultRow
          label="Ke branch RMS"
          value={fmtSI(t.keBranchRms_VsPerRadMech, "V·s/rad")}
        />
        <PrintResultRow
          label="Kt line RMS"
          value={fmtSI(t.ktLineRms_NmPerA, "N·m/A")}
        />
        <PrintResultRow
          label="Branch resistance"
          value={fmtSI(t.branchResistance_Ohm, "Ω")}
        />
        <PrintResultRow
          label="Terminal R (L-L)"
          value={fmtSI(t.terminalResistanceLl_Ohm, "Ω")}
        />
        <PrintResultRow
          label="Branch inductance"
          value={fmtSI(t.branchInductance_H, "H")}
        />
      </PrintSubsection>

      <PrintSubsection title="Operating Point">
        <PrintResultRow
          label="No-load RPM"
          value={fmt(t.noLoadRPM, 0)}
          unit="RPM"
        />
        <PrintResultRow
          label="Operating RPM"
          value={fmt(t.operatingPointRPM, 0)}
          unit="RPM"
        />
        <PrintResultRow
          label="Operating torque"
          value={fmtSI(t.operatingPointTorque_Nm, "N·m")}
        />
        <PrintResultRow
          label="Output power"
          value={fmtSI(t.operatingPointPowerOut_W, "W")}
        />
        <PrintResultRow
          label="Branch current"
          value={fmt(t.phaseCurrentRms_A, 3)}
          unit="A"
        />
        <PrintResultRow
          label="Line current"
          value={fmt(t.lineCurrentRms_A, 3)}
          unit="A"
        />
        <PrintResultRow
          label="Max line current"
          value={fmt(t.maxLineCurrentRms_A, 3)}
          unit="A"
        />
        <PrintResultRow
          label="Efficiency"
          value={fmt(t.efficiency_pct, 1)}
          unit="%"
        />
        <PrintResultRow
          label="Total loss"
          value={fmt(t.totalLoss_W, 3)}
          unit="W"
        />
      </PrintSubsection>
    </div>
  );
}

function SchematicBlock({ derived }: { derived: MotorDerived }) {
  return (
    <div className="svg-container" style={{ marginTop: 16 }}>
      <h3 className="subsection-title">Termination Schematic</h3>
      <PrintTerminationSchematic derived={derived} />
    </div>
  );
}

export function TerminationSection({ derived, mode }: Props) {
  const { wye, delta, active } = derived.terminationAnalysis;

  if (mode === "active-only") {
    return (
      <PrintSection title={`Termination Analysis (${active.displayLabel})`}>
        <TerminationColumn t={active} />
        <SchematicBlock derived={derived} />
      </PrintSection>
    );
  }

  return (
    <PrintSection title="Termination Comparison (Y vs Δ)">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0 24px",
        }}
      >
        <TerminationColumn t={wye} />
        <TerminationColumn t={delta} />
      </div>
      <SchematicBlock derived={derived} />
    </PrintSection>
  );
}
