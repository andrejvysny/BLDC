import { COLORS } from "@/utils/color";
import { contourToSvgPath } from "./utils";
import type { MotorGeometry2D } from "@/engine/geometry-2d-types";
import type { TooltipData } from "./SVGTooltip";

interface Props {
  geometry: MotorGeometry2D;
  scale: number;
  B_tooth?: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

export function AccurateStatorTeeth({
  geometry,
  scale,
  B_tooth,
  onHover,
  onLeave,
}: Props) {
  return (
    <g>
      {geometry.toothProfiles.map((contour, i) => (
        <path
          key={i}
          d={contourToSvgPath(contour, scale)}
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
      ))}
    </g>
  );
}
