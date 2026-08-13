# BLDC Interactive Guide — Change Log vs. upstream `andrejvysny/BLDC@master`

Everything added/changed in this standalone build, organized for a later merge.
All 154 engine tests pass (`npm test`); production build clean (`npm run build`);
single-file artifact via `npm run build:single` → `dist-single/index.html`.

## 1. Engine: inrunner + slotless-inrunner support (NEW physics)

- `types/motor-inputs.ts` — new `rotorConfig: "outrunner" | "inrunner"` and
  `rotorODOverride: number | null` (inrunner rotor magnet OD; null = auto from
  pole-count-aware split ratio, see `inrunnerSplitRatioAuto`).
- `engine/steps/step02-geometry.ts` — split into `computeOutrunnerChain`
  (byte-identical outputs to upstream — golden tests untouched) and
  `computeInrunnerChain` (stator yoke at OD, slots opening toward the bore,
  slots+yoke partition the stator annulus, rotor = magnets on back-iron on
  shaft). New GeometryResult fields: `statorBoreDiameter` (gap-side stator
  diameter), `rotorYokeMeanDiameter` (config-aware), `shaftDiameter`,
  `rotorODActual`. Convention: `statorOuterDiameter` is now ALWAYS the true
  stator OD (identical value for outrunners, so nothing upstream breaks).
- `engine/steps/step10-reluctance.ts` — takes explicit `rotorYokeMeanDiameter`
  instead of deriving `magnetOD + h_ry` (which is wrong for inrunners).
- `engine/steps/step15-time-constants.ts` — inrunner rotor inertia branch
  (magnet ring + back-iron ring + solid shaft; per-component J).
- `engine/constraints.ts` — inrunner-aware slider ranges (`computeInrunnerConstraints`).
- `engine/geometry-2d.ts` — contour builders generalized to both radial
  directions: fillet solver derives its tangency sign from the radii ordering
  and tries both decomposition roots; `computeMotorGeometry2D` has an
  inrunner radii mapping. New `MotorGeometry2D` fields: `rotorConfig`,
  `shaftRadius`.
- `data/presets.ts` — new presets `inrunner_540` (3650-class, 9S6P 2-layer,
  kw 0.866, Kv 2926, warning-free) and `slotless_inrunner` (EC-22-class,
  6 coils/4 poles, Kv 706 vs Maxon EC-max 22's 701 rpm/V anchor, zero cogging,
  warning-free).
- `tests/engine/inrunner.test.ts` — 15 new tests: radial ordering invariants,
  chain consistency (gap preserved, annulus partition), preset health,
  datasheet anchors, 2D contour validity, constraint sanity, NaN sweep.
- Removed DXF export (`makerjs` was missing from committed node_modules and
  export is out of scope for the guide build).

## 2. Animations (NEW)

- `engine/electrical-state.ts` — pure commutation model: six-step (120°
  conduction table, sectors) + sinusoidal drive; trapezoidal back-EMF;
  current space-vector angle; normalized torque (shows six-step ripple);
  hall states; `describeSector`. Display convention documented in
  `components/animations/overlays.tsx` (rotor driven with −θe so gap field
  `Bg·trapezoid(p·φ − θe + 180)` is self-consistent with phase-A EMF).
- `components/animations/overlays.tsx` — SVG overlays for the cross-section:
  `CommutationGlow` (per-coil energization from windingLayout × currents;
  phase-belt version for slotless), `FieldVectors` (stator MMF arrow with
  true lead angle — hops ±30°e in six-step) + `RotorAxisArrow`,
  `ForceArrows` (tangential F = B·I per conductor + net torque arc),
  `FluxOverlay` (animated dashed flux loops per pole pair, width ∝ Bg,
  rendered in rotor frame), `GapFieldRing` (radial gap-field heatmap).
- `components/animations/WaveformScope.tsx` — live scope: back-EMF, phase
  currents, torque trace, sector gridlines, moving cursor.
- `components/animations/AnimationLab.tsx` — rAF-driven lab with transport
  (play/pause/step-one-sector/speed 0.25–4×), six-step ↔ sinusoidal, layer
  toggles, sector readout; respects prefers-reduced-motion; `compact` +
  `lockLayers` modes for Learn-chapter embeds.

## 3. 3D anatomy (NEW)

- `components/three/` — parametric Three.js model built from the exact
  geometry-2d lamination contours (Shape+Extrude), all four topology combos,
  copper coil bundles per tooth, magnets as arc segments, housing/bell,
  shaft, bearings; orbit controls, explode slider, quarter cutaway
  (clipping planes), CSS2D part labels, spin. Integrated as a 2D/3D switch
  in `GeometryModule` and in Learn chapters.

## 4. Learn mode (NEW)

- `learn/chapter-types.ts` + `learn/chapters.ts` — 12-chapter beginner
  curriculum (~6,900 words) with 31-term glossary, per-chapter live viz
  binding, chapter preset inputs, "Try this" experiments with one-click
  apply, key takeaways.
- `components/learn/LearnView.tsx` — chapter rail with progress
  (localStorage), markdown-lite renderer with glossary popovers, callouts,
  per-chapter spotlight sliders, prev/next, final hand-off to Design mode.
- `App.tsx` / `Header.tsx` — three tabs: Learn / Design / Design Guide.

## 5. UX

- Rotor config toggle (Outrunner/Inrunner) with change-preview dialog;
  inrunner-aware labels (Housing Thickness), auto/override Rotor OD row.
- "What happens if" hints on key sliders; DimensionLines air-gap callout
  made config-aware; MotorCrossSection restructured (rotating group per
  config, stationary housing for inrunners, shaft with keyway mark,
  overlay slots for animation layers).
- `UX_BLUEPRINT.md` — the design contract.

## Known limitations (documented)

- Single-strand wire model overstates R for low-turn motors (upstream
  limitation; parallel-strand input remains on the roadmap).
- Slotless winding factor uses the coil-count table convention rather than
  a rhombic-belt model (research suggests kw ≈ 0.866 belt — matches the
  6-coil/4-pole preset).
- Bidirectional slider→part hover highlighting is designed in
  UX_BLUEPRINT.md but not yet implemented (part→tooltip direction exists).
- Inrunner physics is analytically derived + literature-anchored but has
  no upstream golden-value history yet; treat FEA as the final check.
