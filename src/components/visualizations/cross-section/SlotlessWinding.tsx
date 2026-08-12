import { COLORS } from "@/utils/color";
import { TWO_PI, createArcPath, polar, tangentialRotationDeg } from "./utils";
import type { Radii } from "./utils";
import type { TooltipData } from "./SVGTooltip";
import { packWiresInSlot } from "./wire-packing";

interface Props {
  radii: Radii;
  poleCount: number;
  turnsPerTooth: number;
  wireDiameter: number;
  windingLayers: 1 | 2;
  fillFactorRequired: number;
  slotFillOK: boolean;
  wireGauge: string;
  windingThickness: number;
  scale: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

const COPPER_FILL = "#e88030";
const COPPER_OVERFILL = "#cc3333";
const EPOXY_BG = "#2a1f14";

const PHASE_CFG: {
  phase: "A" | "B" | "C";
  color: string;
  offsetFactor: number;
}[] = [
  { phase: "A", color: COLORS.phaseA, offsetFactor: 0 },
  { phase: "B", color: COLORS.phaseB, offsetFactor: 1 },
  { phase: "C", color: COLORS.phaseC, offsetFactor: 2 },
];

/**
 * Slotless winding cross-section with physically accurate overlapping coils.
 *
 * Physics model (rhombic/concentrated winding):
 * - Each phase has `poleCount` racetrack coils, each spanning one pole pitch
 * - Phases offset by 1/3 pole pitch → all 3 overlap everywhere, stacking radially
 * - Visualized as 3 radial sub-bands with staggered coil boundaries
 * - Individual hex-packed wire circles within each coil for realism
 * - Phase-colored conductors in epoxy matrix background
 */
export function SlotlessWinding({
  radii,
  poleCount,
  turnsPerTooth,
  wireDiameter,
  windingLayers,
  fillFactorRequired,
  slotFillOK,
  wireGauge,
  windingThickness,
  scale,
  onHover,
  onLeave,
}: Props) {
  const innerR = radii.statorBore;
  const outerR = radii.windingOuter;
  const radialDepth = outerR - innerR;

  if (radialDepth < 0.5) return null;

  const polePitch = TWO_PI / poleCount;
  const coilGap = 0.004;
  const bandGap = Math.min(0.4, radialDepth * 0.03);
  const bandDepth = (radialDepth - 2 * bandGap) / 3;
  const wireDiaSvg = Math.max(wireDiameter * scale, 0.8);

  // Determine if we have enough space to show individual wire circles
  const showWires = bandDepth > 2.5 && wireDiaSvg > 0.4;

  const arrowScale = Math.min(
    1,
    Math.min(bandDepth / 10, (polePitch * ((innerR + outerR) / 2)) / 16),
  );
  const showArrows = arrowScale > 0.15;

  return (
    <g>
      {/* Epoxy background ring */}
      <path d={createArcPath(innerR, outerR, 0, TWO_PI)} fill={EPOXY_BG} />

      {/* 3 radial bands — one per phase, staggered coil boundaries */}
      {PHASE_CFG.map((cfg, bandIdx) => {
        const bInner = innerR + bandIdx * (bandDepth + bandGap);
        const bOuter = bInner + bandDepth;
        const phaseAngleOffset = cfg.offsetFactor * (polePitch / 3);

        return (
          <g key={`band-${cfg.phase}`}>
            {Array.from({ length: poleCount }, (_, i) => {
              const startAngle = phaseAngleOffset + i * polePitch + coilGap;
              const endAngle = phaseAngleOffset + (i + 1) * polePitch - coilGap;
              const midAngle = (startAngle + endAngle) / 2;
              const direction = i % 2 === 0 ? "out" : "in";

              // Pack wire circles inside this coil segment
              const wires = showWires
                ? packWiresInSlot(
                    bInner,
                    bOuter,
                    startAngle,
                    endAngle,
                    wireDiaSvg,
                    turnsPerTooth,
                    1,
                  )
                : [];

              const tooltipData: TooltipData = {
                title: `Phase ${cfg.phase} — Coil ${i + 1}/${poleCount}`,
                rows: [
                  { label: "Phase", value: cfg.phase },
                  {
                    label: "Direction",
                    value: direction === "out" ? "Out ⊙" : "In ⊗",
                  },
                  { label: "Radial layer", value: `${bandIdx + 1} of 3` },
                  { label: "Turns/coil", value: `${turnsPerTooth}` },
                  { label: "Wire", value: wireGauge },
                  {
                    label: "Wire ∅",
                    value: `${wireDiameter.toFixed(3)} mm`,
                  },
                  { label: "Layers", value: `${windingLayers}` },
                  {
                    label: "Winding depth",
                    value: `${windingThickness.toFixed(2)} mm`,
                  },
                  {
                    label: "Fill required",
                    value: `${(fillFactorRequired * 100).toFixed(1)}%`,
                  },
                  {
                    label: "Fill status",
                    value: slotFillOK ? "OK" : "OVERFILL",
                  },
                ],
              };

              // Arrow positioning
              const arrowR = (bInner + bOuter) / 2;
              const [tx, ty] = polar(arrowR, midAngle);
              const angleDeg = tangentialRotationDeg(
                midAngle,
                direction === "out" ? "cw" : "ccw",
              );

              return (
                <g key={`${cfg.phase}-${i}`}>
                  {/* Copper arc background (visible between wire circles) */}
                  <path
                    d={createArcPath(bInner, bOuter, startAngle, endAngle)}
                    fill={slotFillOK ? COPPER_FILL : COPPER_OVERFILL}
                    opacity={showWires ? 0.25 : 0.5}
                    stroke="#0f172a"
                    strokeWidth={0.3}
                    style={{ cursor: onHover ? "pointer" : "default" }}
                    onMouseEnter={
                      onHover ? (e) => onHover(e, tooltipData) : undefined
                    }
                    onMouseLeave={onLeave}
                  />

                  {/* Individual wire circles (hex-packed conductors) */}
                  {wires.map((w, wi) => (
                    <circle
                      key={wi}
                      cx={w.cx}
                      cy={w.cy}
                      r={w.r}
                      fill={cfg.color}
                      opacity={0.7}
                      stroke="#0f172a"
                      strokeWidth={0.15}
                    />
                  ))}

                  {/* Phase accent strip on outer edge */}
                  <path
                    d={createArcPath(
                      bOuter - Math.min(0.6, bandDepth * 0.08),
                      bOuter,
                      startAngle,
                      endAngle,
                    )}
                    fill={cfg.color}
                    opacity={0.5}
                    pointerEvents="none"
                  />

                  {/* Direction arrow */}
                  {showArrows && (
                    <g
                      transform={`translate(${tx},${ty}) rotate(${angleDeg}) scale(${arrowScale})`}
                      pointerEvents="none"
                    >
                      <path
                        d="M0,-8 L5,3.5 L0,1.5 L-5,3.5 Z"
                        fill={cfg.color}
                        stroke="#0f172a"
                        strokeWidth={0.6}
                        strokeLinejoin="round"
                      />
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}
