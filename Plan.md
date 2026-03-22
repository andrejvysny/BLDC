# BLDC Outrunner Motor Design Simulator — Master Implementation Plan

## Context

Building an interactive BLDC outrunner motor design calculator/simulator as a multi-file React web app. User sets inputs (Motor OD, Target Kv, Slot/Pole combo) → ALL downstream electromagnetic parameters recalculate in real-time with rich SVG/Chart visualizations. Source docs: `BLDC_MOTOR_SIMULATOR_SPEC.md` and `Research_BLDC.md`.

---

## All Decisions & Preferences

### Stack

- **Framework**: Vite + React 18 + TypeScript (strict mode)
- **Styling**: Tailwind CSS v3, dark-only theme (slate-900 bg)
- **Charts**: Recharts 2.x for standard charts (torque/speed, efficiency, losses)
- **Custom SVG**: D3 (d3-shape arc generator) + React inline SVG for motor cross-section, B-H curve, reluctance network, electronics diagram
- **Testing**: Vitest for physics engine unit + integration tests
- **Build**: Multi-file project (NOT single artifact). Standard web app.

### Layout

- **2-column**: Fixed input panel left (~280px), tabbed right panel (flex-1, ~850px+)
- **Right panel**: 3 tabs — Visualizations | Results | Charts
- **Viz tab**: Vertical stack — cross-section (400px) + B-H (250px) + reluctance (250px) + electronics+timing (350px)
- **Results tab**: Tables top → charts below → warnings bottom
- **Charts tab**: Torque/Speed (300px) + Efficiency (250px) + Loss Breakdown (200px)
- **SVG cross-section**: Fixed size, auto-scale to container. No zoom/pan.

### Input Controls

- **Sliders**: Stacked — label+value line, full-width slider below, min/max labels at ends
- **Dynamic ranges**: `computeConstraints(inputs)` adjusts slider min/max to prevent impossible configs
- **Battery**: Quick-select buttons row (1S-12S) above voltage slider
- **Geometry overrides**: Collapsible "Advanced Geometry" panel with Auto checkboxes for slotDepth, toothWidth, statorYoke, rotorYoke. SVG reflects overrides.
- **Change preview**: Modal dialog showing before/after key values for topology toggle, layer toggle, and preset loading

### Header

- Title + topology toggle (slotted/slotless, segmented control, with preview dialog)
- Winding layer toggle (single/double, segmented control, with preview dialog)
- Preset dropdown (4 built-in + custom presets from localStorage, with preview dialog)
- Save/delete custom preset controls

### Visualizations

- **Cross-section SVG**: Full engineering detail — bell, back-iron, magnets (N/S), air gap, teeth (slotted), slots with solid phase-color fills + current direction markers (dot/cross), stator yoke, dimension lines with arrowheads
- **SVG tooltips**: Custom dark-themed popups on hover showing element properties
- **Rotor angle**: Draggable playhead on commutation timing diagram rotates cross-section to matching electrical angle
- **B-H curve**: Second-quadrant demagnetization (Phase 1). Full hysteresis loop toggle (Phase 3).
- **Performance curves**: Draggable operating point — real-time loss/efficiency update on drag
- **Commutation timing**: 6-step AND sinusoidal (FOC) toggle. 3 Hall signals + 3 phase voltages.
- **Reluctance network**: Circuit diagram with live values. R_tooth removed for slotless.
- **Electronics diagram**: Block diagram + commutation timing waveforms below

### Data & Physics

- **Winding algorithm**: Star-of-slots for ANY slot/pole combo (programmatic, not hardcoded)
- **Number formatting**: Auto SI prefix (fmtSI helper)
- **No keyboard shortcuts**
- **Presets**: 4 built-in (from spec) + custom save/load to localStorage (saves all inputs including overrides)

---

## Implementation Phases

### Phase 1: Foundation (Types + Data + Engine Core)

**Goal**: Working physics engine with tests. No UI.

### Phase 2: UI Shell + Inputs

**Goal**: Full UI renders with stub engine. All controls work.

### Phase 3: Visualizations

**Goal**: All SVG/chart components render with real data.

### Phase 4: Integration + Interactive Features

**Goal**: Everything wired together. Draggable operating point, timing diagram, tooltips, change preview.

### Phase 5: Enhancements

**Goal**: Comparison mode, animation, winding diagram, full B-H loop.

---

## Phase 1: Foundation

### 1A. Project Scaffolding

Create Vite+React+TS project with:

- `package.json`: react, react-dom, recharts, d3, lucide-react, lodash
- `devDependencies`: vite, @vitejs/plugin-react, typescript, tailwindcss, postcss, autoprefixer, vitest, @types/\*
- `tsconfig.json`: strict mode, paths alias `@/` → `src/`
- `tailwind.config.ts`: content paths, dark mode disabled (always dark)
- `vitest.config.ts`: environment "node" for engine tests
- `src/index.css`: Tailwind directives + custom range slider dark styling

### 1B. Type Definitions

**`src/types/motor-inputs.ts`** — ~28 fields:

