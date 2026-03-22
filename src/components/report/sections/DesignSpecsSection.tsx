import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { PrintSection, PrintSubsection } from "../PrintSection";
import { PrintResultRow } from "../PrintResultRow";
import { MotorCrossSection } from "@/components/visualizations/MotorCrossSection";
import { PrintWindingDiagram } from "./PrintWindingDiagram";
import { fmt } from "@/utils/format";

interface Props {
  inputs: MotorInputs;
  derived: MotorDerived;
}

export function DesignSpecsSection({ inputs, derived }: Props) {
  return (
    <PrintSection title="Design Specifications & Geometry">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0 24px",
        }}
      >
        <div>
          <PrintSubsection title="Stator Geometry">
            <PrintResultRow
              label="Stator OD"
              value={fmt(derived.statorOuterDiameter, 2)}
              unit="mm"
            />
            <PrintResultRow
              label="Center bore OD"
              value={fmt(derived.statorCenterBoreOD, 2)}
              unit="mm"
            />
            <PrintResultRow
              label="Gap mean diameter"
              value={fmt(derived.gapMeanDiameter, 2)}
              unit="mm"
            />
            <PrintResultRow
              label="Effective air gap"
              value={fmt(derived.effectiveAirGap, 3)}
              unit="mm"
            />
            {inputs.topology === "slotted" && (
              <>
                <PrintResultRow
                  label="Tooth width"
                  value={fmt(derived.toothWidth, 2)}
                  unit="mm"
                />
                <PrintResultRow
                  label="Slot width"
                  value={fmt(derived.slotWidth, 2)}
                  unit="mm"
                />
                <PrintResultRow
                  label="Slot depth"
                  value={fmt(derived.slotDepth, 2)}
                  unit="mm"
                />
                <PrintResultRow
                  label="Slot area"
                  value={fmt(derived.slotArea, 2)}
                  unit="mm²"
                />
                <PrintResultRow
                  label="Slot pitch"
                  value={fmt(derived.slotPitch, 2)}
                  unit="mm"
                />
              </>
            )}
            <PrintResultRow
              label="Stator yoke"
              value={fmt(derived.statorYokeThickness, 2)}
              unit="mm"
            />
            <PrintResultRow
              label="Carter coefficient"
              value={fmt(derived.carterCoefficient, 3)}
            />
            <PrintResultRow
              label="Stacking factor"
              value={fmt(derived.stackingFactor, 2)}
            />
          </PrintSubsection>
        </div>
        <div>
          <PrintSubsection title="Rotor Geometry">
            <PrintResultRow
              label="Motor OD"
              value={fmt(inputs.motorOD, 1)}
              unit="mm"
            />
            <PrintResultRow
              label="Bell thickness"
              value={fmt(inputs.bellThickness, 1)}
              unit="mm"
            />
            <PrintResultRow
              label="Rotor back-iron OD"
              value={fmt(derived.rotorBackIronOD, 2)}
              unit="mm"
            />
            <PrintResultRow
              label="Rotor back-iron thickness"
              value={fmt(derived.rotorBackIronThickness, 2)}
              unit="mm"
            />
            <PrintResultRow
              label="Magnet OD"
              value={fmt(derived.magnetOuterDiameter, 2)}
              unit="mm"
            />
            <PrintResultRow
              label="Magnet ID"
              value={fmt(derived.magnetInnerDiameter, 2)}
              unit="mm"
            />
          </PrintSubsection>

          <PrintSubsection title="Winding Geometry">
            <PrintResultRow
              label="Turns per tooth"
              value={String(derived.turnsPerTooth)}
            />
            <PrintResultRow
              label="Turns per phase"
              value={String(derived.turnsPerPhase)}
            />
            <PrintResultRow
              label="Coils per phase"
              value={String(derived.coilsPerPhase)}
            />
            <PrintResultRow
              label="Wire diameter"
              value={fmt(derived.wireDiameter, 3)}
              unit="mm"
            />
            <PrintResultRow
              label="Mean turn length"
              value={fmt(derived.meanTurnLength, 1)}
              unit="mm"
            />
            <PrintResultRow
              label="Total wire length"
              value={fmt(derived.totalWireLength / 1000, 2)}
              unit="m"
            />
            <PrintResultRow
              label="Fill factor required"
              value={fmt(derived.fillFactorRequired * 100, 1)}
              unit="%"
            />
            <PrintResultRow
              label="Slot fill"
              value={derived.slotFillOK ? "OK" : "EXCEEDS"}
            />
          </PrintSubsection>
        </div>
      </div>

      {/* Motor cross-section */}
      <div className="svg-container" style={{ marginTop: 20 }}>
        <h3 className="subsection-title">Motor Cross-Section</h3>
        <div style={{ width: 400, height: 400, margin: "0 auto" }}>
          <MotorCrossSection inputs={inputs} derived={derived} />
        </div>
      </div>

      {/* Winding connection diagram */}
      <div className="svg-container" style={{ marginTop: 20 }}>
        <h3 className="subsection-title">Winding Connection Diagram</h3>
        <PrintWindingDiagram derived={derived} />
      </div>
    </PrintSection>
  );
}
