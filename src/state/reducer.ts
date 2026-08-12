import type { MotorInputs } from "@/types";
import { normalizeMotorInputs } from "./normalize-inputs";
import { clampInputsToConstraints } from "./clamp-inputs";

// Extended action type — includes LOAD_PRESET in addition to the base SET_FIELD
export type InputAction =
  | {
      type: "SET_FIELD";
      field: keyof MotorInputs;
      value: MotorInputs[keyof MotorInputs];
    }
  | { type: "LOAD_PRESET"; preset: Partial<MotorInputs> };

export function inputReducer(
  state: MotorInputs,
  action: InputAction,
): MotorInputs {
  switch (action.type) {
    case "SET_FIELD":
      return clampInputsToConstraints({
        ...state,
        [action.field]: action.value,
      });
    case "LOAD_PRESET":
      return clampInputsToConstraints(
        normalizeMotorInputs({ ...state, ...action.preset }),
      );
    default:
      return state;
  }
}
