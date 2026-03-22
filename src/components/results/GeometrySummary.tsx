import type { MotorDerived } from "@/types/motor-derived";
import { fmt } from "@/utils/format";
import { ResultRow } from "./ResultRow";
import { ResultsSection } from "./ResultsSection";

interface GeometrySummaryProps {
  derived: MotorDerived;
  variant?: "card" | "plain" | "inline";
}

export function GeometrySummary({
  derived,
  variant = "card",
}: GeometrySummaryProps) {
  const fillOK = derived.slotFillOK;
  const fillMeta = derived.metricMeta.fillFactorRequired;

  return (
    <ResultsSection title="Geometry" variant={variant}>
      <ResultRow
        label="Stator OD"
        value={fmt(derived.statorOuterDiameter)}
        unit="mm"
      />
      <ResultRow
        label="Center Bore OD"
        value={fmt(derived.statorCenterBoreOD)}
        unit="mm"
      />
      <ResultRow
        label="Gap Mean Diameter"
        value={fmt(derived.gapMeanDiameter)}
        unit="mm"
      />
      <ResultRow
        label="Effective Air Gap"
        value={fmt(derived.effectiveAirGap, 3)}
        unit="mm"
      />
      <ResultRow
        label="Tooth Width"
        value={fmt(derived.toothWidth, 3)}
        unit="mm"
      />
      <ResultRow
        label="Slot Depth"
        value={fmt(derived.slotDepth, 3)}
        unit="mm"
      />
      <ResultRow
        label="Stator Yoke"
        value={fmt(derived.statorYokeThickness, 3)}
        unit="mm"
      />
      <ResultRow
        label="Rotor Yoke"
        value={fmt(derived.rotorBackIronThickness, 3)}
        unit="mm"
      />
      <ResultRow
        label="Carter Coeff"
        value={fmt(derived.carterCoefficient, 3)}
      />
      <ResultRow label="Turns / Tooth" value={fmt(derived.turnsPerTooth, 0)} />
      <ResultRow label="Turns / Phase" value={fmt(derived.turnsPerPhase, 0)} />
      <ResultRow
        label="Wire Diameter"
        value={fmt(derived.wireDiameter, 3)}
        unit="mm"
      />
      <div className="flex justify-between items-baseline gap-2 py-0.5">
        <span className="text-[12px] text-slate-400 shrink-0">Fill Factor</span>
        <span className="flex items-center gap-1.5">
          <span className="text-sm font-mono leading-5 text-slate-100">
            {fmt(derived.fillFactorRequired * 100, 1)}
            <span className="ml-1 text-[11px] text-slate-500">%</span>
          </span>
          {fillMeta && (
            <span
              className="rounded px-1 py-0.5 text-[9px] uppercase tracking-wide bg-amber-900/40 text-amber-300"
              title={[fillMeta.basis, fillMeta.note]
                .filter(Boolean)
                .join(" — ")}
            >
              heuristic
            </span>
          )}
          <span
            className={`text-xs px-1.5 py-0.5 rounded font-medium ${
              fillOK
                ? "bg-green-900/50 text-green-300"
                : "bg-red-900/50 text-red-300"
            }`}
          >
            {fillOK ? "OK" : "FAIL"}
          </span>
        </span>
      </div>
    </ResultsSection>
  );
}
