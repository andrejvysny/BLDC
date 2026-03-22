import { COLORS } from "@/utils/color";
import { createArcPath } from "./utils";
import type { Radii } from "./utils";
import type { TooltipData } from "./SVGTooltip";

interface Props {
  radii: Radii;
  poleCount: number;
  embrace: number;
  magnetGrade: string;
  magnetThickness: number;
  Br_temp: number;
  onHover?: (e: React.MouseEvent, data: TooltipData) => void;
  onLeave?: () => void;
}

export function Magnets({
  radii,
  poleCount,
  embrace,
  magnetGrade,
  magnetThickness,
  Br_temp,
  onHover,
  onLeave,
}: Props) {
  const poleSpan = (2 * Math.PI) / poleCount;
  const arcSpan = embrace * poleSpan;

  return (
    <g>
      {Array.from({ length: poleCount }, (_, i) => {
        const centerAngle = i * poleSpan;
        const startAngle = centerAngle - arcSpan / 2;
        const endAngle = centerAngle + arcSpan / 2;
        const color = i % 2 === 0 ? COLORS.magnetN : COLORS.magnetS;
        const polarity = i % 2 === 0 ? "N" : "S";
        const path = createArcPath(
          radii.magnetInner,
          radii.magnetOuter,
          startAngle,
          endAngle,
        );
        return (
          <path
            key={i}
            d={path}
            fill={color}
            opacity={0.9}
            stroke="#0f172a"
            strokeWidth={0.5}
            style={{ cursor: onHover ? "pointer" : "default" }}
            onMouseEnter={
              onHover
                ? (e) =>
                    onHover(e, {
                      title: `Magnet ${i + 1} (${polarity})`,
                      rows: [
                        { label: "Grade", value: magnetGrade },
                        {
                          label: "Thickness",
                          value: `${magnetThickness.toFixed(1)} mm`,
                        },
                        {
                          label: "Br (temp)",
                          value: `${Br_temp.toFixed(3)} T`,
                        },
                        { label: "Pole", value: polarity },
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