```typescript
interface MotorInputs {
  // Primary
  topology: "slotted" | "slotless";
  motorOD: number; // mm [15-100]
  targetKv: number; // RPM/V [100-10000]
  slotCount: number; // [3,6,9,12,15,18,24]
  poleCount: number; // [4,6,8,10,12,14,16,18,20,22,24,28]
  supplyVoltage: number; // V [3.7-55.5]
  // Secondary - Magnets
  magnetGrade: MagnetGradeKey;
  magnetThickness: number; // mm [0.5-6.0]
  magnetEmbrace: number; // ratio [0.50-0.95]
  // Secondary - Geometry
  airGap: number; // mm [0.2-2.0]
  stackLength: number; // mm [2-50]
  bellThickness: number; // mm [0.5-3.0]
  // Secondary - Winding
  wireGauge: AWGKey;
  wireOverrideEnabled: boolean;
  wireDiameterOverride: number; // mm
  fillFactor: number; // ratio [0.20-0.78]
  windingLayers: 1 | 2 | 3;
  // Secondary - Stator
  steelGrade: SteelGradeKey;
  slotOpeningWidth: number; // mm [0.5-5.0] (slotted only)
  windingThickness: number; // mm [0.5-5.0] (slotless only)
  // Secondary - Operating
  currentDensity: number; // A/mm² [3-30]
  ambientTemp: number; // °C [-20 to 50]
  operatingTemp: number; // °C [40-150]
  // Geometry Overrides (null = auto-calculate)
  slotDepthOverride: number | null;
  toothWidthOverride: number | null;
  statorYokeOverride: number | null;
  rotorYokeOverride: number | null;
}
```

**`src/types/motor-derived.ts`** — ~75 fields (see spec Section 17.3 for complete list). Key additions beyond spec:

- `slotDepthAuto: number` — auto-calculated slot depth before override
- `toothWidthAuto: number` — auto-calculated tooth width before override
- `windingLayout: WindingSlot[]` — from star-of-slots algorithm
- `performanceCurve: PerformanceCurvePoint[]` — 50-point array
- `warnings: WarningEntry[]`

**`src/types/constraints.ts`**:

```typescript
interface InputConstraints {
  [key: string]: { min: number; max: number; step: number };
}
```

### 1C. Data Tables (Module H)

All from spec Section 12. Verbatim:

**`magnet-grades.ts`**: 9 entries (N35, N42, N48, N52, N35SH, N42SH, N45SH, N52H, N52SH)

- Fields: Br(T), Hcb(kA/m), Hci(kA/m), BHmax(kJ/m³), maxTemp(°C)
- Temperature coefficients (ALL grades): α_Br = -0.0011/°C, β_Hci = -0.0055/°C

**`awg-table.ts`**: 14 entries (AWG10 through AWG36)

- Fields: diameter_mm, area_mm2

**`steel-grades.ts`**: 6 entries (M19_035, M19_050, M27, M36, Arnon5, Arnon7)

- Fields: name, Bsat(T), lossFactor_kh, lossFactor_ke, thickness_mm, stackingFactor
- Steinmetz: P_iron = kh·f·B^1.8 + ke·f²·B² [W/kg]
- Steel density: 7650 kg/m³

**`slot-pole-data.ts`**: 16 entries (double-layer kw values from spec)

- Key format: `"${slots}_${poles}"`
- Fields: kw, lcm, spp, symmetry, viable

**`slot-pole-single-layer.ts`**: Same 16 entries with single-layer kw values

- Known: 12S/14P → 0.966, 12S/10P → 0.966. Others from star-of-slots computation.

**`presets.ts`**: 4 built-in presets

- 2306_Racing: OD=28.2, Kv=1700, 12S14P, N52SH, slotted
- 2806_Gimbal: OD=33, Kv=100, 12S14P, N52, slotted
- 5010_HeavyLift: OD=55.5, Kv=360, 12S14P, N42SH, slotted
- Custom_Slotless: OD=40, Kv=800, 12S14P, N52SH, slotless

**`constants.ts`**: Physical constants

- μ₀ = 4π × 10⁻⁷ H/m
- ρ_Cu_20 = 1.724 × 10⁻⁸ Ω·m
- α_Cu = 0.00393 /°C
- α_Br = -0.0011 /°C
- β_Hci = -0.0055 /°C
- steelDensity = 7650 kg/m³
- μ_r_NdFeB = 1.05
- k_leak = 1.10
- k_sat = 1.05
- B_tooth_max = 1.5 T
- B_yoke_max = 1.5 T
- B_rotor_yoke_max = 1.2 T
- μ_iron_approx = 3000

### 1D. Physics Engine — 19 Steps (Detailed Formulas)

**Step 1: resolveMagnetProperties(inputs, {})**

```
magnet = MAGNET_GRADES[inputs.magnetGrade]
Br_temp = magnet.Br × (1 + α_Br × (operatingTemp - 20))
Hci_temp = magnet.Hci × (1 + β_Hci × (operatingTemp - 20))
// Hci_temp is in kA/m (same unit as database)
```

Returns: `{ Br_temp, Hci_temp }`

**Step 2: computeGeometryChain(inputs, partial)**

