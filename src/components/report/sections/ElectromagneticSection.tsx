import type { MotorDerived } from "@/types/motor-derived";
import { PrintSection, PrintSubsection } from "../PrintSection";
import { PrintResultRow } from "../PrintResultRow";
import { fmt, fmtSI } from "@/utils/format";

interface Props {
  derived: MotorDerived;
}

function fmtSci(val: number, decimals = 2): string {
  if (val === 0) return "0";
  const exp = Math.floor(Math.log10(Math.abs(val)));
  const mantissa = val / Math.pow(10, exp);
  return `${mantissa.toFixed(decimals)} × 10^${exp}`;
}

export function ElectromagneticSection({ derived }: Props) {
  const activeT = derived.terminationAnalysis.active;

  return (
    <PrintSection title="Electromagnetic Analysis">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0 24px",
        }}
      >
        <div>
          <PrintSubsection title="Magnetic Flux Density">
            <PrintResultRow
              label="Air-gap flux density (Bg)"
              value={fmt(derived.Bg, 3)}
              unit="T"
            />
            <PrintResultRow
              label="Bg fundamental (Bg1)"
              value={fmt(derived.Bg1, 3)}
              unit="T"
            />
            <PrintResultRow
              label="Flux per pole"
              value={fmtSI(derived.fluxPerPole, "Wb")}
            />
            <PrintResultRow
              label="Tooth flux density"
              value={fmt(derived.B_tooth_T, 3)}
              unit="T"
            />
            <PrintResultRow
              label="Yoke flux density"
              value={fmt(derived.B_yoke_T, 3)}
              unit="T"
            />
          </PrintSubsection>

          <PrintSubsection title="Magnet Properties (at op. temp)">
            <PrintResultRow
              label="Br (temp-adjusted)"
              value={fmt(derived.Br_temp, 3)}
              unit="T"
            />
            <PrintResultRow
              label="Hci (temp-adjusted)"
              value={fmt(derived.Hci_temp, 1)}
              unit="kA/m"
            />
            <PrintResultRow
              label="B operating"
              value={fmt(derived.B_operating, 3)}
              unit="T"
            />
            <PrintResultRow
              label="H operating"
              value={fmt(derived.H_operating / 1000, 1)}
              unit="kA/m"
            />
            <PrintResultRow
              label="Demagnetization margin"
              value={fmt(derived.demagMargin_pct, 1)}
              unit="%"
            />
          </PrintSubsection>

          <PrintSubsection title="Winding Factor">
            <PrintResultRow
              label="Winding factor (kw)"
              value={fmt(derived.windingFactor, 4)}
            />
            <PrintResultRow
              label="Pole pairs"
              value={String(derived.polePairs)}
            />
            <PrintResultRow
              label="LCM (cogging)"
              value={String(derived.LCM_cogging)}
            />
          </PrintSubsection>
        </div>

        <div>
          <PrintSubsection title="Motor Constants">
            <PrintResultRow
              label="Flux linkage (λm)"
              value={fmtSI(derived.lambdaM_WbTurn, "Wb·t")}
            />
            <PrintResultRow
              label="Ke phase peak"
              value={fmtSI(derived.kePhasePeak_VsPerRadMech, "V·s/rad")}
            />
            <PrintResultRow
              label="Ke L-L RMS"
              value={fmtSI(derived.keLlRms_VsPerRadMech, "V·s/rad")}
            />
            <PrintResultRow
              label="Kv (L-L)"
              value={fmt(derived.kvLlRpmPerV, 1)}
              unit="RPM/V"
            />
            <PrintResultRow
              label="Kt (Iq peak)"
              value={fmtSI(derived.torqueConstantIqPeak_NmPerA, "N·m/A")}
            />
            <PrintResultRow
              label="Kt (phase RMS)"
              value={fmtSI(derived.torqueConstantPhaseRms_NmPerA, "N·m/A")}
            />
            <PrintResultRow
              label="Kt (line RMS)"
              value={fmtSI(activeT.ktLineRms_NmPerA, "N·m/A")}
            />
            <PrintResultRow label="Km" value={fmtSI(derived.Km, "N·m/√W")} />
          </PrintSubsection>

          <PrintSubsection title="Phase Impedance">
            <PrintResultRow
              label="Phase resistance"
              value={fmtSI(derived.phaseResistance_Ohm, "Ω")}
            />
            <PrintResultRow
              label="Phase inductance"
              value={fmtSI(derived.phaseInductance_H, "H")}
            />
            <PrintResultRow
              label="  — gap component"
              value={fmtSI(derived.inductanceGap_H, "H")}
            />
            <PrintResultRow
              label="  — slot leakage"
              value={fmtSI(derived.inductanceSlot_H, "H")}
            />
            <PrintResultRow
              label="  — end-turn"
              value={fmtSI(derived.inductanceEnd_H, "H")}
            />
          </PrintSubsection>

          <PrintSubsection title="Reluctance Network">
            <PrintResultRow
              label="R_magnet"
              value={fmtSci(derived.R_magnet)}
              unit="A·t/Wb"
            />
            <PrintResultRow
              label="R_airgap"
              value={fmtSci(derived.R_airgap)}
              unit="A·t/Wb"
            />
            <PrintResultRow
              label="R_tooth"
              value={fmtSci(derived.R_tooth)}
              unit="A·t/Wb"
            />
            <PrintResultRow
              label="R_yoke_stator"
              value={fmtSci(derived.R_yoke_stator)}
              unit="A·t/Wb"
            />
            <PrintResultRow
              label="R_yoke_rotor"
              value={fmtSci(derived.R_yoke_rotor)}
              unit="A·t/Wb"
            />
            <PrintResultRow
              label="R_total"
              value={fmtSci(derived.R_total)}
              unit="A·t/Wb"
            />
            <PrintResultRow
              label="MMF (F_magnet)"
              value={fmt(derived.F_magnet, 1)}
              unit="A·t"
            />
            <PrintResultRow
              label="Flux per pole (Φ)"
              value={fmtSI(derived.Phi_pole, "Wb")}
            />
          </PrintSubsection>
        </div>
      </div>
    </PrintSection>
  );
}
