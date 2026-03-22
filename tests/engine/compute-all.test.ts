import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MU_0, MU_R_NDFEB, PRESETS, presetToInputs } from "@/data";
import { computeAll } from "@/engine";
import { computeLossesAt } from "@/engine/compute-losses-at";
import {
  computeWindingLayout,
  computeWindingFactor,
} from "@/engine/winding-layout";
import { gcd, lcm, clamp } from "@/engine/helpers";
import { loadCustomPresets } from "@/state/preset-storage";
import { normalizeMotorInputs } from "@/state/normalize-inputs";
import type { MotorDerived, MotorInputs } from "@/types";

function expectRelativeClose(actual: number, expected: number, tolerance = 1e-9) {
  const scale = Math.max(1, Math.abs(expected));
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance * scale);
}

describe("Preset validation", () => {
  const NUMERIC_FIELDS: (keyof MotorDerived)[] = [
    "statorOuterDiameter",
    "statorCenterBoreOD",
    "statorCenterBoreODAuto",
    "gapMeanDiameter",
    "effectiveAirGap",
    "toothWidth",
    "slotDepth",
    "statorYokeThickness",
    "rotorBackIronThickness",
    "magnetOuterDiameter",
    "magnetInnerDiameter",
    "Br_temp",
    "Hci_temp",
    "Bg",
    "Bg1",
    "fluxPerPole",
    "windingFactor",
    "turnsPerPhase",
    "wireDiameter",
    "lambdaM_WbTurn",
    "kePhasePeak_VsPerRadMech",
    "keLlRms_VsPerRadMech",
    "kvLlRpmPerV",
    "phaseResistance_Ohm",
    "phaseInductance_H",
    "B_operating",
    "H_operating",
    "noLoadRPM",
    "operatingPointRPM",
    "phaseCurrentRms_A",
    "operatingPointTorque_Nm",
    "maxTorque_Nm",
    "peakPower_W",
    "copperLoss_W",
    "ironLoss_W",
    "mechLoss_W",
    "totalLoss_W",
    "efficiency_pct",
    "thermalResistance_KPerW",
    "tempRise_C",
    "tauElectrical_s",
    "tauMechanical_s",
    "skinDepth_mm",
    "acResistanceFactor",
    "coggingTorque_Nm",
    "demagMargin_pct",
  ];

  for (const [key, preset] of Object.entries(PRESETS)) {
    it(`${key} has finite normalized numeric outputs`, () => {
      const result = computeAll(presetToInputs(preset));

      for (const field of NUMERIC_FIELDS) {
        const value = result[field];
        expect(Number.isFinite(value), `${String(field)} = ${value}`).toBe(true);
      }

      expect(result.metricMeta.kvLlRpmPerV?.confidence).toBe("validated");
      expect(result.metricMeta.ironLoss_W?.confidence).toBe("heuristic");
      expect(result.metricMeta.demagMargin_pct?.confidence).toBe("heuristic");
    });
  }

  for (const [key, preset] of Object.entries(PRESETS)) {
    it(`${key} has no error-level warnings`, () => {
      const result = computeAll(presetToInputs(preset));
      const errors = result.warnings.filter((warning) => warning.level === "error");
      expect(
        errors,
        `errors: ${errors.map((warning) => warning.message).join(", ")}`,
      ).toHaveLength(0);
    });
  }
});

describe("Electrical convention identities", () => {
  const inputs = {
    ...presetToInputs(PRESETS.small_drone),
    targetKv: 1700,
  };
  const result = computeAll(inputs);

  it("tracks target Kv within ±15%", () => {
    expect(result.kvLlRpmPerV).toBeGreaterThan(inputs.targetKv * 0.85);
    expect(result.kvLlRpmPerV).toBeLessThan(inputs.targetKv * 1.15);
  });

  it("uses one consistent lambda/Ke/Kv basis", () => {
    expectRelativeClose(
      result.kePhasePeak_VsPerRadMech,
      result.polePairs * result.lambdaM_WbTurn,
    );
    expectRelativeClose(
      result.keLlRms_VsPerRadMech,
      Math.sqrt(3 / 2) * result.polePairs * result.lambdaM_WbTurn,
    );
    expectRelativeClose(
      result.kvLlRpmPerV,
      60 / (2 * Math.PI * result.keLlRms_VsPerRadMech),
    );
    expectRelativeClose(
      result.torqueConstantIqPeak_NmPerA,
      1.5 * result.polePairs * result.lambdaM_WbTurn,
    );
    expectRelativeClose(
      result.phaseCurrentRms_A,
      result.iqPeak_A / Math.SQRT2,
    );
    expectRelativeClose(
      result.voltagePhasePeakAvailable_V,
      inputs.supplyVoltage / Math.sqrt(3),
    );
  });
});

