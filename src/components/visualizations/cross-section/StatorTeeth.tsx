import { COLORS } from "@/utils/color";
import {
  TWO_PI,
  angularHalfWidth,
  createTShapedToothPath,
  toothCenterAngle,
} from "./utils";
import type { Radii } from "./utils";
import type { TooltipData } from "./SVGTooltip";

interface Props {
  radii: Radii;
  slotCount: number;
  /** True tooth width (mm) */
  toothWidth: number;
  /** True slot opening width at the bore (mm) */
  slotOpeningWidth: number;
  /** mm -> SVG units */
  scale: number;
  B_tooth?: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

export function StatorTeeth({
  radii,
  slotCount,
  toothWidth,
  slotOpeningWidth,
  scale,
  B_tooth,
  onHover,
  onLeave,
}: Props) {
  const slotPitch = slotCount > 0 ? TWO_PI / slotCount : 0;
  const toothWidthSvg = toothWidth * scale;
  // Tip half-angle matches the engine: slotPitch/2 minus half the slot opening
  const tipHalfAngle = Math.max(
    slotPitch / 2 - angularHalfWidth(slotOpeningWidth * scale, radii.statorBore),
    0,
  );

  return (
    <g>
      {Array.from({ length: slotCount }, (_, i) => {
        const centerAngle = toothCenterAngle(i, slotCount);
        const path = createTShapedToothPath(
          radii.statorYokeOuter,
          radii.toothTip,
          radii.statorBore,
          toothWidthSvg,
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