```
polePairs = poleCount / 2
rotorOD_inner = motorOD - 2 × bellThickness

// Rotor back-iron: needs Bg estimate, use iterative approach
// Initial Bg estimate using simplified formula
Bg_est = Br_temp × magnetThickness / (magnetThickness + μ_r × (airGap + (topology==="slotless" ? windingThickness : 0)))
rotorBackIronThickness_auto = Bg_est × magnetEmbrace × π × (motorOD - 2×bellThickness - 2×magnetThickness - 2×airGap) / (4 × polePairs × B_rotor_yoke_max)
rotorBackIronThickness = rotorYokeOverride ?? max(rotorBackIronThickness_auto, 0.5)

magnetOD = rotorOD_inner - 2 × rotorBackIronThickness
magnetID = magnetOD - 2 × magnetThickness
airGapDiameter = magnetID - 2 × airGap

FOR SLOTTED:
  statorBoreOD = airGapDiameter
  slotPitch = π × statorBoreOD / slotCount
  toothWidth_auto = Bg_est × slotPitch / (B_tooth_max × stackingFactor)
  toothWidth = toothWidthOverride ?? toothWidth_auto
  slotWidth = slotPitch - toothWidth
  statorYokeThickness_auto = Bg_est × magnetEmbrace × π × airGapDiameter / (4 × polePairs × B_yoke_max × stackingFactor)
  statorYokeThickness = statorYokeOverride ?? statorYokeThickness_auto
  slotDepth_auto = (statorBoreOD / 2) - statorYokeThickness - 3  // 3mm min center bore
  slotDepth = slotDepthOverride ?? max(slotDepth_auto, 1)
  slotArea = slotDepth × slotWidth
  statorOD = statorBoreOD
  statorID = statorBoreOD - 2 × (slotDepth + statorYokeThickness)

FOR SLOTLESS:
  statorBoreOD = airGapDiameter - 2 × windingThickness
  statorYokeThickness_auto = Bg_est × magnetEmbrace × π × airGapDiameter / (4 × polePairs × B_yoke_max × stackingFactor)
  statorYokeThickness = statorYokeOverride ?? statorYokeThickness_auto
  statorOD = statorBoreOD
  statorID = statorBoreOD - 2 × statorYokeThickness
  toothWidth = 0; slotWidth = 0; slotDepth = 0; slotArea = 0
```

**Step 3: computeCarterCoefficient(inputs, partial)**

```
FOR SLOTTED:
  g_prime = airGap + magnetThickness / μ_r  // μ_r = 1.05
  gamma = (slotOpeningWidth / g_prime)² / (5 + slotOpeningWidth / g_prime)
  carterCoefficient = slotPitch / (slotPitch - gamma × g_prime)
  effectiveAirGap = carterCoefficient × airGap

FOR SLOTLESS:
  carterCoefficient = 1.0
  effectiveAirGap = airGap + windingThickness
```

Note: Richter rational approximation. Valid for b_o/g' < 8.

**Step 4: computeAirGapFlux(inputs, partial)**

```
Bg = Br_temp × magnetThickness / (magnetThickness + μ_r × effectiveAirGap × k_sat) / k_leak
// k_leak = 1.10, k_sat = 1.05, μ_r = 1.05

Bg1 = (4/π) × Bg × sin(magnetEmbrace × π / 2)  // fundamental harmonic

fluxPerPole = Bg × magnetEmbrace × (π × airGapDiameter / poleCount) × (stackLength / 1000)
// airGapDiameter in mm, stackLength in mm → convert to m for SI Wb result
// More precisely: fluxPerPole = Bg × magnetEmbrace × (π × (airGapDiameter/1000) / poleCount) × (stackLength/1000)
```

**Step 5: lookupWindingFactor(inputs, partial)**

```
key = `${slotCount}_${poleCount}`
if (windingLayers === 1) {
  table = SLOT_POLE_SINGLE_LAYER
} else {
  table = SLOT_POLE_DATA
}
if (table[key]) {
  windingFactor = table[key].kw
  LCM_cogging = table[key].lcm
} else {
  // Use star-of-slots algorithm to compute kw
  windingFactor = computeWindingFactor(slotCount, poleCount, windingLayers)
  LCM_cogging = lcm(slotCount, poleCount)
}
// Validate: slotCount must be divisible by 3
if (slotCount % 3 !== 0) windingFactor = 0  // invalid 3-phase
```

**Step 6: computeTurns(inputs, partial)**

```
Ke_ll_target = 60 / (2 × π × targetKv)  // V·s/rad line-to-line
Ke_phase_target = Ke_ll_target / √3

turnsPerPhase = Ke_phase_target / (polePairs × fluxPerPole × windingFactor)
turnsPerPhase = round(turnsPerPhase)  // must be integer
turnsPerPhase = max(turnsPerPhase, 1)

coilsPerPhase = slotCount / 3
turnsPerTooth = turnsPerPhase / coilsPerPhase

// Recalculate actual values with rounded turns
Ke_phase_actual = polePairs × turnsPerPhase × fluxPerPole × windingFactor
Ke_ll_actual = Ke_phase_actual × √3
Kv_actual = 60 / (2 × π × Ke_ll_actual)
```

**Step 7: checkWireFit(inputs, partial)**

```
if (wireOverrideEnabled) {
  wireDiameter = wireDiameterOverride
  wireArea = π × (wireDiameter/2)²
} else {
  wireDiameter = AWG_TABLE[wireGauge].diameter_mm
  wireArea = AWG_TABLE[wireGauge].area_mm2
}
wireCurrentCapacity = wireArea × currentDensity  // A

FOR SLOTTED:
  copperAreaRequired = turnsPerTooth × windingLayers × (π/4 × wireDiameter²)
  fillFactorRequired = copperAreaRequired / slotArea
  slotFillOK = fillFactorRequired <= fillFactor
FOR SLOTLESS:
  fillFactorRequired = 0  // not applicable
  slotFillOK = true
```

**Step 8: computeMotorConstants(inputs, partial)**

```
Ke_phase = Ke_phase_actual  // already computed in step 6
Ke_ll = Ke_ll_actual
Kt = Ke_ll  // In SI: N·m/A = V·s/rad (line-to-line convention)
// Note: This is the 3-phase torque constant T = Kt × I_line
Kv_actual = Kv_actual  // from step 6
// Km computed after R_phase (step 9)
```

**Step 9: computeResistanceInductance(inputs, partial)**

