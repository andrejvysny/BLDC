import { useMemo } from "react";
import type { MotorInputs } from "@/types";
import type { MotorDerived } from "@/types/motor-derived";
import type { SensitivityMatrix } from "@/types/guide-types";
import { computeSensitivityMatrix } from "@/engine/sensitivity";

export function useSensitivity(
  inputs: MotorInputs,
  derived: MotorDerived,
): SensitivityMatrix {
  return useMemo(
    () => computeSensitivityMatrix(inputs, derived),
    [inputs, derived],
  );
}
