# Outrunner BLDC motor electromagnetic design: a complete engineering reference

**Designing an outrunner brushless DC motor from scratch requires mastering an interlocking chain of electromagnetic, thermal, and mechanical calculations that span from permanent magnet selection through to final performance validation.** This reference covers every formula, derivation, and design tradeoff needed to take a set of requirements — target Kv, voltage, torque — and produce a fully dimensioned motor for both slotted and slotless stator configurations. The focus is on drone-class motors in the **50–80 mm diameter** range, though all equations generalize to any size. Every variable is defined in SI units, numerical examples use a representative 60 mm OD, 12-slot/14-pole outrunner, and key references include Hanselman's *Brushless PM Motor Design*, Hendershot & Miller's *Design of Brushless PM Machines*, and Gieras's *Permanent Magnet Motor Technology*.

---

## 1. Magnetic circuit design: from magnets to flux

### 1.1 Permanent magnet selection

NdFeB sintered magnets dominate outrunner BLDC design. The grade number (N35–N52) encodes the maximum energy product BH_max in MGOe. Letter suffixes indicate thermal grade.

| Grade | B_r (T) | H_cb (kA/m) | H_ci (kA/m) | BH_max (kJ/m³) | Max temp (°C) |
|-------|---------|-------------|-------------|-----------------|---------------|
| N35 | 1.17 | 867 | 955 | 263 | 80 |
| N42 | 1.28 | 923 | 955 | 318 | 80 |
| N48 | 1.38 | 836 | 875 | 366 | 80 |
| N52 | 1.43 | 796 | 875 | 398 | 80 |
| N42SH | 1.28 | 923 | 1592 | 318 | 150 |
| N52H | 1.43 | 796 | 1353 | 398 | 120 |

Key properties: recoil permeability **μ_r ≈ 1.05** for all sintered NdFeB; temperature coefficient of B_r is **α_Br ≈ −0.11 %/°C**; temperature coefficient of H_ci is **β_Hci ≈ −0.55 %/°C**. For drone motors, **N52SH or N42SH** provides the best balance of flux density and thermal margin. Standard N52 with its 80°C limit is risky without careful thermal management.

### 1.2 Air gap flux density calculation

The fundamental air gap flux density from the magnet operating point, assuming infinite iron permeability:

**B_g = B_r × l_m / (l_m + μ_r × g_eff)**

where l_m = magnet thickness (m), g_eff = effective air gap (m), μ_r = recoil permeability (≈1.05).

For **slotted motors**, the effective air gap includes the Carter coefficient to account for slot openings:

**g_eff = k_c × g_mech**, where the Carter coefficient is:

**k_c = τ_s / (τ_s − γ × g′)**

with τ_s = slot pitch = πD_bore/N_slots, g′ = g_mech + l_m/μ_r, and:

**γ ≈ (b_o/g′)² / (5 + b_o/g′)**

where b_o = slot opening width. The exact form is γ = (4/π)[b_o/(2g′) × arctan(b_o/(2g′)) − ln√(1 + (b_o/(2g′))²)]. Typical k_c values range **1.02–1.5**.

For **slotless motors**, k_c = 1.0 (no slots), but the effective air gap is much larger:

**g_eff_slotless = g_mech + t_winding**

where t_winding = radial winding thickness (typically 1.5–3 mm). This dramatically reduces B_g compared to slotted designs.

Including leakage and saturation effects, the complete expression becomes:

**B_g = B_r × l_m / (l_m + μ_r × k_c × k_sat × g) × (1/k_leak)**

where k_sat ≈ 1.05–1.2 (iron saturation factor) and k_leak ≈ 1.05–1.2 (leakage factor). The fundamental harmonic component is:

**B_g1 = (4/π) × B_g × sin(α_m × π/2)**

where α_m = magnet pole-arc-to-pole-pitch ratio (embrace), typically **0.7–0.9**.

### 1.3 Reluctance circuit model

The per-pole magnetic equivalent circuit has an MMF source (the magnet) driving flux through series reluctances:

**MMF: F_m = B_r × l_m / (μ₀ × μ_r)**

Each reluctance: **R = l / (μ₀ × μ_r × A)**

