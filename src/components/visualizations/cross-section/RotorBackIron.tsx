import { COLORS } from "@/utils/color";
import { TWO_PI, createArcPath } from "./utils";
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
    TWO_PI,
  );
  return <path d={path} fill={COLORS.steel} />;
}
