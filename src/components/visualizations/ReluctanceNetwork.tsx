import type { MotorInputs } from "@/types/motor-inputs";
import type { MotorDerived } from "@/types/motor-derived";
import { fontSize, useDiagramLayout } from "./shared/diagram-layout";

interface Props {
  inputs: MotorInputs;
  derived: MotorDerived;
}

const VIEWBOX_W = 880;
const VIEWBOX_H = 400;
const ARROW_ID = "reluctance-flux-arrow";

const PHYSICAL_NAMES: Record<string, string> = {
  F_m: "MMF Source",
  R_yr: "Rotor Yoke",
  R_mag: "Magnet",
  R_gap: "Air Gap",
  R_th: "Tooth",
  R_ys: "Stator Yoke",
};

function sciNotation(
  value: number,
  decimals = 2,
): { mantissa: string; exponent: number } {
  if (value === 0) return { mantissa: "0.00", exponent: 0 };
  const exponent = Math.floor(Math.log10(Math.abs(value)));
  const mantissa = value / 10 ** exponent;
  return { mantissa: mantissa.toFixed(decimals), exponent };
}

function resistorPath(cx: number, cy: number, height: number): string {
  const width = 14;
  const segH = height / 6;
  const points: [number, number][] = [
    [cx, cy - height / 2],
    [cx + width, cy - height / 2 + segH],
    [cx - width, cy - height / 2 + segH * 2],
    [cx + width, cy - height / 2 + segH * 3],
    [cx - width, cy - height / 2 + segH * 4],
    [cx + width, cy - height / 2 + segH * 5],
    [cx, cy + height / 2],
  ];
  return `M ${points.map(([x, y]) => `${x},${y}`).join(" L ")}`;
}

function batteryPath(cx: number, cy: number): string {
  return [
    `M ${cx - 22},${cy - 10} L ${cx + 22},${cy - 10}`,
    `M ${cx - 12},${cy + 8} L ${cx + 12},${cy + 8}`,
  ].join(" ");
}

