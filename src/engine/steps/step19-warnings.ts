/**
 * Step 19 - Design Warnings & Validation
 *
 * Checks physical feasibility and flags issues at error/warning/info levels.
 */
import type {
  WarningEntry,
  MagnetArrangement,
  RotorBackIronMode,
} from "@/types";
import { MAGNET_GRADES } from "@/data";
import type { MagnetGradeKey } from "@/types";
import { MAX_PRACTICAL_FILL } from "@/data/constants";

export function generateWarnings(params: {
  B_tooth_T: number;
  B_yoke_T: number;
  fillFactorRequired: number;
  demagMargin_pct: number;
  operatingTemp: number;
  estimatedWindingTemp_C: number;
  magnetGrade: MagnetGradeKey;
  kvLlRpmPerV: number;
  targetKv: number;
  skinDepth_mm: number;
  wireDiameter: number;
  turnsPerTooth: number;
  gapMeanDiameter: number;
  magnetArrangement: MagnetArrangement;
  halbachSegmentsPerPole: number;
  rotorBackIronMode: RotorBackIronMode;
  K_halbach: number;
}): WarningEntry[] {
  const warnings: WarningEntry[] = [];
  const {
    B_tooth_T,
    B_yoke_T,
    fillFactorRequired,
    demagMargin_pct,
    operatingTemp,
    estimatedWindingTemp_C,
    magnetGrade,
    kvLlRpmPerV,
    targetKv,
    skinDepth_mm,
    wireDiameter,
    turnsPerTooth,
    gapMeanDiameter,
  } = params;

  // 1. Tooth saturation
  if (B_tooth_T > 1.8) {
    warnings.push({
      level: "error",
      message: `Stator tooth approaching saturation (${B_tooth_T.toFixed(2)} T)`,
    });
  }

  // 2. Yoke saturation
  if (B_yoke_T > 1.6) {
    warnings.push({
      level: "error",
      message: `Stator yoke approaching saturation (${B_yoke_T.toFixed(2)} T)`,
    });
  }

  // 3. Fill factor feasibility
  if (fillFactorRequired > 1.0) {
    warnings.push({
      level: "error",
      message: `Fill factor ${(fillFactorRequired * 100).toFixed(1)}% exceeds 100% \u2014 physically impossible`,
    });
  } else if (fillFactorRequired > MAX_PRACTICAL_FILL) {
    warnings.push({
      level: "warning",
      message: `Fill factor ${(fillFactorRequired * 100).toFixed(1)}% exceeds practical limit (${(MAX_PRACTICAL_FILL * 100).toFixed(0)}%) \u2014 difficult to wind`,
    });
  }

  // 4. Demagnetization margin (negative = magnets actively demagnetizing)
  if (demagMargin_pct < 0) {
    warnings.push({
      level: "error",
      message: `Demagnetization margin ${demagMargin_pct.toFixed(1)}% — magnets will be irreversibly demagnetized at peak current`,
    });
  } else if (demagMargin_pct < 15) {
    warnings.push({
      level: "warning",
      message: `Demagnetization margin only ${demagMargin_pct.toFixed(1)}%`,
    });
  }

  // 5. Temperature limit
  const magnetMaxTemp = MAGNET_GRADES[magnetGrade].maxTemp;
  if (operatingTemp > magnetMaxTemp) {
    warnings.push({
      level: "error",
      message: `Operating temperature (${operatingTemp}\u00B0C) exceeds magnet thermal limit (${magnetMaxTemp}\u00B0C)`,
    });
  }

  // 5b. Predicted steady-state winding temperature vs magnet and insulation limits.
  // operatingTemp is the user's assumption; estimatedWindingTemp_C is the model's
  // own prediction at the continuous rating — flag when the prediction breaks limits.
  const WIRE_INSULATION_MAX_C = 180; // class H enamel
  if (estimatedWindingTemp_C > WIRE_INSULATION_MAX_C) {
    warnings.push({
      level: "error",
      message: `Predicted winding temperature ${estimatedWindingTemp_C.toFixed(0)}°C exceeds wire insulation limit (${WIRE_INSULATION_MAX_C}°C)`,
    });
  }
  if (estimatedWindingTemp_C > magnetMaxTemp) {
    warnings.push({
      level: "warning",
      message: `Predicted winding temperature ${estimatedWindingTemp_C.toFixed(0)}°C exceeds magnet thermal limit (${magnetMaxTemp}°C) — magnets may run hotter than assumed`,
    });
  }
  if (estimatedWindingTemp_C > operatingTemp + 10) {
    warnings.push({
      level: "warning",
      message: `Predicted winding temperature ${estimatedWindingTemp_C.toFixed(0)}°C exceeds the assumed operating temperature (${operatingTemp}°C) — resistance, Kv and demag margin are computed optimistically`,
    });
  }

  // 6. Kv deviation
  if (targetKv > 0 && Math.abs(kvLlRpmPerV - targetKv) / targetKv > 0.05) {
    const pct = (((kvLlRpmPerV - targetKv) / targetKv) * 100).toFixed(1);
    warnings.push({
      level: "warning",
      message: `Achieved Kv (${kvLlRpmPerV.toFixed(1)}) differs from target by ${pct}%`,
    });
  }

  // 7. Skin effect
  if (skinDepth_mm < wireDiameter / 2) {
    warnings.push({
      level: "info",
      message: `Significant skin effect: depth ${skinDepth_mm.toFixed(2)} mm < wire radius ${(wireDiameter / 2).toFixed(2)} mm`,
    });
  }

  // 8. Turns per tooth
  if (turnsPerTooth < 1) {
    warnings.push({
      level: "error",
      message: `Less than 1 turn per tooth (${turnsPerTooth.toFixed(2)})`,
    });
  }

  // 9. Motor too small
  if (gapMeanDiameter < 5) {
    warnings.push({
      level: "error",
      message: `Motor too small for valid design (gap mean diameter ${gapMeanDiameter.toFixed(1)} mm)`,
    });
  }

  // 10. Halbach demag risk
  if (params.magnetArrangement === "halbach" && params.demagMargin_pct < 25) {
    warnings.push({
      level: "warning",
      message:
        "Halbach arrays have higher demagnetization risk. Consider SH/UH grade magnets.",
    });
  }

  // 11. Low Halbach segment count
  if (
    params.magnetArrangement === "halbach" &&
    params.halbachSegmentsPerPole <= 2
  ) {
    warnings.push({
      level: "info",
      message:
        "2 segments/pole provides minimal Halbach benefit. Consider 4+ for better enhancement.",
    });
  }

  // 12. Halbach with full back-iron
  if (
    params.magnetArrangement === "halbach" &&
    params.rotorBackIronMode === "auto"
  ) {
    warnings.push({
      level: "info",
      message: `Halbach benefit limited with full back-iron (K=${params.K_halbach.toFixed(3)}). Consider reduced or none.`,
    });
  }

  return warnings;
}
