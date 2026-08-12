# BLDC Correctness + Hardening TODO

Plan: ~/.claude/plans/act-as-senior-motor-joyful-treehouse.md

## P0 — Quick correctness wins (inline) ✅
- [x] Rotor animation: divide by pole pairs (MotorCrossSection.tsx:42)
- [x] kw chip reads active-layer table (WindingSection.tsx)
- [x] Thermal prediction → warnings (step19 + compute-all); negative demag = error
- [x] Feasible default inputs (defaults.ts = small_drone; boot verified clean)
- [x] Delete dead step04-flux.ts / step13-curves.ts (CLAUDE.md list already omitted them)
- [x] .gitignore created (repo had NONE — node_modules/dist tracked! untrack pending commit decision), inline SVG favicon

## P1b — Geometry-2D / DXF correctness (Opus) ✅ (reviewed, 91/91 green)
- [x] DXF CW-arc normalization (+angle wrap to [0,360)) + 15-test DXF parser round-trip
- [x] Tooth-root circle moved STATOR_LAMI → non-cut REFERENCE layer
- [x] Air-gap reference at gap mid-radius (magnetInnerRadius added to MotorGeometry2D)
- [x] Tangent fillet arcs in buildSlotContour (tangency asserted 1e-9); SVG toothProfiles fillets → moved to P1 item
- [x] step09 body permeance: shoe/bottom endpoint widths (L_phase +10.8% default)
- [x] Cylindrical + radial clamp applies to slotDepthOverride
- Note: step02 A_fillet assumes 90° corner (real ~105°) → 0.27% slot-area error, accepted
- Follow-up → P3: constraints.slotDepthOverride.max (6.265) ≫ physical cap (1.706) — tighten

## P1 — Physics calibration (Opus) ✅ (reviewed + corrected + verified)
- [x] K_LEAK divisor + Fröhlich–Kennelly 3-pass saturation (mu_r(B), Bsat_T per steel); K_SAT removed
- [x] Φ1 fundamental linkage; integer turns/tooth; quantization warning
- [x] MY CORRECTION post-review: Bg1 = (4/π)·(Bg/embrace)·sin(eπ/2) — Bg is pitch-average, flat-top = Bg/e; turns 7→6/tooth, Bg1 1.03→1.21 T
- [x] Cogging: energy method ×K_COG=6e-3 calibrated → 2.97 mNm small_drone (was 1.2 µNm)
- [x] Demag: d-axis MMF (3/2)(4/π)(kw·N·Îq)/(2p); margin 53.5% default
- [x] kw phasor fallback + info warning; winding-layout kp added (15/16 table match; 24S22P sector-suboptimal noted)
- [x] Spec §14.4/5/6/8/9/13/14 updated; SVG tooth-root fillets mirrored (shared solveCornerFillets)
- [x] Presets retuned post-correction: small/medium/large AWG28, halbach AWG26, medium+halbach targetKv 1400; ALL 5 presets zero warnings, fills 49–57%
- [x] Defaults synced to small_drone (AWG28); boot verified clean, 128/128 tests

## P2 — Viz unification (Opus) ✅ (reviewed + playwright-verified)
- [x] Single math convention all components; d3.arc dropped; BONUS: fixed inverted sweep flag in contourToSvgPath (arcs bulged wrong way)
- [x] 65% factor deleted; coil bands from true tooth flanks (computeCoilBand); svg-angles tests assert coil-center == tooth-centroid
- [x] formatCompact/formatMm/formatTorqueNm; axis ticks, slider bounds, guide torques, sensitivity labels fixed
- [x] Slotless fill KPI "n/a"; callout labels re-anchored bottom-right (inline fix after clip found in screenshot)
- [x] Accurate/Schematic toggle: no rotation jump (verified visually)

## P3 — State hardening (Sonnet) ✅ (reviewed; 19 new tests)
- [x] Reducer clamps via clampInputsToConstraints (SET_FIELD + LOAD_PRESET); cross-field revalidation
- [x] normalize-inputs finite/sign guards (17 fields incl. supplyVoltage); per-entry version:1 persistence with legacy/v-unknown handling
- [x] Constraint maxima: Hs0+Hs1 ≤ 0.6·slotDepthMax; slotDepthOverride.max mirrors step02 cylindrical cap
- Residual gap (documented in code): simultaneous max toothWidthOverride + slotDepthOverride can still hit engine rescale — heuristic layer, accepted

## P4 — Test hardening (Sonnet) ✅ + my kw calculator correction
- [x] Golden hand-derived chain (17 tests); 2205/2806 datasheet rails
- [x] Km: constant-copper-volume invariance (<0.001%) + exact √N law; weakened 35% test removed
- [x] NUMERIC_FIELDS +24 fields; DXF round-trip already in P1b
- [x] MY CORRECTION post-review: computeWindingFactor rewritten — coil-EMF phasors (pitch inherent) + balanced allocation maximized over axis rotations; now reproduces ALL 16 2-layer table values EXACTLY (24S22P "outlier" was the old calculator's fault)
- [x] SLOT_POLE_SINGLE_LAYER data fixed: 24S20P/24S28P/36S42P 0.933→0.966, 24S22P 0.949→0.958; 9S* 1-layer marked viable:false (odd slots not constructible); step05 + picker chip handle non-viable
- Known limitation (documented in test): medium_drone R_phase 237 mΩ vs real 2806 ~40-70 mΩ — single-strand wire model; parallel-strand input → roadmap

## Final state: 148/148 tests, tsc clean, prod build OK, boot clean, all presets warning-free

## Decisions (defaults for unresolved Qs)
1. Integer turns/tooth (physical) + Kv-quantization warning.
2. Spec §14 edited where code more rigorous (approved in plan).
3. Negative demag = error warning only; no curve clipping (roadmap).
