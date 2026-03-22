import { COLORS } from "@/utils/color";
import { createTShapedToothPath } from "./utils";
import type { Radii } from "./utils";
import type { TooltipData } from "./SVGTooltip";

interface Props {
  radii: Radii;
  slotCount: number;
  toothWidth: number;
  statorBoreOD: number;
  B_tooth?: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

export function StatorTeeth({
  radii,
  slotCount,
  toothWidth,
  statorBoreOD,
  B_tooth,
  onHover,
  onLeave,
}: Props) {
  const slotPitch = (2 * Math.PI) / slotCount;
  const rawBodyHalf = toothWidth / (statorBoreOD / 2) / 2;
  // Visual thinning: reduce body width to 65% for clearer slot visibility
  const bodyHalfAngle = rawBodyHalf * 0.65;
  // Tip overhang: extend 35% into each adjacent slot gap
  const slotGapHalfAngle = slotPitch / 2 - bodyHalfAngle;
  const tipHalfAngle = bodyHalfAngle + Math.max(slotGapHalfAngle * 0.35, 0);

  return (
    <g>
      {Array.from({ length: slotCount }, (_, i) => {
        const centerAngle = i * slotPitch;
        const path = createTShapedToothPath(
          radii.statorYokeOuter,
          radii.toothTip,
          radii.statorBore,
          bodyHalfAngle,
          tipHalfAngle,
          centerAngle,
        );
        return (
          <path
            key={i}
            d={path}
            fill={COLORS.steel}
            stroke="#0f172a"
            strokeWidth={0.3}
            style={{ cursor: onHover ? "pointer" : "default" }}
            onMouseEnter={
              onHover
                ? (e) =>
                    onHover(e, {
                      title: `Tooth ${i + 1}`,
                      rows: [
                        {
                          label: "Width",
                          value: `${toothWidth.toFixed(2)} mm`,
                        },
                        ...(B_tooth !== undefined
                          ? [
                              {
                                label: "B_tooth",
                                value: `${B_tooth.toFixed(3)} T`,
                              },
                            ]
                          : []),
                      ],
                    })
                : undefined
            }
            onMouseLeave={onLeave}
          />
        );
      })}
    </g>
  );
}
