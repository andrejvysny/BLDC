import type { MotorDerived } from "@/types/motor-derived";
import { WarningsDisplay } from "./WarningsDisplay";

interface WarningBannerProps {
  derived: MotorDerived;
}

export function WarningBanner({ derived }: WarningBannerProps) {
  const warnings = derived.warnings;
  if (warnings.length === 0) return null;

  const errorCount = warnings.filter((w) => w.level === "error").length;
  const warnCount = warnings.filter((w) => w.level === "warning").length;

  const segments = [
    errorCount > 0 && `${errorCount} error${errorCount > 1 ? "s" : ""}`,
    warnCount > 0 && `${warnCount} warning${warnCount > 1 ? "s" : ""}`,
  ].filter(Boolean);

  return (
    <div className="rounded-2xl border border-amber-800/50 bg-amber-950/30 p-3 shadow-lg">
      <div className="flex items-center gap-2 mb-2">
        <span className="inline-block h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
        <span className="text-sm font-semibold text-amber-200">
          {segments.join(", ")}
        </span>
      </div>
      <WarningsDisplay warnings={warnings} compact />
    </div>
  );
}