- **Magnet**: R_m = l_m / (μ₀ × μ_r × A_m), where A_m = α_m × (πD_g/2p) × L_stk
- **Air gap**: R_g = g_eff / (μ₀ × A_g), where A_g = (πD_g/2p) × L_stk
- **Stator tooth**: R_tooth = l_tooth / (μ₀ × μ_iron × A_tooth)
- **Stator yoke**: R_sy = (πD_sy_mean/4p) / (μ₀ × μ_iron × h_sy × L_stk)
- **Rotor yoke**: R_ry = (πD_ry_mean/4p) / (μ₀ × μ_iron × h_ry × L_stk)

Total flux: **Φ_g = F_m / (R_m + R_g + R_tooth + R_sy/2 + R_ry/2)**

With unsaturated iron (μ_iron = 2000–8000), the tooth and yoke reluctances are negligible: **Φ_g ≈ F_m / (R_m + R_g)**, and **B_g = Φ_g / A_g**. In the numerical example (60 mm motor, N52, l_m = 2.5 mm, g = 0.5 mm), R_m ≈ 1.95 × 10⁷ A·t/Wb dominates over R_g ≈ 3.34 × 10⁶ A·t/Wb by roughly 6:1 — characteristic of surface-PM motors where the magnet itself is the main reluctance.

### 1.4 Back-iron thickness

The yoke carries half the flux per pole circumferentially. From flux conservation:

**Stator yoke**: h_sy = B_g × α_m × πD_g / (4p × B_sy_max × k_stack)

**Rotor yoke**: h_ry = B_g × α_m × πD_g / (4p × B_ry_max)

where B_sy_max ≈ 1.2–1.6 T (silicon steel), B_ry_max ≈ 1.0–1.4 T (solid steel), k_stack ≈ 0.95. **High pole counts dramatically thin the yoke** — doubling pole count halves the required yoke thickness. For a 14-pole drone motor, typical stator yoke is **2.5–4 mm** and rotor yoke is **1.5–2.5 mm**.

### 1.5 Flux linkage and leakage

Flux linkage per phase: **λ = N_ph × k_w × Φ_pole**, where Φ_pole = B_g × α_m × (πD_g/2p) × L_stk. Back-EMF follows from Faraday's law: **e = dλ/dt = λ_peak × p × ω_m**. Leakage sources include magnet-to-magnet leakage (flux short-circuiting between adjacent poles), slot leakage (flux crossing between tooth tips), and end-winding leakage. The combined leakage coefficient for well-designed surface-PM motors is typically **k_leak = 1.05–1.20**, meaning 5–20% of total magnet flux does not cross the air gap usefully.

---

## 2. Winding design: turns, wire, and constants

### 2.1 Back-EMF constant derivation

From Faraday's law, the flux linkage of one phase with sinusoidal spatial distribution is λ(θ) = N_ph × k_w × Φ_pole × cos(p × θ_m). Differentiating:

**e_phase = N_ph × k_w × Φ_pole × p × ω_m × sin(p × θ_m)**

The peak phase back-EMF constant is therefore:

**K_e_phase = p × N_ph × Φ_pole × k_w** [V·s/rad]

For a wye-connected motor, the line-to-line back-EMF constant is **K_e_ll = √3 × K_e_phase**. The motor's Kv rating (no-load RPM per volt, line-to-line) relates as:

**Kv = 60 / (2π × K_e_ll)** [RPM/V]

### 2.2 Number of turns from target Kv

Solving the Kv equation for turns per phase:

**N_ph = 60 / (2π × √3 × p × Kv × Φ_pole × k_w)**

For a 12-slot motor with 4 coils per phase in series, N_ph = 4 × N_tooth, so turns per tooth = N_ph/4. **Kv is inversely proportional to turns**: doubling turns halves Kv exactly, regardless of wire gauge. The rewinding rule is simply Original_Turns × Original_Kv = New_Turns × New_Kv.

### 2.3 Torque constant and its equivalence to K_e

From power balance in a lossless motor: P_elec = e × i = T × ω_m. Since e = K_e × ω_m, we get T = K_e × i, giving **K_t = K_e** in SI units (N·m/A = V·s/rad). For 3-phase sinusoidal (FOC) drive: **T = (3/2) × p × λ_m × I_q**, where λ_m = K_e_phase/p. The practical hobbyist conversion for trapezoidal commutation:

**K_t [N·m/A] ≈ 8.27 / Kv [RPM/V]**

The **motor constant** K_m = K_t/√R [N·m/√W] is winding-independent — it stays constant regardless of turns count because K_t ∝ N while R ∝ N², giving K_m ∝ N/N = constant. This makes K_m the true figure of merit for comparing motor designs.