```
// Mean turn length
FOR SLOTTED:
  activeLength = stackLength  // mm
  endTurnLength = π × (toothWidth + slotWidth) / 2  // mm per side
  meanTurnLength = 2 × activeLength + 2 × endTurnLength  // mm
FOR SLOTLESS:
  activeLength = stackLength
  endTurnLength = π × (windingThickness + 5) / 2  // mm per side
  meanTurnLength = 2 × activeLength + 2 × endTurnLength

totalWireLength_m = coilsPerPhase × turnsPerTooth × meanTurnLength / 1000
ρ_Cu = 1.724e-8 × (1 + 0.00393 × (operatingTemp - 20))  // Ω·m
R_phase = ρ_Cu × totalWireLength_m / (wireArea × 1e-6)  // wireArea mm² → m²
R_phase = max(R_phase, 0.001)  // prevent division by zero

Km = Kt / √R_phase  // N·m/√W

// Inductance
r_g = airGapDiameter / 2 / 1000  // m
L_eff = stackLength / 1000  // m
Ns = turnsPerPhase
g_eff_m = effectiveAirGap / 1000  // m

L_gap = (6 × μ₀ × r_g × L_eff × Ns² × windingFactor²) / (π × polePairs² × g_eff_m)

FOR SLOTTED:
  λ_slot = slotDepth / (3 × slotWidth)  // specific permeance, simplified
  L_slot = μ₀ × turnsPerTooth² × (stackLength/1000) × λ_slot × coilsPerPhase
  L_end = 0.15 × (L_gap + L_slot)
FOR SLOTLESS:
  L_slot = 0
  L_end = 0.15 × L_gap

L_phase = L_gap + L_slot + L_end
```

**Step 10: computeReluctanceCircuit(inputs, partial)**

```
// All in SI (m, T, A/m, H)
lm = magnetThickness / 1000
g_eff = effectiveAirGap / 1000
Lstk = stackLength / 1000
Dg = airGapDiameter / 1000

A_magnet = magnetEmbrace × (π × Dg / poleCount) × Lstk
A_gap = (π × Dg / poleCount) × Lstk

R_magnet = lm / (μ₀ × 1.05 × A_magnet)
R_airgap = g_eff / (μ₀ × A_gap)

FOR SLOTTED:
  A_tooth = (toothWidth/1000) × Lstk × stackingFactor
  l_tooth = slotDepth / 1000
  R_tooth = l_tooth / (μ₀ × 3000 × A_tooth)  // μ_iron ≈ 3000
FOR SLOTLESS:
  R_tooth = 0

h_sy_m = statorYokeThickness / 1000
h_ry_m = rotorBackIronThickness / 1000
D_sy_mean = statorBoreOD/1000 - h_sy_m
D_ry_mean = magnetOD/1000 + h_ry_m

R_yoke_stator = (π × D_sy_mean / (4 × polePairs)) / (μ₀ × 3000 × h_sy_m × Lstk)
R_yoke_rotor = (π × D_ry_mean / (4 × polePairs)) / (μ₀ × 3000 × h_ry_m × Lstk)

R_total = R_magnet + R_airgap + R_tooth + R_yoke_stator/2 + R_yoke_rotor/2

F_magnet = Br_temp × lm / (μ₀ × 1.05)  // MMF in A·t
Phi_pole = F_magnet / R_total  // Wb
```

**Step 11: computeOperatingPoint(inputs, partial)**

```
B_operating = Phi_pole / A_magnet
H_operating = -B_operating / (μ₀ × 1.05)  // negative, second quadrant
loadLineSlope = -μ₀ × lm / g_eff  // B/H slope in SI
```

**Step 12: computeLosses(inputs, partial)**

```
noLoadRPM = Kv_actual × supplyVoltage
ratedRPM = 0.75 × noLoadRPM
ratedFrequency = ratedRPM × polePairs / 60
ratedBackEMF = Ke_ll × ratedRPM × 2π / 60
ratedCurrent = clamp((supplyVoltage - ratedBackEMF) / R_phase, 0, wireCurrentCapacity)
ratedTorque = Kt × ratedCurrent

// Copper loss
P_copper = 3 × ratedCurrent² × R_phase

// Iron loss (Steinmetz)
B_tooth = topology === "slotted" ? Bg × slotPitch / (toothWidth × stackingFactor) : 0
B_yoke = Bg × magnetEmbrace × π × airGapDiameter / (4 × polePairs × statorYokeThickness × stackingFactor)

steel = STEEL_GRADES[steelGrade]
f = ratedFrequency

// Mass estimates
FOR SLOTTED:
  volumeTeeth = slotCount × (toothWidth/1000) × (slotDepth/1000) × Lstk × stackingFactor
  volumeYoke = π × (D_sy_mean) × h_sy_m × Lstk × stackingFactor
FOR SLOTLESS:
  volumeTeeth = 0
  volumeYoke = π × D_sy_mean × h_sy_m × Lstk × stackingFactor

massTeeth = volumeTeeth × 7650  // kg
massYoke = volumeYoke × 7650

ironLoss_tooth = (steel.lossFactor_kh × f × B_tooth^1.8 + steel.lossFactor_ke × f² × B_tooth²) × massTeeth
ironLoss_yoke = (steel.lossFactor_kh × f × B_yoke^1.8 + steel.lossFactor_ke × f² × B_yoke²) × massYoke
ironLoss = ironLoss_tooth + ironLoss_yoke

mechLoss = 0.01 × ratedRPM / 1000  // W, rough

totalLoss = P_copper + ironLoss + mechLoss
P_output = ratedTorque × ratedRPM × 2π / 60
efficiency = P_output > 0 ? (P_output / (P_output + totalLoss)) × 100 : 0
```

