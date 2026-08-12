import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { computeConstraints } from "@/engine/constraints";
import { clampInputsToConstraints } from "@/state/clamp-inputs";
import { inputReducer } from "@/state/reducer";
import { normalizeMotorInputs } from "@/state/normalize-inputs";
import { DEFAULT_INPUTS } from "@/state/defaults";
import {
  loadCustomPresets,
  saveCustomPreset,
} from "@/state/preset-storage";
import { loadGuideSnapshots } from "@/state/guide-snapshot-storage";
import type { GuideSnapshot } from "@/types/guide-types";

describe("clampInputsToConstraints", () => {
  it("clamps an out-of-range motorOD down to the static max", () => {
    const result = clampInputsToConstraints({
      ...DEFAULT_INPUTS,
      motorOD: 500,
    });
    expect(result.motorOD).toBe(100);
  });

  it("clamps a negative airGap up to the min", () => {
    const result = clampInputsToConstraints({
      ...DEFAULT_INPUTS,
      airGap: -5,
    });
    expect(result.airGap).toBe(0.2);
  });

  it("re-clamps a stale toothWidthOverride when slotCount grows", () => {
    const twelveSlot = clampInputsToConstraints({
      ...DEFAULT_INPUTS,
      slotCount: 12,
    });
    const maxAt12 = computeConstraints(twelveSlot).toothWidthOverride.max;

    const maxedOverride = clampInputsToConstraints({
      ...twelveSlot,
      toothWidthOverride: maxAt12,
    });
    expect(maxedOverride.toothWidthOverride).toBeCloseTo(maxAt12, 6);

    const widerMotor = clampInputsToConstraints({
      ...maxedOverride,
      slotCount: 24,
    });
    const maxAt24 = computeConstraints(widerMotor).toothWidthOverride.max;

    expect(maxAt24).toBeLessThan(maxAt12);
    expect(widerMotor.toothWidthOverride).not.toBeNull();
    expect(widerMotor.toothWidthOverride as number).toBeLessThanOrEqual(
      maxAt24 + 1e-9,
    );
  });
});

describe("inputReducer clamping", () => {
  it("clamps an absurd SET_FIELD value into range", () => {
    const result = inputReducer(DEFAULT_INPUTS, {
      type: "SET_FIELD",
      field: "motorOD",
      value: 9999,
    });
    expect(result.motorOD).toBe(100);
  });

  it("stores in-range SET_FIELD values unchanged", () => {
    const result = inputReducer(DEFAULT_INPUTS, {
      type: "SET_FIELD",
      field: "airGap",
      value: 0.6,
    });
    expect(result.airGap).toBe(0.6);
  });

  it("re-clamps dependent overrides when a trigger field changes via dispatch", () => {
    const withOverride = inputReducer(DEFAULT_INPUTS, {
      type: "SET_FIELD",
      field: "toothWidthOverride",
      value: computeConstraints(DEFAULT_INPUTS).toothWidthOverride.max,
    });

    const afterSlotCountChange = inputReducer(withOverride, {
      type: "SET_FIELD",
      field: "slotCount",
      value: 24,
    });

    const newMax = computeConstraints(afterSlotCountChange).toothWidthOverride
      .max;
    expect(afterSlotCountChange.toothWidthOverride).not.toBeNull();
    expect(
      afterSlotCountChange.toothWidthOverride as number,
    ).toBeLessThanOrEqual(newMax + 1e-9);
  });
});

describe("normalizeMotorInputs finiteness guards", () => {
  it("falls back to default motorOD on NaN", () => {
    expect(normalizeMotorInputs({ motorOD: NaN }).motorOD).toBe(
      DEFAULT_INPUTS.motorOD,
    );
  });

  it("falls back to default motorOD on Infinity", () => {
    expect(normalizeMotorInputs({ motorOD: Infinity }).motorOD).toBe(
      DEFAULT_INPUTS.motorOD,
    );
  });

  it("falls back to default motorOD on a negative value", () => {
    expect(normalizeMotorInputs({ motorOD: -10 }).motorOD).toBe(
      DEFAULT_INPUTS.motorOD,
    );
  });

  it("falls back to default slotBottomFilletRadius on NaN", () => {
    expect(
      normalizeMotorInputs({ slotBottomFilletRadius: NaN })
        .slotBottomFilletRadius,
    ).toBe(DEFAULT_INPUTS.slotBottomFilletRadius);
  });

  it("keeps a legitimately negative ambientTemp (sub-zero is physical)", () => {
    expect(normalizeMotorInputs({ ambientTemp: -30 }).ambientTemp).toBe(-30);
  });
});