### 2.4 Winding factor

The winding factor **k_w = k_p × k_d × k_s** combines three components:

- **Pitch factor**: k_p = sin(coil_span_electrical/2). For concentrated single-tooth windings, this depends on the slot/pole combination geometry.
- **Distribution factor**: k_d = sin(m × β/2) / (m × sin(β/2)), where m = slots per pole per phase, β = electrical angle between adjacent slots.
- **Skew factor**: k_s = sin(γ/2)/(γ/2) where γ = skew angle in electrical radians. For unskewed motors (most drone outrunners), k_s = 1.0.

For fractional-slot concentrated windings, the star-of-slots method yields the combined winding factor directly:

| Slot/Pole | q (SPP) | k_w1 | LCM (cogging) | Symmetry |
|-----------|---------|------|----------------|----------|
| **12S/14P** | 0.286 | **0.933** | 84 | 2 |
| 12S/10P | 0.400 | 0.933 | 60 | 2 |
| **9S/12P** | 0.250 | **0.866** | 36 | 3 |
| 12S/16P | 0.250 | 0.866 | 48 | 4 |
| 18S/16P | 0.375 | 0.945 | 144 | 2 |
| 24S/22P | 0.364 | 0.949 | 264 | 2 |

**12S/14P** is the most popular for drone outrunners: high winding factor (0.933), excellent cogging characteristics (LCM = 84), and 2-fold symmetry ensuring balanced radial forces.

### 2.5 Wire selection and fill factor

Current density determines wire gauge: **A_wire = I_rms / J**, where J = 5–10 A/mm² (continuous, air-cooled) or **10–20 A/mm² for drone motors** with propeller airflow. Skin depth in copper at 20°C is:

**δ = √(ρ_Cu / (π × f × μ₀))** [m]

At the electrical frequencies typical of drone motors (1–4 kHz), δ ≈ 1.1–2.1 mm, so standard magnet wire up to about AWG 16 (d = 1.29 mm) experiences negligible skin effect. When wire diameter exceeds 2δ, use multiple parallel strands or Litz wire.

Fill factor (copper area / slot area) ranges:

- Hand-wound round wire: **0.30–0.40**
- Machine-wound concentrated: **0.50–0.60**
- Precision wound / rectangular wire: **0.65–0.78**
- Theoretical maximum (hexagonal close-pack): ~0.907

Slotless motors typically achieve **lower fill factors** because the winding is potted in epoxy without iron teeth to constrain the geometry.

### 2.6 Phase resistance and inductance

**Phase resistance**: R_phase = ρ_Cu × L_wire / A_wire, where ρ_Cu(20°C) = 1.724 × 10⁻⁸ Ω·m and L_wire = N_coils_per_phase × N_turns × (2L_active + 2L_endturn). Temperature correction: R(T) = R₂₀ × [1 + 0.00393 × (T − 20)]. For concentrated windings, end-turn length ≈ π × (w_tooth + w_slot)/2 per side. **Resistance scales as N²**: doubling turns doubles wire length and halves wire cross-section.

**Phase inductance** has multiple components: L_phase = L_gap + L_slot + L_end, where:

- **Air gap inductance**: L_gap = (6 × μ₀ × r_g × L_eff × N_s² × k_w²) / (π × p² × g_eff)
- **Slot leakage**: L_slot = μ₀ × N_t² × L_stk × λ_slot, with specific permeance λ_slot = h_s/(3w_s) + h_o/b_o for rectangular open slots
- **End winding**: typically **10–20% of total** for concentrated windings

Mutual inductance between phases: M ≈ −L_gap/2 for balanced 3-phase. **Inductance also scales as N²**. For slotless motors, L_slot ≈ 0, making total inductance **5–20× lower** than equivalent slotted designs.

*Numerical example (60 mm, 12S14P, 8 turns/tooth, 4 coils/phase in series, AWG 20)*: R_phase ≈ **61 mΩ** at 20°C; L_phase ≈ **11 μH** (slotted) or **6–7 μH** (slotless).

---

## 3. Stator core materials and geometry

### 3.1 Core material comparison

