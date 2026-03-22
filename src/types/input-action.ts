import type { MotorInputs } from "./motor-inputs";

export type InputAction =
  | {
      type: "SET_FIELD";
      field: keyof MotorInputs;
      value: MotorInputs[keyof MotorInputs];
    }
  | { type: "LOAD_PRESET"; preset: Partial<MotorInputs> };
