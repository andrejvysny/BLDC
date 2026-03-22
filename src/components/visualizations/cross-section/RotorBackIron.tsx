import { COLORS } from "@/utils/color";
import { createArcPath } from "./utils";
import type { Radii } from "./utils";

interface Props {
  radii: Radii;
}

export function RotorBackIron({ radii }: Props) {
  // Full annular ring: bellInner down to backIronInner (== magnetOuter)
  const path = createArcPath(
    radii.backIronInner,
    radii.bellInner,
    0,
    2 * Math.PI,
  );
  return <path d={path} fill={COLORS.steel} />;
}
