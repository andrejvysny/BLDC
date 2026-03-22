import type { MotorDerived, WindingConnectionModel } from "@/types";
import { getTerminationLongLabel } from "@/utils/termination";
import {
  useDiagramLayout,
  wrapDiagramText,
  type DiagramSize,
} from "./shared/diagram-layout";

interface WindingConnectionDiagramProps {
  derived: MotorDerived;
  layoutMode?: DiagramSize;
}

const PHASE_COLORS = {
  A: "#ef4444",
  B: "#22c55e",
  C: "#3b82f6",
} as const;

function SlotlessWiring({ model }: { model: WindingConnectionModel }) {
  return (
    <div className="grid h-full gap-3 md:grid-cols-3">
      {model.phasePaths.map((path) => (
        <div
          key={path.phase}
          className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"
        >
          <p
            className="text-sm font-semibold"
            style={{ color: PHASE_COLORS[path.phase] }}
          >
            {path.branchLabel}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            {path.startTerminal} → {path.coilIds.join(" → ")} →{" "}
            {path.endTerminal}
          </p>
          <p className="mt-3 text-[11px] text-slate-500">
            Annular branch winding; slot-by-slot occupancy is unavailable for
            slotless topology.
          </p>
        </div>
      ))}
    </div>
  );
}

function PhasePathCard({
  phase,
  pathText,
  wrapChars,
}: {
  phase: "A" | "B" | "C";
  pathText: string;
  wrapChars: number;
}) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
      <p
        className="text-xs font-semibold uppercase tracking-[0.16em]"
        style={{ color: PHASE_COLORS[phase] }}
      >
        Phase {phase}
      </p>
      <div className="mt-2 space-y-1">
        {wrapDiagramText(pathText, wrapChars).map((line, index) => (
          <p key={`${phase}-${index}`} className="text-xs text-slate-300">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}

export function WindingConnectionDiagram({
  derived,
  layoutMode,
}: WindingConnectionDiagramProps) {
  const { containerRef, size: responsiveSize } = useDiagramLayout({
    compactWidth: 620,
    wideWidth: 760,
    compactHeight: 240,
    wideAspect: 1.4,
  });
  const size = layoutMode ?? responsiveSize;
  const model = derived.windingConnectionModel;
  const compact = size === "compact";

  if (!model.supported) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/50 px-4 text-center text-sm text-slate-400">
        {model.note ??
          "Winding connection diagram is unavailable for this configuration."}
      </div>
    );
  }

  if (model.topology === "slotless") {
    return (
      <div className="flex h-full flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-200">
            Slotless branch wiring
          </p>
          <span className="rounded-full border border-slate-700 bg-slate-950/70 px-2.5 py-1 text-[11px] text-slate-300">
            {getTerminationLongLabel(model.termination)}
          </span>
        </div>
        <SlotlessWiring model={model} />
      </div>
    );
  }

  const slotCount = derived.windingLayout.length;
  const slotWidth = compact ? 28 : 32;
  const slotGap = compact ? 6 : 8;
  const leftPad = 56;
  const topPad = 30;
  const laneGap = compact ? 42 : 48;
  const laneHeight = compact ? 26 : 28;
  const svgWidth = Math.max(
    520,
    leftPad + slotCount * (slotWidth + slotGap) + 36,
  );
  const svgHeight = topPad + model.laneCount * laneGap + 30;
  const pathWrapChars = compact ? 54 : 30;

  const summaryCards = (
    <>
      {model.phasePaths.map((path) => (
        <PhasePathCard
          key={path.phase}
          phase={path.phase}
          pathText={`${path.startTerminal} → ${path.coilIds.join(" → ")} → ${path.endTerminal}`}
          wrapChars={pathWrapChars}
        />
      ))}
    </>
  );

  const noteCard = model.note ? (
    <div className="rounded-lg border border-dashed border-slate-700 bg-slate-950/40 p-3 text-[11px] text-slate-500">
      {model.note}
    </div>
  ) : null;

  const slotMap = (
    <div className="min-h-0 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70 p-3">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="min-h-[164px]"
        style={{ width: svgWidth, minWidth: "100%", height: "100%" }}
        role="img"
        aria-label="Unrolled winding slot map"
      >
        {Array.from({ length: slotCount }, (_, index) => {
          const x = leftPad + index * (slotWidth + slotGap);
          return (
            <g key={`slot-col-${index + 1}`}>
              <text
                x={x + slotWidth / 2}
                y={topPad - 8}
                textAnchor="middle"
                fill="#64748b"
                fontSize={compact ? 10 : 11}
              >
                {index + 1}
              </text>
              <rect
                x={x}
                y={topPad}
                width={slotWidth}
                height={model.laneCount * laneGap - 14}
                rx={8}
                fill="#0f172a"
                stroke="#1e293b"
                strokeWidth="1.5"
              />
            </g>
          );
        })}

        {Array.from({ length: model.laneCount }, (_, laneIndex) => (
          <text
            key={`lane-${laneIndex + 1}`}
            x="22"
            y={topPad + 18 + laneIndex * laneGap}
            fill="#94a3b8"
            fontSize={compact ? 11 : 12}
            fontWeight="600"
          >
            L{laneIndex + 1}
          </text>
        ))}

        {model.slotSides.map((side) => {
          if (side.slot == null) return null;
          const x = leftPad + (side.slot - 1) * (slotWidth + slotGap);
          const y = topPad + 6 + (side.layer - 1) * laneGap;

          return (
            <g key={`${side.coilId}-${side.slot}-${side.layer}`}>
              <rect
                x={x + 2}
                y={y}
                width={slotWidth - 4}
                height={laneHeight}
                rx={6}
                fill={PHASE_COLORS[side.phase]}
                fillOpacity="0.16"
                stroke={PHASE_COLORS[side.phase]}
                strokeWidth="1.5"
              />
              <text
                x={x + slotWidth / 2}
                y={y + 12}
                textAnchor="middle"
                fill="#e2e8f0"
                fontSize={compact ? 10 : 11}
                fontWeight="700"
              >
                {side.phase}
                {side.polarity}
              </text>
              <text
                x={x + slotWidth / 2}
                y={y + 22}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize={compact ? 8.5 : 9}
              >
                {side.coilId}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );

  return (
    <div ref={containerRef} className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-200">
            Unrolled slot map
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Slot map above with ordered branch paths below.
          </p>
        </div>
        <span className="rounded-full border border-slate-700 bg-slate-950/70 px-2.5 py-1 text-[11px] text-slate-300">
          {getTerminationLongLabel(model.termination)}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3">
        {slotMap}
        <div className="grid grid-cols-3 gap-3">{summaryCards}</div>
        {noteCard}
      </div>
    </div>
  );
}
