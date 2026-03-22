# BLDC Physics Model Normalization and Validation Plan

## Summary
- Current repo scope is document-only: `BLDC_MOTOR_SIMULATOR_SPEC.md`, `Research_BLDC.md`, and `Plan.md`.
- Treat the current physics as non-ship-ready. The main blockers are mixed `Kv/Ke/Kt/I/V` conventions, a wrong magnet recoil/load-line formulation, a broken slotted-geometry path, and duplicate magnetic "truth" models.
- Use an analytical surface-PM outrunner model as the primary truth model, with FOC/PMSM equations as the canonical electrical basis.
- Keep weaker thermal, cogging, demag, and iron-loss outputs visible only as `heuristic` results with warnings, not as hard-validated physics.

## Key Changes
- Freeze one exact convention across all docs: `omega_m` is mechanical rad/s, `omega_e = p * omega_m`, internal electrical states use line-neutral phase peak quantities and dq peak quantities, and the canonical torque law is `T_e = (3/2) * p * lambda_m * i_q` for SPM with `L_d ~= L_q` and `i_d = 0` in v1.
- Stop using unlabeled `Kt = Ke_ll`. Displayed `Kv`, `Ke`, and any `Kt` values must be derived from the canonical model through explicit conversion helpers and must include their basis in the label.
- Replace ambiguous public fields in the spec/plan with basis-explicit fields: `lambdaM_WbTurn`, `kePhasePeak_VsPerRadMech`, `keLlRms_VsPerRadMech`, `kvLlRpmPerV`, `iqPeak_A`, `phaseResistance_Ohm`, and `phaseCurrentRms_A`.
- Add `confidence: validated | heuristic` to derived outputs that are not first-principles.
- Make the reluctance-plus-recoil-line model the only exposed magnetic source of truth for `Phi_pole`, `B_operating`, `H_operating`, and B-H visualization.
- Keep the closed-form `Bg = Br * lm / (lm + mu_r * g_eff)` relation only as an internal sizing seed or hidden diagnostic cross-check, never as a second public truth.
- Re-derive the magnet operating point from `B = Br_temp + mu_0 * mu_r * H`. Remove the current `H = -B / (mu_0 * mu_r)` form and remove the conflicting load-line formulas.
- Replace the ambiguous `airGapDiameter` concept with explicit `magnetInnerDiameter`, `statorOuterDiameter`, and `gapMeanDiameter`.
- Add `statorCenterBoreOD` as a secondary geometry input, defaulted by preset, so slot depth is derived from an actual inner-bore constraint instead of the current implicit fixed 6 mm bore.
- Keep `slotOpeningWidth` distinct from `slotWidth` in all geometry, Carter-coefficient, and cogging formulas.
- Remove the current DC-motor approximation `I = (V_dc - Ke * omega) / R_phase` and the synthetic `ratedRPM = 0.75 * noLoadRPM`.
- Use `V_phase_peak_available = V_dc / sqrt(3)` as the default ideal-SVPWM linear-region limit in v1.
- Generate torque-speed and efficiency curves by solving the voltage-limited `i_q` at `i_d = 0`, clamping by continuous current limit, and deriving torque from the canonical dq torque law.
- Rename "rated point" to "current operating point" unless a preset explicitly defines a rated duty point.
- Replace the current linear mechanical-loss rule with a simple `T_friction + B_visc * omega_m` heuristic, labeled `heuristic`.
- Keep thermal, iron-loss, skin-effect, demag-margin, and cogging outputs only with visible heuristic badges and assumption tooltips.
- Require steel-loss tables to carry model metadata: fit form, exponent(s), frequency unit, and flux-density basis, so Steinmetz coefficients are not treated as portable constants.
- Treat tabulated winding-factor data as authoritative for supported slot/pole/layer combinations.
- Rewrite the star-of-slots fallback around actual coil-side phasors and a single harmonic definition, so pole pairs are not double-counted.
- Downgrade slot-fill from a pass/fail physics validator to a manufacturability heuristic that includes slot liner, enamel/build factor, and shared slot occupancy.

## Test Plan
- Add regression checks that keep the three docs numerically and conventionally aligned.
- Add unit-consistency tests for `omega_m` vs `omega_e`, `lambda_m` to `Ke` conversions, and torque/current basis so no hidden `sqrt(3)` or `3/2` factors survive.
- Add B-H tests proving the operating point lies on the recoil line and moves correctly with temperature, air gap, and magnet thickness.
- Add geometry tests proving slot depth scales with `statorCenterBoreOD` and never collapses to a fixed 6 mm bore.
- Add performance tests proving no-load speed, base-speed transition, torque-speed monotonicity, and copper loss all use the same current convention.
- Add heuristic-output tests that verify `confidence=heuristic` is attached to thermal, demag, iron-loss, and cogging outputs.
- Add preset sanity tests where `Kv` and phase resistance are checked tightly against the canonical analytical model, while inductance, thermal, iron loss, and cogging are checked only against documented heuristic bands.

## Assumptions
- Scope is radial-flux surface-PM outrunner motors only in v1.
- Field weakening, IPM saliency, and axial-flux variants are out of scope for the first validated model.
- The product goal is an analytical engineering calculator/visualizer, not FEA.
- Canonical electrical basis is FOC/PMSM. Any future 6-step mode must be a separate derived mode with separate constants, not a reinterpretation of the same fields.
- Heuristic outputs remain in the product because you chose "show with warnings," but they must be visually separated from validated analytical outputs.
