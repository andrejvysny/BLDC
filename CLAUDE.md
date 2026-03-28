# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Vite dev server at localhost:5173
npm run build        # tsc -b && vite build
npm run test         # vitest run (single pass)
npm run test:watch   # vitest (watch mode)
npx tsc -b           # type-check only
```

Tests live in `tests/engine/*.test.ts`. No single-test flag needed — vitest filters by filename pattern: `npx vitest run compute-all`.

## Architecture

Real-time BLDC/PMSM motor simulator: React 18 + TypeScript + Vite + Tailwind. Dark-only UI. Path alias `@/` → `src/`.

### Data Flow

```
User input → dispatch(SET_FIELD) → inputReducer → normalizeMotorInputs
  → useMemo(computeAll(inputs)) → MotorDerived (75+ metrics)
  → useMemo(computeConstraints(inputs)) → dynamic slider ranges
  → components render (inputs, derived, constraints)
```

State is `useReducer` in App.tsx — no Redux/Context. `computeAll` is pure and deterministic.

### Engine Pipeline (`src/engine/`)

`computeAll(MotorInputs) → MotorDerived` orchestrates 19 sequential pure-function steps:

1. **step01** Magnet temp derating (Br, Hci vs temp)
2. **step02** Geometry chain (outside-in radial dimensions)
3. **step03** Carter coefficient (slot opening effect on air gap)
4. **step05** Winding factor (phasor summation by slot/pole combo)
5. **step06** Turns per phase (from target Kv)
6. **step07** Wire fit check (AWG lookup + fill factor)
7. **step08** Motor constants (Ke, Kt, Km)
8. **step09** R & L (resistance from ρ(T), inductance from geometry)
9. **step10** Reluctance network (magnetic circuit solver → Φ, Bg)
10. **step11** B-H operating point (2nd quadrant recoil line)
11. **step12** Losses (Steinmetz iron + I²R copper + mechanical)
12. **step14** Thermal (lumped 2-node model)
13. **step15** Time constants (τ_elec, τ_mech, rotor inertia)
14. **step16** Skin depth (AC resistance factor)
15. **step17** Demagnetization margin
16. **step18** Cogging torque estimate
17. **step19** Warnings (saturation, temp, fill factor, demag)

Supporting modules: `halbach.ts` (flux enhancement), `winding-layout.ts` (star-of-slots), `winding-connection-model.ts` (Wye/Delta), `termination-analysis.ts`, `operating-point-solver.ts` (PMSM voltage equation solver).

### Key Modules

- **`src/types/`** — Type-only, no runtime code. `MotorInputs` (28 fields), `MotorDerived` (75+ fields), lookup types (MagnetGradeKey, AWGKey, SteelGradeKey)
- **`src/data/`** — Lookup tables: magnet grades, AWG wire, steel grades, slot-pole winding factors, physics constants, presets
- **`src/state/`** — Reducer, defaults, input normalization, localStorage persistence
- **`src/components/`** — `inputs/` (slider/select controls), `visualizations/` (SVG cross-section via d3, Recharts curves), `results/` (metric tables), `dashboard/` (layout modules), `guide/` (design guide mode)
- **`src/utils/`** — Formatting, color, BOM generation

## Conventions

- 2-space indent. Strict TS (`noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`)
- Engine step files: `stepNN-description.ts`, export a single pure function
- Units explicit in variable names: `_mm`, `_T`, `_Ohm`, `_H`, `_W`, `_pct`, `_VsPerRadMech`
- Halbach special case: if `magnetArrangement === "halbach"`, embrace is forced to 1.0 in both normalization and computeAll
- Warnings have levels: `info`, `warning`, `error` (error = infeasible design)
- Dynamic constraints prevent physically impossible slider values

## Testing

Any formula/preset/constraint change needs at least one deterministic numeric regression test in `tests/engine/compute-all.test.ts`. Use `toBeCloseTo` for floating-point. Presets must compute without NaN/Infinity and without error-level warnings.

## Spec References

- `BLDC_MOTOR_SIMULATOR_SPEC.md` — product + physics requirements (canonical source for formulas)
- `Research_BLDC.md` — engineering background
- `Plan.md` — implementation plan + file layout decisions
- `AGENTS.md` — contribution/commit conventions
