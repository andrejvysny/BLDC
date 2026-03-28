import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { MotorCrossSection } from "@/components/visualizations/MotorCrossSection";

interface GuideCrossSectionProps {
  inputs: MotorInputs;
  derived: MotorDerived;
}

export function GuideCrossSection({ inputs, derived }: GuideCrossSectionProps) {
  return (
    <div className="rounded border border-slate-700 bg-slate-800 overflow-hidden h-full">
      <MotorCrossSection inputs={inputs} derived={derived} rotorAngle={0} />
    </div>
  );
}