describe("Termination conversion identities", () => {
  const baseInputs = presetToInputs(PRESETS.small_drone);
  const wye = computeAll({
    ...baseInputs,
    windingTermination: "wye",
  });
  const delta = computeAll({
    ...baseInputs,
    windingTermination: "delta",
  });

  it("converts line constants and terminal resistance correctly", () => {
    expectRelativeClose(
      delta.keLlRms_VsPerRadMech,
      wye.keLlRms_VsPerRadMech / Math.sqrt(3),
      1e-6,
    );
    expectRelativeClose(
      delta.kvLlRpmPerV,
      wye.kvLlRpmPerV * Math.sqrt(3),
      1e-6,
    );
    expectRelativeClose(
      delta.terminationAnalysis.delta.ktLineRms_NmPerA,
      wye.terminationAnalysis.wye.ktLineRms_NmPerA / Math.sqrt(3),
      1e-6,
    );
    expectRelativeClose(
      wye.terminationAnalysis.wye.terminalResistanceLl_Ohm,
      2 * wye.phaseResistance_Ohm,
      1e-9,
    );
    expectRelativeClose(
      delta.terminationAnalysis.delta.terminalResistanceLl_Ohm,
      (2 * delta.phaseResistance_Ohm) / 3,
      1e-9,
    );
  });

  it("maps branch and line current with explicit delta scaling", () => {
    expectRelativeClose(
      wye.terminationAnalysis.wye.maxLineCurrentRms_A,
      wye.maxPhaseCurrentRms_A,
      1e-9,
    );
    expectRelativeClose(
      delta.terminationAnalysis.delta.maxLineCurrentRms_A,
      delta.maxPhaseCurrentRms_A * Math.sqrt(3),
      1e-9,
    );
  });

  it("raises no-load and operating speed in delta without changing branch-current torque law", () => {
    expect(delta.noLoadRPM).toBeGreaterThan(wye.noLoadRPM);
    expect(delta.operatingPointRPM).toBeGreaterThan(wye.operatingPointRPM);
    expectRelativeClose(delta.maxTorque_Nm, wye.maxTorque_Nm, 1e-9);
    expectRelativeClose(
      wye.terminationAnalysis.wye.branchVoltagePeakAvailable_V,
      baseInputs.supplyVoltage / Math.sqrt(3),
      1e-9,
    );
    expectRelativeClose(
      delta.terminationAnalysis.delta.branchVoltagePeakAvailable_V,
      baseInputs.supplyVoltage,
      1e-9,
    );
  });

  it("keeps copper loss branch-current based for both terminations", () => {
    const wyeMode = wye.terminationAnalysis.wye;
    const deltaMode = delta.terminationAnalysis.delta;

    expectRelativeClose(
      wyeMode.copperLoss_W,
      3 * wyeMode.phaseCurrentRms_A * wyeMode.phaseCurrentRms_A * wye.phaseResistance_Ohm,
      1e-6,
    );
    expectRelativeClose(
      deltaMode.copperLoss_W,
      3 * deltaMode.phaseCurrentRms_A * deltaMode.phaseCurrentRms_A * delta.phaseResistance_Ohm,
      1e-6,
    );
  });
});

describe("Recoil-line operating point", () => {
  const baseInputs = presetToInputs(PRESETS.small_drone);
  const base = computeAll(baseInputs);
  const thickerMagnet = computeAll({
    ...baseInputs,
    magnetThickness: baseInputs.magnetThickness + 0.8,
  });
  const largerGap = computeAll({
    ...baseInputs,
    airGap: baseInputs.airGap + 0.4,
  });

  it("lies on the magnet recoil line", () => {
    expectRelativeClose(
      base.H_operating,
      (base.B_operating - base.Br_temp) / (MU_0 * MU_R_NDFEB),
      1e-6,
    );
    expectRelativeClose(
      base.B_operating,
      base.Br_temp + MU_0 * MU_R_NDFEB * base.H_operating,
      1e-9,
    );
  });

  it("moves physically with magnet thickness and gap", () => {
    expect(thickerMagnet.B_operating).toBeGreaterThan(base.B_operating);
    expect(largerGap.B_operating).toBeLessThan(base.B_operating);
  });
});

