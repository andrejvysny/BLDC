import type { MotorDerived } from "@/types/motor-derived";
import { getTerminationLongLabel } from "@/utils/termination";

const PHASE_COLORS = {
  A: "#ef4444",
  B: "#22c55e",
  C: "#3b82f6",
} as const;

interface Props {
  derived: MotorDerived;
}

export function PrintWindingDiagram({ derived }: Props) {
  const model = derived.windingConnectionModel;

  if (!model.supported) {
    return (
      <p style={{ fontSize: 12, color: "#6b7280", fontStyle: "italic" }}>
        {model.note ?? "Winding diagram unavailable for this configuration."}
      </p>
    );
  }

  if (model.topology === "slotless") {
    return (
      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>
            Slotless branch wiring
          </span>
          <span
            style={{
              fontSize: 11,
              color: "#6b7280",
              border: "1px solid #d1d5db",
              borderRadius: 12,
              padding: "2px 10px",
            }}
          >
            {getTerminationLongLabel(model.termination)}
          </span>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 8,
          }}
        >
          {model.phasePaths.map((path) => (
            <div
              key={path.phase}
              style={{
                border: "1px solid #d1d5db",
                borderRadius: 8,
                padding: 10,
                background: "#f9fafb",
              }}
            >
              <p
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: PHASE_COLORS[path.phase],
                  marginBottom: 4,
                }}
              >
                {path.branchLabel}
              </p>
              <p style={{ fontSize: 11, color: "#374151" }}>
                {path.startTerminal} → {path.coilIds.join(" → ")} →{" "}
                {path.endTerminal}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Slotted topology: SVG slot map
  const slotCount = derived.windingLayout.length;
  const slotWidth = 32;
  const slotGap = 8;
  const leftPad = 40;
  const topPad = 28;
  const laneGap = 48;
  const laneHeight = 28;
  const svgWidth = leftPad + slotCount * (slotWidth + slotGap) + 20;
  const svgHeight = topPad + model.laneCount * laneGap + 16;

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>
          Unrolled slot map
        </span>
        <span
          style={{
            fontSize: 11,
            color: "#6b7280",
            border: "1px solid #d1d5db",
            borderRadius: 12,
            padding: "2px 10px",
          }}
        >
          {getTerminationLongLabel(model.termination)}
        </span>
      </div>

      {/* Slot map SVG */}
      <div
        style={{
          border: "1px solid #d1d5db",
          borderRadius: 8,
          padding: 8,
          background: "#f9fafb",
          marginBottom: 12,
        }}
      >
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          style={{ width: "100%", height: "auto" }}
        >
          {/* Slot columns */}
          {Array.from({ length: slotCount }, (_, i) => {
            const x = leftPad + i * (slotWidth + slotGap);
            return (
              <g key={`slot-${i}`}>
                {/* Slot number */}
                <text
                  x={x + slotWidth / 2}
                  y={topPad - 8}
                  textAnchor="middle"
                  fill="#6b7280"
                  fontSize={11}
                >
                  {i + 1}
                </text>
                {/* Slot background */}
                <rect
                  x={x}
                  y={topPad}
                  width={slotWidth}
                  height={model.laneCount * laneGap - 14}
                  rx={6}
                  fill="#ffffff"
                  stroke="#d1d5db"
                  strokeWidth={1.5}
                />
              </g>
            );
          })}

          {/* Lane labels */}
          {Array.from({ length: model.laneCount }, (_, i) => (
            <text
              key={`lane-${i}`}
              x={16}
              y={topPad + 18 + i * laneGap}
              fill="#6b7280"
              fontSize={12}
              fontWeight={600}
            >
              L{i + 1}
            </text>
          ))}

          {/* Slot side contents */}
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
                  rx={5}
                  fill={PHASE_COLORS[side.phase]}
                  fillOpacity={0.12}
                  stroke={PHASE_COLORS[side.phase]}
                  strokeWidth={1.5}
                />
                <text
                  x={x + slotWidth / 2}
                  y={y + 12}
                  textAnchor="middle"
                  fill="#111827"
                  fontSize={11}
                  fontWeight={700}
                >
                  {side.phase}
                  {side.polarity}
                </text>
                <text
                  x={x + slotWidth / 2}
                  y={y + 23}
                  textAnchor="middle"
                  fill="#6b7280"
                  fontSize={9}
                >
                  {side.coilId}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Phase paths */}
      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}
      >
        {model.phasePaths.map((path) => (
          <div
            key={path.phase}
            style={{
              border: `1px solid ${PHASE_COLORS[path.phase]}40`,
              borderRadius: 6,
              padding: 8,
              background: `${PHASE_COLORS[path.phase]}08`,
            }}
          >
            <p
              style={{
                fontSize: 10,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                color: PHASE_COLORS[path.phase],
                marginBottom: 4,
              }}
            >
              Phase {path.phase}
            </p>
            <p style={{ fontSize: 11, color: "#374151" }}>
              {path.startTerminal} → {path.coilIds.join(" → ")} →{" "}
              {path.endTerminal}
            </p>
          </div>
        ))}
      </div>

      {model.note && (
        <p
          style={{
            fontSize: 10,
            color: "#9ca3af",
            marginTop: 8,
            fontStyle: "italic",
          }}
        >
          {model.note}
        </p>
      )}
    </div>
  );
}
