import { COLORS } from "@/utils/color";
import { createArcPath } from "./utils";
import type { Radii } from "./utils";
import type { TooltipData } from "./SVGTooltip";

interface Props {
  radii: Radii;
  yokeThickness?: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

export function StatorYoke({ radii, yokeThickness, onHover, onLeave }: Props) {
  const path = createArcPath(
    radii.statorYokeInner,
    radii.statorYokeOuter,
    0,
    2 * Math.PI,
  );
  return (
    <path
      d={path}
      fill={COLORS.steel}
      style={{ cursor: onHover ? "pointer" : "default" }}
      onMouseEnter={
        onHover && yokeThickness !== undefined
          ? (e) =>
              onHover(e, {
                title: "Stator Yoke",
                rows: [
                  {
                    label: "Thickness",
                    value: `${yokeThickness.toFixed(2)} mm`,
                  },
                ],
              })
          : undefined
      }
      onMouseLeave={onLeave}
    />
  );
}