**Step 13: generatePerformanceCurves(inputs, derived)** — 50-point sweep, see spec Section 14.16

**Step 14: computeThermal(inputs, partial)** — lumped R_th, see spec Section 14.15

**Step 15: computeTimeConstants(inputs, partial)** — τ_e = L/R, τ_m = J·R/Kt², see spec Section 14.11

**Step 16: computeSkinDepth(inputs, partial)** — δ = √(ρ/(π·f·μ₀)), see spec Section 14.12

**Step 17: computeDemagMargin(inputs, partial)** — see spec Section 14.13

**Step 18: computeCoggingTorque(inputs, partial)** — see spec Section 14.14

**Step 19: generateWarnings(inputs, derived)** — 8+ conditions from spec Section 5.5

### 1E. Star-of-Slots Winding Algorithm

**`src/engine/winding-layout.ts`**

Implements the star-of-slots method for fractional-slot concentrated windings:

```
Input: slots (N_s), poles (2p), layers (1 or 2)
Output: WindingSlot[] — for each slot: { phase: 'A'|'B'|'C', direction: 'in'|'out' }[]

Algorithm:
1. Compute electrical angle per slot: α_e = 360° × p / N_s
2. Create slot vectors: for slot k, angle = k × α_e (mod 360°)
3. Assign to phases by angular sector:
   - Phase A: 0° ± 60° (sector centered on 0°)
   - Phase B: 120° ± 60°
   - Phase C: 240° ± 60°
4. Direction: slots in 0-180° range → "out", 180-360° → "in" (for each phase sector)
5. For double-layer: each slot has two coil sides from different phases
6. For single-layer: each slot has one coil side

Also compute winding factor:
  kw = |Σ(phasor vectors for one phase)| / (N_s_phase × 1)
  where phasor for slot k = e^(j × k × α_e × harmonic_order)
  harmonic_order = p (pole pairs)
```

### 1F. Constraints Function

**`src/engine/constraints.ts`**

```
computeConstraints(inputs: MotorInputs): InputConstraints
```

Key constraints:

- `magnetThickness.max` = (motorOD - 2×bellThickness - 2×airGap - 10) / 2 // leave 10mm for stator
- `airGap.max` = (magnetID_est - 10) / 2 // leave min stator diameter
- `slotOpeningWidth.max` = slotWidth_est × 0.9
- `windingThickness.max` = (airGapDiameter_est - statorYoke_est×2 - 6) / 2
- All geometry overrides: min=0.5mm, max=computed available space

### 1G. Compute Losses At Point

**`src/engine/compute-losses-at.ts`**

Lightweight function for the draggable operating point:

```
computeLossesAt(derived: MotorDerived, speedFraction: number): OperatingPointResult
```

Returns: RPM, current, torque, P_out, P_cu, P_iron, P_mech, efficiency at that specific speed point. Uses pre-computed derived values (R_phase, Kt, Ke_ll, steel params) to avoid full recomputation.

### 1H. Tests

- Per-step unit tests validating against known values from spec examples
- Integration: all 4 presets through computeAll, verify key ranges
- Km invariance test: same geometry, different Kv → Km within 5%
- Slotted vs slotless: cogging=0, higher g_eff, lower L_phase
- Winding layout: verify 12S/14P pattern matches known A+,C-,B+,A-,C+,B-,...
- All derived fields finite (no NaN/Infinity)

---

## Phase 2: UI Shell + Inputs

### 2A. State Management

**Reducer actions**: SET_FIELD, LOAD_PRESET, SAVE_CUSTOM_PRESET, DELETE_CUSTOM_PRESET
**Default inputs**: Match 2306 Racing preset values
**localStorage**: Custom presets saved as `bldc-sim-presets` key, JSON array of {name, inputs}

### 2B. Reusable Controls (7 components)

1. **SliderInput** — props: label, value, min, max, step, unit, onChange. Layout: label+value top line, full-width range input below, min/max at ends. Receives dynamic min/max from constraints.
2. **SelectInput** — props: label, value, options, onChange
3. **ToggleSwitch** — segmented control: 2-3 options, active=bg-blue-600
4. **SectionCard** — bg-slate-800, border-slate-700, rounded-lg, section title uppercase
5. **BatterySelector** — buttons: [1S][2S][3S][4S][6S][8S][12S], onClick sets voltage to N×3.7V
6. **GeometryOverrides** — collapsible panel, 4 rows: [checkbox Auto] [label] [slider/value] [unit]
7. **ChangePreviewDialog** — modal overlay, shows table of key value changes, [Apply][Cancel] buttons

### 2C. Input Sections (5 + overrides)

1. **DimensionsSection**: motorOD, stackLength, airGap, bellThickness
2. **MagnetSection**: magnetGrade (dropdown), magnetThickness, magnetEmbrace
3. **WindingSection**: targetKv, slotCount/poleCount (linked dropdowns with combo validity indicator), wireGauge + override toggle, fillFactor, windingLayers
4. **StatorSection**: steelGrade, slotOpeningWidth (slotted only), windingThickness (slotless only)
5. **OperatingSection**: supplyVoltage (with BatterySelector), currentDensity, ambientTemp, operatingTemp
6. **GeometryOverrides**: slotDepth, toothWidth, statorYoke, rotorYoke (all with Auto checkbox)

### 2D. Results Panel

