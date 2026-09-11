# UX Blueprint — BLDC Interactive Guide & Designer

Design contract for the beginner-friendly BLDC design app. Written before UI code.

## Modes (header tabs)

1. **Learn** — guided chapter journey for complete beginners. Chapter list rail
   (left, collapsible on narrow) → chapter content (center prose) → live viz
   (right, sticky). Every chapter drives the SAME engine state: "Try this"
   nudges apply preset inputs so the viz always matches the text.
2. **Design** — the full dashboard (existing simulator view, upgraded):
   viz center stage, parameter rail, KPI strip, warnings inline.
3. **Explore** — existing dependency-graph design guide (kept as-is).

Mode switch preserves engine state (single source of truth in App).

## Viz-first layout rules

- The motor visualization is the largest element on every screen.
- 2D ⇄ 3D toggle lives ON the visualization (top-left segmented control),
  never buried in settings. 3D offers: orbit (drag), explode slider,
  cutaway toggle, labels toggle, spin toggle.
- Animation Lab (commutation / forces / flux / waveforms) is a first-class
  module in Design mode and embedded per-chapter in Learn mode.

## Progressive disclosure

- Beginner set (always visible): rotor config (outrunner/inrunner), topology
  (slotted/slotless), motor OD, stack length, target Kv, slots, poles,
  magnet thickness, air gap, supply voltage, preset picker.
- Advanced sections (collapsed by default): magnet grade/embrace/arrangement,
  wire & winding details, steel grade, slot profile overrides, temps.
- Learn mode exposes only the 2–4 sliders each chapter teaches.

## Instant feedback

- Every slider tick recomputes computeAll (<16 ms) and redraws — no apply
  buttons anywhere. Sliders show value + unit + auto ("auto: 2.3") when the
  engine auto-sizes an overridable field.

## Bidirectional part ↔ parameter linking

- Hovering any motor part (2D) shows a rich tooltip: name, plain-language
  role, its current dimensions, and *which sliders control it*.
- Hovering a slider label highlights the corresponding part(s) in the 2D
  view with a glow outline (highlightPart context: bell/housing, magnets,
  rotor yoke, air gap, teeth, windings, stator yoke, shaft).

## Explain, don't gate

- Every control: one-line "what happens if I increase this" hint under the
  label (visible in beginner set, tooltip in advanced).
- Every technical term in Learn: <Term> popover with glossary definition.

## Warnings are actionable

- Color-coded (error red / warning amber / info blue) banner stays, plus
  each warning names the fix ("reduce turns or thinner wire").

## Animation transport

- Shared transport bar: play/pause, speed (0.1×–2× of real electrical
  speed), single-step (one commutation sector), rotor angle scrubber.
- Respects prefers-reduced-motion: animations start paused.

## Safe defaults + forgiveness

- Boot = warning-free small_drone preset. Presets one click, grouped
  (Outrunners / Inrunners). Reset-to-preset button always visible.
- State persists to localStorage (existing per-entry versioned storage).

## Accessibility

- Sliders keyboard-operable (native input[type=range] focus ring kept).
- Contrast: text ≥ slate-300 on slate-900/800 surfaces.
- Responsive: ≥1280 three-column; 768–1280 two-column; <768 stacked,
  viz first.
