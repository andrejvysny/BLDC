/**
 * Step 13 - Performance Curves
 *
 * Generates torque-speed and efficiency-speed curves from the shared
 * PMSM operating-point solver.
 */
import type {
  OperatingPointSolverContext,
  PerformanceCurvePoint,
} from "@/types";
import { buildPerformanceCurve } from "../operating-point-solver";

export function generatePerformanceCurves(params: {
  solverContext: OperatingPointSolverContext;
}): PerformanceCurvePoint[] {
  return buildPerformanceCurve(params.solverContext);
}
