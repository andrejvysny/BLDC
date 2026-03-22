import { COLORS } from "@/utils/color";
import { createArcPath } from "./utils";
import type { Radii } from "./utils";

interface Props {
  radii: Radii;
}

export function SlotlessWinding({ radii }: Props) {
  // Annular winding ring between stator yoke outer and stator bore
  const path = createArcPath(
    radii.statorYokeOuter,
    radii.statorBore,
    0,
    2 * Math.PI,
  );
  return <path d={path} fill={COLORS.copper} opacity={0.5} />;
}
