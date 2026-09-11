/**
 * Wire circle packing algorithm for stator slot gaps.
 * Computes hex-packed SVG (cx, cy, r) positions within a curved slot region.
 *
 * Angles use the shared math convention (0 = +X, CCW positive); positions are
 * emitted through `polar()` so they land in the same frame as every other
 * cross-section component.
 */
import { polar } from "./utils";

export interface WireCircle {
  cx: number;
  cy: number;
  r: number;
  layer: 1 | 2;
}

/**
 * Pack wire circles into a curved slot region using hex packing.
 *
 * @param innerR     Inner radius of packing region (SVG units)
 * @param outerR     Outer radius of packing region (SVG units)
 * @param startAngle Start angle of the slot region (radians)
 * @param endAngle   End angle of the slot region (radians)
 * @param wireDiaSvg Wire diameter in SVG units
 * @param targetCount Number of circles to place
 * @param layerIndex  Which layer these circles belong to (1 or 2)
 */
export function packWiresInSlot(
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
  wireDiaSvg: number,
  targetCount: number,
  layerIndex: 1 | 2,
): WireCircle[] {
  if (targetCount <= 0 || wireDiaSvg <= 0) return [];

  const r = Math.max(wireDiaSvg / 2, 0.4); // min visual radius
  const dw = wireDiaSvg * 1.08; // effective pitch (enamel + packing gap)
  const rowStep = dw * 0.866; // sqrt(3)/2 for hex packing
  const angularSpan = endAngle - startAngle;

  const circles: WireCircle[] = [];
  let row = 0;
  const rStart = innerR + r + 0.3; // small margin from inner wall

  while (circles.length < targetCount) {
    const rRow = rStart + row * rowStep;

    // Stop if row exceeds outer boundary
    if (rRow + r > outerR - 0.2) break;

    // Arc width available at this radius
    const arcWidth = rRow * angularSpan;
    const isOddRow = row % 2 === 1;

    // Effective width after edge margins (relaxed so a single wire column
    // still renders in very narrow slots — common on small outrunners)
    const margin = dw * 0.1;
    const usableWidth = arcWidth - 2 * margin;
    if (usableWidth < dw * 0.35) {
      row++;
      continue;
    }

    // Number of wires fitting in this row
    const nFit =
      Math.floor(usableWidth / dw) + (usableWidth % dw >= dw * 0.5 ? 0 : 0);
    const actualCount = Math.max(1, nFit);

    // Center the row within the angular span
    const usedArc = (actualCount - 1) * (dw / rRow);
    const midAngle = (startAngle + endAngle) / 2;
    let rowStartAngle = midAngle - usedArc / 2;

    // Hex offset for odd rows
    if (isOddRow && actualCount > 1) {
      rowStartAngle += dw / (2 * rRow);
    }

    for (let j = 0; j < actualCount && circles.length < targetCount; j++) {
      const angle = rowStartAngle + j * (dw / rRow);

      // Clamp to slot boundaries
      if (angle - r / rRow < startAngle - 0.01) continue;
      if (angle + r / rRow > endAngle + 0.01) continue;

      const [cx, cy] = polar(rRow, angle);
      circles.push({ cx, cy, r, layer: layerIndex });
    }

    row++;
  }

  return circles;
}

/**
 * Compute all wire circle positions for one coil-half in a slot gap.
 * Handles 1-layer and 2-layer configurations.
 *
 * For 2-layer: splits ANGULARLY, not radially.
 * Layer 1 is against the tooth body, layer 2 stacks on top toward slot center.
 *
 * @param toothSide "left" = tooth body is at endAngle side,
 *                  "right" = tooth body is at startAngle side
 */
export function computeCoilHalfCircles(
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
  wireDiaSvg: number,
  turnsPerTooth: number,
  layers: 1 | 2,
  toothSide: "left" | "right" = "left",
): WireCircle[] {
  if (layers === 1) {
    return packWiresInSlot(
      innerR,
      outerR,
      startAngle,
      endAngle,
      wireDiaSvg,
      turnsPerTooth,
      1,
    );
  }

  // 2-layer: split angularly — layer 1 against tooth, layer 2 toward gap center
  const avgR = (innerR + outerR) / 2;
  const angularGap = (wireDiaSvg * 0.3) / avgR; // small gap between layers
  const midAngle = (startAngle + endAngle) / 2;
  const turnsPerLayer = Math.ceil(turnsPerTooth / 2);
  const turnsLayer1 = Math.min(turnsPerLayer, turnsPerTooth);
  const turnsLayer2 = turnsPerTooth - turnsLayer1;

  let layer1: WireCircle[];
  let layer2: WireCircle[];

  if (toothSide === "left") {
    // Tooth body at endAngle side → layer 1 near endAngle, layer 2 near startAngle
    layer1 = packWiresInSlot(
      innerR,
      outerR,
      midAngle + angularGap / 2,
      endAngle,
      wireDiaSvg,
      turnsLayer1,
      1,
    );
    layer2 = packWiresInSlot(
      innerR,
      outerR,
      startAngle,
      midAngle - angularGap / 2,
      wireDiaSvg,
      turnsLayer2,
      2,
    );
  } else {
    // Tooth body at startAngle side → layer 1 near startAngle, layer 2 near endAngle
    layer1 = packWiresInSlot(
      innerR,
      outerR,
      startAngle,
      midAngle - angularGap / 2,
      wireDiaSvg,
      turnsLayer1,
      1,
    );
    layer2 = packWiresInSlot(
      innerR,
      outerR,
      midAngle + angularGap / 2,
      endAngle,
      wireDiaSvg,
      turnsLayer2,
      2,
    );
  }

  return [...layer1, ...layer2];
}