describe("Geometry chain uses statorCenterBoreOD", () => {
  const small = presetToInputs(PRESETS.small_drone);
  const large = presetToInputs(PRESETS.large_drone);

  const smallAuto = computeAll({ ...small, statorCenterBoreOD: null });
  const largeAuto = computeAll({ ...large, statorCenterBoreOD: null });
  const manualSmallBore = computeAll({ ...small, statorCenterBoreOD: 4 });
  const manualLargeBore = computeAll({ ...small, statorCenterBoreOD: 8 });

  it("reconstructs the radial slot-depth chain exactly", () => {
    expectRelativeClose(
      smallAuto.slotDepthAuto +
        smallAuto.statorYokeThickness +
        smallAuto.statorCenterBoreOD / 2,
      smallAuto.statorOuterDiameter / 2,
      1e-9,
    );
  });

  it("reduces auto slot depth as center bore increases", () => {
    expect(manualLargeBore.slotDepthAuto).toBeLessThan(manualSmallBore.slotDepthAuto);
  });

  it("does not carry a fixed 6 mm bore assumption across sizes", () => {
    expect(largeAuto.statorCenterBoreODAuto).not.toBeCloseTo(
      smallAuto.statorCenterBoreODAuto,
      6,
    );
  });
});

describe("Shared operating-point solver", () => {
  const result = computeAll(presetToInputs(PRESETS.medium_drone));
  const deltaResult = computeAll({
    ...presetToInputs(PRESETS.medium_drone),
    windingTermination: "delta",
  });

  it("matches computeLossesAt at the continuous operating point", () => {
    const speedFraction =
      result.noLoadRPM > 0 ? result.operatingPointRPM / result.noLoadRPM : 0;
    const point = computeLossesAt(result, speedFraction);

    expectRelativeClose(point.rpm, result.operatingPointRPM, 1e-9);
    expectRelativeClose(
      point.phaseCurrentRms_A,
      result.phaseCurrentRms_A,
      1e-9,
    );
    expectRelativeClose(point.iqPeak_A, result.iqPeak_A, 1e-9);
    expectRelativeClose(point.torque_Nm, result.operatingPointTorque_Nm, 1e-9);
    expectRelativeClose(point.copperLoss_W, result.copperLoss_W, 1e-9);
    expectRelativeClose(point.ironLoss_W, result.ironLoss_W, 1e-9);
    expectRelativeClose(point.totalLoss_W, result.totalLoss_W, 1e-9);
    expectRelativeClose(point.efficiency_pct, result.efficiency_pct, 1e-9);
  });

  it("matches performance-curve samples exactly", () => {
    const sample = result.performanceCurve[17];
    expect(sample).toBeDefined();
    if (!sample) return;

    const speedFraction = result.noLoadRPM > 0 ? sample.rpm / result.noLoadRPM : 0;
    const point = computeLossesAt(result, speedFraction);

    expectRelativeClose(point.torque_Nm, sample.torque_Nm, 1e-9);
    expectRelativeClose(point.phaseCurrentRms_A, sample.phaseCurrentRms_A, 1e-9);
    expectRelativeClose(point.copperLoss_W, sample.copperLoss_W, 1e-9);
    expectRelativeClose(point.ironLoss_W, sample.ironLoss_W, 1e-9);
    expectRelativeClose(point.efficiency_pct, sample.efficiency_pct, 1e-9);
  });

  it("reports explicit delta line current at the active operating point", () => {
    const speedFraction =
      deltaResult.noLoadRPM > 0
        ? deltaResult.operatingPointRPM / deltaResult.noLoadRPM
        : 0;
    const point = computeLossesAt(deltaResult, speedFraction);

    expect(point.termination).toBe("delta");
    expectRelativeClose(
      point.lineCurrentRms_A,
      point.phaseCurrentRms_A * Math.sqrt(3),
      1e-9,
    );
  });
});

