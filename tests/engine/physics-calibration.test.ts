import { describe, expect, it } from "vitest";
import {
  MU_0,
  MU_IRON_APPROX,
  MU_R_NDFEB,
  PRESETS,
  presetToInputs,
  SLOT_POLE_DATA,
  SLOT_POLE_SINGLE_LAYER,
} from "@/data";
import { computeAll } from "@/engine";
import { computeWindingFactor } from "@/engine/winding-layout";
import { DEFAULT_INPUTS } from "@/state";
import { normalizeMotorInputs } from "@/state/normalize-inputs";
import type { MotorDerived, MotorInputs } from "@/types";

const K_LEAK_EXPECTED = 1.1;

/**
 * Rebuild the gap flux density the SAME network would produce with linear iron
 * (mu_r pinned at MU_IRON_APPROX), using only exported MotorDerived fields.
 * Any difference from the reported Bg is the saturation iteration at work.
 */
function linearIronBg(derived: MotorDerived, inputs: MotorInputs): number {
  const Lstk = inputs.stackLength / 1000;
  const A_gap =
    ((Math.PI * (derived.gapMeanDiameter / 1000)) / inputs.poleCount) * Lstk;

  const R_tooth =
    derived.toothWidth > 0 && derived.slotDepth > 0
      ? derived.slotDepth /
        1000 /
        (MU_0 *
          MU_IRON_APPROX *
          (derived.toothWidth / 1000) *
          Lstk *
          derived.stackingFactor)
      : 0;

  const h_sy = derived.statorYokeThickness / 1000;
  const h_ry = derived.rotorBackIronThickness / 1000;
  const D_sy = derived.statorOuterDiameter / 1000 - h_sy;
  const D_ry = derived.magnetOuterDiameter / 1000 + h_ry;
  const R_sy =
    (Math.PI * D_sy) /
    (4 * derived.polePairs) /
    (MU_0 * MU_IRON_APPROX * h_sy * Lstk);
  const R_ry =
    (Math.PI * D_ry) /
    (4 * derived.polePairs) /
    (MU_0 * MU_IRON_APPROX * h_ry * Lstk);

  const R_total =
    derived.R_magnet + derived.R_airgap + R_tooth + R_sy / 2 + R_ry / 2;

  return derived.F_magnet / R_total / K_LEAK_EXPECTED / A_gap;
}

describe("Inter-pole leakage", () => {
  it("keeps Bg under the loss-free 1-D magnet/gap divider for every preset", () => {
    for (const [key, preset] of Object.entries(PRESETS)) {
      const inputs = presetToInputs(preset);
      const derived = computeAll(inputs);

      // Ideal divider: no leakage, no iron reluctance. K_halbach scales the
      // magnet MMF, so it has to scale the bound too.
      const bound =
        (derived.K_halbach * derived.Br_temp * inputs.magnetThickness) /
        (inputs.magnetThickness + MU_R_NDFEB * derived.effectiveAirGap);

      expect(derived.Bg, `${key}: Bg ${derived.Bg} vs bound ${bound}`).toBeLessThan(
        bound,
      );
      expect(derived.Bg).toBeGreaterThan(0);
    }
  });

  it("divides the network flux by K_LEAK", () => {
    const inputs = normalizeMotorInputs({});
    const derived = computeAll(inputs);

    expect(derived.Phi_pole).toBeCloseTo(
      derived.F_magnet / derived.R_total / K_LEAK_EXPECTED,
      15,
    );
  });
});

describe("Iron saturation iteration", () => {
  const base = normalizeMotorInputs({});
  const auto = computeAll(base);
  const moderate = computeAll({ ...base, toothWidthOverride: 1.5 });
  const thin = computeAll({ ...base, toothWidthOverride: 1.0 });
  const thinner = computeAll({ ...base, toothWidthOverride: 0.8 });

  it("pulls Bg below the linear-iron prediction once the tooth over-fluxes", () => {
    // The auto-sized tooth runs well under the knee, so mu barely moves.
    expect(auto.Bg / linearIronBg(auto, base)).toBeGreaterThan(0.999);

    // Halving the tooth drives it past Bsat and the network responds.
    expect(thin.Bg).toBeLessThan(linearIronBg(thin, base) * 0.99);
    expect(thinner.Bg).toBeLessThan(linearIronBg(thinner, base) * 0.95);
  });

  it("is monotone in tooth width", () => {
    expect(thinner.Bg).toBeLessThan(thin.Bg);
    expect(thin.Bg).toBeLessThan(moderate.Bg);
    expect(moderate.Bg).toBeLessThan(auto.Bg);
  });

  it("keeps a mildly over-fluxed tooth bounded", () => {
    // NOTE: B_tooth_T is a flux-DEMAND estimate (Bg * slot pitch / tooth iron),
    // not an achievable density — a 1-D network cannot cap it, it can only
    // starve it by raising reluctance. It stays sane for a merely undersized
    // tooth; extreme overrides can still report unphysical demand, which is
    // exactly what the step19 saturation error exists to flag.
    expect(moderate.B_tooth_T).toBeGreaterThan(auto.B_tooth_T);
    expect(moderate.B_tooth_T).toBeLessThan(2.6);
  });

  it("still solves the yokes when there is no tooth", () => {
    const slotless = computeAll({
      ...base,
      topology: "slotless",
      windingThickness: 2.0,
    });
    expect(slotless.R_tooth).toBe(0);
    expect(slotless.Bg).toBeGreaterThan(0);
    expect(Number.isFinite(slotless.Bg)).toBe(true);
  });
});