1. **KeyMotorConstants** — prominent card: Kv (color-coded vs target: green ±5%, yellow ±10%, red >10%), Kt, Ke, Km, R, L, η, noLoadRPM
2. **GeometrySummary** — table: statorOD, statorBore, airGapDiameter, effectiveAirGap, toothWidth, slotDepth, yokeThicknesses, turns/tooth, turns/phase, wire dia, fill factor (pass/fail)
3. **MagneticsSummary** — table: Br_temp, Hci_temp, Bg, Bg1, flux/pole, kw, skinDepth, demagMargin, coggingTorque
4. **PerformanceSummary** — table: maxTorque, maxPower, maxCurrent, losses breakdown, time constants, tempRise
5. **WarningsDisplay** — colored banners: red=error, yellow=warning, blue=info. Left border 4px.

### 2E. Layout Components

- **Header**: title left, toggles center, preset dropdown right
- **TwoColumnLayout**: CSS grid `grid-template-columns: 280px 1fr`
- **TabPanel**: 3 tab buttons, active underline, content area scrollable
- **Footer**: slot/pole validity, design notes

---

## Phase 3: Visualizations

### 3A. Motor Cross-Section SVG (Module C)

**SVG**: viewBox `0 0 480 480`, center at (240,240), scale = 190/(motorOD/2)

**Sub-components** (outside → inside):

1. RotorBell — full annular ring, #9ca3af (aluminum gray)
2. RotorBackIron — full annular ring, #6b7280 (steel gray)
3. Magnets — poleCount arc segments alternating #dc2626 (N) / #2563eb (S). Arc span = embrace × (360/poles). Gaps visible.
4. AirGap — transparent or faint stroke ring
5. StatorTeeth (slotted) — slotCount radial trapezoidal projections
6. WindingCoils (slotted) — solid fills in slots. Phase A=#ef4444, B=#22c55e, C=#3b82f6. Dot (●) for into-page, cross (×) for out-of-page. Layout from star-of-slots algorithm.
7. SlotlessWinding — annular ring with phase color sectors
8. StatorYoke — inner ring, #6b7280
9. DimensionLines — thin lines + arrowheads (SVG markers) + rotated text labels for: motorOD, statorBore, airGap, magnetThickness, toothWidth, statorYoke, rotorBackIron
10. SVGTooltip — custom popup on hover per element

**Rotor rotation**: Accept `rotorAngle` prop (electrical degrees from timing diagram). Apply `transform="rotate(angle)"` to rotor group (bell + back-iron + magnets).

**d3.arc()** used for all annular sectors. Import from `d3-shape`.

### 3B. B-H Curve (Module D)

Custom SVG ~400×300. Second quadrant (H<0, B>0).

- Grid, axes, labels
- Dashed gray: B-H at 20°C (linear: (0,Br_20) to (-Hci_20,0))
- Solid blue: B-H at opTemp (linear: (0,Br_temp) to (-Hci_temp,0))
- Solid red: Load line through origin, slope = -μ₀·l_m/g_eff
- Large dot: operating point at intersection
- Orange highlight if demagMargin < 20%

### 3C. Performance Curves (Module E)

**PerformanceCurves.tsx** — recharts ComposedChart, dual Y-axes:

- X: RPM (0 to noLoadRPM)
- Left Y: Torque (mN·m auto-scaled)
- Right Y: Current (A)
- Blue solid: torque vs speed
- Red solid: current vs speed
- Green dashed: continuous operating limit line
- **Draggable dot**: rated operating point. onClick/onMouseMove handler. Updates operatingSpeedFraction state. Real-time loss recomputation.

**EfficiencyCurve.tsx** — recharts AreaChart, peak annotation

**LossBreakdown.tsx** — recharts BarChart at the current operating point (from draggable dot)

### 3D. Reluctance Network (Module F)

Custom SVG ~400×300. Circuit loop:

- F_magnet (battery symbol) → R_yoke_rotor (zigzag) → R_magnet → R_airgap → R_tooth (absent for slotless) → R_yoke_stator → back to F_magnet
- Each element: symbol + label + value in scientific notation
- Phi_pole label on circuit path
- Dominant element highlighted (thicker stroke)

### 3E. Electronics Diagram + Timing (Module G)

**Block diagram** (~400×150):

- [Battery V_dc] → [ESC/Inverter] → [BLDC Motor] with wye symbol
- [Hall Sensors] → [MCU] ← [Current Sense]
- Power flow: thick red/black. Signal: thin blue.
- Dynamic text: V_dc, f_e, Kv, Kt, R, xS LiPo count

**Commutation timing** (~400×200, below block diagram):

- Toggle: 6-step trapezoidal | Sinusoidal (FOC)
- 6-step: 3 Hall signals (square waves, 120° offset) + 3 phase voltages (trapezoidal)
- Sinusoidal: 3 smooth sine waves, 120° offset
- 1 electrical period shown
- **Draggable playhead**: vertical line. Position maps to electrical angle. Updates `rotorAngle` state → cross-section rotates to match.

---

## Phase 4: Integration + Interactive Features

### 4A. Wire Everything Together

- Replace stub computeAll with real engine
- Pass constraints to all SliderInput components
- Pass operatingSpeedFraction to PerformanceCurves + LossBreakdown
- Pass rotorAngle to MotorCrossSection
- Pass windingLayout to WindingCoils/SlotlessWinding

### 4B. Change Preview Dialog

- On topology toggle: compute derived for both states, show diff of Bg, L, cogging, g_eff
- On layer toggle: compute with both kw values, show diff of Kv, Kt, η
- On preset load: show diff of all changed fields

### 4C. SVG Tooltips

- `onMouseEnter`/`onMouseLeave` handlers on SVG elements
- State: `{ visible, x, y, content }`
- Tooltip content per element type:
  - Magnet: grade, thickness, Br_temp, arc angle, N/S pole
  - Tooth: number, width, B_tooth, phase assignment
  - Yoke: thickness, B_yoke
  - Winding: phase, direction, turns/tooth, wire gauge

