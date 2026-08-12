import type { MotorInputs } from "@/types/motor-inputs";
import type { InputConstraints } from "@/types/constraints";
import type { InputAction } from "@/types/input-action";
import type { SteelGradeKey } from "@/types/data-types";
import { STEEL_GRADES } from "@/data/steel-grades";
import { SliderInput } from "./controls/SliderInput";
import { SelectInput } from "./controls/SelectInput";
import { SectionCard } from "./controls/SectionCard";

interface InputSectionProps {
  inputs: MotorInputs;
  constraints: InputConstraints;
  dispatch: React.Dispatch<InputAction>;
}

const STEEL_GRADE_OPTIONS = (Object.keys(STEEL_GRADES) as SteelGradeKey[]).map(
  (key) => ({
    value: key,
    label: STEEL_GRADES[key].name,
  }),
);

export function StatorSection({
  inputs,
  constraints,
  dispatch,
}: InputSectionProps) {
  return (
    <SectionCard title="STATOR">
      <SelectInput
        label="Steel Grade"
        value={inputs.steelGrade}
        options={STEEL_GRADE_OPTIONS}
        onChange={(value) =>
          dispatch({
            type: "SET_FIELD",
            field: "steelGrade",
            value: value as SteelGradeKey,
          })
        }
      />
      {inputs.topology === "slotted" && (
        <>
          <SliderInput
            label="Slot Opening Width"
            unit="mm"
            value={inputs.slotOpeningWidth}
            min={constraints.slotOpeningWidth.min}
            max={constraints.slotOpeningWidth.max}
            step={constraints.slotOpeningWidth.step}
            onChange={(value) =>
              dispatch({ type: "SET_FIELD", field: "slotOpeningWidth", value })
            }
          />
          <SliderInput
            label="Slot Bottom Fillet"
            unit="mm"
            value={inputs.slotBottomFilletRadius}
            min={constraints.slotBottomFilletRadius.min}
            max={constraints.slotBottomFilletRadius.max}
            step={constraints.slotBottomFilletRadius.step}
            onChange={(value) =>
              dispatch({
                type: "SET_FIELD",
                field: "slotBottomFilletRadius",
                value,
              })
            }
          />
        </>
      )}
      {inputs.topology === "slotless" && (
        <SliderInput
          label="Winding Thickness"
          unit="mm"
          value={inputs.windingThickness}
          min={constraints.windingThickness.min}
          max={constraints.windingThickness.max}
          step={constraints.windingThickness.step}
          onChange={(value) =>
            dispatch({ type: "SET_FIELD", field: "windingThickness", value })
          }
        />
      )}
    </SectionCard>
  );
}
