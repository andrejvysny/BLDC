/**
 * Cross-section winding realism regression: every slotted preset must render
 * individual wire-conductor circles inside its slot gaps (they vanished once
 * before when the angular split starved narrow slots).
 */
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { MotorCrossSection } from "@/components/visualizations/MotorCrossSection";
import { computeAll } from "@/engine/compute-all";
import { PRESETS, presetToInputs } from "@/data/presets";

describe("2D winding wire conductors", () => {
  for (const [key, preset] of Object.entries(PRESETS)) {
    if (preset.topology !== "slotted") continue;
    it(`${key} renders at least one conductor circle per slot`, () => {
      const inputs = presetToInputs(preset);
      const derived = computeAll(inputs);
      const html = renderToStaticMarkup(
        createElement(MotorCrossSection, { inputs, derived }),
      );
      const wires = (html.match(/#e0873a|#d47a2c/g) ?? []).length;
      expect(wires).toBeGreaterThanOrEqual(inputs.slotCount);
    });
  }
});