describe("Whole-turn quantization", () => {
  it("gives every preset an integer turn count per tooth", () => {
    for (const [key, preset] of Object.entries(PRESETS)) {
      const derived = computeAll(presetToInputs(preset));

      expect(
        Number.isInteger(derived.turnsPerTooth),
        `${key}: turnsPerTooth = ${derived.turnsPerTooth}`,
      ).toBe(true);
      expect(derived.turnsPerTooth).toBeGreaterThanOrEqual(1);
      expect(derived.turnsPerPhase).toBe(
        derived.turnsPerTooth * derived.coilsPerPhase,
      );
    }
  });

  it("sizes turns from the fundamental flux, not the average pole flux", () => {
    const inputs = normalizeMotorInputs({});
    const derived = computeAll(inputs);

    // Phi_1 = (2/pi) * Bg1 * tau_p * Lstk
    const tau_p = (Math.PI * (derived.gapMeanDiameter / 1000)) / inputs.poleCount;
    expect(derived.fluxFundamentalPerPole).toBeCloseTo(
      (2 / Math.PI) * derived.Bg1 * tau_p * (inputs.stackLength / 1000),
      15,
    );

    // lambda_m links the fundamental, and it is NOT the average pole flux.
    expect(derived.lambdaM_WbTurn).toBeCloseTo(
      derived.turnsPerPhase *
        derived.fluxFundamentalPerPole *
        derived.windingFactor,
      15,
    );
    expect(derived.fluxFundamentalPerPole).not.toBeCloseTo(
      derived.fluxPerPole,
      9,
    );
  });

  it("explains itself when the rounding moves Kv more than 5%", () => {
    const inputs = presetToInputs(PRESETS.medium_drone);
    const derived = computeAll(inputs);
    const drift =
      Math.abs(derived.kvLlRpmPerV - inputs.targetKv) / inputs.targetKv;

    if (drift > 0.05) {
      expect(
        derived.warnings.some((w) => w.message.includes("quantization")),
      ).toBe(true);
    }
  });
});

describe("Cogging torque calibration", () => {
  it("puts a 2205-class 12S14P design in the milli-newton-metre band", () => {
    const derived = computeAll(presetToInputs(PRESETS.small_drone));

    expect(derived.coggingTorque_Nm).toBeGreaterThan(0.5e-3);
    expect(derived.coggingTorque_Nm).toBeLessThan(8e-3);
  });

  it("is zero for slotless and lower for Halbach", () => {
    const base = presetToInputs(PRESETS.small_drone);
    const slotless = computeAll({
      ...base,
      topology: "slotless",
      windingThickness: 2.0,
    });
    expect(slotless.coggingTorque_Nm).toBe(0);

    const halbachInputs = presetToInputs(PRESETS.halbach_drone);
    const halbach = computeAll(halbachInputs);
    const conventional = computeAll({
      ...halbachInputs,
      magnetArrangement: "conventional",
    });

    expect(halbach.coggingTorque_Nm).toBeGreaterThan(0);
    expect(halbach.coggingTorque_Nm).toBeLessThan(
      conventional.coggingTorque_Nm,
    );
  });

  it("scales with the square of the relative slot opening", () => {
    const base = normalizeMotorInputs({});
    const narrow = computeAll({ ...base, slotOpeningWidth: 1.0 });
    const wide = computeAll({ ...base, slotOpeningWidth: 2.0 });

    // Bg and the geometry are untouched by the opening only to first order
    // (Carter shifts the effective gap), so this is a loose ordering check.
    expect(wide.coggingTorque_Nm).toBeGreaterThan(narrow.coggingTorque_Nm * 2);
  });
});