describe("Persistence versioning", () => {
  interface LocalStorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
    clear(): void;
  }

  const originalLocalStorage = (
    globalThis as { localStorage?: LocalStorageLike }
  ).localStorage;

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

  describe("custom presets", () => {
    it("loads a legacy payload with no version field", () => {
      globalThis.localStorage.setItem(
        "bldc-sim-custom-presets",
        JSON.stringify([{ name: "legacy", inputs: { ...DEFAULT_INPUTS } }]),
      );

      const presets = loadCustomPresets();
      expect(presets).toHaveLength(1);
      expect(presets[0]?.name).toBe("legacy");
    });

    it("round-trips a v1 payload written by saveCustomPreset", () => {
      saveCustomPreset("current", DEFAULT_INPUTS);

      const raw = JSON.parse(
        globalThis.localStorage.getItem("bldc-sim-custom-presets") ?? "[]",
      ) as Array<{ version?: number }>;
      expect(raw[0]?.version).toBe(1);

      const presets = loadCustomPresets();
      expect(presets).toHaveLength(1);
      expect(presets[0]?.name).toBe("current");
    });

    it("skips an entry with an unknown future version without throwing", () => {
      globalThis.localStorage.setItem(
        "bldc-sim-custom-presets",
        JSON.stringify([
          { name: "future", inputs: { ...DEFAULT_INPUTS }, version: 99 },
          { name: "legacy", inputs: { ...DEFAULT_INPUTS } },
        ]),
      );

      let presets: ReturnType<typeof loadCustomPresets> = [];
      expect(() => {
        presets = loadCustomPresets();
      }).not.toThrow();
      expect(presets.map((p) => p.name)).toEqual(["legacy"]);
    });
  });

  describe("guide snapshots", () => {
    function legacySnapshot(id: string): GuideSnapshot {
      return {
        id,
        name: "legacy-snap",
        timestamp: 1000,
        inputs: { ...DEFAULT_INPUTS },
        metrics: {} as GuideSnapshot["metrics"],
      };
    }

    it("loads a legacy payload with no version field", () => {
      globalThis.localStorage.setItem(
        "bldc-sim-guide-snapshots",
        JSON.stringify([legacySnapshot("s1")]),
      );

      const snapshots = loadGuideSnapshots();
      expect(snapshots).toHaveLength(1);
      expect(snapshots[0]?.id).toBe("s1");
    });

    it("loads a v1-tagged payload", () => {
      globalThis.localStorage.setItem(
        "bldc-sim-guide-snapshots",
        JSON.stringify([{ ...legacySnapshot("s2"), version: 1 }]),
      );

      const snapshots = loadGuideSnapshots();
      expect(snapshots).toHaveLength(1);
      expect(snapshots[0]?.id).toBe("s2");
    });

    it("skips an entry with an unknown future version without throwing", () => {
      globalThis.localStorage.setItem(
        "bldc-sim-guide-snapshots",
        JSON.stringify([
          { ...legacySnapshot("future"), version: 99 },
          legacySnapshot("legacy"),
        ]),
      );

      let snapshots: GuideSnapshot[] = [];
      expect(() => {
        snapshots = loadGuideSnapshots();
      }).not.toThrow();
      expect(snapshots.map((s) => s.id)).toEqual(["legacy"]);
    });
  });
});

describe("Constraint alignment with engine clamps", () => {
  it("keeps slotIsthmusHeightOverride.max + slotWedgeHeightOverride.max within the engine's 0.6x shoe-depth rescale threshold", () => {
    const c = computeConstraints(DEFAULT_INPUTS);
    const slotDepthMax = c.slotDepthOverride.max;
    expect(
      c.slotIsthmusHeightOverride.max + c.slotWedgeHeightOverride.max,
    ).toBeLessThanOrEqual(0.6 * slotDepthMax + 1e-9);
  });

  it("caps slotDepthOverride.max at the cylindrical tooth-meeting bound", () => {
    const { motorOD, bellThickness, magnetThickness, airGap, slotCount } =
      DEFAULT_INPUTS;

    // Recomputed the same (approximate) way constraints.ts derives it —
    // mirrors step02-geometry.ts's cylindrical tooth-meeting cap using the
    // file's own rough radius/tooth-width estimates, not full physics.
    const availableForStator =
      motorOD / 2 - bellThickness - 1 - magnetThickness - airGap;
    const slotDepthRadialBound = Math.max(1, availableForStator * 0.7);
    const slotPitchEst =
      (Math.PI *
        (motorOD - 2 * (bellThickness + 2 + magnetThickness + airGap))) /
      slotCount;
    const toothWidthEst = slotPitchEst * 0.7;
    const slotPitchAngleEst = (2 * Math.PI) / slotCount;
    const rBoreEst =
      (motorOD - 2 * (bellThickness + 2 + magnetThickness + airGap)) / 2;
    const rTeethMeetEst = toothWidthEst / slotPitchAngleEst;
    const slotDepthCylindricalCap = Math.max(
      (rBoreEst - rTeethMeetEst) * 0.8,
      0.5,
    );
    const expectedMax = Math.max(
      0.5,
      Math.min(slotDepthRadialBound, slotDepthCylindricalCap),
    );

    const c = computeConstraints(DEFAULT_INPUTS);
    expect(c.slotDepthOverride.max).toBeCloseTo(expectedMax, 6);
    expect(c.slotDepthOverride.max).toBeLessThanOrEqual(
      slotDepthCylindricalCap + 1e-9,
    );
  });
});
