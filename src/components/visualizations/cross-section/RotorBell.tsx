import { COLORS } from "@/utils/color";
import type { Radii } from "./utils";

interface Props {
  radii: Radii;
}

export function RotorBell({ radii }: Props) {
  return (
    <>
      <circle r={radii.bellOuter} fill={COLORS.aluminum} opacity={0.9} />
      <circle r={radii.bellInner} fill="#0f172a" />
    </>
  );
}
