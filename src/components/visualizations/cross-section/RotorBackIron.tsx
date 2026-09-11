import { COLORS } from "@/utils/color";
import { TWO_PI, createArcPath } from "./utils";
import type { Radii } from "./utils";

interface Props {
  radii: Radii;
}

export function RotorBackIron({ radii }: Props) {
  // Full annular ring between backIronInner and backIronOuter.
  // Outrunner: magnetOuter → bell inner surface. Inrunner: shaft → magnet inner.
  const path = createArcPath(
    radii.backIronInner,
    radii.backIronOuter,
    0,
    TWO_PI,
  );
  return <path d={path} fill={COLORS.steel} />;
}