### 4D. React.memo Optimization

- MotorCrossSection: memo on geometry fields
- PerformanceCurves: memo on performanceCurve array ref
- BHCurve: memo on Br_temp, Hci_temp, B_operating, H_operating
- ReluctanceNetwork: memo on reluctance values

---

## Phase 5: Enhancements

### 5A. Comparison Mode

- "Compare" button → clone inputs → Config B with diff-only override panel
- Side-by-side results with ΔValue indicators (green=better, red=worse)
- Two `useMemo(computeAll)` calls
- New files: ComparisonLayout, DiffPanel, DeltaIndicator

### 5B. Motor Cross-Section Animation

- Rotor rotation via `requestAnimationFrame`
- Play/pause button + speed slider (0.01x-1x)
- Flux lines: curved arcs from magnet through gap into teeth
- Phase commutation: winding colors pulse in sequence
- New files: AnimationControls, FluxLines

### 5C. Winding Layout Diagram

- Unrolled diagram showing slot numbers, phase assignments, coil connections, star point
- From star-of-slots output
- New file: WindingDiagram.tsx

### 5D. Full B-H Hysteresis Loop

- Toggle for full 4-quadrant loop + minor recoil loop
- Extends BHCurve.tsx

---

## File Structure (Complete)

```
bldc-simulator/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── vitest.config.ts
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── vite-env.d.ts
│   ├── types/
│   │   ├── index.ts
│   │   ├── motor-inputs.ts
│   │   ├── motor-derived.ts
│   │   ├── constraints.ts
│   │   └── data-types.ts
│   ├── data/
│   │   ├── index.ts
│   │   ├── constants.ts
│   │   ├── magnet-grades.ts
│   │   ├── awg-table.ts
│   │   ├── steel-grades.ts
│   │   ├── presets.ts
│   │   ├── slot-pole-data.ts
│   │   └── slot-pole-single-layer.ts
│   ├── engine/
│   │   ├── index.ts
│   │   ├── compute-all.ts
│   │   ├── helpers.ts
│   │   ├── winding-layout.ts
│   │   ├── constraints.ts
│   │   ├── compute-losses-at.ts
│   │   └── steps/
│   │       ├── step01-magnet-temp.ts
│   │       ├── step02-geometry.ts
│   │       ├── step03-carter.ts
│   │       ├── step04-flux.ts
│   │       ├── step05-winding-factor.ts
│   │       ├── step06-turns.ts
│   │       ├── step07-wire-check.ts
│   │       ├── step08-motor-constants.ts
│   │       ├── step09-rl.ts
│   │       ├── step10-reluctance.ts
│   │       ├── step11-operating-point.ts
│   │       ├── step12-losses.ts
│   │       ├── step13-curves.ts
│   │       ├── step14-thermal.ts
│   │       ├── step15-time-constants.ts
│   │       ├── step16-skin-depth.ts
│   │       ├── step17-demag.ts
│   │       ├── step18-cogging.ts
│   │       └── step19-warnings.ts
│   ├── state/
│   │   ├── index.ts
│   │   ├── reducer.ts
│   │   ├── defaults.ts
│   │   └── preset-storage.ts
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── TwoColumnLayout.tsx
│   │   │   ├── TabPanel.tsx
│   │   │   └── Footer.tsx
│   │   ├── inputs/
│   │   │   ├── InputPanel.tsx
│   │   │   ├── DimensionsSection.tsx
│   │   │   ├── MagnetSection.tsx
│   │   │   ├── WindingSection.tsx
│   │   │   ├── StatorSection.tsx
│   │   │   ├── OperatingSection.tsx
│   │   │   └── controls/
│   │   │       ├── SliderInput.tsx
│   │   │       ├── SelectInput.tsx
│   │   │       ├── ToggleSwitch.tsx
│   │   │       ├── SectionCard.tsx
│   │   │       ├── BatterySelector.tsx
│   │   │       ├── GeometryOverrides.tsx
│   │   │       └── ChangePreviewDialog.tsx
│   │   ├── results/
│   │   │   ├── ResultsPanel.tsx
│   │   │   ├── KeyMotorConstants.tsx
│   │   │   ├── GeometrySummary.tsx
│   │   │   ├── MagneticsSummary.tsx
│   │   │   ├── PerformanceSummary.tsx
│   │   │   ├── WarningsDisplay.tsx
│   │   │   └── ResultRow.tsx
│   │   └── visualizations/
│   │       ├── VisualizationPanel.tsx
│   │       ├── MotorCrossSection.tsx
│   │       ├── cross-section/
│   │       │   ├── RotorBell.tsx
│   │       │   ├── RotorBackIron.tsx
│   │       │   ├── Magnets.tsx
│   │       │   ├── StatorTeeth.tsx
│   │       │   ├── StatorYoke.tsx
│   │       │   ├── WindingCoils.tsx
│   │       │   ├── SlotlessWinding.tsx
│   │       │   ├── DimensionLines.tsx
│   │       │   ├── SVGTooltip.tsx
│   │       │   └── utils.ts
│   │       ├── BHCurve.tsx
│   │       ├── PerformanceCurves.tsx
│   │       ├── EfficiencyCurve.tsx
│   │       ├── LossBreakdown.tsx
│   │       ├── ReluctanceNetwork.tsx
│   │       └── ElectronicsDiagram.tsx
│   └── utils/
│       ├── format.ts
│       └── color.ts
└── tests/
    └── engine/
        ├── compute-all.test.ts
        ├── winding-layout.test.ts
        ├── constraints.test.ts
        ├── step01-magnet-temp.test.ts
        ├── step02-geometry.test.ts
        ├── step03-carter.test.ts
        ├── step04-flux.test.ts
        ├── step06-turns.test.ts
        ├── step09-rl.test.ts
        ├── step10-reluctance.test.ts
        ├── step12-losses.test.ts
        └── helpers.test.ts
```

