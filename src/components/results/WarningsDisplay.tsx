import type { WarningEntry } from "@/types/motor-derived";

interface WarningsDisplayProps {
  warnings: WarningEntry[];
  compact?: boolean;
}

const levelStyles: Record<WarningEntry["level"], string> = {
  error: "bg-red-900/30 border-l-4 border-red-500 text-red-300",
  warning: "bg-yellow-900/30 border-l-4 border-yellow-500 text-yellow-300",
  info: "bg-blue-900/30 border-l-4 border-blue-500 text-blue-300",
};

export function WarningsDisplay({
  warnings,
  compact = false,
}: WarningsDisplayProps) {
  if (warnings.length === 0) return null;

  return (
    <div className="space-y-2">
      {!compact ? (
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
          Warnings
        </h3>
      ) : null}
      {warnings.map((w, i) => (
        <div
          key={i}
          className={`rounded-lg px-3 py-2 text-xs ${levelStyles[w.level]}`}
          role={w.level === "error" ? "alert" : "status"}
        >
          {w.message}
        </div>
      ))}
    </div>
  );
}
