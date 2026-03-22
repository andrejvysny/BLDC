import type { MetricMetaEntry } from "@/types";

interface ResultRowProps {
  label: string;
  value: string;
  unit?: string;
  color?: "green" | "yellow" | "red" | "default";
  meta?: MetricMetaEntry;
}

const colorMap: Record<NonNullable<ResultRowProps["color"]>, string> = {
  green: "text-green-400",
  yellow: "text-yellow-400",
  red: "text-red-400",
  default: "text-slate-100",
};

export function ResultRow({
  label,
  value,
  unit,
  color = "default",
  meta,
}: ResultRowProps) {
  const metaTitle =
    meta &&
    [meta.confidence, meta.basis, meta.note].filter(Boolean).join(" — ");

  return (
    <div className="flex items-start justify-between gap-3 py-1">
      <span className="min-w-0 flex items-center gap-1.5 text-[12px] text-slate-400">
        <span className="leading-5">{label}</span>
        {meta && (
          <span
            className={`rounded px-1 py-0.5 text-[9px] uppercase tracking-wide ${
              meta.confidence === "heuristic"
                ? "bg-amber-900/40 text-amber-300"
                : "bg-sky-900/40 text-sky-300"
            }`}
            title={metaTitle}
          >
            {meta.confidence}
          </span>
        )}
      </span>
      <span className={`shrink-0 text-sm font-mono leading-5 ${colorMap[color]}`}>
        {value}
        {unit && <span className="ml-1 text-[11px] text-slate-500">{unit}</span>}
      </span>
    </div>
  );
}