| Property | Silicon steel (M19) | SMC (Somaloy) | Ferrite (MnZn) |
|----------|-------------------|---------------|-----------------|
| Saturation B_sat | **1.7–2.0 T** | 1.2–1.6 T | 0.35–0.5 T |
| μ_r | 2000–8000 | 200–900 | 1000–3000 |
| Core loss @ 1T, 400 Hz | 15–25 W/kg | 30–50 W/kg | 3–8 W/kg |
| Core loss @ 1T, 1 kHz | 70–120 W/kg | 50–80 W/kg | 15–30 W/kg |
| Density | 7650 kg/m³ | 7200–7500 | 4800 |
| k_thermal (W/m·K) | 25–40 (radial) | 10–20 | 3–5 |
| Flux isotropy | 2D (in-plane) | 3D | 3D |

**M19 silicon steel laminations (0.35 mm)** are standard for drone motors. Thinner laminations (0.2 mm) reduce eddy current losses at high electrical frequencies (>1 kHz) at the cost of lower stacking factor and higher material cost. SMC enables 3D flux paths (useful for axial-flux variants) but suffers from lower permeability and higher hysteresis loss. Ferrite's extremely low saturation (0.4 T) makes it impractical for torque-dense drone motors.

### 3.2 Tooth width and slot dimensions

From flux conservation at the tooth: B_g × τ_s × L_stk = B_tooth × w_tooth × L_stk × k_stack, giving:

**w_tooth = B_g × τ_s / (B_tooth_max × k_stack)**

where τ_s = πD_bore/N_slots and B_tooth_max = 1.4–1.8 T. Slot area follows from winding requirements:

**A_slot = N_turns × A_wire / k_fill**

Slot depth = A_slot / w_slot_avg. Slot openings should be minimized to reduce cogging (typically **1.5–3 mm**) while allowing wire insertion. The stator yoke thickness is:

**h_sy = B_g × α_m × πD_g / (4p × B_sy_max × k_stack)**

*Example (60 mm, 12S14P)*: τ_s = π × 51/12 = 13.35 mm; with B_g = 0.8 T, B_tooth = 1.5 T: **w_tooth ≈ 7.1 mm**. Slot opening ≈ 6.2 mm. Yoke thickness with 14 poles: **h_sy ≈ 3.0 mm**.

### 3.3 Slotless stator specifics

A slotless stator replaces iron teeth with a smooth cylindrical back-iron ring. The winding sits in the enlarged air gap as a self-supporting, epoxy-potted structure. The effective air gap becomes g_eff = g_mech + t_winding, typically **2–5 mm** versus **0.5–1.0 mm** for slotted. This dramatically reduces air gap flux density and torque density — **slotless motors produce roughly 70–85% of the torque** of an equivalently sized slotted motor. The stator back-iron is still required to complete the magnetic circuit but can be thinner since it only carries circumferential flux, not radial tooth flux.

---

## 4. Rotor design: magnets, poles, and retention

### 4.1 Rotor dimensional chain

For an outrunner, the dimensional relationships work inward from the motor OD:

Motor OD = Rotor bell OD → subtract bell wall thickness (typically 1–2 mm aluminum) → Rotor back-iron outer surface → subtract h_ry → Magnet outer surface → subtract l_m → Magnet inner surface (= air gap outer boundary) → subtract g_mech → Stator outer surface.

The **air gap diameter** D_g ≈ Motor_OD − 2(t_bell + h_ry + l_m/2) determines the torque-producing radius.

### 4.2 Magnet geometry

