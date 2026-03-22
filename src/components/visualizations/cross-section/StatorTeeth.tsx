import { COLORS } from "@/utils/color";
import { createArcPath } from "./utils";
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
  // Angular half-width of each tooth at the bore radius
  const toothHalfAngle = toothWidth / (statorBoreOD / 2) / 2;

  return (
    <g>
      {Array.from({ length: slotCount }, (_, i) => {
        const centerAngle = i * slotPitch;
        const startAngle = centerAngle - toothHalfAngle;
        const endAngle = centerAngle + toothHalfAngle;
        const path = createArcPath(
          radii.statorYokeOuter,
          radii.statorBore,
          startAngle,
          endAngle,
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