export function ReluctanceNetwork({ inputs, derived }: Props) {
  const { containerRef, size, labelScale, strokeScale } = useDiagramLayout({
    compactWidth: 560,
    wideWidth: 900,
    compactHeight: 260,
    wideAspect: 1.7,
  });
  const isSlotless = inputs.topology === "slotless";
  const compact = size === "compact";

  // Build reluctance data
  const reluctances: Record<string, number> = {
    R_yr: derived.R_yoke_rotor,
    R_mag: derived.R_magnet,
    R_gap: derived.R_airgap,
    R_ys: derived.R_yoke_stator,
  };
  if (!isSlotless) reluctances.R_th = derived.R_tooth;

  const totalReluctance = Object.values(reluctances).reduce((a, b) => a + b, 0);

  let dominantKey = "R_gap";
  let dominantValue = -Infinity;
  for (const [key, value] of Object.entries(reluctances)) {
    if (value > dominantValue) {
      dominantKey = key;
      dominantValue = value;
    }
  }

  const elements = [
    {
      key: "F_m",
      label: "F_m",
      value: derived.F_magnet,
      unit: "A·t",
      source: true,
    },
    {
      key: "R_yr",
      label: "R_yr",
      value: derived.R_yoke_rotor,
      unit: "A·t/Wb",
      source: false,
    },
    {
      key: "R_mag",
      label: "R_mag",
      value: derived.R_magnet,
      unit: "A·t/Wb",
      source: false,
    },
    {
      key: "R_gap",
      label: "R_gap",
      value: derived.R_airgap,
      unit: "A·t/Wb",
      source: false,
    },
    ...(isSlotless
      ? []
      : [
          {
            key: "R_th",
            label: "R_th",
            value: derived.R_tooth,
            unit: "A·t/Wb",
            source: false,
          },
        ]),
    {
      key: "R_ys",
      label: "R_ys",
      value: derived.R_yoke_stator,
      unit: "A·t/Wb",
      source: false,
    },
  ];

  // Layout constants
  const topY = 18;
  const bottomY = VIEWBOX_H - 18;
  const circuitX = compact ? 140 : 158;
  const returnX = compact ? 300 : 324;
  const labelX = compact ? 96 : 112;
  const valueStartX = compact ? 336 : 362;
  const spacing = (bottomY - topY) / Math.max(elements.length - 1, 1);
  const elementHeight = compact ? 24 : 30;
  const phiMilliWebers = derived.Phi_pole * 1000;
  const dominantPct =
    totalReluctance > 0 ? (dominantValue / totalReluctance) * 100 : 0;
  const barMaxW = compact ? 80 : 110;

  return (
    <div ref={containerRef} className="h-full w-full">
      <svg
        viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
        className="h-full w-full"
        aria-label="Reluctance network diagram"
      >
        <defs>
          <marker
            id={ARROW_ID}
            markerWidth="8"
            markerHeight="8"
            refX="4"
            refY="4"
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill="#94a3b8" />
          </marker>
        </defs>

        {/* ── Summary column (far right) ────────────────── */}
        {(() => {
          const colX = 560;
          const colW = VIEWBOX_W - colX - 12;
          const labelLeftX = colX + 40;
          const valueRightX = colX + colW - 8;
          const midY = (topY + bottomY) / 2;

          // Dominant section occupies top portion
          const domY = topY + 30;
          // Separator
          const sepY = midY - 20;
          // Data rows below separator
          const dataStartY = sepY + 30;
          const dataRowH = 52;

          return (
            <g>
              {/* Vertical divider */}
              <line
                x1={colX}
                y1={topY - 4}
                x2={colX}
                y2={bottomY + 4}
                stroke="#1e293b"
                strokeWidth={1.5}
              />

              {/* ── Dominant section ── */}
              <text
                x={labelLeftX}
                y={domY}
                fill="#64748b"
                fontSize={fontSize(10, labelScale)}
                fontWeight="600"
                letterSpacing="0.1em"
              >
                DOMINANT
              </text>
              <text
                x={labelLeftX}
                y={domY + 30}
                fill="#3b82f6"
                fontSize={fontSize(18, labelScale)}
                fontWeight="700"
              >
                {dominantKey}
              </text>
              <text
                x={valueRightX}
                y={domY + 30}
                textAnchor="end"
                fill="#93c5fd"
                fontSize={fontSize(16, labelScale)}
                fontWeight="600"
              >
                {dominantPct.toFixed(1)}%
              </text>
              {/* Physical name */}
              <text
                x={labelLeftX}
                y={domY + 48}
                fill="#475569"
                fontSize={fontSize(10, labelScale)}
              >
                {PHYSICAL_NAMES[dominantKey]}
              </text>

              {/* Separator */}
              <line
                x1={labelLeftX}
                y1={sepY}
                x2={valueRightX}
                y2={sepY}
                stroke="#334155"
                strokeWidth={1}
              />

              {/* ── Data rows ── */}
              {[
                {
                  label: "Flux per pole",
                  value: `${phiMilliWebers.toFixed(3)} mWb`,
                },
                {
                  label: "Gap flux density",
                  value: `${derived.Bg.toFixed(3)} T`,
                },
                {
                  label: "MMF source",
                  value: `${derived.F_magnet.toFixed(0)} A·t`,
                },
              ].map((row, i) => {
                const ry = dataStartY + i * dataRowH;
                return (
                  <g key={row.label}>
                    <text
                      x={labelLeftX}
                      y={ry}
                      fill="#64748b"
                      fontSize={fontSize(10, labelScale)}
                      fontWeight="500"
                    >
                      {row.label}
                    </text>
                    <text
                      x={labelLeftX}
                      y={ry + 20}
                      fill="#cbd5e1"
                      fontSize={fontSize(14, labelScale)}
                      fontFamily="monospace"
                      fontWeight="600"
                    >
                      {row.value}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })()}

        {/* ── Circuit wires ──────────────────────────── */}
        {/* Top horizontal */}
        <line
          x1={circuitX}
          y1={topY}
          x2={returnX}
          y2={topY}
          stroke="#94a3b8"
          strokeWidth={2 * strokeScale}
        />
        {/* Return vertical */}
        <line
          x1={returnX}
          y1={topY}
          x2={returnX}
          y2={bottomY}
          stroke="#94a3b8"
          strokeWidth={2 * strokeScale}
        />
        {/* Bottom horizontal */}
        <line
          x1={circuitX}
          y1={bottomY}
          x2={returnX}
          y2={bottomY}
          stroke="#94a3b8"
          strokeWidth={2 * strokeScale}
        />

        {/* Flux direction arrow */}
        <line
          x1={returnX}
          y1={(topY + bottomY) / 2 + 24}
          x2={returnX}
          y2={(topY + bottomY) / 2 - 24}
          stroke="#94a3b8"
          strokeWidth={2 * strokeScale}
          markerEnd={`url(#${ARROW_ID})`}
        />
        <text
          x={returnX + 14}
          y={(topY + bottomY) / 2 + 4}
          fill="#64748b"
          fontSize={fontSize(11, labelScale)}
          fontStyle="italic"
        >
          Φ
        </text>

        {/* ── Circuit elements ───────────────────────── */}
        {elements.map((el, index) => {
          const cy = topY + index * spacing;
          const isDominant = el.key === dominantKey;
          const stroke = isDominant ? "#3b82f6" : "#94a3b8";
          const { mantissa, exponent } = sciNotation(el.value, 2);
          const pct =
            !el.source && totalReluctance > 0
              ? (el.value / totalReluctance) * 100
              : 0;
          const barW =
            totalReluctance > 0 ? (el.value / totalReluctance) * barMaxW : 0;

          return (
            <g key={el.key}>
              {/* Connecting wire between elements */}
              {index > 0 && (
                <line
                  x1={circuitX}
                  y1={cy - spacing + elementHeight / 2}
                  x2={circuitX}
                  y2={cy - elementHeight / 2}
                  stroke="#94a3b8"
                  strokeWidth={2 * strokeScale}
                />
              )}

              {/* Schematic symbol */}
              {el.source ? (
                <path
                  d={batteryPath(circuitX, cy)}
                  stroke={stroke}
                  strokeWidth={2.4 * strokeScale}
                  fill="none"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d={resistorPath(circuitX, cy, elementHeight)}
                  stroke={stroke}
                  strokeWidth={2.4 * strokeScale}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Label (left of circuit) */}
              <text
                x={labelX}
                y={cy - 2}
                textAnchor="end"
                fill={isDominant ? "#3b82f6" : "#cbd5e1"}
                fontSize={fontSize(14, labelScale)}
                fontWeight={isDominant ? "700" : "500"}
              >
                {el.label}
              </text>
              {/* Physical name (below label) */}
              <text
                x={labelX}
                y={cy + 13}
                textAnchor="end"
                fill="#64748b"
                fontSize={fontSize(10, labelScale)}
              >
                {PHYSICAL_NAMES[el.key]}
              </text>

              {/* Value + unit (right side) */}
              <text
                x={valueStartX}
                y={cy + 1}
                fill={isDominant ? "#e2e8f0" : "#cbd5e1"}
                fontSize={fontSize(14, labelScale)}
                fontFamily="monospace"
                fontWeight={isDominant ? "700" : "400"}
              >
                {mantissa}×10
                <tspan dy={-5 * labelScale} fontSize={fontSize(10, labelScale)}>
                  {exponent}
                </tspan>
                <tspan
                  dy={5 * labelScale}
                  fontSize={fontSize(11, labelScale)}
                  fill="#64748b"
                >
                  {" "}
                  {el.unit}
                </tspan>
              </text>

              {/* Percentage bar (for reluctances only) */}
              {!el.source && (
                <g>
                  <rect
                    x={valueStartX}
                    y={cy + 8}
                    width={barMaxW}
                    height={6}
                    rx={3}
                    fill="#1e293b"
                  />
                  <rect
                    x={valueStartX}
                    y={cy + 8}
                    width={Math.max(barW, 2)}
                    height={6}
                    rx={3}
                    fill={isDominant ? "#3b82f6" : "#475569"}
                  />
                  <text
                    x={valueStartX + barMaxW + 8}
                    y={cy + 15}
                    fill={isDominant ? "#93c5fd" : "#64748b"}
                    fontSize={fontSize(11, labelScale)}
                    fontWeight={isDominant ? "600" : "400"}
                  >
                    {pct < 0.1 ? "<0.1" : pct.toFixed(1)}%
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