**Magnet thickness** l_m = 2–4 mm for drone motors. Thicker magnets increase flux but with diminishing returns (the magnet's own reluctance increases). The optimum ratio l_m/g_eff ≈ 3–6 balances flux density against magnet cost and weight.

**Magnet embrace** (pole-arc ratio) α_m = magnet arc / pole pitch, typically **0.7–0.9**. The magnet arc angle per pole is α_mag = α_m × (360°/2p). Higher embrace increases torque but raises cogging and produces more trapezoidal (rather than sinusoidal) back-EMF. **α_m ≈ 0.85** is a good default.

### 4.3 Pole count selection

The electrical frequency f_e = (RPM × p)/60, where p = pole pairs. Higher pole count means:

- **Thinner required yoke** (halves each time poles double) → weight savings
- **Shorter end turns** → lower copper loss, better for pancake geometry
- **Higher electrical frequency** → increased iron losses (∝ f^1.5 to f²)
- **Need for thinner laminations** at high f_e

For **50–80 mm drone motors**, 12–14 poles (6–7 pairs) is standard. Larger/slower motors (gimbal, large multirotors) may use 22–28 poles.

### 4.4 Magnet retention

In an outrunner, centrifugal force pushes magnets **outward against the rotor bell** — this actually aids retention, making the outrunner inherently more mechanically robust than an inrunner where centrifugal force tries to fling magnets off the rotor. The centrifugal force per magnet is **F_c = m × ω² × r**. For a 3 g magnet at 25 mm radius and 10,000 RPM: F_c = 0.003 × 1047² × 0.025 ≈ **82 N**. Standard structural epoxy with 15 MPa shear strength needs only ~5.5 mm² bond area, easily exceeded by typical magnet footprints. Additional retention via machined pockets in the bell or retaining rings provides safety margin.

**Surface-mounted magnets** are nearly universal for outrunners due to manufacturing simplicity and the favorable centrifugal force direction. Interior PM (IPM) is rarely used — the complexity of embedding magnets in a rotating outer shell is seldom justified. **Halbach arrays** can boost air-gap flux by 10–30% while eliminating the need for rotor back-iron, but manufacturing complexity limits them to specialized applications.

---

## 5. Electromagnetic performance and loss calculations

### 5.1 Torque and power

From the Lorentz force on all active conductors:

**T = 2 × p × N_ph × B_g × L_stk × r_g × k_w × I** [N·m]

This bundles into **T = K_t × I**, where K_t = 2 × p × N_ph × B_g × L_stk × r_g × k_w. Mechanical power output is **P_mech = T × ω_m = T × 2πn/60**. The sizing equation expressing this geometrically:

**T = (π/4) × B_avg × A_elec × D² × L**

where B_avg = average air gap flux density (0.4–0.7 T accounting for spatial distribution), A_elec = electric loading = total ampere-conductors per meter of circumference (typically 10,000–40,000 A/m for small air-cooled motors). **Torque scales with D²L** — diameter has quadratic impact, making it far more effective to increase diameter than length.

The torque per rotor volume (TRV) is simply B_avg × A_elec. Typical TRV for air-cooled PM motors: **14–42 kNm/m³**.

### 5.2 Speed constant Kv

At no load, the applied voltage equals the back-EMF: V = K_e × ω, giving:

**Kv = ω_no-load / V = 1 / K_e** [rad/s per V]

Converting to the common RPM/V convention: **Kv [RPM/V] = 60 / (2π × K_e_ll)**. For a wye-connected motor with sinusoidal drive, the maximum no-load speed is:

**ω_max = V_dc / (√3 × K_e_phase)**

*Example*: At K_e_ll = 60/(2π × 700) = 0.01364 V·s/rad, on 22.2V (6S LiPo): RPM_max = 700 × 22.2 ≈ **15,540 RPM**.

### 5.3 Iron loss: the Steinmetz equation

Core losses separate into hysteresis and eddy current components:

**P_iron = k_h × f × B^β + k_e × f² × B²** [W/kg]

where k_h = hysteresis coefficient, k_e = eddy current coefficient, β ≈ 1.6–2.2, f = electrical frequency, B = peak flux density. For **M19 29-gauge silicon steel**: k_h ≈ 0.011–0.02, k_e ≈ 4.5×10⁻⁶ to 5×10⁻⁵; core loss at 1.5 T, 60 Hz ≈ 2.5–3.5 W/kg.

Since BLDC motors have non-sinusoidal flux waveforms (trapezoidal back-EMF, PWM harmonics), the **improved Generalized Steinmetz Equation (iGSE)** is preferred:

**P_v = (1/T) × ∫₀ᵀ k_i × |dB/dt|^α × (ΔB)^(β−α) dt**

where k_i = k / [(2π)^(α−1) × ∫₀^(2π) |cos θ|^α × 2^(β−α) dθ], and ΔB = peak-to-peak flux density. The iGSE uses the same Steinmetz parameters as the original equation, making it practical when only manufacturer sinusoidal loss data is available.

Iron losses occur in stator teeth (highest flux density, space harmonics), stator yoke, and rotor back-iron (typically small for surface PM). At typical drone motor operating points, iron losses account for **2–8% of input power**.

### 5.4 Copper loss and AC effects

DC copper loss: **P_cu = 3 × I²_rms × R_phase** [W]. Temperature correction is critical — at 100°C, copper resistivity increases **31%** versus room temperature.

At high electrical frequencies, AC resistance exceeds DC resistance due to skin and proximity effects. The AC/DC resistance ratio from Dowell's analysis depends on the ratio Q = d_wire/δ (wire diameter to skin depth) and the number of winding layers m. For most drone motors operating below 4 kHz with wire diameters under 1.3 mm, **k_ac = R_ac/R_dc ≈ 1.0–1.1** — AC effects are minor. At very high speeds (>30,000 RPM) with thick conductors, k_ac can reach 2–5×, requiring Litz wire or parallel fine strands.

### 5.5 Cogging torque and its elimination

Cogging torque arises from the rotor seeking minimum-reluctance positions: **T_cog = −(1/2) × Φ² × dR/dθ**. Its frequency is **LCM(N_slots, 2p)** cycles per revolution — higher LCM means lower amplitude cogging. Minimization techniques in order of effectiveness:

- **Fractional-slot concentrated windings** with high LCM (50–80% reduction)
- **Magnet skewing** by one cogging pitch (up to 90% reduction)
- **Magnet arc optimization** to α_m ≈ 0.7–0.83
- **Slot opening minimization**
- **Magnet edge chamfering** for sinusoidal flux transition

For **slotless motors, cogging torque is identically zero** — there are no teeth to create reluctance variation. This is the single most important advantage of slotless topology.

### 5.6 Efficiency

**η = P_out / (P_out + P_cu + P_iron + P_mech + P_stray)**

Mechanical losses (bearing friction + windage) account for 1–3%. At light loads (hover conditions for drones), copper losses are modest and efficiency peaks at **80–88%**. At maximum thrust, heavy copper losses can push efficiency down to **55–65%**. The efficiency map varies with both speed and torque — iron losses dominate at high speed/low load, copper losses dominate at low speed/high load.

---

## 6. Thermal design constrains everything

### 6.1 Lumped-parameter thermal network

The motor's thermal behavior is modeled as an electrical circuit analogy with thermal resistances and capacitances at each node: winding, slot insulation, stator tooth, stator yoke, air gap, magnets, rotor back-iron, bell housing, and ambient. Conduction resistance is **R_th = L/(k × A)** [K/W]; convection resistance is **R_th = 1/(h × A)** [K/W].

Critical thermal conductivities: copper **~390 W/(m·K)**, silicon steel radial **25–40**, axial through laminations **2–5**, epoxy **0.2–0.5** (unfilled) to **0.6–2.0** (thermally filled), NdFeB **7–9**, slot fill composite **0.5–2.0** perpendicular to wire. The epoxy/insulation layer between copper and iron is typically the thermal bottleneck.

Convection from the rotating outrunner bell ranges from **30–80 W/(m²·K)** at typical speeds, rising to **50–100+ W/(m²·K)** in propeller wash — a significant advantage for drone motors.

### 6.2 Current density limits

| Cooling method | J_continuous (A/mm²) |
|---------------|----------------------|
| Natural convection (sealed) | 3–6 |
| Forced air (external fan) | 6–10 |
| Outrunner self-cooling | 8–12 |
| Drone motor (prop airflow) | 10–15 continuous, 15–25 burst |
| Liquid cooled | 15–30 |

**Slotless motors require 20–40% derating** of current density versus slotted equivalents because the winding is surrounded by low-conductivity epoxy/air rather than iron teeth. Mitigation strategies include thermally conductive potting compounds, thinner winding builds, and higher magnet thermal grades.

### 6.3 Temperature rise and demagnetization

Steady-state temperature rise: **ΔT = P_loss × R_th_total**. Transient: **T(t) = T_amb + ΔT_ss × (1 − e^(−t/τ_th))**, where τ_th = R_th × C_th and C_th = m × c_p. Typical thermal time constants for drone motors: winding 5–20 s, overall motor **30–120 s**.

Demagnetization check: at maximum operating temperature combined with maximum demagnetizing current (d-axis), the magnet's operating point must stay above the knee of the B-H curve with **≥10–20% margin**. For N52 magnets at 80°C, B_r drops 6.6% and H_ci drops 33%, making the knee dangerously close to the operating point — **N42SH or N45SH with 150°C ratings** are strongly recommended for reliable drone motors.

---

## 7. Electrical parameters and time constants

### 7.1 Complete voltage equation

Per-phase: **V = I × R + L × dI/dt + E_bemf**

In the d-q synchronous reference frame:

- V_d = R × I_d + L_d × dI_d/dt − ω_e × L_q × I_q
- V_q = R × I_q + L_q × dI_q/dt + ω_e × L_d × I_d + ω_e × λ_m

For surface-PM motors (non-salient), **L_d ≈ L_q**, simplifying the control algorithm. The PM flux linkage λ_m = K_e_phase/ω_e relates the magnet to the electrical domain.

### 7.2 Time constants

**Electrical time constant**: τ_e = L_phase/R_phase — determines current rise time. Typical drone motors: **0.01–0.5 ms**. Slotless motors have significantly lower τ_e (faster current response) due to their lower inductance. At maximum speed, the electrical period must be significantly larger than τ_e; for the 60 mm example motor at 15,500 RPM: electrical period = 1/1813 Hz = 0.55 ms >> τ_e = 0.18 ms, confirming adequate current tracking.

**Mechanical time constant**: τ_m = J × R / K_t² — determines acceleration response. The outrunner rotor inertia for a hollow cylinder (bell + magnets) is **J = (1/2) × m × (r_outer² + r_inner²)**. For the example motor: J ≈ 3.1 × 10⁻⁵ kg·m², giving τ_m ≈ **31 ms**. Outrunners inherently have higher inertia than inrunners of the same power rating.

### 7.3 Maximum speed from voltage

Available voltage for current drive decreases with speed: **V_available = V_dc/√3 − K_e_phase × ω_e**. Maximum current at speed: I_max = V_available / √(R² + (ω_e × L)²). When back-EMF approaches the supply voltage, field weakening (negative I_d) extends the speed range at the cost of reduced torque capability.

---

## 8. Dimensional relationships and optimization

### 8.1 The D²L scaling law

The fundamental sizing equation **T = (π/4) × B_avg × A_elec × D² × L** means torque scales with the square of diameter but only linearly with length. For a given motor OD constraint, **maximizing the air-gap diameter is the single most impactful design choice**. This is the core advantage of outrunner topology: the air-gap diameter approaches the motor's outer diameter rather than being a fraction of it.

### 8.2 Aspect ratio

For drone pancake motors, **L/D = 0.2–0.5** is standard. Very low L/D suffers from end-turn dominance (end turns become a large fraction of total copper, adding resistance without producing torque). Very high L/D creates rotor rigidity issues and air gap maintenance problems in outrunners. Stack length for a given torque requirement:

**L = T / [TRV × (π/4) × D²]**

*Example*: T = 0.5 N·m, D = 50 mm, TRV = 25 kNm/m³ → L = 0.5/(25000 × π/4 × 0.05²) = **10.2 mm**, giving L/D = 0.2.

### 8.3 Air gap selection

The minimum mechanical air gap for small motors is **0.5 mm**, constrained by bearing play, manufacturing tolerances, thermal expansion, and mechanical deflection of the outrunner bell at high RPM. A practical rule of thumb: **g ≈ 0.5 + 0.01 × D_rotor(mm)** in mm. Smaller air gaps increase flux density and torque but also increase cogging torque and manufacturing sensitivity.

---

## 9. Slotted versus slotless: a quantitative comparison

| Parameter | Slotted | Slotless |
|-----------|---------|----------|
| Effective air gap | 0.7–1.0 mm | 2–5 mm |
| Air gap flux density | 0.7–1.0 T | 0.3–0.6 T |
| Torque density | Baseline (100%) | **70–85%** of slotted |
| Cogging torque | 1–5% of rated | **Zero** |
| Torque ripple | 3–10% | **<1%** |
| Phase inductance | Moderate (slot leakage) | **5–20× lower** |
| Iron losses | Full (teeth + yoke) | **Much lower** (yoke only) |
| Copper losses | Lower (shorter paths) | Higher (more turns needed) |
| Thermal path | Excellent (Cu→Fe tooth) | Poor (Cu→epoxy→air) |
| Current density limit | Higher | **20–40% lower** |
| High-speed efficiency | Degrades (iron loss ∝ f²) | **Better maintained** |
| Manufacturing | Standard lamination stacking | Precision coil fabrication |

**Use slotted** for maximum torque density, cost-sensitive production, and general-purpose drone propulsion. **Use slotless** for zero-cogging applications (gimbal motors, precision servos, medical devices), very high-speed operation (>40,000 RPM), and ultra-smooth torque requirements. The slotless design's zero cogging and sub-1% torque ripple come at the cost of 15–30% lower torque density and more challenging thermal management.

---

## 10. Complete design workflow from requirements to hardware

### Step-by-step procedure

**Step 1 — Requirements**: Define target Kv (RPM/V), maximum voltage V_dc, maximum current I_max, required torque T, power P, weight budget, and size constraints (max OD, max length).

**Step 2 — Topology selection**: Choose outrunner; select a slot/pole combination. For drone motors 50–80 mm: start with **12S/14P** (k_w = 0.933, LCM = 84).

**Step 3 — Initial sizing**: Select TRV based on cooling (20–30 kNm/m³ for air-cooled). Calculate rotor volume V = T/TRV. Choose D from constraints, solve L = 4V/(πD²). Verify L/D = 0.2–0.5.

**Step 4 — Magnet design**: Select grade (N42SH for reliability). Set l_m = 2–3 mm, α_m = 0.85. Calculate B_g = B_r × l_m/(l_m + μ_r × k_c × g). Target B_g = 0.7–0.9 T.

**Step 5 — Back-iron sizing**: Calculate h_sy and h_ry from Φ_pole/(2 × B_max × L × k_stack). Verify no saturation above 1.7 T in teeth, 1.5 T in yoke.

**Step 6 — Winding design**: From target Kv, calculate N_ph = 60/(2π√3 × p × Kv × Φ_pole × k_w). Select wire gauge from J ≤ 12 A/mm². Verify fill factor ≤ 0.5 (hand-wound) or ≤ 0.65 (machine-wound).

**Step 7 — Performance verification**: Calculate K_t = 8.27/Kv, R_phase, L_phase, K_m = K_t/√R. Estimate losses: P_cu = 3I²R, P_iron from Steinmetz equation. Calculate η at key operating points.

**Step 8 — Thermal check**: Estimate P_total_loss. Calculate ΔT using lumped thermal network. Verify winding temperature stays below insulation class limit (typically 155°C for Class F) and magnet temperature stays below demagnetization limit with ≥20% margin.

**Step 9 — Iterate**: If thermal limit is exceeded, reduce current density (use thicker wire, fewer turns, higher Kv) or increase motor size. If torque is insufficient, increase D, L, magnet grade, or turns. If Kv doesn't match target, adjust turns count.

**Step 10 — FEA validation**: Use **FEMM** (free, 2D) to verify flux density distribution, cogging torque, back-EMF waveform, and demagnetization margin. Use **MotorAnalysis-PM** for rapid parametric sweeps. Validate analytical predictions within 10–15% before prototyping.

### Key tradeoffs at a glance

- **Turns ↔ Kv**: inversely proportional; doubling turns halves Kv and doubles K_t
- **Magnet thickness ↔ flux**: diminishing returns beyond l_m/g_eff ≈ 5
- **Pole count ↔ losses**: more poles = thinner yoke but higher iron losses
- **Air gap ↔ performance**: smaller gap = higher torque but higher cogging
- **Current density ↔ thermal**: higher J = more torque but more heat
- **Fill factor ↔ manufacturing**: higher fill = lower R but harder to wind

### Design tools

**FEMM** (free, open-source, 2D FEA) is the industry standard for hobby and academic motor design — supports magnetostatics, scripting via Lua/MATLAB, and parametric optimization. **MotorAnalysis-PM** provides template-based automated FEA with built-in winding layouts. For production validation, commercial tools like **ANSYS Maxwell** and **JMAG** offer full 3D capability including thermal and mechanical stress coupling.

---

## Conclusion: what makes a great outrunner

The outrunner BLDC motor's electromagnetic design hinges on a few high-leverage decisions. **Diameter dominates** — the D² scaling law means every millimeter of air-gap diameter is worth more than a millimeter of stack length. **Pole count is a balancing act** between yoke weight savings and iron loss penalties, with 12–14 poles hitting the sweet spot for 50–80 mm drone motors. The choice between slotted and slotless topology is fundamentally a tradeoff between **torque density and torque quality** — slotted wins on watts per gram while slotless wins on smoothness. The motor constant K_m = K_t/√R is the single best metric for comparing designs because it captures the fundamental electromagnetic quality independent of winding choice. And throughout the design process, thermal limits — not electromagnetic limits — ultimately constrain how hard a motor can be pushed, making the thermal resistance path from copper to ambient the most underappreciated aspect of motor design. The analytical formulas presented here get within 10–15% of FEA and measured results; FEMM validation should follow before committing to prototype tooling.