import type { WindingTermination } from "@/types";

export function getTerminationShortLabel(
  termination: WindingTermination,
): "Y" | "Δ" {
  return termination === "delta" ? "Δ" : "Y";
}

export function getTerminationLongLabel(
  termination: WindingTermination,
): string {
  return termination === "delta" ? "Delta / Δ" : "Star / Y";
}

export function getTerminationBasisLabel(
  termination: WindingTermination,
): string {
  return termination === "delta" ? "delta-terminated" : "star-terminated";
}
