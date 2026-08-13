import type { MotorInputs } from "@/types/motor-inputs";
import type { InputConstraints } from "@/types/constraints";
import type { InputAction } from "@/types/input-action";
import type {
  MagnetGradeKey,
  MagnetArrangement,
  RotorBackIronMode,
} from "@/types/data-types";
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

const ARRANGEMENT_OPTIONS = [
  { value: "conventional", label: "Conventional" },
  { value: "halbach", label: "Halbach Array" },
];

const SEGMENTS_OPTIONS = [
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4 (recommended)" },
  { value: "8", label: "8" },
];

const BACK_IRON_OPTIONS = [
  { value: "auto", label: "Auto (full)" },
  { value: "reduced", label: "Reduced (50%)" },
  { value: "none", label: "None (coreless)" },
];

export function MagnetSection({
  inputs,
  constraints,
  dispatch,
}: InputSectionProps) {
  const isHalbach = inputs.magnetArrangement === "halbach";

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
        hint="thicker = more flux, diminishing"
        value={inputs.magnetThickness}
        min={constraints.magnetThickness.min}
        max={constraints.magnetThickness.max}
        step={constraints.magnetThickness.step}
        onChange={(value) =>
          dispatch({ type: "SET_FIELD", field: "magnetThickness", value })
        }
      />
      {!isHalbach && (
        <SliderInput
          label="Magnet Embrace"
        hint="pole arc coverage"
          unit=""
          value={inputs.magnetEmbrace}
          min={constraints.magnetEmbrace.min}
          max={constraints.magnetEmbrace.max}
          step={constraints.magnetEmbrace.step}
          onChange={(value) =>
            dispatch({ type: "SET_FIELD", field: "magnetEmbrace", value })
          }
        />
      )}
      <SelectInput
        label="Arrangement"
        value={inputs.magnetArrangement}
        options={ARRANGEMENT_OPTIONS}
        onChange={(value) =>
          dispatch({
            type: "SET_FIELD",
            field: "magnetArrangement",
            value: value as MagnetArrangement,
          })
        }
      />
      {isHalbach && (
        <>
          <SelectInput
            label="Segments / Pole"
            value={String(inputs.halbachSegmentsPerPole)}
            options={SEGMENTS_OPTIONS}
            onChange={(value) =>
              dispatch({
                type: "SET_FIELD",
                field: "halbachSegmentsPerPole",
                value: Number(value),
              })
            }
          />
          <SelectInput
            label="Rotor Back-Iron"
            value={inputs.rotorBackIronMode}
            options={BACK_IRON_OPTIONS}
            onChange={(value) =>
              dispatch({
                type: "SET_FIELD",
                field: "rotorBackIronMode",
                value: value as RotorBackIronMode,
              })
            }
          />
        </>
      )}
    </SectionCard>
  );
}