describe("Demagnetization margin", () => {
  const base = normalizeMotorInputs({});

  it("falls monotonically as current density rises", () => {
    const margins = [8, 12, 16, 24, 32].map(
      (currentDensity) =>
        computeAll({ ...base, currentDensity }).demagMargin_pct,
    );

    for (let i = 1; i < margins.length; i++) {
      expect(margins[i]).toBeLessThan(margins[i - 1]!);
    }
  });

  it("falls monotonically with temperature", () => {
    const margins = [25, 60, 100, 140].map(
      (operatingTemp) => computeAll({ ...base, operatingTemp }).demagMargin_pct,
    );

    for (let i = 1; i < margins.length; i++) {
      expect(margins[i]).toBeLessThan(margins[i - 1]!);
    }
  });

  it("uses the 3-phase fundamental d-axis MMF over the gap+magnet path", () => {
    const derived = computeAll(base);

    const F_d =
      ((3 / 2) *
        (4 / Math.PI) *
        (derived.windingFactor * derived.turnsPerPhase * derived.maxIqPeak_A)) /
      (2 * derived.polePairs);
    const H_demag =
      F_d /
      (derived.effectiveAirGap / 1000 +
        base.magnetThickness / 1000 / MU_R_NDFEB);
    const expected =
      (1 -
        (Math.abs(derived.H_operating) + H_demag) / (derived.Hci_temp * 1000)) *
      100;

    expect(derived.demagMargin_pct).toBeCloseTo(expected, 9);
  });
});

describe("Winding-factor fallback", () => {
  it("reproduces the tabulated values by phasor summation", () => {
    // Coil-EMF phasors (pitch inherent in the side difference); balanced
    // phase allocation maximized over axis rotations. Hand-verified values.
    expect(computeWindingFactor(12, 14, 2)).toBeCloseTo(0.933, 3);
    expect(computeWindingFactor(12, 14, 1)).toBeCloseTo(0.966, 3);
    expect(computeWindingFactor(9, 8, 2)).toBeCloseTo(0.945, 3);
    expect(computeWindingFactor(12, 10, 2)).toBeCloseTo(0.933, 3);
    expect(computeWindingFactor(6, 4, 1)).toBeCloseTo(0.866, 3);
    expect(computeWindingFactor(6, 4, 2)).toBeCloseTo(0.866, 3);
    expect(computeWindingFactor(24, 22, 2)).toBeCloseTo(0.9495, 3);
    // Single layer on odd slot counts is not constructible
    expect(computeWindingFactor(9, 8, 1)).toBe(0);
  });

  it("computes kw analytically for an untabulated combo and says so", () => {
    const base = normalizeMotorInputs({});

    for (const windingLayers of [1, 2] as const) {
      const derived = computeAll({
        ...base,
        slotCount: 15,
        poleCount: 14,
        windingLayers,
      });

      expect(derived.windingFactor).toBeCloseTo(
        computeWindingFactor(15, 14, windingLayers),
        12,
      );
      expect(derived.windingFactor).not.toBeCloseTo(0.866, 3);

      const info = derived.warnings.filter((w) => w.level === "info");
      expect(
        info.some((w) => w.message.includes("15S14P")),
        `warnings: ${derived.warnings.map((w) => w.message).join(" | ")}`,
      ).toBe(true);
    }
  });

  it("keeps using the table where one exists", () => {
    const derived = computeAll(presetToInputs(PRESETS.small_drone));

    expect(derived.windingFactor).toBe(0.966);
    expect(
      derived.warnings.some((w) => w.message.includes("not in the winding-factor table")),
    ).toBe(false);
  });
});