describe("Km invariance", () => {
  it("keeps Km within 5% when targetKv doubles", () => {
    const base = { ...presetToInputs(PRESETS.small_drone), targetKv: 1700 };
    const doubled = { ...base, targetKv: 3400 };

    const r1 = computeAll(base);
    const r2 = computeAll(doubled);

    expect(r1.Km).toBeGreaterThan(0);
    expect(r2.Km).toBeGreaterThan(0);

    const diff = Math.abs(r1.Km - r2.Km) / r1.Km;
    expect(
      diff,
      `Km diff ${(diff * 100).toFixed(2)}%: ${r1.Km.toFixed(6)} vs ${r2.Km.toFixed(6)}`,
    ).toBeLessThan(0.05);
  });
});

describe("Slotted vs slotless behavior", () => {
  const base = presetToInputs(PRESETS.small_drone);
  const slotted = computeAll({ ...base, topology: "slotted" });
  const slotless = computeAll({
    ...base,
    topology: "slotless",
    windingThickness: 2.0,
  });

  it("keeps slotless cogging at zero", () => {
    expect(slotless.coggingTorque_Nm).toBe(0);
    expect(slotted.coggingTorque_Nm).toBeGreaterThan(0);
  });

  it("uses Carter coefficient of 1.0 for slotless", () => {
    expect(slotless.carterCoefficient).toBe(1);
  });

  it("keeps slotless effective air gap above slotted", () => {
    expect(slotless.effectiveAirGap).toBeGreaterThan(slotted.effectiveAirGap);
    expect(slotless.inductanceSlot_H).toBe(0);
    expect(slotless.R_tooth).toBe(0);
  });
});

describe("Temperature and demagnetization trends", () => {
  const base = presetToInputs(PRESETS.small_drone);
  const cold = computeAll({ ...base, operatingTemp: 25 });
  const hot = computeAll({ ...base, operatingTemp: 120 });
  const smallerGap = computeAll({
    ...base,
    airGap: Math.max(0.2, base.airGap - 0.2),
  });
  const highCurrent = computeAll({
    ...base,
    currentDensity: base.currentDensity * 1.5,
  });

  it("derates Br, Hci, and raises copper resistance with temperature", () => {
    expect(hot.Br_temp).toBeLessThan(cold.Br_temp);
    expect(hot.Hci_temp).toBeLessThan(cold.Hci_temp);
    expect(hot.phaseResistance_Ohm).toBeGreaterThan(cold.phaseResistance_Ohm);
  });

  it("reduces demag margin with temperature and current, and improves it with smaller air gap", () => {
    expect(hot.demagMargin_pct).toBeLessThan(cold.demagMargin_pct);
    expect(highCurrent.demagMargin_pct).toBeLessThan(cold.demagMargin_pct);
    expect(smallerGap.demagMargin_pct).toBeGreaterThan(cold.demagMargin_pct);
  });
});

describe("Preset migration", () => {
  interface LocalStorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
    clear(): void;
  }

  const originalLocalStorage = (globalThis as { localStorage?: LocalStorageLike })
    .localStorage;

  beforeEach(() => {
    const store = new Map<string, string>();
    const localStorageMock: LocalStorageLike = {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => {
        store.set(key, value);
      },
      removeItem: (key) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
    };

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorageMock,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: originalLocalStorage,
    });
  });

  it("normalizes legacy windingLayers=3, missing bore, and missing termination", () => {
    const legacy = normalizeMotorInputs({
      ...presetToInputs(PRESETS.small_drone),
      windingLayers: 3 as unknown as MotorInputs["windingLayers"],
      statorCenterBoreOD: undefined as unknown as null,
      windingTermination:
        undefined as unknown as MotorInputs["windingTermination"],
    });

    expect(legacy.windingLayers).toBe(2);
    expect(legacy.statorCenterBoreOD).toBeNull();
    expect(legacy.windingTermination).toBe("wye");
  });

  it("loads legacy custom presets through migration", () => {
    globalThis.localStorage.setItem(
      "bldc-sim-custom-presets",
      JSON.stringify([
        {
          name: "legacy",
          inputs: {
            ...presetToInputs(PRESETS.small_drone),
            windingLayers: 3,
            windingTermination: undefined,
          },
        },
      ]),
    );

    const presets = loadCustomPresets();
    expect(presets).toHaveLength(1);
    expect(presets[0]?.inputs.windingLayers).toBe(2);
    expect(presets[0]?.inputs.statorCenterBoreOD).toBeNull();
    expect(presets[0]?.inputs.windingTermination).toBe("wye");

    const result = computeAll(presets[0]!.inputs);
    expect(Number.isFinite(result.statorCenterBoreODAuto)).toBe(true);
  });
});

