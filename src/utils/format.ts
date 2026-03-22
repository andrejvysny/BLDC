export function fmt(val: number, decimals = 2): string {
  return Number(val).toFixed(decimals);
}

export function fmtSI(val: number, unit: string, decimals = 2): string {
  const abs = Math.abs(val);
  if (abs === 0) return `0 ${unit}`;
  if (abs >= 1e6) return `${fmt(val / 1e6, decimals)} M${unit}`;
  if (abs >= 1e3) return `${fmt(val / 1e3, decimals)} k${unit}`;
  if (abs >= 1) return `${fmt(val, decimals)} ${unit}`;
  if (abs >= 1e-3) return `${fmt(val * 1e3, decimals)} m${unit}`;
  if (abs >= 1e-6) return `${fmt(val * 1e6, decimals)} μ${unit}`;
  return `${fmt(val * 1e9, decimals)} n${unit}`;
}

export function rpmToRads(rpm: number): number {
  return (rpm * 2 * Math.PI) / 60;
}

export function radsToRpm(rads: number): number {
  return (rads * 60) / (2 * Math.PI);
}
