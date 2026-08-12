import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { fmt, fmtSI } from "@/utils/format";
import { getTerminationShortLabel } from "@/utils/termination";

interface KPIStripProps {
  inputs: MotorInputs;
  derived: MotorDerived;
}

function StatCard({
  label,
  value,
  detail,
  tone = "default",
  pulse = false,
}: {
  label: string;
  value: string;
  detail: string;
  tone?: "default" | "good" | "warn" | "bad";
  pulse?: boolean;
}) {
  const toneClasses =
    tone === "good"
      ? "border-emerald-500/30 bg-emerald-500/10"
      : tone === "warn"
        ? "border-amber-500/30 bg-amber-500/10"
        : tone === "bad"
          ? "border-rose-500/30 bg-rose-500/10"
          : "border-slate-800 bg-slate-900/70";

  return (
    <div
      className={`rounded-xl border px-3 py-3 shadow-sm backdrop-blur-sm ${toneClasses}`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        {label}
      </p>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        <p className="text-lg font-semibold text-slate-100">{value}</p>
        {pulse && (
          <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-rose-500 animate-pulse" />
        )}
      </div>
      <p className="mt-1 text-xs text-slate-400">{detail}</p>
    </div>
  );
}

export function KPIStrip({ inputs, derived }: KPIStripProps) {
  const activeTermination = derived.terminationAnalysis.active;
  const terminationLabel = getTerminationShortLabel(
    activeTermination.termination,
  );
  const kvDeltaPct =
    inputs.targetKv > 0
      ? Math.abs(activeTermination.kvLlRpmPerV - inputs.targetKv) /
        inputs.targetKv
      : 0;
  const kvTone =
    kvDeltaPct <= 0.05 ? "good" : kvDeltaPct <= 0.1 ? "warn" : "bad";
  const fillTone = derived.slotFillOK ? "good" : "bad";
  const demagTone =
    derived.demagMargin_pct >= 25
      ? "good"
      : derived.demagMargin_pct >= 15
        ? "warn"
        : "bad";
  const warningCount = derived.warnings.filter(
    (w) => w.level !== "info",
  ).length;
  // Slotless motors have no slots to fill — the fill factor is meaningless
  const isSlotless = inputs.topology === "slotless";

  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
      <StatCard
        label="Kv Match"
        value={`${fmt(activeTermination.kvLlRpmPerV, 0)} RPM/V`}
        detail={`Target ${fmt(inputs.targetKv, 0)} RPM/V (Y basis) · Active ${terminationLabel}`}
        tone={kvTone}
      />
      <StatCard
        label="Continuous Torque"
        value={fmtSI(activeTermination.maxTorque_Nm, "Nm", 3)}
        detail={`Peak ${fmtSI(activeTermination.peakPower_W, "W", 2)} · ${terminationLabel}`}
        tone="default"
      />
      <StatCard
        label="No-Load Speed"
        value={`${fmt(activeTermination.noLoadRPM, 0)} RPM`}
        detail={`Elec. ${fmt(activeTermination.operatingPointElectricalHz, 0)} Hz at op point · ${terminationLabel}`}
        tone="default"
      />
      <StatCard
        label="Efficiency"
        value={`${fmt(activeTermination.efficiency_pct, 1)}%`}
        detail={`${fmt(activeTermination.totalLoss_W, 2)} W total loss`}
        tone={activeTermination.efficiency_pct >= 90 ? "good" : "default"}
      />
      <StatCard
        label="Fill Factor"
        value={
          isSlotless ? "n/a" : `${fmt(derived.fillFactorRequired * 100, 1)}%`
        }
        detail={
          isSlotless
            ? "slotless — no slot fill"
            : derived.slotFillOK
              ? "Within current limit"
              : "Exceeds fill limit"
        }
        tone={isSlotless ? "default" : fillTone}
        pulse={!isSlotless && !derived.slotFillOK}
      />
      <StatCard
        label="Demag Margin"
        value={`${fmt(derived.demagMargin_pct, 1)}%`}
        detail={
          warningCount > 0
            ? `${warningCount} active warning${warningCount === 1 ? "" : "s"}`
            : "No active warnings"
        }
        tone={demagTone}
        pulse={warningCount > 0}
      />
    </section>
  );
}