describe("Winding connection models", () => {
  it("builds explicit star and delta endpoint models for 12S14P single-layer", () => {
    const result = computeAll({
      ...presetToInputs(PRESETS.small_drone),
      slotCount: 12,
      poleCount: 14,
      windingLayers: 1,
      topology: "slotted",
      windingTermination: "wye",
    });

    expect(result.windingConnectionModels.wye.supported).toBe(true);
    expect(result.windingConnectionModels.delta.supported).toBe(true);
    expect(result.windingConnectionModels.wye.approximate).toBe(false);
    expect(result.windingConnectionModels.wye.slotSides).toHaveLength(12);
    expect(result.windingConnectionModels.wye.phasePaths[0]?.startTerminal).toBe("U");
    expect(result.windingConnectionModels.wye.phasePaths[0]?.endTerminal).toBe("N");
    expect(result.windingConnectionModels.delta.phasePaths[0]?.startTerminal).toBe("U");
    expect(result.windingConnectionModels.delta.phasePaths[0]?.endTerminal).toBe("V");
    expect(result.windingConnectionModels.wye.nodes.some((node) => node.id === "N")).toBe(true);
    expect(result.windingConnectionModels.delta.nodes.some((node) => node.id === "N")).toBe(false);
  });

  it("marks the reconstructed 2-layer slot map as approximate", () => {
    const result = computeAll({
      ...presetToInputs(PRESETS.small_drone),
      windingLayers: 2,
      topology: "slotted",
    });

    expect(result.windingConnectionModel.supported).toBe(true);
    expect(result.windingConnectionModel.approximate).toBe(true);
    expect(result.windingConnectionModel.slotSides.length).toBe(
      result.windingLayout.length * 2,
    );
  });

  it("uses a slotless fallback without inventing slot occupancy", () => {
    const result = computeAll({
      ...presetToInputs(PRESETS.small_drone),
      topology: "slotless",
      windingThickness: 2.0,
      windingTermination: "delta",
    });

    expect(result.windingConnectionModel.topology).toBe("slotless");
    expect(result.windingConnectionModel.slotSides).toHaveLength(0);
    expect(result.windingConnectionModel.phasePaths).toHaveLength(3);
    expect(result.windingConnectionModel.note?.toLowerCase()).toContain("slotless");
  });
});

describe("Winding layout helpers", () => {
  it("computeWindingLayout(12, 14, 2) returns 12 valid entries", () => {
    const layout = computeWindingLayout(12, 14, 2);
    expect(layout).toHaveLength(12);
    for (const slot of layout) {
      expect(["A", "B", "C"]).toContain(slot.phase);
      expect(["in", "out"]).toContain(slot.direction);
    }
  });

  it("computeWindingFactor keeps expected 12s14p values", () => {
    expect(computeWindingFactor(12, 14, 2)).toBeGreaterThan(0.9);
    expect(computeWindingFactor(12, 14, 2)).toBeLessThan(0.97);
    expect(computeWindingFactor(12, 14, 1)).toBeGreaterThan(0);
    expect(computeWindingFactor(12, 14, 1)).toBeLessThan(1);
  });
});

describe("Helpers", () => {
  it("gcd(12, 14) === 2", () => {
    expect(gcd(12, 14)).toBe(2);
  });

  it("lcm(12, 14) === 84", () => {
    expect(lcm(12, 14)).toBe(84);
  });

  it("clamp(-1, 0, 10) === 0", () => {
    expect(clamp(-1, 0, 10)).toBe(0);
  });

  it("clamp(15, 0, 10) === 10", () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it("clamp(5, 0, 10) === 5", () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });
});
