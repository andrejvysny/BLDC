/**
 * Slot windings — realistic cross-section rendering.
 *
 * Real machine sections show STEEL teeth with copper only inside the slot
 * cavities. So: each exact slot contour (from the geometry engine) is filled
 * as an epoxy-impregnated cavity with a slot-liner outline, packed with
 * individual wire conductors (clipped to the true contour), and annotated
 * with the textbook ⊗ (into page) / ⊙ (out of page) current notation,
 * color-coded by phase. Phase letters sit at each tooth root.
 */
import { useId } from "react";
import { COLORS } from "@/utils/color";
import { TWO_PI, polar, toothCenterAngle } from "./utils";
import type { Radii } from "./utils";
import { packWiresInSlot } from "./wire-packing";
import type { WindingSlot } from "@/types/data-types";
import type { TooltipData } from "./SVGTooltip";

interface Props {
  radii: Radii;
  slotCount: number;
  windingLayout: WindingSlot[];
  /** Exact slot cavity outlines (SVG path strings, same frame as the motor) */
  slotPaths: string[];
  /** True tooth width (mm) */
  toothWidth: number;
  turnsPerTooth: number;
  wireDiameter: number;
  windingLayers: 1 | 2;
  fillFactorRequired: number;
  slotFillOK: boolean;
  wireGauge: string;
  /** mm -> SVG units */
  scale: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

const EPOXY_FILL = "#2b1a0d"; // varnish-impregnated slot cavity
const EPOXY_OVERFILL = "#4a1414";
const LINER = "#c9b98a"; // aramid slot-liner paper
const WIRE_A = "#e0873a";
const WIRE_B = "#d47a2c";

const PHASE_COLOR: Record<"A" | "B" | "C", string> = {
  A: COLORS.phaseA,
  B: COLORS.phaseB,
  C: COLORS.phaseC,
};

/** ⊗ / ⊙ conductor-current badge */
function CurrentBadge({
  x,
  y,
  r,
  into,
  color,
}: {
  x: number;
  y: number;
  r: number;
  into: boolean;
  color: string;
}) {
  const k = r * 0.55;
  return (
    <g pointerEvents="none">
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="#0f172a"
        stroke={color}
        strokeWidth={Math.max(r * 0.22, 0.8)}
      />
      {into ? (
        <>
          <line
            x1={x - k}
            y1={y - k}
            x2={x + k}
            y2={y + k}
            stroke={color}
            strokeWidth={Math.max(r * 0.2, 0.7)}
            strokeLinecap="round"
          />
          <line
            x1={x - k}
            y1={y + k}
            x2={x + k}
            y2={y - k}
            stroke={color}
            strokeWidth={Math.max(r * 0.2, 0.7)}
            strokeLinecap="round"
          />
        </>
      ) : (
        <circle cx={x} cy={y} r={Math.max(r * 0.28, 0.9)} fill={color} />
      )}
    </g>
  );
}

export function WindingCoils({
  radii,
  slotCount,
  windingLayout,
  slotPaths,
  toothWidth,
  turnsPerTooth,
  wireDiameter,
  windingLayers,
  fillFactorRequired,
  slotFillOK,
  wireGauge,
  scale,
  onHover,
  onLeave,
}: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const slotPitch = slotCount > 0 ? TWO_PI / slotCount : 0;

  const innerR = radii.statorYokeOuter;
  const outerR = radii.toothTip;
  const rIn = Math.min(innerR, outerR) + 0.6;
  const rOut = Math.max(innerR, outerR) - 0.6;
  const rMid = (rIn + rOut) / 2;
  const toothWidthSvg = toothWidth * scale;
  const toothHalfMid = rMid > 0 ? toothWidthSvg / 2 / rMid : 0;
  const wireDiaSvg = Math.max(wireDiameter * scale, 1.0);

  return (
    <g>
      {Array.from({ length: slotCount }, (_, g) => {
        const slotPath = slotPaths[g];
        if (!slotPath) return null;

        // Slot g sits between tooth g (lower angle) and tooth g+1
        const tLo = g;
        const tHi = (g + 1) % slotCount;
        const loSlot = windingLayout[tLo];
        const hiSlot = windingLayout[tHi];
        const loPhase = loSlot?.phase ?? "A";
        const hiPhase = hiSlot?.phase ?? "A";
        // Around-tooth circulation: tooth t's conductor in its CCW slot (g=t)
        // is ⊗ for "in", and in its CW slot (g=t-1) the opposite.
        const loInto = loSlot?.direction === "in";
        const hiInto = hiSlot?.direction !== "in";

        const gapStart = toothCenterAngle(g, slotCount) + toothHalfMid;
        const gapEnd =
          toothCenterAngle(g, slotCount) + slotPitch - toothHalfMid;
        const gapSpan = gapEnd - gapStart;
        if (gapSpan <= 0.002) return null;

        const wires =
          rOut - rIn > 2.5
            ? packWiresInSlot(
                rIn,
                rOut,
                gapStart,
                gapEnd,
                wireDiaSvg,
                Math.min(turnsPerTooth * 2 * windingLayers, 80),
                1,
              )
            : [];

        // ⊗/⊙ badges near each slot wall
        const badgeR = Math.min(Math.max(gapSpan * rMid * 0.16, 3), 6.5);
        const [loX, loY] = polar(rMid, gapStart + gapSpan * 0.24);
        const [hiX, hiY] = polar(rMid, gapEnd - gapSpan * 0.24);
        const showBadges = gapSpan * rMid > 14;

        const tooltipData: TooltipData = {
          title: `Slot ${g + 1} — ${loPhase}/${hiPhase}`,
          rows: [
            {
              label: `Tooth ${tLo + 1} side`,
              value: `Phase ${loPhase} ${loInto ? "⊗ in" : "⊙ out"}`,
            },
            {
              label: `Tooth ${tHi + 1} side`,
              value: `Phase ${hiPhase} ${hiInto ? "⊗ in" : "⊙ out"}`,
            },
            { label: "Turns/tooth", value: `${turnsPerTooth}` },
            { label: "Wire", value: wireGauge },
            { label: "Wire Ø", value: `${wireDiameter.toFixed(3)} mm` },
            { label: "Layers", value: `${windingLayers}` },
            {
              label: "Fill required",
              value: `${(fillFactorRequired * 100).toFixed(1)}%`,
            },
            { label: "Fill status", value: slotFillOK ? "OK" : "OVERFILL" },
          ],
        };

        return (
          <g key={`slot-${g}`}>
            <clipPath id={`slotclip-${uid}-${g}`}>
              <path d={slotPath} />
            </clipPath>
            {/* Slot cavity: liner outline + epoxy fill */}
            <path
              d={slotPath}
              fill={slotFillOK ? EPOXY_FILL : EPOXY_OVERFILL}
              stroke={LINER}
              strokeWidth={0.9}
              style={{ cursor: onHover ? "pointer" : "default" }}
              onMouseEnter={
                onHover ? (e) => onHover(e, tooltipData) : undefined
              }
              onMouseLeave={onLeave}
            />
            {/* Conductors, clipped to the true cavity */}
            <g clipPath={`url(#slotclip-${uid}-${g})`} pointerEvents="none">
              {wires.map((c, k) => (
                <circle
                  key={k}
                  cx={c.cx}
                  cy={c.cy}
                  r={c.r}
                  fill={k % 2 === 0 ? WIRE_A : WIRE_B}
                  stroke="#6e3510"
                  strokeWidth={0.4}
                />
              ))}
            </g>
            {/* Textbook current notation, phase-colored */}
            {showBadges && (
              <>
                <CurrentBadge
                  x={loX}
                  y={loY}
                  r={badgeR}
                  into={loInto}
                  color={PHASE_COLOR[loPhase]}
                />
                <CurrentBadge
                  x={hiX}
                  y={hiY}
                  r={badgeR}
                  into={hiInto}
                  color={PHASE_COLOR[hiPhase]}
                />
              </>
            )}
          </g>
        );
      })}

      {/* Phase letter at each tooth root (on the steel, near the yoke) */}
      {windingLayout.map((slot, i) => {
        const centerAngle = toothCenterAngle(i, slotCount);
        const yokeBoundary = radii.statorYokeOuter;
        const towardGap = radii.toothTip > radii.statorYokeOuter ? 1 : -1;
        const [lx, ly] = polar(yokeBoundary + towardGap * 7, centerAngle);
        return (
          <text
            key={`lbl-${i}`}
            x={lx}
            y={ly}
            textAnchor="middle"
            dominantBaseline="central"
            fill={PHASE_COLOR[slot.phase]}
            fontSize={5}
            fontWeight="bold"
            stroke="#0f172a"
            strokeWidth={0.5}
            paintOrder="stroke"
            pointerEvents="none"
          >
            {slot.phase}
          </text>
        );
      })}
    </g>
  );
}
