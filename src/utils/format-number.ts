/**
 * Display-oriented number formatting (chart ticks, slider bounds, callouts).
 * Physics/SI value formatting lives in ./format (`fmt`, `fmtSI`).
 */

const GROUPERS = new Map<number, Intl.NumberFormat>();

function grouped(value: number, decimals: number): string {
  let formatter = GROUPERS.get(decimals);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", {
      maximumFractionDigits: decimals,
    });
    GROUPERS.set(decimals, formatter);
  }
  return formatter.format(value);
}

function trimZeros(value: number, decimals: number): string {
  const s = value.toFixed(decimals);
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}

/**
 * Compact, human-readable number for dense labels.
 * 45769.611 -> "45.8k", 1234.5 -> "1,235", 2.7249999 -> "2.7"
 */
export function formatCompact(value: number, maxDecimals = 1): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 1e6) return `${trimZeros(value / 1e6, maxDecimals)}M`;
  if (abs >= 1e4) return `${trimZeros(value / 1e3, maxDecimals)}k`;
  if (abs >= 1e3) return grouped(value, 0);
  if (abs >= 100) return grouped(value, Math.min(maxDecimals, 1));
  // Keep sub-0.01 magnitudes visible instead of rounding them to "0"
  if (abs > 0 && abs < 0.01) return trimZeros(value, 4);
  return grouped(value, maxDecimals);
}

/** Millimetre dimension with its unit: 27.94 -> "27.9 mm" */
export function formatMm(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return "— mm";
  return `${value.toFixed(decimals)} mm`;
}

/**
 * Torque with an auto-scaled unit so small motors never read "0.01 Nm".
 * >= 0.1 N·m -> N·m, >= 1e-4 N·m -> mN·m, otherwise µN·m.
 */
export function formatTorqueNm(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "— N·m";
  const abs = Math.abs(value);
  if (abs >= 0.1) return `${value.toFixed(decimals)} N·m`;
  if (abs >= 1e-4) return `${(value * 1e3).toFixed(decimals)} mN·m`;
  return `${(value * 1e6).toFixed(decimals)} µN·m`;
}