describe("Km scaling laws", () => {
  // Km = Kt / sqrt(3 * R_phase) is the motor's efficiency-class constant.
  // Two textbook scaling laws bound how it moves when a design is rewound
  // for a different Kv:
  //
  //  (a) At CONSTANT COPPER VOLUME (wire area scaled ~1/N so turns*area, and
  //      hence total copper volume, stays fixed): meanTurnLength and
  //      coilsPerPhase are pure geometry (unaffected by Kv/turns), so
  //      R = rho*coilsPerPhase*turnsPerTooth*meanTurnLength/wireArea ~ N^2,
  //      while Kt ~ lambda_m = N*kw*Phi_1 ~ N exactly (kw, Phi_1 unaffected
  //      by turns). Km ~ N/sqrt(N^2) = N/N is turn-count INVARIANT — the
  //      textbook "Km is a size property, not a winding property" result.
  //  (b) At FIXED wire gauge (area constant): R ~ N (same per-turn length,
  //      proportionally more turns) while Kt ~ N still, so
  //      Km ~ N/sqrt(N) = sqrt(N): halving Kv (~doubling N) should raise Km
  //      by ~sqrt(2).
  //
  // Replaces the old 35%-tolerance "Km invariance" test in compute-all.test.ts,
  // which asserted the (a)-shaped claim without actually holding copper
  // volume constant (wire gauge was untouched while Kv doubled), so it was
  // really just a loose sanity check on Km staying positive and finite.

  it("(a) constant copper volume: Km varies < 5% across targetKv 1200/2300/4600", () => {
    const AWG28_DIAMETER_MM = 0.321; // src/data/awg-table.ts AWG28.diameter_mm
    const base = computeAll({ ...DEFAULT_INPUTS, targetKv: 2300 });
    const N_base = base.turnsPerPhase; // 24

    const kms: number[] = [];
    for (const targetKv of [1200, 2300, 4600]) {
      // Turns depend only on flux/kw/targetKv (step06), never on wire
      // settings, so a plain computeAll at this Kv gives the true N.
      const probe = computeAll({ ...DEFAULT_INPUTS, targetKv });
      const N = probe.turnsPerPhase;
      const diameter = AWG28_DIAMETER_MM * Math.sqrt(N_base / N);

      const scaled = computeAll({
        ...DEFAULT_INPUTS,
        targetKv,
        wireOverrideEnabled: true,
        wireDiameterOverride: diameter,
      });
      kms.push(scaled.Km);
    }

    const [km1200, km2300, km4600] = kms as [number, number, number];
    expect(km1200).toBeGreaterThan(0);
    expect(km2300).toBeGreaterThan(0);
    expect(km4600).toBeGreaterThan(0);

    const relDiff = Math.max(
      Math.abs(km1200 - km2300),
      Math.abs(km4600 - km2300),
    ) / km2300;
    expect(
      relDiff,
      `Km set: ${kms.map((k) => k.toFixed(6)).join(", ")} (max rel diff ${(relDiff * 100).toFixed(3)}%)`,
    ).toBeLessThan(0.05);
  });

  it("(b) sqrt(N) law: fixed AWG28 gauge, Km(1150)/Km(2300) ~= sqrt(turns ratio) within 3%", () => {
    const r1150 = computeAll({ ...DEFAULT_INPUTS, targetKv: 1150 });
    const r2300 = computeAll({ ...DEFAULT_INPUTS, targetKv: 2300 });

    const turnsRatio = r1150.turnsPerPhase / r2300.turnsPerPhase; // realized (quantized) ratio, = 2 here
    const kmRatio = r1150.Km / r2300.Km;
    const expectedKmRatio = Math.sqrt(turnsRatio);

    const relDiff = Math.abs(kmRatio - expectedKmRatio) / expectedKmRatio;
    expect(
      relDiff,
      `turns ratio ${turnsRatio}, Km ratio ${kmRatio.toFixed(6)}, expected sqrt(ratio) ${expectedKmRatio.toFixed(6)}`,
    ).toBeLessThan(0.03);
  });
});

describe("Winding-factor table vs phasor-summation fidelity (kw sweep)", () => {
  // Compares every tabulated kw against the analytical coil-EMF phasor
  // fallback (computeWindingFactor, winding-layout.ts) that step05 uses for
  // combos NOT present in these tables. After the calculator was corrected
  // (coil-EMF phasors with inherent pitch + balanced allocation maximized
  // over axis rotations) it reproduces EVERY tabulated value exactly, so the
  // sweep asserts a uniform 0.5% bound; odd-slot single-layer combos are not
  // constructible and are tabulated as viable:false with kw 0.

  function parseSlotPoleKey(key: string): { slots: number; poles: number } {
    const [slotsStr, polesStr] = key.split("S");
    return {
      slots: Number(slotsStr),
      poles: Number(polesStr!.replace("P", "")),
    };
  }

  it("2-layer table (SLOT_POLE_DATA) matches the phasor formula within 0.5%", () => {
    for (const [key, entry] of Object.entries(SLOT_POLE_DATA)) {
      const { slots, poles } = parseSlotPoleKey(key);
      const phasor = computeWindingFactor(slots, poles, 2, 1);
      const relDiff = Math.abs(phasor - entry.kw) / entry.kw;

      expect(
        relDiff,
        `${key}: table ${entry.kw}, phasor ${phasor.toFixed(6)}`,
      ).toBeLessThan(0.005);
    }
  });

  it("1-layer table (SLOT_POLE_SINGLE_LAYER): documents per-entry fidelity against the phasor fallback", () => {
    for (const [key, entry] of Object.entries(SLOT_POLE_SINGLE_LAYER)) {
      const { slots, poles } = parseSlotPoleKey(key);
      const phasor = computeWindingFactor(slots, poles, 1, 1);

      if (!entry.viable) {
        // Odd slot count: single-layer winding is not constructible.
        expect(slots % 2).toBe(1);
        expect(phasor).toBe(0);
        expect(entry.kw).toBe(0);
        continue;
      }

      const relDiff = Math.abs(phasor - entry.kw) / entry.kw;
      expect(
        relDiff,
        `${key}: table ${entry.kw}, phasor ${phasor.toFixed(6)}, diff ${(relDiff * 100).toFixed(2)}%`,
      ).toBeLessThan(0.005);
    }
  });
});
