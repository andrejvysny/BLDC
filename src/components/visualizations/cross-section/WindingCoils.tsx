import { COLORS } from "@/utils/color";
import { createArcPath } from "./utils";
import type { Radii } from "./utils";
import type { WindingSlot } from "@/types/data-types";
import type { TooltipData } from "./SVGTooltip";

interface Props {
  radii: Radii;
  slotCount: number;
  windingLayout: WindingSlot[];
  toothWidth: number;
  statorBoreOD: number;
  turnsPerTooth: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

const PHASE_COLORS: Record<"A" | "B" | "C", string> = {
  A: COLORS.phaseA,
  B: COLORS.phaseB,
  C: COLORS.phaseC,
};

export function WindingCoils({
  radii,
  slotCount,
  windingLayout,
  toothWidth,
  statorBoreOD,
  turnsPerTooth,
  onHover,
  onLeave,
}: Props) {
  const slotPitch = (2 * Math.PI) / slotCount;
  const toothHalfAngle = toothWidth / (statorBoreOD / 2) / 2;
  // Slot arc spans the gap between adjacent teeth
  const slotHalfAngle = slotPitch / 2 - toothHalfAngle;

  return (
    <g>
      {windingLayout.map((slot, i) => {
        // Slot center is halfway between tooth i and tooth i+1
        const centerAngle = i * slotPitch + slotPitch / 2;
        const startAngle = centerAngle - slotHalfAngle;
        const endAngle = centerAngle + slotHalfAngle;
        const path = createArcPath(
          radii.statorYokeOuter,
          radii.statorBore,
          startAngle,
          endAngle,
        );
        const color = PHASE_COLORS[slot.phase];
        // Center of slot for symbol placement
        const midR = (radii.statorYokeOuter + radii.statorBore) / 2;
        const tx = midR * Math.sin(centerAngle);
        const ty = -midR * Math.cos(centerAngle);
        const symbol = slot.direction === "in" ? "●" : "×";

        return (
          <g
            key={i}
            style={{ cursor: onHover ? "pointer" : "default" }}
            onMouseEnter={
              onHover
                ? (e) =>
                    onHover(e, {
                      title: `Slot ${i + 1} — Phase ${slot.phase}`,
                      rows: [
                        { label: "Phase", value: slot.phase },
                        {
                          label: "Direction",
                          value:
                            slot.direction === "in"
                              ? "Into page"
                              : "Out of page",
                        },
                        { label: "Turns/tooth", value: `${turnsPerTooth}` },
                      ],
                    })
                : undefined
            }
            onMouseLeave={onLeave}
          >
            <path
              d={path}
              fill={color}
              opacity={0.75}
              stroke="#0f172a"
              strokeWidth={0.3}
            />
            <text
              x={tx}
              y={ty}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={6}
              fill="#0f172a"
              fontWeight="bold"
            >
              {symbol}
            </text>
          </g>
        );
      })}
    </g>
  );
}