---

## Parallel Agent Strategy per Phase

### Phase 1 (5 parallel agents):

- **Agent 1**: types/ + data/ + engine/steps 1-9 + engine/helpers
- **Agent 2**: engine/steps 10-19 + engine/compute-all
- **Agent 3**: engine/winding-layout + engine/constraints + engine/compute-losses-at
- **Agent 4**: tests/engine/ (all test files)
- **Agent 5**: Project scaffolding (package.json, configs, index.css)

### Phase 2 (3 parallel agents):

- **Agent 1**: state/ + controls/ (7 components)
- **Agent 2**: inputs/ (5 sections + GeometryOverrides + ChangePreviewDialog + InputPanel)
- **Agent 3**: results/ (5 cards + ResultsPanel) + layout/ (Header, TwoColumnLayout, TabPanel, Footer)

### Phase 3 (4 parallel agents):

- **Agent 1**: Motor cross-section (MotorCrossSection + all 9 sub-components + utils)
- **Agent 2**: BHCurve + PerformanceCurves (with draggable point) + EfficiencyCurve
- **Agent 3**: LossBreakdown + ReluctanceNetwork
- **Agent 4**: ElectronicsDiagram + commutation timing waveforms

### Phase 4 (2 parallel agents):

- **Agent 1**: Integration wiring in App.tsx + VisualizationPanel + TabPanel content
- **Agent 2**: SVGTooltip + ChangePreviewDialog integration + React.memo optimization

### Phase 5 (4 parallel agents):

- **Agent 1**: Comparison mode
- **Agent 2**: Animation (rotation + flux lines + commutation)
- **Agent 3**: Winding layout diagram
- **Agent 4**: Full B-H hysteresis loop

---

## Visual Design System

### Colors (Tailwind classes)

```
Background:        bg-slate-900       (#0f172a)
Surface:           bg-slate-800       (#1e293b)
Surface elevated:  bg-slate-700       (#334155)
Border:            border-slate-700   (#475569 for subtle, #334155 for card)
Text primary:      text-slate-100     (#f1f5f9)
Text secondary:    text-slate-400     (#94a3b8)
Text label:        text-slate-500     (#64748b)
Accent blue:       text-blue-500      (#3b82f6)
Accent green:      text-green-500     (#22c55e)
Accent yellow:     text-yellow-500    (#eab308)
Accent red:        text-red-500       (#ef4444)
Phase A:           #ef4444 (red-500)
Phase B:           #22c55e (green-500)
Phase C:           #3b82f6 (blue-500)
Magnet N:          #dc2626 (red-600)
Magnet S:          #2563eb (blue-600)
Steel:             #6b7280 (gray-500)
Aluminum:          #9ca3af (gray-400)
Copper:            #f59e0b (amber-500)
```

### Typography

```
Section headers: text-xs font-bold uppercase tracking-wider text-slate-400
Input labels:    text-xs text-slate-400
Values:          text-sm font-mono text-slate-100
Units:           text-xs text-slate-500
```

### Layout Tokens

```
Card:    bg-slate-800 border border-slate-700 rounded-lg p-3
Gap:     gap-3 (12px)
Input:   h-7 (28px height)
Slider:  h-1.5 track, bg-slate-600 track, blue-500 thumb
```

---

## Verification Checklist

### Physics

- [ ] All 4 presets produce valid outputs (no NaN/Infinity)
- [ ] 2306 Racing: Kv≈1700±170, Bg 0.7-0.9T, R 30-150mΩ, η 75-90%
- [ ] Slotless preset: cogging=0, k_c=1, g_eff >> slotted g_eff
- [ ] Km invariance: same geometry, Kv=1700 vs Kv=3400 → Km within 5%
- [ ] Slotted L_phase 5-20× higher than slotless
- [ ] Temperature derating: Br drops ~7% at 80°C, Hci drops ~33%
- [ ] Carter coefficient: 1.02-1.5 for typical slotted, exactly 1.0 for slotless
- [ ] Winding factor: 0.933 for 12S/14P double, 0.966 for single

### Visual

- [ ] Cross-section shows correct number of magnets = poleCount
- [ ] Cross-section shows correct number of teeth = slotCount (slotted)
- [ ] Topology toggle: teeth appear/disappear, winding changes representation
- [ ] Dimension lines update when motorOD changes
- [ ] B-H curves shift with temperature
- [ ] Load line rotates with air gap/magnet thickness
- [ ] Reluctance network values update live
- [ ] Electronics diagram shows correct xS count

### Interaction

- [ ] All sliders dispatch and trigger recalculation
- [ ] Conditional inputs show/hide correctly (slotOpeningWidth vs windingThickness)
- [ ] Preset loading works with preview dialog
- [ ] Custom preset save/load/delete works
- [ ] Geometry overrides update both physics and SVG
- [ ] Draggable operating point updates loss breakdown in real-time
- [ ] Timing diagram playhead rotates cross-section

---

## Remaining Unresolved

1. **Single-layer kw values**: Full table for all 16 combos needed. Star-of-slots algorithm will compute dynamically. Lookup tables serve as validation reference.
2. **D3 usage**: Confirmed: use `d3-shape` (d3.arc()) for motor cross-section arcs.
