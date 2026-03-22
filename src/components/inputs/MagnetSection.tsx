import type { MotorInputs } from "@/types/motor-inputs";
import type { InputConstraints } from "@/types/constraints";
import type { InputAction } from "@/types/input-action";
import type { MagnetGradeKey } from "@/types/data-types";
import { MAGNET_GRADES } from "@/data/magnet-grades";
import { SliderInput } from "./controls/SliderInput";
import { SelectInput } from "./controls/SelectInput";
import { SectionCard } from "./controls/SectionCard";

interface InputSectionProps {
  inputs: MotorInputs;
  constraints: InputConstraints;
  dispatch: React.Dispatch<InputAction>;
}

const MAGNET_GRADE_OPTIONS = (
  Object.keys(MAGNET_GRADES) as MagnetGradeKey[]
).map((key) => ({
  value: key,
  label: key,
}));

export function MagnetSection({
  inputs,
  constraints,
  dispatch,
}: InputSectionProps) {
  return (
    <SectionCard title="MAGNETS">
      <SelectInput
        label="Magnet Grade"
        value={inputs.magnetGrade}
        options={MAGNET_GRADE_OPTIONS}
        onChange={(value) =>
          dispatch({
            type: "SET_FIELD",
            field: "magnetGrade",
            value: value as MagnetGradeKey,
          })
        }
      />
      <SliderInput
        label="Magnet Thickness"
        unit="mm"
        value={inputs.magnetThickness}
        min={constraints.magnetThickness.min}
        max={constraints.magnetThickness.max}
        step={constraints.magnetThickness.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "magnetThickness", value })
        }
      />
      <SliderInput
        label="Magnet Embrace"
        unit=""
        value={inputs.magnetEmbrace}
        min={constraints.magnetEmbrace.min}
        max={constraints.magnetEmbrace.max}
        step={constraints.magnetEmbrace.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "magnetEmbrace", value })
        }
      />
    </SectionCard>
  );
}
