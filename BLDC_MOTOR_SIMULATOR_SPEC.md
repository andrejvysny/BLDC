# BLDC Outrunner Motor Design Simulator — Technical Specification

**Version:** 1.0
**Target:** React single-file artifact (`.jsx`) for Claude.ai rendering
**Companion document:** `BLDC_RESEARCH.md` — "Outrunner BLDC Motor Electromagnetic Design: A Complete Engineering Reference"

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture & Technology](#2-architecture--technology)
3. [State Management & Data Flow](#3-state-management--data-flow)
4. [Module Breakdown for Parallel Implementation](#4-module-breakdown-for-parallel-implementation)
5. [Module A — Physics Engine (Calculation Core)](#5-module-a--physics-engine)
6. [Module B — UI Layout & Input Controls](#6-module-b--ui-layout--input-controls)
7. [Module C — Motor Cross-Section SVG Visualization](#7-module-c--motor-cross-section-svg)
8. [Module D — B-H Curve & Operating Point Visualization](#8-module-d--bh-curve--operating-point)
9. [Module E — Performance Curves (Torque/Speed/Efficiency)](#9-module-e--performance-curves)
10. [Module F — Reluctance Network Diagram](#10-module-f--reluctance-network-diagram)
11. [Module G — Electronics & System Diagram](#11-module-g--electronics--system-diagram)
12. [Module H — Presets & Wire Database](#12-module-h--presets--wire-database)
13. [Derived Outputs & Results Panel](#13-derived-outputs--results-panel)
14. [Formula Reference (All Equations)](#14-formula-reference)
15. [Interaction Behavior & Edge Cases](#15-interaction-behavior--edge-cases)
16. [Visual Design System](#16-visual-design-system)
17. [Implementation Order & Agent Assignment](#17-implementation-order--agent-assignment)
18. [Acceptance Criteria](#18-acceptance-criteria)

---

## 1. Project Overview

### 1.1 Purpose

An interactive, single-page, fully reactive BLDC outrunner motor design calculator/simulator. The user sets primary inputs (Motor OD, Target Kv, Slot/Pole combination) and ALL downstream electromagnetic parameters recalculate in real-time. Includes rich SVG/Canvas visualizations of motor geometry, magnetic circuit, performance curves, and system electronics.

### 1.2 Target User

Engineers with working knowledge of electromagnetics, motor physics, and power electronics. NOT a tutorial tool — no hand-holding tooltips or beginner explanations. Dense, information-rich interface. Assume the user understands terms like "reluctance," "winding factor," "Steinmetz equation," "Carter coefficient," etc.

### 1.3 Core Interaction Model

**Single-page dashboard** — all sections visible simultaneously, live-updating. When ANY input changes, EVERY dependent value and visualization updates instantly (no "Calculate" button). The tool must feel like a live spreadsheet where changing one cell ripples through everything.

### 1.4 Topology Support

Both **slotted** and **slotless** stator configurations via a prominent toggle switch. When topology changes, all calculations and visualizations adapt — effective air gap changes, cogging torque zeroes out (slotless), inductance recalculates, cross-section diagram redraws, etc.

### 1.5 Key Non-Functional Requirements

- **Single `.jsx` file** — must render as a Claude.ai React artifact
- **No external API calls** — all calculations run client-side
- **No localStorage** — all state in React `useState`/`useReducer`
- **Available libraries:** React, Tailwind CSS (utility classes only), recharts, lucide-react, lodash, d3, mathjs
- **Responsive-ish:** Optimize for ~1200px+ width viewport (artifact panel). Don't target mobile.
- **Performance:** Must recalculate the entire physics engine on every input change without perceptible lag (<16ms for calculations, rendering separate)

---

## 2. Architecture & Technology

### 2.1 Technology Stack

```
Framework:     React (functional components + hooks)
Styling:       Tailwind CSS utility classes (pre-defined, no compiler)
Charts:        recharts (LineChart, AreaChart, ComposedChart)
Icons:         lucide-react
Math:          Native JS (no mathjs needed for these formulas)
SVG:           Inline JSX SVG elements (motor cross-section, reluctance diagram, electronics diagram)
State:         useReducer for centralized state, useMemo for derived calculations
```

### 2.2 Component Tree (Conceptual)

```
<App>
  ├── <Header>                    — Title, topology toggle, preset selector
  ├── <MainGrid>                  — CSS Grid layout, 2-3 columns
  │   ├── <InputPanel>            — All primary + secondary inputs
  │   │   ├── <DimensionsSection>
  │   │   ├── <MagnetSection>
  │   │   ├── <WindingSection>
  │   │   ├── <StatorSection>
  │   │   └── <OperatingSection>
  │   ├── <VisualizationPanel>    — All diagrams
  │   │   ├── <MotorCrossSection> — SVG
  │   │   ├── <BHCurve>           — recharts or SVG
  │   │   ├── <ReluctanceNetwork> — SVG
  │   │   └── <ElectronicsDiagram>— SVG
  │   └── <ResultsPanel>         — All derived outputs + performance curves
  │       ├── <KeyResults>        — Kt, Ke, Kv, Km, R, L, η
  │       ├── <PerformanceCurves> — recharts
  │       ├── <LossBreakdown>     — recharts (pie or bar)
  │       └── <ThermalEstimate>
  └── <Footer>                    — Warnings, notes
```

### 2.3 File Structure Mental Model

Even though everything ships as ONE `.jsx` file, structure it internally with clear section comments:

```javascript
// ============================================================
// SECTION 1: CONSTANTS & DATA TABLES (wire AWG, magnet grades, steel grades)
// SECTION 2: PHYSICS ENGINE (all calculation functions, pure, no side effects)
// SECTION 3: SVG COMPONENTS (MotorCrossSection, ReluctanceNetwork, ElectronicsDiagram)
// SECTION 4: CHART COMPONENTS (BHCurve, PerformanceCurves, LossBreakdown)
// SECTION 5: INPUT COMPONENTS (sliders, dropdowns, number inputs)
// SECTION 6: RESULTS DISPLAY COMPONENTS
// SECTION 7: MAIN APP COMPONENT (state, layout, wiring)
// ============================================================
```

---

## 3. State Management & Data Flow

### 3.1 Primary Inputs (User Controls Directly)

These are the "anchor" parameters. The user sets these; everything else derives from them.

| Parameter | Type | Default | Range | Unit |
|-----------|------|---------|-------|------|
| `motorOD` | number (slider + input) | 28 | 15–100 | mm |
| `targetKv` | number (slider + input) | 2500 | 100–10000 | RPM/V |
| `slotCount` | select | 12 | [3,6,9,12,15,18,24] | — |
| `poleCount` | select | 14 | [4,6,8,10,12,14,16,18,20,22,24,28] | — |
| `topology` | toggle | "slotted" | ["slotted", "slotless"] | — |
| `supplyVoltage` | number | 22.2 | 3.7–55.5 | V (preset as xS LiPo) |

### 3.2 Secondary Inputs (User Can Adjust, But Have Sensible Defaults)

| Parameter | Type | Default | Range | Unit |
|-----------|------|---------|-------|------|
| `magnetGrade` | select | "N52SH" | see magnet table | — |
| `magnetThickness` | number | 2.5 | 0.5–6.0 | mm |
| `magnetEmbrace` | slider | 0.85 | 0.5–0.95 | ratio |
| `airGap` | number | 0.5 | 0.2–2.0 | mm |
| `stackLength` | number | 7 | 2–50 | mm |
| `wireGauge` | select (AWG) + manual override | "AWG24" | AWG10–AWG36 | — |
| `wireOverrideEnabled` | boolean | false | — | — |
| `wireDiameterOverride` | number | null | 0.05–3.0 | mm |
| `fillFactor` | slider | 0.40 | 0.20–0.78 | ratio |
| `bellThickness` | number | 1.5 | 0.5–3.0 | mm |
| `steelGrade` | select | "M19_035" | see steel table | — |
| `currentDensity` | number | 12 | 3–30 | A/mm² |
| `ambientTemp` | number | 25 | -20–50 | °C |
| `operatingTemp` | number | 80 | 40–150 | °C |
| `windingLayers` | select | 1 | [1, 2, 3] | — |
| `slotOpeningWidth` | number | 2.0 | 0.5–5.0 | mm |
| `windingThickness` (slotless only) | number | 2.0 | 0.5–5.0 | mm |

### 3.3 Derived Outputs (Computed, Read-Only)

All outputs below are computed by the physics engine as pure functions of the inputs above. Group them into sections for display:

**Geometry:**
- `statorOD`, `statorBoreOD`, `rotorBackIronThickness`, `statorYokeThickness`
- `toothWidth`, `slotDepth`, `slotArea`, `slotPitch`
- `airGapDiameter`, `effectiveAirGap` (includes Carter coefficient for slotted, winding thickness for slotless)

**Magnetics:**
- `Br_at_temp`, `Hci_at_temp` (temperature-derated magnet properties)
- `carterCoefficient` (1.0 for slotless)
- `airGapFluxDensity_Bg`, `fundamentalBg1`
- `fluxPerPole`, `totalFlux`
- `reluctance_magnet`, `reluctance_airgap`, `reluctance_tooth`, `reluctance_yoke_stator`, `reluctance_yoke_rotor`
- `magnetOperatingPoint_B`, `magnetOperatingPoint_H`

**Winding:**
- `turnsPerPhase`, `turnsPerTooth`
- `windingFactor` (kw = kp × kd × ks)
- `phaseResistance` (at operating temp)
- `phaseInductance`
- `wireCurrentCapacity`
- `maxContinuousCurrent`

**Motor Constants:**
- `Ke_phase` (V·s/rad)
- `Ke_ll` (V·s/rad, line-to-line)
- `Kt` (N·m/A)
- `Kv_actual` (RPM/V — should closely match target)
- `Km` (N·m/√W)

**Performance (at operating point):**
- `noLoadRPM`
- `maxTorque`
- `maxPower`
- `copperLoss`, `ironLoss`, `mechanicalLoss`, `totalLoss`
- `efficiency` (at rated current)
- `electricalTimeConstant`, `mechanicalTimeConstant`
- `skinDepth`
- `coggingTorqueEstimate` (zero for slotless)
- `demagMargin` (%)

**Thermal:**
- `thermalResistanceEstimate`
- `steadyStateTempRise`
- `maxContinuousPower`

### 3.4 Data Flow Diagram

```
[Primary Inputs] ──────────────────────────┐
                                           ▼
[Secondary Inputs] ──► [Physics Engine] ──► [Derived State Object]
                           │                     │
                           │                     ├──► [Results Panel]
                           │                     ├──► [Motor Cross-Section SVG]
                           │                     ├──► [B-H Curve Chart]
                           │                     ├──► [Performance Curves]
                           │                     ├──► [Reluctance Diagram]
                           │                     └──► [Electronics Diagram]
                           │
                  (pure function, runs on
                   every input change via
                   useMemo dependency array)
```

### 3.5 State Implementation

```javascript
// Use useReducer for all inputs (one dispatch handles any input change)
const [inputs, dispatch] = useReducer(inputReducer, defaultInputs);

// Use useMemo for the entire derived state (recalculates when inputs change)
const derived = useMemo(() => computeAll(inputs), [inputs]);

// The computeAll() function is the physics engine — it takes the full
// inputs object and returns the full derived object. It's a PURE FUNCTION.
```

---

## 4. Module Breakdown for Parallel Implementation

Each module below can be implemented independently. They share interfaces through the `inputs` and `derived` objects defined in Section 3. Agents should implement modules as self-contained functions/components that accept props matching these interfaces.

```
┌─────────────────────────────────────────────────────────┐
│                   PARALLEL AGENTS                       │
│                                                         │
│  Agent 1: Module A (Physics Engine)                     │
│  Agent 2: Module B (UI Layout) + Module H (Data Tables) │
│  Agent 3: Module C (Cross-Section SVG)                  │
│  Agent 4: Module D (B-H Curve) + Module E (Perf Curves) │
│  Agent 5: Module F (Reluctance) + Module G (Electronics) │
│                                                         │
│  Final Assembly Agent: Combines all modules into one    │
│  .jsx file, wires state, tests interactions             │
└─────────────────────────────────────────────────────────┘
```

**Critical contract:** All modules communicate ONLY through the `inputs` and `derived` objects. No module directly reads another module's internal state. The physics engine (Module A) is the single source of truth for all computed values.

---

## 5. Module A — Physics Engine

### 5.1 Responsibility

A single pure function `computeAll(inputs) → derived` that takes the complete input state and returns the complete derived state. Zero side effects. Zero React dependencies. Just math.

### 5.2 Calculation Order (Dependencies)

The calculations MUST execute in this order because each step depends on previous results:

```
Step 1:  Resolve magnet properties at temperature
           → Br_temp, Hci_temp
Step 2:  Compute geometry chain (outside-in)
           → statorOD, boreDiameter, airGapDiameter, toothWidth, slotDimensions, yokeThicknesses
Step 3:  Compute Carter coefficient (slotted) or effective gap (slotless)
           → k_carter, g_effective
Step 4:  (REMOVED) Air gap flux density is no longer a standalone step. The
         step-10 reluctance network is the single canonical flux path; Bg,
         Bg1_fundamental, fluxPerPole and fluxFundamentalPerPole are read back
         from it. See §14.4. Step 10 therefore runs BEFORE steps 5-9 in the
         implementation, even though the numbering is kept for continuity.
Step 5:  Winding factor
           → kp, kd, ks, kw
Step 6:  Turns from target Kv
           → turnsPerPhase, turnsPerTooth
Step 7:  Wire check (does required turns fit the slot?)
           → wireArea, slotFillCheck (pass/fail + margin)
Step 8:  Motor constants
           → Ke, Kt, Kv_actual, Km
Step 9:  Resistance and inductance
           → R_phase, L_phase (gap + slot + end-winding components)
Step 10: Reluctance circuit — the canonical flux path (runs before steps 5-9)
           → R_magnet, R_gap, R_tooth, R_yoke_s, R_yoke_r, total_reluctance,
             F_magnet, Phi_pole (leakage- and saturation-corrected) → Bg, Bg1
Step 11: Magnet operating point for B-H visualization
           → B_op, H_op, load_line_slope
Step 12: Loss calculations
           → P_copper, P_iron (Steinmetz), P_mech, P_total
Step 13: (FOLDED INTO STEP 12) Performance curves are generated by the shared
         operating-point solver so every sampled point uses the same PMSM
         voltage equation as the continuous operating point.
           → torque_vs_speed[], power_vs_speed[], efficiency_vs_speed[], current_vs_speed[]
Step 14: Thermal estimates
           → R_thermal, deltaT, maxContinuousCurrent
Step 15: Electrical/mechanical time constants
           → tau_e, tau_m
Step 16: Skin depth
           → delta_skin
Step 17: Demagnetization margin
           → demagMargin_percent
Step 18: Cogging torque estimate
           → coggingTorque (0 for slotless)
Step 19: Validation / warnings
           → warnings[] (e.g., "Tooth saturated above 1.8T", "Fill factor exceeded", "Demagnetization risk")
```

### 5.3 Formula Specification

**ALL formulas are defined in Section 14 (Formula Reference) below.** The physics engine must implement every formula listed there. The companion research document provides the theoretical derivation; Section 14 provides the implementation-ready equations with exact variable names matching the state object.

### 5.4 Performance Curve Generation

Generate arrays of data points for recharts. For each chart, sweep one variable while holding others at the current operating point:

**Torque vs Speed curve:**
- X-axis: speed from 0 to noLoadRPM (50 points)
- Y-axis: torque = Kt × I, where I = (V - Ke×ω) / R at each speed
- Also plot: current vs speed on secondary Y-axis

**Efficiency vs Speed curve:**
- At each speed point: η = P_out / (P_out + P_cu(I) + P_iron(f) + P_mech)
- Show efficiency map as function of speed

**Loss breakdown (at rated operating point):**
- Pie/bar data: [copperLoss, ironLoss_hysteresis, ironLoss_eddy, mechanicalLoss]

### 5.5 Warnings System

The physics engine must return a `warnings: string[]` array. Check for:

```
- toothFluxDensity > 1.8  → "Stator tooth approaching saturation ({value}T)"
- yokeFluxDensity > 1.6   → "Stator yoke approaching saturation ({value}T)"
- fillFactorRequired > fillFactor → "Required fill factor ({value}) exceeds set value — turns won't fit"
- demagMargin < 15        → "Demagnetization margin only {value}% — consider higher coercivity grade"
- operatingTemp > magnetMaxTemp → "Operating temperature exceeds magnet thermal limit"
- Kv_actual deviates >5% from targetKv → "Achieved Kv ({value}) differs from target — adjust turns or geometry"
- skinDepth < wireDiameter/2 → "Significant skin effect — consider smaller wire or Litz"
- turnsPerTooth < 1       → "Less than 1 turn per tooth — increase Kv target or decrease motor size"
```

---

## 6. Module B — UI Layout & Input Controls

### 6.1 Overall Layout

```
┌──────────────────────────────────────────────────────────────────────┐
│ [HEADER: Title + Topology Toggle + Preset Dropdown]                 │
├─────────────────┬────────────────────────┬───────────────────────────┤
│                 │                        │                           │
│  INPUT PANEL    │  VISUALIZATION PANEL   │  RESULTS PANEL            │
│  (~280px wide)  │  (~450px wide)         │  (~400px wide)            │
│                 │                        │                           │
│  ┌───────────┐  │  ┌──────────────────┐  │  ┌─────────────────────┐  │
│  │ Dimensions│  │  │ Motor            │  │  │ Key Motor Constants │  │
│  │ Section   │  │  │ Cross-Section    │  │  │ Ke, Kt, Kv, Km, R  │  │
│  └───────────┘  │  │ (SVG)            │  │  │ L, η               │  │
│  ┌───────────┐  │  └──────────────────┘  │  └─────────────────────┘  │
│  │ Magnet    │  │  ┌──────────────────┐  │  ┌─────────────────────┐  │
│  │ Section   │  │  │ B-H Operating    │  │  │ Performance Curves  │  │
│  └───────────┘  │  │ Point            │  │  │ (recharts)          │  │
│  ┌───────────┐  │  └──────────────────┘  │  └─────────────────────┘  │
│  │ Winding   │  │  ┌──────────────────┐  │  ┌─────────────────────┐  │
│  │ Section   │  │  │ Reluctance       │  │  │ Loss Breakdown      │  │
│  └───────────┘  │  │ Network          │  │  │ (recharts bar/pie)  │  │
│  ┌───────────┐  │  └──────────────────┘  │  └─────────────────────┘  │
│  │ Stator    │  │  ┌──────────────────┐  │  ┌─────────────────────┐  │
│  │ Section   │  │  │ Electronics &    │  │  │ Geometry Summary    │  │
│  └───────────┘  │  │ System Diagram   │  │  │ Table               │  │
│  ┌───────────┐  │  └──────────────────┘  │  └─────────────────────┘  │
│  │ Operating │  │                        │  ┌─────────────────────┐  │
│  │ Conditions│  │                        │  │ Warnings            │  │
│  └───────────┘  │                        │  └─────────────────────┘  │
│                 │                        │                           │
├─────────────────┴────────────────────────┴───────────────────────────┤
│ [FOOTER: Design notes, slot/pole validity indicator]                │
└──────────────────────────────────────────────────────────────────────┘
```

### 6.2 Header Component

- **Title:** "BLDC Outrunner Motor Design Simulator" — compact, left-aligned
- **Topology toggle:** Prominent toggle/switch — "Slotted" | "Slotless" with visual indicator of active state. Use a segmented control style, not a checkbox.
- **Preset dropdown:** "Load Preset" dropdown button, right-aligned. Options from Module H presets.

### 6.3 Input Controls Design

Each input section has a **section title** (bold, small caps or uppercase, 11px) and groups related inputs.

**Input types:**

1. **Number input with slider:** For continuous parameters (motorOD, targetKv, magnetThickness, etc.)
   - Compact horizontal layout: `[Label] [─────●─────] [value] [unit]`
   - Slider and number input are bidirectionally linked
   - Number input is editable (type a value, slider moves)
   - Show min/max as faint text at slider ends

2. **Select dropdown:** For discrete choices (magnetGrade, wireGauge, slotCount, poleCount, steelGrade)
   - Compact `<select>` element with clear label

3. **Toggle/switch:** For topology, wireOverrideEnabled

4. **Conditional visibility:**
   - `windingThickness` input ONLY visible when `topology === "slotless"`
   - `slotOpeningWidth` input ONLY visible when `topology === "slotted"`
   - `wireDiameterOverride` input ONLY visible when `wireOverrideEnabled === true`
   - When AWG override is enabled, the AWG dropdown grays out

### 6.4 Input Sections Content

**Section: Dimensions**
- Motor OD (mm) — slider + input [15–100, step 0.5]
- Stack Length (mm) — slider + input [2–50, step 0.5]
- Air Gap (mm) — slider + input [0.2–2.0, step 0.05]
- Bell Thickness (mm) — slider + input [0.5–3.0, step 0.1]

**Section: Magnets**
- Magnet Grade — dropdown (N35, N42, N48, N52, N35SH, N42SH, N45SH, N52H, N52SH)
- Magnet Thickness (mm) — slider + input [0.5–6.0, step 0.1]
- Magnet Embrace — slider + input [0.50–0.95, step 0.01]

**Section: Winding**
- Target Kv (RPM/V) — slider + input [100–10000, step 10]
- Slot/Pole — two linked dropdowns: Slots [3,6,9,12,15,18,24] and Poles [4,6,8,10,12,14,16,18,20,22,24,28]
- Wire Gauge — dropdown (AWG10 through AWG36) + "Override" toggle + manual mm input
- Fill Factor — slider + input [0.20–0.78, step 0.01]
- Winding Layers — dropdown [1, 2, 3]

**Section: Stator**
- Steel Grade — dropdown (M19 0.35mm, M19 0.5mm, M27, M36, Arnon 5, Arnon 7)
- Slot Opening Width (mm) — slider + input [0.5–5.0, step 0.1] — SLOTTED ONLY
- Winding Thickness (mm) — slider + input [0.5–5.0, step 0.1] — SLOTLESS ONLY

**Section: Operating Conditions**
- Supply Voltage (V) — slider + input [3.7–55.5, step 0.1] — show "(xS LiPo)" label auto-calculated
- Current Density (A/mm²) — slider + input [3–30, step 0.5]
- Ambient Temperature (°C) — slider + input [-20–50, step 1]
- Operating Temperature (°C) — slider + input [40–150, step 5]

---

## 7. Module C — Motor Cross-Section SVG

### 7.1 What to Draw

A **radial cross-section** (looking down the motor axis) of the outrunner motor. This is the most important visualization — it gives immediate geometric intuition. Must be drawn to scale relative to its own elements (not absolute pixel scale, but proportional).

### 7.2 Elements to Render (outside → inside)

1. **Rotor bell** — thin outer ring (aluminum, light gray)
2. **Rotor back-iron** — ring inside bell (dark gray, steel)
3. **Magnets** — arc segments on inner surface of rotor, alternating N/S colors (red/blue). Count = poleCount. Arc span determined by magnetEmbrace. Gap between magnets visible.
4. **Air gap** — visible gap between magnets and stator (white/light)
5. **Stator teeth** — FOR SLOTTED: radial projections from stator yoke, count = slotCount. Tooth width proportional to calculated `toothWidth`.
6. **Slot openings** — gaps between tooth tips
7. **Winding coils** — colored fills in slots (3-phase: Phase A = red, Phase B = green, Phase C = blue). Show wire direction with dots (●) for current-into-page and crosses (×) for current-out-of-page.
8. **Stator yoke** — inner ring (back-iron, medium gray)
9. **Center bore** — empty center (white)

For **SLOTLESS topology:**
- No teeth — stator is a smooth ring (yoke only)
- Winding shown as a uniform annular ring between stator yoke OD and air gap, with 3-phase color indication

### 7.3 Dynamic Behavior

ALL dimensions must react to input changes:
- Change `motorOD` → entire diagram rescales
- Change `poleCount` → number of magnet segments changes
- Change `slotCount` → number of teeth changes
- Change `magnetThickness` → magnet ring thickness changes
- Change `magnetEmbrace` → magnet arc span changes
- Change `airGap` → gap width changes
- Toggle topology → teeth appear/disappear, winding representation changes

### 7.4 Annotations

Draw **dimension lines** (engineering drawing style) for key measurements:
- Motor OD
- Stator bore diameter
- Air gap length
- Magnet thickness
- Tooth width (one representative tooth)
- Stator yoke thickness
- Rotor back-iron thickness

Use thin lines with small arrowheads and rotated text labels showing the value in mm.

### 7.5 Technical Implementation

```javascript
// SVG viewBox should be computed from motorOD with margin
// All radii computed from derived state
// Use SVG <path> with arc commands for magnet segments
// Use SVG <line> or <path> for dimension lines
// Colors: use CSS variables for theme compatibility

function MotorCrossSection({ inputs, derived }) {
  const viewSize = 400; // px
  const margin = 40; // for dimension lines
  const scale = (viewSize - 2 * margin) / inputs.motorOD;
  // ... compute all radii from derived geometry, multiply by scale
}
```

### 7.6 SVG Sizing

- ViewBox: `0 0 480 480` (400 drawing area + 40 margin each side)
- Use transform to center at (240, 240)

---

## 8. Module D — B-H Curve & Operating Point

### 8.1 What to Show

The second-quadrant demagnetization curve for the selected magnet grade at operating temperature, with the magnet's operating point marked where the load line intersects the B-H curve.

### 8.2 Chart Specification

**Type:** recharts `ComposedChart` or custom SVG

**X-axis:** H (kA/m), ranging from −H_ci to 0. Negative direction (second quadrant). Label: "H (kA/m)"

**Y-axis:** B (T), ranging from 0 to B_r. Label: "B (T)"

**Lines to plot:**

1. **B-H curve at 20°C** — dashed line, gray. Linear from (0, Br) to (−Hci, 0) (simplified straight-line model for sintered NdFeB with μ_r ≈ 1.05)

2. **B-H curve at operating temperature** — solid line, blue. Temperature-derated Br and Hci values.

3. **Load line** — solid line, red. Passes through origin with slope = −μ₀ × A_m / (g_eff × A_g). Line from origin to intersection with B-H curve.

4. **Operating point** — large dot at intersection of load line and B-H curve at operating temperature. Label with (H_op, B_op) values.

5. **Knee point indicator** — if the operating point is close to the knee, highlight with a warning color (orange/red).

### 8.3 Dynamic Behavior

- Change magnet grade → curves shift
- Change temperature → temperature curve shifts (Br decreases, Hci decreases)
- Change air gap or magnet thickness → load line slope changes, operating point moves
- Change topology (slotted ↔ slotless) → effective air gap changes, load line rotates

### 8.4 Implementation Notes

- For simplified visualization, model the B-H curve as a straight line from (0, Br) to (−Hci, 0). This is accurate for modern sintered NdFeB above the knee.
- The load line slope in the B-H plane: slope = B/H = −μ₀ × l_m / g_eff (when plotted with B on Y and H on X)
- Operating point: B_op = Br × lm / (lm + μr × g_eff), H_op = −B_op / (μ₀ × μr)

---

## 9. Module E — Performance Curves

### 9.1 Torque-Speed Curve

**Chart type:** recharts `ComposedChart` with dual Y-axes

**X-axis:** Speed (RPM), 0 to noLoadRPM

**Y-axis left:** Torque (N·m or mN·m depending on scale)

**Y-axis right:** Current (A)

**Lines:**
1. Torque vs Speed — linear, from (0, T_stall) to (noLoadRPM, 0). Solid blue line.
2. Current vs Speed — linear, from (0, I_stall) to (noLoadRPM, I_no_load ≈ 0). Solid red line.
3. Continuous operating limit — horizontal dashed line at max continuous torque (thermal limit). Green dashed.
4. Rated operating point — single dot showing the intended operating point.

**Data generation:** 50 evenly spaced points from 0 to noLoadRPM.

At each speed ω:
```
back_emf = Ke_ll × ω
I = (V_dc - back_emf) / R_phase  (clamped to ≥ 0)
T = Kt × I
```

### 9.2 Efficiency vs Speed Curve

**Chart type:** recharts `AreaChart`

**X-axis:** Speed (RPM), 0 to noLoadRPM

**Y-axis:** Efficiency (%), 0 to 100

**Curve:** η(speed) computed at each point considering speed-dependent iron losses and load-dependent copper losses.

At each speed point:
```
I(ω) = (V_dc - Ke × ω) / R
P_out = T × ω = Kt × I × ω
P_cu = 3 × I² × R
P_iron = steinmetzLoss(f_electrical(ω))
P_mech = k_mech × ω  (small linear friction term)
η = P_out / (P_out + P_cu + P_iron + P_mech) × 100
```

Mark peak efficiency point with annotation.

### 9.3 Power vs Speed Curve

**Lines overlaid on the torque-speed chart or separate:**
- P_output vs Speed — parabolic curve, peaks at ~50% of no-load speed
- P_input vs Speed — for reference

### 9.4 Loss Breakdown

**Chart type:** recharts `BarChart` or `PieChart`

Show at the current operating point (rated speed and current):
- Copper loss (I²R) — in Watts
- Iron loss (hysteresis component) — in Watts
- Iron loss (eddy current component) — in Watts
- Mechanical loss — in Watts

Display total loss and efficiency as text annotation above/below chart.

---

## 10. Module F — Reluctance Network Diagram

### 10.1 What to Show

A schematic diagram of the per-pole magnetic equivalent circuit. This is an "electrical circuit" analogy where:
- MMF sources (magnets) = voltage sources
- Reluctances = resistors
- Flux = current

### 10.2 Elements

Draw as an SVG circuit diagram:

```
        ┌──[R_yoke_rotor]──┐
        │                   │
   [F_magnet]          [R_magnet]
        │                   │
        ├──[R_air_gap]──────┤
        │                   │
   [R_tooth]           [R_tooth]
        │                   │
        └──[R_yoke_stator]──┘
```

Each element shows:
- Symbol (resistor zigzag for reluctance, battery for MMF)
- Label (e.g., "R_gap")
- Computed value (e.g., "3.34 × 10⁶ A·t/Wb")

Show **flux value** flowing in the circuit (= Φ_pole) as a label on the circuit path.

### 10.3 Dynamic Behavior

All values update live. For slotless topology, R_tooth disappears from the diagram and R_air_gap increases (larger effective gap). Visually emphasize the dominant reluctance element (usually the magnet or air gap) with a thicker border or highlight color.

### 10.4 Layout

Vertical or horizontal circuit layout, compact enough to fit in ~350×250px.

---

## 11. Module G — Electronics & System Diagram

### 11.1 What to Show

A block diagram of the complete BLDC motor drive system. This is a high-level system architecture diagram, NOT a detailed schematic.

### 11.2 Blocks to Include

```
[Battery/PSU] ──► [ESC / Inverter] ──► [BLDC Motor]
     │                  │                    │
     │            [Gate Driver]         [Position Sensor]
     │                  │                    │
     │            [MCU / Controller] ◄───────┘
     │                  │
     │            [Current Sense]
     │
  [V_dc = {value}V]
```

### 11.3 Content of Each Block

**Battery/PSU block:**
- Show V_dc value
- Show "xS LiPo" designation (computed: cells = round(V_dc / 3.7))

**ESC / Inverter block:**
- Show 3-phase bridge topology (6 MOSFETs in H-bridge pairs)
- Label: "3-Phase Inverter"
- Show electrical frequency: f_e = RPM × p / 60

**Motor block:**
- Show wye-connected 3-phase winding symbol (3 coils meeting at star point)
- Label with motor constants: Kv, Kt, R

**Position sensor block:**
- Label: "Hall Sensors (3×)" for trapezoidal / "Encoder" for FOC
- Note: "120° electrical spacing"

**MCU/Controller block:**
- Label: "ESC MCU"
- Sub-labels: "6-step commutation" or "FOC (Field-Oriented Control)"

**Current sense block:**
- Label: "Shunt resistor" or "Current transformer"

### 11.4 Styling

- Clean block diagram with rounded rectangles
- Directional arrows showing power flow (thick) and signal flow (thin)
- Color code: power = red/black, signal = blue, ground = green
- SVG, approximately 400×300px

### 11.5 Dynamic Content

- V_dc value updates from input
- Motor constants displayed inside motor block update in real-time
- Electrical frequency updates with speed
- Battery cell count (xS) auto-computed

---

## 12. Module H — Presets & Wire Database

### 12.1 Magnet Grade Database

```javascript
const MAGNET_GRADES = {
  "N35":   { Br: 1.17, Hcb: 867, Hci: 955,  BHmax: 263, maxTemp: 80 },
  "N42":   { Br: 1.28, Hcb: 923, Hci: 955,  BHmax: 318, maxTemp: 80 },
  "N48":   { Br: 1.38, Hcb: 836, Hci: 875,  BHmax: 366, maxTemp: 80 },
  "N52":   { Br: 1.43, Hcb: 796, Hci: 875,  BHmax: 398, maxTemp: 80 },
  "N35SH": { Br: 1.17, Hcb: 867, Hci: 1592, BHmax: 263, maxTemp: 150 },
  "N42SH": { Br: 1.28, Hcb: 923, Hci: 1592, BHmax: 318, maxTemp: 150 },
  "N45SH": { Br: 1.32, Hcb: 950, Hci: 1592, BHmax: 342, maxTemp: 150 },
  "N52H":  { Br: 1.43, Hcb: 796, Hci: 1353, BHmax: 398, maxTemp: 120 },
  "N52SH": { Br: 1.43, Hcb: 796, Hci: 1592, BHmax: 398, maxTemp: 150 },
};
// Temperature coefficients (apply to ALL NdFeB grades):
// α_Br = -0.0011 per °C (relative to 20°C)
// β_Hci = -0.0055 per °C (relative to 20°C)
```

### 12.2 Wire AWG Database

```javascript
const AWG_TABLE = {
  "AWG10": { diameter_mm: 2.588, area_mm2: 5.261 },
  "AWG12": { diameter_mm: 2.053, area_mm2: 3.309 },
  "AWG14": { diameter_mm: 1.628, area_mm2: 2.081 },
  "AWG16": { diameter_mm: 1.291, area_mm2: 1.309 },
  "AWG18": { diameter_mm: 1.024, area_mm2: 0.823 },
  "AWG20": { diameter_mm: 0.812, area_mm2: 0.518 },
  "AWG22": { diameter_mm: 0.644, area_mm2: 0.326 },
  "AWG24": { diameter_mm: 0.511, area_mm2: 0.205 },
  "AWG26": { diameter_mm: 0.405, area_mm2: 0.129 },
  "AWG28": { diameter_mm: 0.321, area_mm2: 0.0810 },
  "AWG30": { diameter_mm: 0.255, area_mm2: 0.0510 },
  "AWG32": { diameter_mm: 0.202, area_mm2: 0.0320 },
  "AWG34": { diameter_mm: 0.160, area_mm2: 0.0201 },
  "AWG36": { diameter_mm: 0.127, area_mm2: 0.01267 },
};
// Copper resistivity at 20°C: ρ = 1.724e-8 Ω·m
// Temperature coefficient: α_Cu = 0.00393 per °C
```

### 12.3 Steel Grade Database

```javascript
const STEEL_GRADES = {
  "M19_035": { name: "M19 0.35mm", Bsat_T: 1.90, lossFactor_kh: 0.015, lossFactor_ke: 0.000025, thickness_mm: 0.35, stackingFactor: 0.95 },
  "M19_050": { name: "M19 0.50mm", Bsat_T: 1.90, lossFactor_kh: 0.018, lossFactor_ke: 0.000045, thickness_mm: 0.50, stackingFactor: 0.95 },
  "M27":     { name: "M27 0.35mm", Bsat_T: 1.85, lossFactor_kh: 0.020, lossFactor_ke: 0.000030, thickness_mm: 0.35, stackingFactor: 0.95 },
  "M36":     { name: "M36 0.50mm", Bsat_T: 1.80, lossFactor_kh: 0.025, lossFactor_ke: 0.000050, thickness_mm: 0.50, stackingFactor: 0.94 },
  "Arnon5":  { name: "Arnon 5 (0.127mm)", Bsat_T: 1.85, lossFactor_kh: 0.012, lossFactor_ke: 0.000008, thickness_mm: 0.127, stackingFactor: 0.90 },
  "Arnon7":  { name: "Arnon 7 (0.178mm)", Bsat_T: 1.85, lossFactor_kh: 0.013, lossFactor_ke: 0.000012, thickness_mm: 0.178, stackingFactor: 0.92 },
};
// Steinmetz: P_iron = kh × f × B^1.8 + ke × f² × B²  [W/kg]
// Density of silicon steel: 7650 kg/m³
// Bsat_T is the datasheet-typical saturation polarization Js of the base alloy —
// the asymptote of the B-H curve — and feeds ONLY the μ_r(B) knee of §14.9.
// The design working limits stay separate: B_TOOTH_MAX / B_YOKE_MAX = 1.5 T.
```

### 12.4 Motor Presets

```javascript
const PRESETS = {
  "2306_Racing": {
    label: "2306 Racing Quad (1700KV)",
    motorOD: 28.2, stackLength: 7, airGap: 0.5, bellThickness: 1.5,
    targetKv: 1700, slotCount: 12, poleCount: 14,
    magnetGrade: "N52SH", magnetThickness: 2.5, magnetEmbrace: 0.85,
    wireGauge: "AWG24", fillFactor: 0.42, windingLayers: 1,
    steelGrade: "M19_035", slotOpeningWidth: 2.0,
    supplyVoltage: 22.2, currentDensity: 15, operatingTemp: 80,
    topology: "slotted",
  },
  "2806_Gimbal": {
    label: "2806 Gimbal Motor (100KV)",
    motorOD: 33, stackLength: 8, airGap: 0.5, bellThickness: 1.5,
    targetKv: 100, slotCount: 12, poleCount: 14,
    magnetGrade: "N52", magnetThickness: 3.0, magnetEmbrace: 0.90,
    wireGauge: "AWG32", fillFactor: 0.45, windingLayers: 1,
    steelGrade: "M19_035", slotOpeningWidth: 1.5,
    supplyVoltage: 11.1, currentDensity: 5, operatingTemp: 50,
    topology: "slotted",
  },
  "5010_HeavyLift": {
    label: "5010 Heavy-Lift (360KV)",
    motorOD: 55.5, stackLength: 12, airGap: 0.7, bellThickness: 2.0,
    targetKv: 360, slotCount: 12, poleCount: 14,
    magnetGrade: "N42SH", magnetThickness: 3.5, magnetEmbrace: 0.83,
    wireGauge: "AWG20", fillFactor: 0.45, windingLayers: 1,
    steelGrade: "M19_050", slotOpeningWidth: 2.5,
    supplyVoltage: 22.2, currentDensity: 10, operatingTemp: 80,
    topology: "slotted",
  },
  "Custom_Slotless": {
    label: "Slotless 40mm (800KV)",
    motorOD: 40, stackLength: 10, airGap: 0.5, bellThickness: 1.5,
    targetKv: 800, slotCount: 12, poleCount: 14,
    magnetGrade: "N52SH", magnetThickness: 3.0, magnetEmbrace: 0.90,
    wireGauge: "AWG26", fillFactor: 0.35, windingLayers: 1,
    steelGrade: "M19_035", windingThickness: 2.0,
    supplyVoltage: 22.2, currentDensity: 10, operatingTemp: 70,
    topology: "slotless",
  },
};
```

### 12.5 Slot/Pole Combination Data

```javascript
const SLOT_POLE_DATA = {
  "3_4":   { kw: 0.866, lcm: 12, spp: 0.25,  symmetry: 3, viable: true },
  "6_4":   { kw: 0.866, lcm: 12, spp: 0.50,  symmetry: 6, viable: true },
  "6_8":   { kw: 0.866, lcm: 24, spp: 0.25,  symmetry: 6, viable: true },
  "9_6":   { kw: 0.866, lcm: 18, spp: 0.50,  symmetry: 3, viable: true },
  "9_8":   { kw: 0.945, lcm: 72, spp: 0.375, symmetry: 3, viable: true },
  "9_10":  { kw: 0.945, lcm: 90, spp: 0.30,  symmetry: 3, viable: true },
  "9_12":  { kw: 0.866, lcm: 36, spp: 0.25,  symmetry: 3, viable: true },
  "12_10": { kw: 0.933, lcm: 60, spp: 0.40,  symmetry: 6, viable: true },
  "12_14": { kw: 0.933, lcm: 84, spp: 0.286, symmetry: 6, viable: true },
  "12_16": { kw: 0.866, lcm: 48, spp: 0.25,  symmetry: 12, viable: true },
  "15_14": { kw: 0.951, lcm: 210, spp: 0.357, symmetry: 3, viable: true },
  "15_16": { kw: 0.951, lcm: 240, spp: 0.3125, symmetry: 3, viable: true },
  "18_16": { kw: 0.945, lcm: 144, spp: 0.375, symmetry: 6, viable: true },
  "18_20": { kw: 0.945, lcm: 180, spp: 0.30,  symmetry: 6, viable: true },
  "24_22": { kw: 0.949, lcm: 264, spp: 0.364, symmetry: 6, viable: true },
  "24_28": { kw: 0.933, lcm: 168, spp: 0.286, symmetry: 24, viable: true },
};

// If slotCount_poleCount key not found in table → show warning "Non-standard combination"
// and fall back to calculated kw using star-of-slots method, or set kw = 0.866 as safe default.
```

---

## 13. Derived Outputs & Results Panel

### 13.1 Key Motor Constants Display

Show as a prominent card/table at top of results panel:

```
┌─────────────────────────────────────────┐
│  KEY MOTOR CONSTANTS                    │
├────────────┬────────────────────────────┤
│ Kv (actual)│  {value} RPM/V            │
│ Kt         │  {value} mN·m/A           │
│ Ke (L-L)   │  {value} mV·s/rad         │
│ Km          │  {value} mN·m/√W          │
│ R (phase)  │  {value} mΩ  (@{temp}°C)  │
│ L (phase)  │  {value} μH               │
│ η (rated)  │  {value} %                │
│ No-load RPM│  {value} RPM              │
└────────────┴────────────────────────────┘
```

Color-code Kv_actual: green if within ±5% of target, yellow if 5–10%, red if >10%.

### 13.2 Geometry Summary Table

```
┌─────────────────────────────────────────┐
│  GEOMETRY                               │
├──────────────────┬──────────────────────┤
│ Stator OD        │  {value} mm          │
│ Stator bore      │  {value} mm          │
│ Air gap diameter │  {value} mm          │
│ Effective air gap│  {value} mm          │
│ Tooth width      │  {value} mm          │
│ Slot depth       │  {value} mm          │
│ Stator yoke      │  {value} mm          │
│ Rotor yoke       │  {value} mm          │
│ Carter coeff.    │  {value}             │
│ Turns/tooth      │  {value}             │
│ Turns/phase      │  {value}             │
│ Wire dia.        │  {value} mm          │
│ Fill factor req. │  {value}  {pass/fail}│
└──────────────────┴──────────────────────┘
```

### 13.3 Magnetic Parameters Table

```
┌─────────────────────────────────────────┐
│  MAGNETICS                              │
├──────────────────┬──────────────────────┤
│ Br (at temp)     │  {value} T           │
│ Hci (at temp)    │  {value} kA/m        │
│ Bg (air gap)     │  {value} T           │
│ Bg1 (fundamental)│  {value} T           │
│ Flux/pole        │  {value} mWb         │
│ Winding factor   │  {value}             │
│ Skin depth       │  {value} mm          │
│ Demag. margin    │  {value} %           │
│ Cogging torque   │  {value} mN·m        │
└──────────────────┴──────────────────────┘
```

### 13.4 Performance Summary

```
┌─────────────────────────────────────────┐
│  PERFORMANCE                            │
├──────────────────┬──────────────────────┤
│ Max torque       │  {value} N·m         │
│ Max power        │  {value} W           │
│ Max cont. current│  {value} A           │
│ Copper loss      │  {value} W           │
│ Iron loss        │  {value} W           │
│ Mech. loss       │  {value} W           │
│ Total loss       │  {value} W           │
│ τ_electrical     │  {value} ms          │
│ τ_mechanical     │  {value} ms          │
│ Temp. rise est.  │  {value} °C          │
└──────────────────┴──────────────────────┘
```

### 13.5 Warnings Display

At bottom of results panel. Each warning is a colored banner:
- **Red:** Critical (demagnetization risk, saturation >2.0T, temp over magnet limit)
- **Yellow:** Caution (fill factor tight, Kv mismatch, moderate saturation)
- **Blue:** Info (skin effect present but minor, etc.)

---

## 14. Formula Reference

**ALL equations the physics engine must implement.** Variables use the exact names from the state object (Sections 3.2 and 3.3).

### 14.1 Temperature-Derated Magnet Properties

```
Br_temp = Br × (1 + α_Br × (operatingTemp - 20))
Hci_temp = Hci × (1 + β_Hci × (operatingTemp - 20))

where α_Br = -0.0011, β_Hci = -0.0055
```

### 14.2 Geometry Chain (Outside → Inside)

```
rotorOD_inner = motorOD - 2 × bellThickness
rotorBackIronOD = rotorOD_inner
rotorBackIronThickness = Bg × magnetEmbrace × π × airGapDiameter / (4 × polePairs × B_ry_max)
  where B_ry_max = 1.2 [T], polePairs = poleCount / 2
  NOTE: This is iterative — use initial estimate airGapDiameter ≈ motorOD - 2×(bellThickness + 2 + magnetThickness + airGap)

magnetOD = rotorOD_inner - 2 × rotorBackIronThickness  [inner surface of back-iron]
magnetID = magnetOD - 2 × magnetThickness
airGapDiameter = magnetID - 2 × airGap  [≈ stator bore OD for slotted]

FOR SLOTTED:
  statorBoreOD = airGapDiameter
  slotPitch = π × statorBoreOD / slotCount
  toothWidth = Bg × slotPitch / (B_tooth_max × stackingFactor)
    where B_tooth_max = 1.5 [T]
  slotWidth = slotPitch - toothWidth
  statorYokeThickness = Bg × magnetEmbrace × π × airGapDiameter / (4 × polePairs × B_sy_max × stackingFactor)
    where B_sy_max = 1.5 [T]
  statorOD = statorBoreOD  [outer surface of teeth]
  statorID = statorBoreOD - 2 × (slotDepth + statorYokeThickness)

FOR SLOTLESS:
  statorBoreOD = airGapDiameter - 2 × windingThickness
  statorYokeThickness = Bg × magnetEmbrace × π × airGapDiameter / (4 × polePairs × B_sy_max × stackingFactor)
  statorOD = statorBoreOD  [outer surface, which is just the yoke ring OD]
  statorID = statorBoreOD - 2 × statorYokeThickness
```

### 14.3 Carter Coefficient (Slotted Only)

```
g_prime = airGap + magnetThickness / μ_r     where μ_r = 1.05
gamma = (slotOpeningWidth / g_prime)² / (5 + slotOpeningWidth / g_prime)
carterCoefficient = slotPitch / (slotPitch - gamma × g_prime)

effectiveAirGap_slotted = carterCoefficient × airGap
effectiveAirGap_slotless = airGap + windingThickness
```

### 14.4 Air Gap Flux Density

There is no standalone flux step. The reluctance network of §14.9 is the single
canonical flux path: it already carries the inter-pole leakage divisor and it
solves iron permeability against saturation, so the old closed-form
`Bg = Br·lm/(lm + μ_r·g·k_sat)/k_leak` divider — and the `k_sat` constant it
used — are gone. Everything downstream reads back from the network:

```
Phi_pole = <from §14.9 reluctance network, leakage- and saturation-corrected>  [Wb]

A_gap = (π × airGapDiameter / poleCount) × (stackLength / 1000)   [m², full pole pitch]
Bg    = Phi_pole / A_gap                                          [T]

Bg1 = (4/π) × Bg × sin(magnetEmbrace × π / 2)   [peak fundamental]

// Peak FUNDAMENTAL flux per pole — the quantity linked by the winding
tau_p = π × (airGapDiameter / 1000) / poleCount                   [m]
fluxFundamentalPerPole = (2/π) × Bg1 × tau_p × (stackLength / 1000)  [Wb]
```

`fluxPerPole` (= `Phi_pole`, the pole average) remains the basis for tooth and
yoke iron sizing and for the reluctance-network display.
`fluxFundamentalPerPole` is what §14.6 links into λ_m.

NOTE: `Bg` is read as the peak working gap flux density throughout the model —
`Bg1`, `B_tooth` and `B_yoke` all treat it that way. A stricter treatment would
separate the pole-pitch average from the peak under the magnet arc; that
distinction is deliberately not modelled here.

### 14.5 Winding Factor

```
key   = `${slotCount}S${poleCount}P`
table = windingLayers === 1 ? SLOT_POLE_SINGLE_LAYER : SLOT_POLE_DATA

if (table[key]) {
  windingFactor = table[key].kw
} else {
  // No flat 0.866 fallback — solve it. Star-of-slots phasor summation over the
  // phase-A slots gives the distribution factor; double-layer tooth coils span
  // one slot pitch and pick up a pitch factor on top:
  //   kd = |Σ_k s_k · e^{j·h·k·α_e}| / (number of phase-A slots),  α_e = 2πp/Q
  //   kp = layers === 1 ? 1 : |sin(h × π × p / Q)|
  //   windingFactor = kd × kp
  // Verified against SLOT_POLE_DATA: 12S14P -> 0.933 (2-layer), 0.966 (1-layer).
  // The result is surfaced as an info-level warning so the user knows the
  // combination was not tabulated.
}

LCM_cogging = lcm(slotCount, poleCount)
```

### 14.6 Turns Calculation from Target Kv

The model uses ONE electrical basis end to end: λ_m is the PEAK fundamental PM
flux linkage per phase, Ke is quoted line-to-line RMS per mechanical rad/s, and
the conversion between them is √(3/2) — √3 for phase→line and 1/√2 for
peak→RMS — not the bare √3 an amplitude-basis derivation would give.

```
polePairs = poleCount / 2

// Target Ke from Kv (line-to-line RMS volts per mechanical rad/s)
ke_ll_rms_target = 60 / (2 × π × targetKv)

// RMS-consistent phase→line conversion
lambda_target = ke_ll_rms_target / (polePairs × √(3/2))

// lambda_m = N_ph × kw × Phi_1  — the FUNDAMENTAL flux of §14.4, not Phi_pole
turnsPerPhaseRequired = lambda_target / (fluxFundamentalPerPole × windingFactor)

// Quantize on the TOOTH: every coil of a phase carries the same whole turns
coilsPerPhase = slotCount / 3
turnsPerTooth = max(round(turnsPerPhaseRequired / coilsPerPhase), 1)
turnsPerPhase = turnsPerTooth × coilsPerPhase     [always an exact multiple]

// Recalculate the actual constants from the quantized turns
lambda_m       = turnsPerPhase × fluxFundamentalPerPole × windingFactor
ke_phase_peak  = polePairs × lambda_m
ke_ll_rms      = ke_phase_peak × √(3/2)
Kv_actual      = 60 / (2 × π × ke_ll_rms)

Kt_iq_peak   = 1.5 × polePairs × lambda_m   [N·m per peak q-axis amp]
Kt_phase_rms = √(3/2) × polePairs × lambda_m = ke_ll_rms  [N·m per phase RMS amp]

// If quantization moves Kv by more than 5%, emit a warning naming the
// fractional turn count that was actually required.
if (|Kv_actual - targetKv| / targetKv > 0.05) warn(...)
```

### 14.7 Wire & Slot Fill Check

```
// Wire properties
if (wireOverrideEnabled) {
  wireDiameter = wireDiameterOverride
  wireArea = π × (wireDiameter/2)²
} else {
  wireDiameter = AWG_TABLE[wireGauge].diameter_mm
  wireArea = AWG_TABLE[wireGauge].area_mm2
}

// Current capacity
wireCurrentCapacity = wireArea × currentDensity   [A]
maxContinuousCurrent = wireCurrentCapacity  [limited by thermal, not wire alone]

// Slot fill check (slotted only)
FOR SLOTTED:
  slotDepth = (calculated from geometry — remaining radial space after yoke)
    slotDepth = (statorBoreOD / 2) - statorYokeThickness - (statorID / 2)
    OR more precisely: available radial depth = (statorBoreOD - 2×statorYokeThickness - centerBoreOD) / 2
    Simplification: slotDepth ≈ (statorBoreOD / 2 - statorYokeThickness) × 0.5
    Better: derive from the constraint that the slot area must fit the wire

  slotArea = slotDepth × slotWidth  [approximate, rectangular]
  copperAreaRequired = turnsPerTooth × windingLayers × (π/4 × wireDiameter²)
  fillFactorRequired = copperAreaRequired / slotArea
  slotFillOK = fillFactorRequired <= fillFactor

FOR SLOTLESS:
  // No slots, but winding must fit in the annular winding space
  windingCrossSectionArea = windingThickness × stackLength  [per coil side, approximate]
  // Less critical — report but don't hard-fail
```

### 14.8 Resistance and Inductance

```
// Mean turn length (mm → m for calculation, return as Ω)
FOR SLOTTED:
  activeLength = stackLength  [mm]
  endTurnLength = π × (toothWidth + slotWidth) / 2  [mm, per side]
  meanTurnLength = 2 × activeLength + 2 × endTurnLength  [mm]

FOR SLOTLESS:
  activeLength = stackLength
  endTurnLength = π × (windingThickness + 5) / 2  [mm, approximate per side]
  meanTurnLength = 2 × activeLength + 2 × endTurnLength

totalWireLength_per_phase = coilsPerPhase × turnsPerTooth × meanTurnLength  [mm]
totalWireLength_m = totalWireLength_per_phase / 1000  [m]

ρ_Cu_at_temp = 1.724e-8 × (1 + 0.00393 × (operatingTemp - 20))  [Ω·m]

R_phase = ρ_Cu_at_temp × totalWireLength_m / (wireArea × 1e-6)  [Ω]
  NOTE: wireArea is in mm², convert to m²

// Motor constant — referenced to TOTAL three-phase copper loss, not one phase.
// P_cu = 3 · I_phase,rms² · R_phase and T = Kt_phase_rms · I_phase,rms, so
//   Km = T / √P_cu = Kt_phase_rms / √(3 · R_phase)   [N·m/√W]
// Quoting Kt/√R instead would overstate Km by √3; both conventions exist in the
// literature, this model commits to the 3-phase one everywhere.
Km = Kt_phase_rms / √(3 × R_phase)  [N·m/√W]

// Phase inductance
FOR SLOTTED:
  r_g = airGapDiameter / 2 / 1000  [m]
  L_eff = stackLength / 1000  [m]
  Ns = turnsPerPhase
  L_gap = (6 × μ₀ × r_g × L_eff × Ns² × windingFactor²) / (π × polePairs² × effectiveAirGap/1000)
  
  // Slot leakage permeance — 3-region semi-closed slot, NOT a plain rectangle.
  // The slot is walked from the bore inward: parallel isthmus, wedge taper,
  // then the tapered body down to the slot bottom.
  bodyDepth = max(slotDepth - slotIsthmusHeight - slotWedgeHeight, 0)

  λ_isthmus = slotIsthmusHeight / slotOpeningWidth
  λ_wedge   = 2 × slotWedgeHeight / (slotOpeningWidth + slotWidthAtShoe)
  // The body spans shoe -> slot bottom, so it is averaged over its TWO true
  // endpoint widths. On an outrunner the slot narrows toward the yoke, so this
  // average is smaller than the bore width and the leakage term correspondingly
  // larger. slotWidth (at the bore) is only a degenerate-geometry fallback.
  λ_body    = bodyDepth / (3 × (slotWidthAtShoe + slotWidthAtBottom) / 2)

  λ_slot = λ_isthmus + λ_wedge + λ_body
  L_slot = μ₀ × turnsPerTooth² × (stackLength/1000) × λ_slot × coilsPerPhase

  L_end = 0.15 × (L_gap + L_slot)  [end-winding ≈ 15% of total]

  L_phase = L_gap + L_slot + L_end

FOR SLOTLESS:
  L_gap = (6 × μ₀ × r_g × L_eff × Ns² × windingFactor²) / (π × polePairs² × effectiveAirGap/1000)
  L_slot = 0  [no slots]
  L_end = 0.15 × L_gap
  L_phase = L_gap + L_end

where μ₀ = 4π × 10⁻⁷ H/m
```

### 14.9 Reluctance Circuit

```
// All in SI (m, T, A/m, H)
μ₀ = 4 × π × 1e-7

// Convert mm to m
lm = magnetThickness / 1000
g_eff = effectiveAirGap / 1000
Lstk = stackLength / 1000
Dg = airGapDiameter / 1000

// Area per pole
A_magnet = magnetEmbrace × (π × Dg / poleCount) × Lstk
A_gap = (π × Dg / poleCount) × Lstk

R_magnet = lm / (μ₀ × 1.05 × A_magnet)
R_airgap = g_eff / (μ₀ × A_gap)

FOR SLOTTED:
  A_tooth = (toothWidth/1000) × Lstk × stackingFactor
  l_tooth = slotDepth / 1000
  R_tooth = l_tooth / (μ₀ × μ_tooth × A_tooth)

FOR SLOTLESS:
  R_tooth = 0

h_sy_m = statorYokeThickness / 1000
h_ry_m = rotorBackIronThickness / 1000
D_sy_mean = (statorBoreOD/1000 - h_sy_m)  [approximate mean diameter]
D_ry_mean = (magnetOD/1000 + h_ry_m)      [approximate mean diameter]

R_yoke_stator = (π × D_sy_mean / (4 × polePairs)) / (μ₀ × μ_yoke × h_sy_m × Lstk)
R_yoke_rotor  = (π × D_ry_mean / (4 × polePairs)) / (μ₀ × μ_yoke × h_ry_m × Lstk)

R_total = R_magnet + R_airgap + R_tooth + R_yoke_stator/2 + R_yoke_rotor/2

// MMF source (K_halbach = 1 for conventional radial magnetization)
F_magnet = Br_temp × lm / (μ₀ × 1.05) × K_halbach

// --- Inter-pole leakage ---
// k_leak = 1.10 is the permeance ratio Phi_magnet / Phi_gap. Part of the magnet
// flux shorts pole-to-pole and never reaches the gap; typical 1.05-1.15 for
// surface-PM rotors. Gap flux per pole is therefore:
Phi_pole = F_magnet / R_total / k_leak

// --- Iron saturation (replaces the old constant k_sat) ---
// The iron branches are nonlinear. Effective relative permeability follows a
// Frohlich-Kennelly-style knee with a 4th-power exponent, sharp enough to match
// non-oriented electrical steel:
//
//   μ_r(B) = 1 + (μ_init - 1) / (1 + (B / Bsat_T)^4),   μ_init = 3000
//
// Bsat_T is the steel grade's saturation polarization (§12.3): the asymptote of
// its B-H curve, NOT the B_TOOTH_MAX / B_YOKE_MAX design limits used for
// auto-sizing. Solved by fixed-point iteration — deterministic, 3 passes, then
// one final re-solve so the returned reluctances, flux and permeabilities are
// mutually consistent:
//
//   μ_tooth = μ_yoke = 3000
//   repeat 3x:
//     build R_tooth, R_yoke_stator, R_yoke_rotor from the current μ
//     R_total  = ...;  Phi_pole = F_magnet / R_total / k_leak
//     Bg       = Phi_pole / A_gap
//     B_tooth  = Bg × slotPitch / (toothWidth × stackingFactor)
//     B_yoke   = Bg × magnetEmbrace × π × airGapDiameter
//                   / (4 × polePairs × statorYokeThickness × stackingFactor)
//     μ_tooth  = μ_r(B_tooth)      [slotless: no tooth branch, yokes still iterate]
//     μ_yoke   = μ_r(B_yoke)       [drives both yokes; the rotor back-iron is
//                                   auto-sized to a comparable working point]
//   re-solve the network once with the converged μ
//
// Starting from the unsaturated plateau, each pass can only lower μ and raise
// reluctance, so the sequence contracts monotonically. B_tooth / B_yoke use the
// identical estimators §14.10 reports, so the displayed iron flux densities and
// the converged μ always describe one state.

// Operating point on B-H curve
B_operating = Phi_pole / A_magnet
H_operating = -B_operating / (μ₀ × 1.05)  [negative, in second quadrant]
  NOTE: reading the magnet's own recoil point off the leakage-reduced gap flux
  under-states B_operating slightly (the leakage flux does still leave the
  magnet). The error is in the safe direction for §14.13.
```

### 14.10 Loss Calculations

```
// Electrical frequency at a given RPM
f_e(rpm) = rpm × polePairs / 60

// At rated conditions: assume motor runs at 75% of no-load RPM
ratedRPM = 0.75 × noLoadRPM
ratedFrequency = f_e(ratedRPM)
ratedBackEMF = Ke_ll_actual × ratedRPM × 2π / 60
ratedCurrent = (supplyVoltage - ratedBackEMF) / R_phase
  (clamp ≥ 0, also clamp ≤ maxContinuousCurrent)
ratedTorque = Kt × ratedCurrent

// Copper loss (all 3 phases)
P_copper = 3 × ratedCurrent² × R_phase

// Iron loss (Steinmetz)
B_tooth = Bg × slotPitch / (toothWidth × stackingFactor)  [for slotted]
  For slotless: B_tooth = 0 (no teeth)
B_yoke = Bg × magnetEmbrace × π × airGapDiameter / (4 × polePairs × statorYokeThickness × stackingFactor)

steel = STEEL_GRADES[steelGrade]
kh = steel.lossFactor_kh
ke = steel.lossFactor_ke
f = ratedFrequency

// Tooth loss (slotted only)
P_iron_tooth = (kh × f × B_tooth^1.8 + ke × f² × B_tooth²) × massTeeth
P_iron_yoke  = (kh × f × B_yoke^1.8 + ke × f² × B_yoke²) × massYoke

// Mass estimates (kg)
steelDensity = 7650  [kg/m³]
FOR SLOTTED:
  volumeTeeth = slotCount × (toothWidth/1000) × (slotDepth/1000) × Lstk × stackingFactor
  volumeYoke = π × ((statorBoreOD/1000 - slotDepth×2/1000)² - (statorID/1000)²) / 4 × Lstk × stackingFactor
    Simplified: volumeYoke ≈ π × (D_yoke_mean/1000) × h_sy_m × Lstk × stackingFactor
FOR SLOTLESS:
  volumeTeeth = 0
  volumeYoke = π × (D_sy_mean) × h_sy_m × Lstk × stackingFactor

massTeeth = volumeTeeth × steelDensity
massYoke = volumeYoke × steelDensity

P_iron = P_iron_tooth + P_iron_yoke

// Mechanical loss (bearing friction + windage, rough estimate)
P_mech = 0.01 × ratedRPM / 1000  [W, very rough — scales loosely with speed]

// Total
P_total_loss = P_copper + P_iron + P_mech
P_output = ratedTorque × ratedRPM × 2π / 60
efficiency = P_output / (P_output + P_total_loss) × 100
```

### 14.11 Time Constants

```
// Electrical
tau_e = L_phase / R_phase  [seconds → display in ms]

// Mechanical (requires rotor inertia estimate)
// Rotor = hollow cylinder (bell + magnets)
r_outer = motorOD / 2 / 1000  [m]
r_inner = magnetID / 2 / 1000  [m]
// Approximate rotor mass: bell (aluminum 2700 kg/m³) + magnets (NdFeB 7500 kg/m³) + back-iron (7650 kg/m³)
mass_bell = 2700 × π × ((motorOD/2/1000)² - ((motorOD/2 - bellThickness)/1000)²) × Lstk
mass_magnets = 7500 × π × ((magnetOD/2/1000)² - (magnetID/2/1000)²) × Lstk × magnetEmbrace
mass_backiron = 7650 × π × ((rotorBackIronOD/2/1000)² - (magnetOD/2/1000)²) × Lstk

rotor_mass = mass_bell + mass_magnets + mass_backiron
J_rotor = 0.5 × rotor_mass × (r_outer² + r_inner²)  [kg·m²]

tau_m = J_rotor × R_phase / (Kt²)  [seconds → display in ms]
```

### 14.12 Skin Depth

```
delta_skin = √(ρ_Cu_at_temp / (π × ratedFrequency × μ₀)) × 1000  [mm]

// AC resistance factor (simplified Dowell)
Q = wireDiameter / delta_skin
if (Q < 1) k_ac = 1.0
else k_ac ≈ 1 + (Q⁴ / 48)  [first-order approximation for single-layer]
// Warning if k_ac > 1.1
```

### 14.13 Demagnetization Margin

```
// Worst-case d-axis armature reaction: the standard 3-phase fundamental MMF
// peak per pole, with the peak q-axis current pushed entirely onto the d-axis.
//   (3/2)  three-phase superposition of the rotating MMF wave
//   (4/π)  fundamental of the stepped winding MMF distribution
//   / 2p   splits the per-phase ampere-turns across the poles
F_d_per_pole = (3/2) × (4/π) × (windingFactor × turnsPerPhase × maxIqPeak_A) / (2 × polePairs)
  [A·turns per pole]

// That MMF drops across the magnet and the effective gap in series; the recoil
// permeability makes the magnet look like lm/μ_r of extra gap.
H_demag = F_d_per_pole / (effectiveAirGap/1000 + (magnetThickness/1000) / 1.05)  [A/m]

// Halbach segments actively demagnetize their neighbours
H_demag_adj = H_demag × halbachDemagPenalty

// Knee point of B-H curve at operating temp
// For NdFeB, knee ≈ at B = 0 when Hci is the limit
// Operating margin = how far above the knee the operating point is
H_total = abs(H_operating) + H_demag_adj

demagMargin = (1 - H_total / (Hci_temp × 1000)) × 100  [%]
  NOTE: Hci is in kA/m in the database, convert to A/m
  NOTE: heuristic — a real knee check needs the magnet's B-H curve at
        temperature, not a single Hci number.
```

### 14.14 Cogging Torque Estimate

Energy method. The previous `Bg² × (b0/τs) × Dg × Lstk / (LCM × 0.5)` expression
was dimensionally invalid (it returned T²·m², i.e. µN·m-scale nonsense); this
replaces it.

```
FOR SLOTTED:
  LCM_val = lcm(slotCount, poleCount)

  // Co-energy stored in the gap volume [J]
  V_gap  = π × (airGapDiameter/1000) × (effectiveAirGap/1000) × (stackLength/1000)
  W_gap  = Bg² / (2 × μ₀) × V_gap

  // Only the share modulated by the slot openings can cog. Modulation depth
  // scales with the relative opening, and the two permeance edges of each
  // opening make the energy ripple go as its square.
  openingRatio = min(slotOpeningWidth / slotPitch, 1)

  // T = dW/dθ. The cogging period is 2π/LCM mechanical radians, so
  // differentiating over a quarter period contributes the LCM/2 factor.
  coggingTorqueEstimate = K_COG × W_gap × openingRatio² × (LCM_val / 2)  [N·m]
  coggingTorqueEstimate ×= halbachCoggingFactor   [0.13 for Halbach arrays]

  // K_COG = 6e-3 (COGGING_CALIBRATION). Calibration basis: a 2205-class 12S14P
  // outrunner cogs at roughly 1-5 mN·m on the bench; the uncalibrated
  // expression returns ~0.49 N·m for that design, so 6e-3 lands it at ~3 mN·m.
  // The constant absorbs slot-opening fringing, magnet-edge shape and skew,
  // none of which this model resolves. Treat as ±50% at best — precise values
  // require FEA. Result in N·m → display as mN·m.

FOR SLOTLESS:
  coggingTorqueEstimate = 0
```

### 14.15 Thermal Estimate (Simplified)

```
// Lumped thermal resistance: winding → stator → air
// Very rough estimate for initial design

FOR SLOTTED:
  R_th_cu_to_iron = 0.5 / (0.8 × π × (statorBoreOD/1000) × Lstk)  [K/W]
    // 0.5mm insulation, k ≈ 0.8 W/mK
  R_th_iron_to_air = 1 / (50 × π × (motorOD/1000) × (Lstk + motorOD/2000))  [K/W]
    // h ≈ 50 W/m²K with prop wash

FOR SLOTLESS:
  R_th_cu_to_iron = windingThickness/1000 / (0.5 × π × (statorBoreOD/1000) × Lstk)  [K/W]
    // Epoxy k ≈ 0.5 W/mK
  R_th_iron_to_air = 1 / (50 × π × (motorOD/1000) × (Lstk + motorOD/2000))

R_thermal_total = R_th_cu_to_iron + R_th_iron_to_air
steadyStateTempRise = P_total_loss × R_thermal_total
estimatedWindingTemp = ambientTemp + steadyStateTempRise

maxContinuousPower_thermal = (operatingTemp - ambientTemp) / R_thermal_total
```

### 14.16 Performance Curve Data Generation

```javascript
function generatePerformanceCurves(inputs, derived) {
  const points = 50;
  const noLoadRPM = derived.Kv_actual * inputs.supplyVoltage;
  const data = [];
  
  for (let i = 0; i <= points; i++) {
    const rpm = (i / points) * noLoadRPM;
    const omega = rpm * 2 * Math.PI / 60;
    const f_e = rpm * derived.polePairs / 60;
    const backEMF = derived.Ke_ll_actual * omega;
    const current = Math.max(0, (inputs.supplyVoltage - backEMF) / derived.R_phase);
    const torque = derived.Kt * current;
    const P_out = torque * omega;
    const P_cu = 3 * current * current * derived.R_phase;
    const P_iron = computeIronLoss(f_e, derived, inputs);
    const P_mech = 0.01 * rpm / 1000;
    const P_total = P_out + P_cu + P_iron + P_mech;
    const efficiency = P_total > 0 ? (P_out / P_total) * 100 : 0;
    
    data.push({ rpm, torque, current, P_out, efficiency, P_cu, P_iron });
  }
  return data;
}
```

---

## 15. Interaction Behavior & Edge Cases

### 15.1 Reactivity Rules

- **Every** input change triggers full recalculation via `useMemo`
- No debouncing on number inputs (calculations are <1ms)
- Slider dragging should feel instant (no lag)
- Preset loading replaces ALL inputs atomically (single dispatch)

### 15.2 Slot/Pole Validation

When user changes slot or pole count:
1. Look up `${slotCount}_${poleCount}` in SLOT_POLE_DATA
2. If found: use stored kw, lcm. Show green indicator.
3. If NOT found: set kw = 0.866 (fallback). Show yellow warning: "Non-standard slot/pole combination — using approximate winding factor"
4. Check divisibility: slotCount must be divisible by 3 (for 3-phase). If not: show red warning and set kw = 0.

### 15.3 Topology Toggle Behavior

When switching slotted ↔ slotless:
- Carter coefficient resets (1.0 for slotless)
- Effective air gap recalculates
- Cross-section SVG redraws (teeth appear/disappear)
- Cogging torque zeroes out (slotless)
- Slot-specific inputs hide/show
- Inductance drops significantly (slotless)
- Performance curves reshape

### 15.4 Numerical Guards

```
- All geometric dimensions clamped > 0
- turnsPerTooth clamped ≥ 1 (show warning if calculated < 1)
- Resistance clamped > 0.001 Ω (prevent division by zero in Km)
- Efficiency clamped 0–100%
- Current clamped ≥ 0
- fluxPerPole clamped > 0
- If airGapDiameter < 5mm → warning "Motor too small for valid design"
```

### 15.5 Preset Loading

When user selects a preset from dropdown:
1. Dispatch ALL preset values to state in one action
2. All derived values recalculate
3. All visualizations update
4. Preset dropdown label shows selected preset name

---

## 16. Visual Design System

### 16.1 Color Palette

```
Background:        var(--bg, #0f172a)         — dark navy (Tailwind slate-900)
Surface:           var(--surface, #1e293b)     — card background (slate-800)
Surface elevated:  var(--surface2, #334155)    — hover/active (slate-700)
Border:            var(--border, #475569)      — subtle borders (slate-600)
Text primary:      var(--text, #f1f5f9)        — white-ish (slate-100)
Text secondary:    var(--text2, #94a3b8)       — muted (slate-400)
Text label:        var(--text3, #64748b)       — dim labels (slate-500)
Accent blue:       #3b82f6                     — primary accent
Accent green:      #22c55e                     — good/pass
Accent yellow:     #eab308                     — warning
Accent red:        #ef4444                     — error/critical
Phase A:           #ef4444                     — red
Phase B:           #22c55e                     — green
Phase C:           #3b82f6                     — blue
Magnet N:          #dc2626                     — red-600
Magnet S:          #2563eb                     — blue-600
Steel:             #6b7280                     — gray-500
Aluminum:          #9ca3af                     — gray-400
Copper:            #f59e0b                     — amber-500
```

### 16.2 Typography

```
Font:              System default (Tailwind's font-sans)
Section headers:   text-xs font-bold uppercase tracking-wider text-slate-400
Input labels:      text-xs text-slate-400
Values:            text-sm font-mono text-slate-100
Units:             text-xs text-slate-500
Chart labels:      text-xs text-slate-400
Warning text:      text-xs font-medium
```

### 16.3 Layout Tokens

```
Card padding:      p-3 (12px)
Card border:       border border-slate-700 rounded-lg
Section gap:       space-y-3 (12px)
Grid gap:          gap-3 (12px)
Input height:      h-7 (28px)
Slider height:     h-1.5 (6px track)
```

### 16.4 Component Styling Specifics

**Input fields:** Dark bg (bg-slate-800), subtle border (border-slate-600), small text (text-sm), monospaced values. On focus: ring-1 ring-blue-500.

**Sliders:** Custom styled range input — slate-600 track, blue-500 thumb, thin (2px track).

**Cards/Sections:** bg-slate-800 border border-slate-700 rounded-lg. Subtle shadow.

**Topology toggle:** Segmented control with bg-slate-700 background, active segment bg-blue-600 text-white, inactive segment text-slate-400.

**Warnings:** Inline banners with left colored border (4px). Red/yellow/blue variants.

---

## 17. Implementation Order & Agent Assignment

### 17.1 Dependency Graph

```
Module H (Data Tables) ──► Module A (Physics Engine) ──► Module C (Cross-Section SVG)
                                     │                 ──► Module D (B-H Curve)
                                     │                 ──► Module E (Performance Curves)
                                     │                 ──► Module F (Reluctance Network)
                                     │                 ──► Module G (Electronics Diagram)
                                     │
Module B (UI Layout) ◄───────────────┘
```

### 17.2 Recommended Agent Assignment

```
AGENT 1 (Critical Path — start first):
  └── Module H: Data tables (magnet, wire, steel, presets, slot/pole)
  └── Module A: Physics engine (computeAll function)
  
  Deliverable: A single exported function computeAll(inputs) → derived
  + all constant data tables.
  Test: Can be unit-tested with preset inputs → verify Kv_actual matches.

AGENT 2 (UI — can start in parallel):
  └── Module B: Full UI layout, all input components, state management
  └── Results display tables
  └── Warnings display
  
  Deliverable: Complete React component tree with useReducer state,
  all input controls, results tables. Uses a STUB computeAll that
  returns placeholder values.
  
AGENT 3 (Visualization — can start in parallel):
  └── Module C: Motor cross-section SVG component
  
  Deliverable: <MotorCrossSection inputs={} derived={} /> component
  that renders correctly given any valid inputs/derived object.
  Test: Renders with preset values, rescales when OD changes.

AGENT 4 (Charts — can start in parallel):
  └── Module D: B-H curve component
  └── Module E: Performance curves (recharts)
  └── Loss breakdown chart
  
  Deliverable: Chart components that accept derived data as props.

AGENT 5 (Diagrams — can start in parallel):
  └── Module F: Reluctance network SVG
  └── Module G: Electronics & system diagram SVG
  
  Deliverable: SVG diagram components that accept derived data as props.

ASSEMBLY AGENT (Final — after all agents complete):
  └── Combine all modules into single .jsx file
  └── Wire state management to all components
  └── Remove stubs, connect real computeAll
  └── Test all interactions end-to-end
  └── Optimize rendering (React.memo where needed)
  └── Final Tailwind styling pass
```

### 17.3 Interface Contracts Between Agents

**Every visualization/UI agent must code against these prop interfaces:**

```typescript
// Input object shape (what the user controls)
interface MotorInputs {
  topology: "slotted" | "slotless";
  motorOD: number;          // mm
  targetKv: number;         // RPM/V
  slotCount: number;
  poleCount: number;
  supplyVoltage: number;    // V
  magnetGrade: string;      // key into MAGNET_GRADES
  magnetThickness: number;  // mm
  magnetEmbrace: number;    // 0-1
  airGap: number;           // mm
  stackLength: number;      // mm
  wireGauge: string;        // key into AWG_TABLE
  wireOverrideEnabled: boolean;
  wireDiameterOverride: number; // mm
  fillFactor: number;       // 0-1
  bellThickness: number;    // mm
  steelGrade: string;       // key into STEEL_GRADES
  currentDensity: number;   // A/mm²
  ambientTemp: number;      // °C
  operatingTemp: number;    // °C
  windingLayers: number;
  slotOpeningWidth: number; // mm (slotted only)
  windingThickness: number; // mm (slotless only)
}

// Derived object shape (what computeAll returns)
interface MotorDerived {
  // Geometry (all in mm unless noted)
  statorOD: number;
  statorBoreOD: number;
  statorID: number;
  airGapDiameter: number;
  effectiveAirGap: number;
  toothWidth: number;
  slotWidth: number;
  slotDepth: number;
  slotPitch: number;
  statorYokeThickness: number;
  rotorBackIronThickness: number;
  rotorBackIronOD: number;
  magnetOD: number;
  magnetID: number;
  
  // Magnetics
  Br_temp: number;          // T
  Hci_temp: number;         // kA/m
  carterCoefficient: number;
  Bg: number;               // T
  Bg1: number;              // T (fundamental)
  fluxPerPole: number;      // Wb
  windingFactor: number;
  LCM_cogging: number;
  polePairs: number;
  
  // Winding
  turnsPerPhase: number;
  turnsPerTooth: number;
  wireDiameter: number;     // mm
  wireArea: number;         // mm²
  fillFactorRequired: number;
  slotFillOK: boolean;
  
  // Motor constants
  Ke_phase: number;         // V·s/rad
  Ke_ll: number;            // V·s/rad
  Kt: number;               // N·m/A
  Kv_actual: number;        // RPM/V
  Km: number;               // N·m/√W
  R_phase: number;          // Ω
  L_phase: number;          // H
  
  // Reluctances (A·t/Wb)
  R_magnet: number;
  R_airgap: number;
  R_tooth: number;
  R_yoke_stator: number;
  R_yoke_rotor: number;
  R_total: number;
  F_magnet: number;         // A·t
  Phi_pole: number;         // Wb
  B_operating: number;      // T (on B-H curve)
  H_operating: number;      // A/m (on B-H curve)
  
  // Performance
  noLoadRPM: number;
  ratedRPM: number;
  ratedCurrent: number;     // A
  ratedTorque: number;      // N·m
  maxContinuousCurrent: number; // A
  maxTorque: number;        // N·m
  maxPower: number;         // W
  
  // Losses (W)
  copperLoss: number;
  ironLoss: number;
  ironLoss_tooth: number;
  ironLoss_yoke: number;
  mechLoss: number;
  totalLoss: number;
  efficiency: number;       // %
  
  // Thermal
  R_thermal: number;        // K/W
  tempRise: number;         // °C
  estimatedWindingTemp: number; // °C
  maxContinuousPower: number;   // W
  
  // Time constants
  tau_electrical: number;   // s
  tau_mechanical: number;   // s
  J_rotor: number;          // kg·m²
  
  // Other
  skinDepth: number;        // mm
  k_ac: number;             // AC/DC resistance ratio
  coggingTorque: number;    // N·m
  demagMargin: number;      // %
  
  // Performance curve data (arrays for recharts)
  performanceCurve: Array<{
    rpm: number;
    torque: number;       // N·m
    current: number;      // A
    power: number;        // W
    efficiency: number;   // %
    copperLoss: number;   // W
    ironLoss: number;     // W
  }>;
  
  // Warnings
  warnings: Array<{
    level: "error" | "warning" | "info";
    message: string;
  }>;
}
```

---

## 18. Acceptance Criteria

### 18.1 Functional Requirements

- [ ] All primary inputs (motorOD, targetKv, slotCount, poleCount) have working sliders + number inputs
- [ ] All secondary inputs have appropriate controls with correct ranges
- [ ] Topology toggle switches between slotted and slotless, all calculations adapt
- [ ] All 4 presets load correctly and produce sensible results
- [ ] AWG dropdown works; manual override toggle shows/hides override input
- [ ] Conditional inputs (slotOpeningWidth vs windingThickness) show/hide correctly
- [ ] Kv_actual tracks within ±10% of targetKv for reasonable input combinations
- [ ] All derived values display in results tables with correct units
- [ ] Warnings trigger for saturation, fill factor, demagnetization, temp limits, Kv mismatch
- [ ] Changing any single input causes all outputs and visualizations to update

### 18.2 Visualization Requirements

- [ ] Motor cross-section renders proportionally correct geometry
- [ ] Cross-section shows correct number of magnets (= poleCount) and teeth (= slotCount)
- [ ] Cross-section shows dimension annotations for key measurements
- [ ] Cross-section adapts when topology toggles (teeth appear/disappear)
- [ ] B-H curve shows demagnetization curves at 20°C and operating temp
- [ ] B-H curve shows load line and operating point
- [ ] Operating point moves when air gap, magnet thickness, or temperature changes
- [ ] Torque-speed curve is linear from stall to no-load
- [ ] Efficiency curve shows peak and rolls off at extremes
- [ ] Loss breakdown shows copper/iron/mechanical proportions
- [ ] Reluctance network diagram shows all circuit elements with live values
- [ ] Electronics diagram shows complete drive system with live motor constants
- [ ] ALL charts/diagrams update reactively on any input change

### 18.3 Physics Accuracy

- [ ] B_g for a typical 12S14P drone motor with N52 magnets ≈ 0.7–0.9 T
- [ ] Kv for 2306 racing motor preset ≈ 1600–1800 RPM/V
- [ ] Phase resistance for small drone motor ≈ 30–150 mΩ
- [ ] Phase inductance for slotted ≈ 5–50 μH, slotless ≈ 5–20× less
- [ ] Efficiency at rated point ≈ 75–90% for well-designed motors
- [ ] Cogging torque = exactly 0 for slotless topology
- [ ] Slotless effective air gap is significantly larger than slotted (2–5× typical)
- [ ] Motor constant Km is invariant to turns count (verify by changing Kv while holding geometry)

### 18.4 Code Quality

- [ ] Single `.jsx` file, renders in Claude.ai artifact environment
- [ ] No localStorage, no external API calls
- [ ] Uses only allowed libraries (React, Tailwind, recharts, lucide-react, lodash, d3)
- [ ] Physics engine is a pure function (computeAll) — no side effects
- [ ] State managed via useReducer, derived state via useMemo
- [ ] No console errors or warnings in normal operation
- [ ] Comments marking each major section (matching Module structure)

---

## Appendix A: Helper Functions Required

```javascript
// Greatest Common Divisor
function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }

// Least Common Multiple
function lcm(a, b) { return (a * b) / gcd(a, b); }

// Clamp value to range
function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }

// Format number for display
function fmt(val, decimals = 2) { return Number(val).toFixed(decimals); }

// Format with SI prefix (milli, micro, etc.)
function fmtSI(val, unit, decimals = 2) {
  if (Math.abs(val) >= 1) return `${fmt(val, decimals)} ${unit}`;
  if (Math.abs(val) >= 1e-3) return `${fmt(val * 1e3, decimals)} m${unit}`;
  if (Math.abs(val) >= 1e-6) return `${fmt(val * 1e6, decimals)} μ${unit}`;
  return `${fmt(val * 1e9, decimals)} n${unit}`;
}

// Convert RPM to rad/s
function rpmToRads(rpm) { return rpm * 2 * Math.PI / 60; }
```

---

## Appendix B: Quick-Reference Dimensional Diagram

```
         ◄─── Motor OD ───►
    ┌──────────────────────────┐
    │  Bell (aluminum)         │ ← bellThickness
    │  ┌────────────────────┐  │
    │  │ Rotor Back-Iron    │  │ ← rotorBackIronThickness
    │  │  ┌──────────────┐  │  │
    │  │  │ MAGNETS (N/S)│  │  │ ← magnetThickness
    │  │  │  ┌────────┐  │  │  │
    │  │  │  │AIR GAP │  │  │  │ ← airGap
    │  │  │  │┌──────┐│  │  │  │
    │  │  │  ││STATOR││  │  │  │
    │  │  │  ││Teeth ││  │  │  │ ← slotDepth (slotted)
    │  │  │  ││      ││  │  │  │   OR windingThickness (slotless)
    │  │  │  ││ Yoke ││  │  │  │ ← statorYokeThickness
    │  │  │  ││      ││  │  │  │
    │  │  │  │└──────┘│  │  │  │
    │  │  │  └────────┘  │  │  │
    │  │  └──────────────┘  │  │
    │  └────────────────────┘  │
    └──────────────────────────┘
```

---

*End of specification. This document, combined with the companion BLDC Research Reference, contains all information needed for implementation.*
