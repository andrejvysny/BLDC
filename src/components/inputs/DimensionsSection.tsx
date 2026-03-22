import type { MotorInputs } from "@/types/motor-inputs";
import type { InputConstraints } from "@/types/constraints";
import type { InputAction } from "@/types/input-action";
import { SliderInput } from "./controls/SliderInput";
import { SectionCard } from "./controls/SectionCard";

interface InputSectionProps {
  inputs: MotorInputs;
  constraints: InputConstraints;
  dispatch: React.Dispatch<InputAction>;
}

export function DimensionsSection({
  inputs,
  constraints,
  dispatch,
}: InputSectionProps) {
  return (
    <SectionCard title="DIMENSIONS">
      <SliderInput
        label="Motor OD"
        unit="mm"
        value={inputs.motorOD}
        min={constraints.motorOD.min}
        max={constraints.motorOD.max}
        step={constraints.motorOD.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "motorOD", value })
        }
      />
      <SliderInput
        label="Stack Length"
        unit="mm"
        value={inputs.stackLength}
        min={constraints.stackLength.min}
        max={constraints.stackLength.max}
        step={constraints.stackLength.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "stackLength", value })
        }
      />
      <SliderInput
        label="Air Gap"
        unit="mm"
        value={inputs.airGap}
        min={constraints.airGap.min}
        max={constraints.airGap.max}
        step={constraints.airGap.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "airGap", value })
        }
      />
      <SliderInput
        label="Bell Thickness"
        unit="mm"
        value={inputs.bellThickness}
        min={constraints.bellThickness.min}
        max={constraints.bellThickness.max}
        step={constraints.bellThickness.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "bellThickness", value })
        }
      />
    </SectionCard>
  );
}
