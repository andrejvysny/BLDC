import type { LearnChapter, GlossaryEntry } from "./chapter-types";

export const LEARN_CHAPTERS: LearnChapter[] = [
  // ─────────────────────────────────────────────────────────────────────────
  // 1. WHAT IS A BLDC MOTOR
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "what-is-bldc",
    navTitle: "What is BLDC",
    title: "What Is a Brushless DC Motor?",
    subtitle: "From kitchen blenders to racing drones — why BLDC motors took over.",
    icon: "⚡",
    vizType: "three-d",
    sections: [
      {
        heading: "The basic idea",
        body: "A [[term:BLDC motor]] converts electrical energy into rotation using magnetism. Three sets of copper coils — the [[term:stator]] — surround a ring of permanent magnets — the [[term:rotor]]. When you send current through the coils in the right sequence, the magnetic field they produce chases the rotor magnets around, spinning the shaft.\n\nThe \"DC\" in the name refers to the DC supply voltage (a battery or power supply). The \"brushless\" part means there are no physical sliding contacts delivering that current to the coils. Instead, a small computer called an [[term:ESC]] switches the current electronically, thousands of times per second.",
        callout: {
          kind: "tip",
          title: "Why no brushes?",
          text: "Brushes wear down, arc, and limit top speed. Removing them gives BLDC motors their hallmark traits: long life, high efficiency, and the ability to spin at 50 000 RPM without burning out.",
        },
      },
      {
        heading: "Brushed DC versus brushless",
        body: "In a classic brushed motor the electromagnets are on the *rotor* and the permanent magnets on the *stator*. Metal brushes rub against a commutator ring on the shaft to switch current direction automatically — mechanical cleverness, but at the cost of friction, sparks, and brush dust.\n\nA BLDC motor flips this inside-out: the permanent magnets are on the rotor and the coils stay fixed on the stator. The ESC handles commutation electronically, reading rotor position from sensors or back-EMF signals. The result is a motor that runs cooler, lasts longer, and can operate across a far wider speed range.",
      },
      {
        heading: "Where BLDC motors win",
        body: "BLDC motors now dominate any application that demands high efficiency, precise control, or long service life.\n\n- **Drones and multirotors** — efficiency translates directly to flight time; brushless motors can be 85–90% efficient at cruise power.\n- **Electric vehicles** — traction motors are simply very large BLDC machines with sophisticated controllers.\n- **Gimbals and camera stabilizers** — ultra-smooth torque with zero cogging keeps footage silky.\n- **Hard drives, cooling fans, electric bicycles, industrial servos** — the list is enormous.\n\nThe efficiency advantage comes from eliminating brush friction and enabling more precise current control.",
      },
      {
        heading: "Two big families: outrunner and inrunner",
        body: "BLDC motors come in two major layouts. An **outrunner** has the magnets on the outside, spinning around a fixed stator in the middle. An **inrunner** has the stator on the outside and a small magnet-tipped rotor spinning inside it.\n\nOutrunners generate high torque at low speed — perfect for direct-drive propellers. Inrunners spin fast and are compact — the motor inside your RC car or an industrial servo is almost certainly an inrunner. You will explore both in detail in the chapters ahead.",
        callout: {
          kind: "example",
          title: "Quick preview",
          text: "A 2205 drone motor (22 mm diameter, 5 mm stack) is an outrunner spinning at roughly 25 000 RPM on 4S LiPo. A 3650-class RC car motor is an inrunner that hits 50 000 RPM on 3S.",
        },
      },
    ],
    keyTakeaways: [
      "A BLDC motor uses electronically switched currents in fixed coils to spin a permanent-magnet rotor — no brushes, no wear.",
      "Brushless motors are 85–90% efficient because there is no brush friction and current is precisely controlled.",
      "Outrunners (magnets outside) give high torque at low speed; inrunners (magnets inside) give high speed in a compact form.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 2. ANATOMY
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "anatomy",
    navTitle: "Anatomy",
    title: "Inside a BLDC Motor",
    subtitle: "Every part named, placed, and explained — from the bell to the shaft.",
    icon: "🔩",
    vizType: "three-d-explode",
    presetInputs: {
      rotorConfig: "outrunner",
      topology: "slotted",
      motorOD: 33,
      stackLength: 8,
      slotCount: 12,
      poleCount: 14,
      magnetThickness: 2.5,
      magnetEmbrace: 0.88,
      airGap: 0.5,
      bellThickness: 1.5,
      targetKv: 1400,
      magnetGrade: "N52",
      wireGauge: "AWG28",
      windingLayers: 1,
      supplyVoltage: 22.2,
      windingTermination: "wye",
    },
    sections: [
      {
        heading: "The rotor: magnets and back-iron",
        body: "The rotor is everything that spins. In an outrunner, it consists of a thin aluminum or steel **bell** — the outer cylindrical cup — with [[term:permanent magnets]] bonded to its inner face. Behind the magnets sits the **rotor back-iron** (also called the rotor [[term:yoke]]), a ring of steel that completes the magnetic circuit by providing a low-reluctance return path for the magnet flux.\n\nThe bell is usually CNC-machined aluminum for low weight. The magnets are sintered NdFeB tiles, glued into precisely milled pockets with structural epoxy. The bell also serves as the structural frame: it connects to the shaft via a central hub at one end, and is open at the other so the stator can be inserted.",
      },
      {
        heading: "The air gap: the most precious space in the motor",
        body: "Between the inner face of the magnets and the outer face of the stator teeth lies the [[term:air gap]] — typically 0.3–0.7 mm in a drone motor. Every gram of torque the motor produces is generated by the interaction of the magnetic field crossing this gap with the current-carrying coils on the other side.\n\nThe air gap must be uniform all the way around; runout or deflection of the bell under high-speed centrifugal loads can cause the rotor to brush the stator. This is why quality motors use precision bearings and carefully toleranced parts. Smaller gaps produce stronger fields and more torque, but tighter gaps demand tighter manufacturing.",
        callout: {
          kind: "formula",
          title: "Air gap flux density",
          text: "`B_g = B_r * l_m / (l_m + mu_r * g_eff)` — flux density in the gap depends on magnet thickness l_m, remanence B_r, and effective gap g_eff. A bigger gap dilutes the field.",
        },
      },
      {
        heading: "The stator: laminations, teeth, slots, and yoke",
        body: "The stator is the fixed part. Its structural core is a stack of thin silicon-steel [[term:laminations]] — typically 0.35 mm each — punched into a ring with teeth pointing outward (in an outrunner). **Why laminated?** Alternating magnetic fields induce eddy currents in any bulk conductor. Slicing the iron into thin sheets, each electrically insulated from its neighbor, confines eddy currents to within each lamination and slashes losses.\n\nThe laminations form **teeth** separated by open **slots**. The teeth concentrate and guide the magnetic flux. The slots are the spaces where the copper windings live. At the base of the stator, connecting all the teeth, is the **stator yoke** — a continuous ring of iron that carries flux circumferentially from pole to pole.",
      },
      {
        heading: "The windings: copper doing the work",
        body: "Insulated copper wire is wound around each tooth — these are the [[term:windings]]. In a 12-slot motor there are 12 coils, grouped into three phases (A, B, C) of four coils each. The number of turns per tooth sets the motor's Kv and torque constant.\n\nWire gauge determines how much current a coil can carry without overheating. Thicker wire has lower resistance and allows more current (more torque) but means fewer turns fit in the slot (higher Kv, lower torque per amp). This fundamental trade-off — wire size versus turn count — is one of the central design choices.\n\nThe [[term:shaft]] runs through the center of the stator, held by two [[term:bearings]] that support both radial and axial loads while allowing low-friction rotation.",
      },
    ],
    keyTakeaways: [
      "The rotor (bell + magnets + back-iron) spins; the stator (laminated teeth + slots + windings + yoke) is fixed.",
      "Laminating the stator iron into thin sheets prevents eddy current losses that would otherwise waste power as heat.",
      "The air gap is where all torque production happens — keeping it small, uniform, and free of debris is critical.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 3. OUTRUNNER VS INRUNNER
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "outrunner-vs-inrunner",
    navTitle: "Out vs In",
    title: "Outrunner vs Inrunner",
    subtitle: "Same physics, radically different geometry — and very different strengths.",
    icon: "🔄",
    vizType: "cross-section",
    presetInputs: {
      rotorConfig: "outrunner",
      topology: "slotted",
      motorOD: 33,
      stackLength: 8,
      slotCount: 12,
      poleCount: 14,
      airGap: 0.5,
    },
    sections: [
      {
        heading: "How the layers stack: outrunner",
        body: "In an **outrunner**, reading from the center outward, you find: shaft → stator yoke → stator teeth and slots → [[term:air gap]] → rotor magnets → rotor back-iron → bell housing. The magnets ride on the *outside* of the stator, and the entire bell rotates around it.\n\nThis geometry places the magnet-to-stator interface at the *largest possible radius* within the motor's outer diameter. Because torque equals force times radius, maximizing the working radius is a direct torque multiplier. That is the outrunner's central advantage: more torque per unit of outer diameter than any other radial-flux layout.",
      },
      {
        heading: "How the layers stack: inrunner",
        body: "An **inrunner** reverses the layers: housing → stator yoke → stator teeth and slots → air gap → rotor magnets → rotor back-iron → shaft. The stator occupies the full outer diameter, and a slender rotor spins inside the bore.\n\nThe rotor is small and light, giving it very low [[term:rotational inertia]]. A small rotor can accelerate and decelerate almost instantly — critical for RC cars that change direction rapidly, servo systems that must track a fast command, and any application where dynamic response matters more than raw torque.",
        callout: {
          kind: "tip",
          title: "Inrunner poles",
          text: "Inrunners typically use only 2–6 poles. Each pole pair adds electrical frequency (f = RPM × p / 60). At 50 000 RPM with 4 poles, f = 1 667 Hz — already challenging for core losses. More poles would drive iron losses into impractical territory at inrunner speeds.",
        },
      },
      {
        heading: "Torque, speed, and where each wins",
        body: "Outrunners deliver high torque at low to moderate speed. Their many poles (12–14 in drone motors, sometimes 22–28 in gimbal motors) allow thin yokes and short end-turns, maximizing the copper that actually produces torque. They are almost universally used for direct-drive propellers, and for any low-speed, high-torque application where you want to avoid a gearbox.\n\nInrunners are optimized for speed. With a compact, low-inertia rotor spinning at 20 000–50 000 RPM, they pair well with a reduction gear to deliver both speed and torque at the wheel or blade. RC cars, industrial servo motors, and the motors in power tools are typically inrunners or their close relatives.",
      },
      {
        heading: "Mechanical retention and cooling",
        body: "Centrifugal force in an outrunner actually helps — it pushes the magnets *outward against the bell*, so they are self-retaining. In an inrunner, centrifugal force tries to fling the rotor magnets *outward away from the rotor yoke*, requiring epoxy bonding or a retaining sleeve.\n\nCooling is easier on inrunners: the stator is in direct contact with the housing and can be water-cooled. Outrunner stators are thermally somewhat isolated — heat must conduct through the air gap or out through the end-windings. Propeller-driven airflow over the outrunner bell partially compensates for this.",
        tryThis: {
          text: "Switch between outrunner and inrunner configurations and compare the cross-section geometry.",
          fields: ["rotorConfig"],
          apply: { rotorConfig: "inrunner", slotCount: 9, poleCount: 6, motorOD: 36, stackLength: 25, targetKv: 2900 },
          observe: "Notice how the stator moves to the outer ring and the rotor shrinks to a small cylinder in the center. The air-gap radius drops dramatically, which is why inrunners trade torque for speed.",
        },
      },
    ],
    keyTakeaways: [
      "Outrunners place the torque-producing air gap at the motor's largest radius, delivering more torque per diameter.",
      "Inrunners have a small, light rotor with low rotational inertia — excellent for high speed and fast dynamic response.",
      "Inrunners use far fewer poles (2–6) because higher pole counts would cause excessive iron losses at their high operating speeds.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 4. SLOTTED VS SLOTLESS
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "slotted-vs-slotless",
    navTitle: "Slotless",
    title: "Slotted vs Slotless Stators",
    subtitle: "Teeth give you torque; removing them gives you silence and smoothness.",
    icon: "〰️",
    vizType: "cross-section",
    presetInputs: {
      topology: "slotted",
      rotorConfig: "outrunner",
      motorOD: 33,
      slotCount: 12,
      poleCount: 14,
      airGap: 0.5,
      magnetThickness: 2.5,
    },
    sections: [
      {
        heading: "Slotted topology: teeth concentrate flux",
        body: "In a **slotted** stator, iron teeth project toward the magnets, separated by open slots that hold the windings. The teeth are extremely effective at funneling magnetic flux — the iron's permeability is thousands of times that of air, so flux naturally crowds into the teeth. This concentration allows slotted motors to achieve [[term:air gap]] flux densities of 0.7–1.0 T and torque densities that are the highest of any radial-flux motor topology.\n\nThe mechanical gap in a well-made slotted outrunner can be as small as 0.3–0.5 mm. The Carter coefficient corrects for slot openings, and the effective gap remains only modestly larger, keeping [[term:flux density]] high.",
      },
      {
        heading: "The cogging penalty",
        body: "Teeth create a problem: as the rotor turns, each magnet pole alternately aligns with a tooth (low reluctance, preferred position) and a slot (high reluctance, resisted position). The motor resists moving between these positions — this is **[[term:cogging torque]]**, felt as a notchy, detented sensation when you slowly rotate the shaft by hand.\n\nFor a propeller motor cogging is an annoyance. For a camera gimbal it is catastrophic — cogging manifests as micro-vibrations that blur footage. Fractional-slot winding patterns (like 12N14P) minimize cogging by ensuring many small teeth-magnet interactions at once, but cannot eliminate it entirely.",
        callout: {
          kind: "formula",
          title: "Cogging frequency",
          text: "Cogging cycles per revolution = LCM(slots, poles). For 12S/14P: LCM = 84. That high number means 84 tiny cogging pulses per turn instead of a few large ones — each small pulse is much weaker.",
        },
      },
      {
        heading: "Slotless topology: the winding floats in air",
        body: "A **slotless** stator removes the teeth entirely. The stator back-iron is a smooth ring; the windings are wound into a self-supporting cylindrical coil — usually epoxy-potted — that sits in the enlarged air gap. Because the winding has a relative permeability of essentially 1 (same as air), the magnetic circuit treats it as additional air gap.\n\nThe effective gap is now g_eff = g_mech + t_winding, where t_winding is the radial thickness of the coil — typically 1.5–3 mm. This is 3–10 times larger than a comparable slotted motor's effective gap, so the flux density in a slotless motor is substantially lower: 0.3–0.6 T instead of 0.7–1.0 T.",
      },
      {
        heading: "Zero cogging — and the cost",
        body: "Without teeth there is no reluctance variation as the rotor turns. Cogging torque is **identically zero** — not reduced, not minimized, but mathematically absent. Torque ripple drops below 1%. This is the single most compelling reason to choose slotless: gimbal motors, medical devices, precision servo axes, and any application requiring completely smooth torque.\n\nThe trade-offs are real: slotless motors produce roughly 70–85% of the torque of an equivalently sized slotted motor. They need thicker, larger magnets to compensate for the reduced flux density. Thermal management is harder because the winding is surrounded by low-conductivity epoxy rather than iron teeth that carry heat away efficiently.",
        tryThis: {
          text: "Toggle the topology between slotted and slotless and observe how the stator geometry changes.",
          fields: ["topology", "windingThickness"],
          apply: { topology: "slotless", windingThickness: 2.0, rotorConfig: "inrunner", motorOD: 22, poleCount: 4, slotCount: 6, targetKv: 700 },
          observe: "The teeth disappear and the winding ring appears in the gap. Notice how the effective air gap grows — the flux path must now cross the winding thickness, reducing flux density by 40–60% compared to the slotted version.",
        },
      },
    ],
    keyTakeaways: [
      "Slotted motors use iron teeth to concentrate flux, achieving the highest torque density but introducing cogging torque.",
      "Slotless motors eliminate teeth — and cogging — by placing epoxy-wound coils directly in an enlarged air gap.",
      "The slotless effective air gap (mechanical gap plus winding thickness) reduces flux density by roughly 40–60%, so slotless motors sacrifice some torque density for silky-smooth rotation.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 5. MAGNETIC CIRCUIT
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "magnetic-circuit",
    navTitle: "Flux Path",
    title: "The Magnetic Circuit",
    subtitle: "Where flux goes and what slows it down — reluctance, saturation, and the air gap.",
    icon: "🧲",
    vizType: "cross-section-flux",
    presetInputs: {
      rotorConfig: "outrunner",
      topology: "slotted",
      motorOD: 33,
      slotCount: 12,
      poleCount: 14,
      airGap: 0.5,
      magnetThickness: 2.5,
      magnetGrade: "N52",
    },
    sections: [
      {
        heading: "The flux journey",
        body: "Every magnet pole drives flux along a closed loop. Starting at the magnet's north face, flux crosses the [[term:air gap]], enters the stator tooth, travels circumferentially through the stator [[term:yoke]], returns through an adjacent tooth and back across the air gap, through the rotor yoke (back-iron), and back to the magnet's south face. This closed loop is the magnetic circuit.\n\nLike an electric circuit with a voltage source and resistors, the magnetic circuit has an MMF source (the magnet) and a series of reluctances — one for the magnet itself, one for the air gap, one for the stator iron, one for the rotor iron. The flux produced is MMF divided by total reluctance.",
        callout: {
          kind: "formula",
          title: "Magnetic Ohm's law",
          text: "`Phi = MMF / R_total` — flux (Phi, like current) equals magneto-motive force (MMF, like voltage) divided by total reluctance (R_total, like resistance). The air gap dominates R_total in a surface-PM motor.",
        },
      },
      {
        heading: "Reluctance: magnetic resistance",
        body: "[[term:Reluctance]] is a material's resistance to carrying magnetic flux. For any section of the magnetic circuit: reluctance = length / (permeability × cross-sectional area). Air has a relative permeability of 1. Silicon steel has a relative permeability of 2 000–8 000 depending on flux density. This means iron conducts flux thousands of times more easily than air.\n\nIn a surface-PM motor, the magnet's own reluctance (because NdFeB has relative permeability of about 1.05, barely better than air) and the air gap reluctance together dominate — the iron's contribution is minor as long as the iron is not saturated. In the research example (60 mm motor, N52, 2.5 mm magnet, 0.5 mm gap), the magnet reluctance is about 6 times the air gap reluctance.",
      },
      {
        heading: "Iron saturation: the traffic jam",
        body: "Every magnetic material has a saturation limit — a maximum flux density it can carry before additional MMF produces almost no additional flux. For silicon steel this is around 1.7–2.0 T. When the stator teeth or yoke approach saturation, their effective permeability collapses and their reluctance skyrockets. More current produces very little additional torque and generates a lot of heat instead.\n\nWell-designed motors keep tooth flux density below 1.4–1.8 T and yoke flux density below 1.2–1.5 T. The design tool warns you when you cross these limits. Saturation is most often triggered by making teeth too narrow or yokes too thin relative to the magnet's flux output.",
      },
      {
        heading: "Why yoke thickness matters",
        body: "The stator yoke carries half the flux of each pole circumferentially toward the adjacent pole. Required yoke thickness is proportional to flux per pole and inversely proportional to the number of pole pairs. Double the pole count and the yoke can be half as thick — saving weight and shortening the magnetic path.\n\nFor a 14-pole drone motor, the stator yoke is typically only 2.5–4 mm thick despite carrying significant flux, because 14 poles divide that flux into 7 small loops. This is one of the big reasons high pole counts make sense for motors that need to be light.",
        tryThis: {
          text: "Increase the air gap from 0.2 mm to 1.5 mm and watch the air gap flux density fall.",
          fields: ["airGap"],
          apply: { airGap: 0.2 },
          observe: "At 0.2 mm the flux density is high and the flux overlay in the visualization is dense. Slide to 1.5 mm and watch the flux thin out as the air gap's reluctance grows relative to the magnet, pulling the operating point down the magnet's load line.",
        },
      },
    ],
    keyTakeaways: [
      "Flux follows a closed loop: magnet → air gap → stator tooth → yoke → adjacent tooth → back to magnet.",
      "Reluctance is like magnetic resistance; air has 2 000–8 000 times more reluctance than silicon steel.",
      "Iron saturation beyond 1.7 T collapses permeability — keep tooth and yoke flux densities within safe limits.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 6. MAGNETS AND AIR GAP
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "magnets-and-airgap",
    navTitle: "Magnets",
    title: "Magnets and the Air Gap",
    subtitle: "Choosing the right magnet grade, sizing it correctly, and respecting that 0.3 mm gap.",
    icon: "🔋",
    vizType: "cross-section-flux",
    presetInputs: {
      rotorConfig: "outrunner",
      topology: "slotted",
      motorOD: 33,
      slotCount: 12,
      poleCount: 14,
      magnetGrade: "N42SH",
      magnetThickness: 2.5,
      magnetEmbrace: 0.85,
      airGap: 0.5,
    },
    sections: [
      {
        heading: "NdFeB grades: strength versus temperature",
        body: "All [[term:NdFeB]] magnets in BLDC motors are sintered neodymium-iron-boron. The grade number (N35 through N52) encodes maximum energy product: N52 has B_r of approximately 1.43 T, N35 has B_r of approximately 1.17 T. Higher numbers mean more flux from the same magnet volume.\n\nThe letter suffix tells you the thermal class. Plain N52 is rated to only 80°C. Above that the coercivity drops sharply and the magnet can **irreversibly demagnetize** — it permanently loses strength. **N42SH** is rated to 150°C, making it the preferred choice for motors that run hot. The SH suffix costs a few percent in B_r but provides a massive safety margin against demagnetization during burst-current events.",
        callout: {
          kind: "warning",
          title: "N52 in hot motors",
          text: "At 80°C the intrinsic coercivity H_ci of plain N52 drops by 33% from its 20°C value. A motor at peak current and operating temperature can push the magnet below its knee point, permanently erasing some flux. Use N42SH or N45SH for any motor that will run hard.",
        },
      },
      {
        heading: "Magnet thickness trade-offs",
        body: "Thicker magnets push more flux across the air gap — but with diminishing returns. The governing formula B_g = B_r × l_m / (l_m + mu_r × g_eff) shows that doubling magnet thickness l_m does not double flux density; the magnet's own reluctance competes with its drive. The optimum ratio l_m / g_eff is roughly 3–6 for most drone motors. Pushing beyond that ratio adds weight and magnet cost with minimal flux gain.\n\nTypical values: 2–3 mm for a 30–50 mm diameter drone motor. A 2.5 mm magnet in a 33 mm motor with a 0.5 mm gap gives a ratio of about 5 — well in the sweet spot.",
      },
      {
        heading: "Magnet embrace and pole arc",
        body: "[[term:Magnet embrace]] (alpha_m) is the fraction of each pole pitch covered by magnet material — typically 0.70–0.90. An embrace of 0.85 means the magnet covers 85% of each pole arc; the remaining 15% is a gap between adjacent magnets.\n\nHigher embrace increases average flux and torque but also raises cogging torque amplitude and pushes the back-EMF waveform toward a trapezoidal shape. Lower embrace reduces cogging and produces a more sinusoidal back-EMF (better for smooth FOC control). An embrace of 0.83–0.88 is a well-tested starting point for 12N14P motors.",
      },
      {
        heading: "The air gap: 0.3 mm that runs everything",
        body: "The mechanical [[term:air gap]] is the most leverage-heavy dimension in the design. Halving the gap roughly doubles the reluctance ratio favoring the magnet, significantly increasing B_g and therefore torque. But minimum gap is set by bearing tolerances, thermal expansion, and bell deflection at high RPM.\n\nA practical lower bound is 0.3–0.5 mm for quality bearings. Smaller gaps are achievable in precision instruments. Larger gaps — 0.7–1.5 mm — are sometimes used in large or less precisely manufactured motors; you pay a meaningful flux and torque penalty. The design tool flags gaps below manufacturing-safe thresholds.",
        tryThis: {
          text: "Sweep magnetThickness from 1.5 mm up to 4.0 mm while watching the air gap flux density.",
          fields: ["magnetThickness"],
          apply: { magnetThickness: 1.5 },
          observe: "Flux density rises quickly as you add the first millimeter of magnet thickness, then levels off. Past 3.5 mm the gain per added millimeter is small — the magnet's own reluctance is limiting the circuit, not the air gap.",
        },
      },
    ],
    keyTakeaways: [
      "Higher NdFeB grade numbers mean more flux, but the letter suffix (SH, H) is equally important for thermal reliability — use N42SH or N45SH for performance motors.",
      "Magnet thickness has diminishing returns: an l_m / g_eff ratio of 3–6 is the practical sweet spot.",
      "The mechanical air gap directly sets flux density; keeping it as small as manufacturing tolerances allow is one of the highest-impact design choices.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 7. WINDINGS
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "windings",
    navTitle: "Windings",
    title: "Windings: Turns, Wire, and Kv",
    subtitle: "How the copper defines speed, torque, and resistance — all at once.",
    icon: "🔌",
    vizType: "cross-section",
    presetInputs: {
      rotorConfig: "outrunner",
      topology: "slotted",
      motorOD: 33,
      slotCount: 12,
      poleCount: 14,
      airGap: 0.5,
      magnetThickness: 2.5,
      targetKv: 1400,
      wireGauge: "AWG28",
      windingLayers: 1,
      windingTermination: "wye",
    },
    sections: [
      {
        heading: "Turns per tooth set Kv",
        body: "The [[term:Kv]] rating of a motor — no-load RPM per volt — is determined by turns per tooth and by the total flux linking each phase. More turns means the same flux produces a larger voltage at the same speed, which means the motor reaches its back-EMF limit at a lower speed — lower Kv. Fewer turns: higher Kv.\n\nThe relationship is exactly inverse: double the turns, half the Kv. This is the rewinding rule used in motor repair shops: Original_Turns × Original_Kv = New_Turns × New_Kv. Wire gauge has *no effect* on Kv — only turn count and flux matter.",
        callout: {
          kind: "formula",
          title: "Kv from turns",
          text: "`Kv ~ 1 / (N_ph * k_w * Phi_pole * p)` — Kv is inversely proportional to turns per phase (N_ph), winding factor (k_w), flux per pole (Phi_pole), and pole pairs (p). Halving any of these doubles Kv.",
        },
      },
      {
        heading: "Wire gauge and slot fill",
        body: "[[term:Wire gauge]] (AWG in this app) sets the cross-sectional area of the conductor. Thicker wire carries more current at lower resistance, allowing more torque before overheating — but you fit fewer turns in the slot. Thinner wire allows more turns (lower Kv, higher torque per amp at the cost of higher resistance) but has lower current capacity.\n\nThe [[term:fill factor]] — copper area as a fraction of slot area — is a manufacturing quality metric. Hand-wound round wire achieves 0.30–0.40. Machine-wound concentrated windings reach 0.50–0.60. High fill means lower resistance for the same turns, which means cooler running or more torque. It is one of the differences between a budget motor and a precision-wound one.",
      },
      {
        heading: "Copper loss: I squared R",
        body: "Passing current through any resistance generates heat. In a motor's windings, this is called **[[term:copper loss]]**: P_copper = 3 × I² × R_phase (for three phases). It scales with the *square* of current, so doubling current quadruples heat generation.\n\nResistance also rises with temperature — copper at 100°C has 31% higher resistivity than at 20°C. This positive feedback (more heat → higher R → more heat) is why thermal management matters so much. The design tool estimates phase resistance from wire gauge, turn count, and geometry, and flags operating points where thermal runaway becomes a risk.",
      },
      {
        heading: "Star vs delta and single vs double layer",
        body: "**[[term:Winding termination]]** — wye (star) or delta — affects how the three phases are connected at the end of the windings. In wye, one end of each phase is tied to a common neutral point; in delta, the three phases form a triangle. A delta connection gives the square root of 3 times higher Kv than wye with the same number of turns, because line voltage drives one coil directly rather than through a wye impedance split.\n\n**Single-layer** windings place one coil side per slot. **Double-layer** windings use two coil sides per slot — typically from different phases — which slightly improves the [[term:winding factor]] and copper utilization. Double-layer windings are standard in higher-power motors where squeezing more copper into each slot matters.",
        tryThis: {
          text: "Adjust targetKv from 800 to 2500 RPM/V and observe how the required turns per tooth change.",
          fields: ["targetKv"],
          apply: { targetKv: 800 },
          observe: "At low Kv the engine calculates many turns per tooth — thick, high-resistance windings. As you push Kv higher, turns drop and resistance falls. At very high Kv, you may be down to just a few turns per tooth, and the wire gauge may need to increase to fill the slot.",
        },
      },
    ],
    keyTakeaways: [
      "Kv is set by turns per tooth and flux — more turns means lower Kv and higher torque per amp, regardless of wire gauge.",
      "Wire gauge sets current capacity and resistance; the fill factor measures how efficiently the slot is used.",
      "Copper loss scales as I squared — thermal limits, not electromagnetic limits, usually define the maximum continuous torque.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 8. SLOTS AND POLES
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "slots-and-poles",
    navTitle: "Slots+Poles",
    title: "Slot and Pole Combinations",
    subtitle: "Why 12N14P is everywhere — winding factor, cogging, and the LCM rule.",
    icon: "⚙️",
    vizType: "winding-diagram",
    presetInputs: {
      rotorConfig: "outrunner",
      topology: "slotted",
      slotCount: 12,
      poleCount: 14,
      motorOD: 33,
      stackLength: 8,
      airGap: 0.5,
    },
    sections: [
      {
        heading: "Why the slot/pole ratio matters",
        body: "Not every combination of slots and poles produces a working motor. The coils of each phase must be spaced so their individual EMF contributions add up rather than cancel. This is captured by the **[[term:winding factor]]** k_w — a number from 0 to 1 representing how efficiently the coil placement converts current into torque. A winding factor of 1.0 would mean every ampere-turn contributes perfectly to the rotating field. In practice, 0.85–0.95 is excellent.\n\nWinding factor comes from three sub-factors: pitch (how far each coil spans), distribution (how coil slots are spread around the circumference), and skew. For drone motors using concentrated single-tooth windings, the star-of-slots calculation yields k_w directly for each slot/pole combination.",
      },
      {
        heading: "The 12N14P combination",
        body: "**12 slots / 14 poles** (often written 12N14P or 12S14P) is the workhorse of drone motor design for excellent reasons. Its winding factor is **0.933** — among the highest achievable with concentrated windings. Its LCM(12, 14) = 84, meaning 84 tiny cogging pulses per revolution instead of a few big ones. It has 2-fold symmetry, ensuring balanced radial forces that keep bearing loads uniform.\n\nContrast with **9S12P** (k_w = 0.866, LCM = 36) — decent but notably lower winding factor and fewer cogging cycles. Or **12S10P** (k_w = 0.933, LCM = 60) — also excellent but less common. **18S16P** pushes k_w to 0.945 and LCM to 144, used in larger precision motors.",
        callout: {
          kind: "formula",
          title: "Cogging torque frequency",
          text: "Cogging pulses per revolution = LCM(N_slots, N_poles). Higher LCM = more, smaller cogging pulses = smoother rotation. For 12S14P: LCM = 84. For 12S12P: LCM = 12 — avoid it.",
        },
      },
      {
        heading: "Combinations to avoid",
        body: "Some slot/pole ratios produce unbalanced radial forces (magnetic pull to one side), poor winding factors, or outright non-functioning motors. Combinations where slots and poles share large common factors (e.g., 12S12P, 6S6P) have very low LCM and severe cogging. Equal slot and pole count (12S12P) produces a single-phase equivalent with strongly pulsing torque.\n\nA slot/pole ratio near 1:1 (like 9S8P, k_w approximately 0.945) can work but concentrates cogging. The design tool calculates viability and winding factor for any combination you enter and warns you about problematic choices. As a general rule: avoid combinations where LCM(slots, poles) is less than 3 × poles.",
      },
      {
        heading: "Why inrunners use 2–6 poles",
        body: "Electrical frequency f_e = RPM × p / 60, where p is pole pairs. An inrunner at 40 000 RPM with just 4 poles (p = 2) runs at 1 333 Hz electrically — already at the upper end of what standard silicon-steel laminations handle efficiently. Add more poles and you multiply core losses quadratically with frequency.\n\nAdditionally, the inrunner's small rotor OD limits how many equally spaced magnets you can physically fit with adequate thickness. Four to six poles is the practical sweet spot: enough to provide a decent winding factor (12S4P gives k_w approximately 0.866) without burning the stator iron.",
        tryThis: {
          text: "Change slotCount and poleCount to explore different combinations and read their winding factor and LCM.",
          fields: ["slotCount", "poleCount"],
          apply: { slotCount: 9, poleCount: 12 },
          observe: "The winding diagram redraws for 9S12P. Notice the winding factor drops to 0.866 and the LCM falls to 36 — fewer cogging cycles means each one is larger. Switch back to 12S14P and compare the diagram symmetry and cogging estimate.",
        },
      },
    ],
    keyTakeaways: [
      "The winding factor (0–1) measures how efficiently coil placement converts current to torque; 12S14P achieves 0.933, near the practical maximum for concentrated windings.",
      "Cogging frequency = LCM(slots, poles); higher LCM means more but smaller cogging pulses, which is better.",
      "Inrunners use 2–6 poles to keep electrical frequency manageable at their high operating speeds.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 9. COMMUTATION
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "commutation",
    navTitle: "Commutation",
    title: "Commutation: How the ESC Spins the Motor",
    subtitle: "Six sectors, a rotating field, and a rotor chasing it around the stator.",
    icon: "🌀",
    vizType: "commutation",
    presetInputs: {
      rotorConfig: "outrunner",
      topology: "slotted",
      slotCount: 12,
      poleCount: 14,
      motorOD: 33,
    },
    sections: [
      {
        heading: "The rotating magnetic field",
        body: "A three-phase BLDC motor spins because the [[term:ESC]] creates a magnetic field that rotates continuously around the stator. It does this by energizing the three phase coils in a repeating sequence. When phase A gets positive current, B gets negative, and C is off — the combined field points in one direction. Shift to the next step (A positive, C negative, B off) and the field rotates 60 electrical degrees. Six such steps complete one full electrical cycle.\n\nThe rotor's permanent magnets are attracted to this rotating field and chase it. As long as the rotor nearly keeps up with the commanded field, the motor produces useful torque. Slow the field rotation and the motor slows; stop it and the motor holds position.",
      },
      {
        heading: "Six-step commutation",
        body: "The ESC cycles through six distinct switching states per electrical revolution. In each state, two of the three motor phases carry current — one positive, one negative — while the third phase is disconnected. Each state energizes a different pair of stator poles, advancing the magnetic field by 60 electrical degrees.\n\nAt any given rotor position, the stator field and rotor field are offset by roughly 90 electrical degrees — the angle that maximizes the cross-product force between them. Maintaining this 90° relationship as the rotor moves is the job of the ESC, which must know rotor position at all times.",
        callout: {
          kind: "tip",
          title: "Electrical vs mechanical angle",
          text: "One full electrical cycle spans only 360 degrees / (poleCount/2) of mechanical rotation. A 14-pole motor has 7 pole pairs, so the electrical field completes 7 full cycles for every one mechanical revolution.",
        },
      },
      {
        heading: "Sensorless back-EMF sensing",
        body: "To commutate at the right moment, the ESC must know where the rotor is. Sensored motors use Hall-effect sensors mounted near the stator — three sensors give a 3-bit code indicating the current 60-degree sector. Sensorless ESCs (the majority of drone ESCs) instead read the **[[term:back-EMF]]** voltage on the undriven phase.\n\nAs the spinning rotor magnets sweep past the disconnected coil, they induce a voltage. The zero-crossing of this voltage — the moment it passes through zero volts — corresponds to the rotor being 30 electrical degrees away from the next commutation step. The ESC detects this crossing, waits 30 electrical degrees, then switches. At low speeds back-EMF is too small to detect reliably, which is why sensorless motors must be started with an open-loop sequence before the ESC can lock on.",
        tryThis: {
          text: "Watch the commutation animation and observe how the active phase pair changes with each sector.",
          fields: ["poleCount"],
          apply: { poleCount: 14 },
          observe: "The animation cycles through six sectors per electrical revolution. With 14 poles (7 pole pairs), the shaft completes only 1/7th of a mechanical turn per electrical cycle. Try increasing to poleCount 22 and notice the electrical cycles fit more densely into one mechanical rotation.",
        },
      },
    ],
    keyTakeaways: [
      "The ESC creates a rotating magnetic field by cycling through six switching states, advancing 60 electrical degrees per step.",
      "The rotor's magnets chase this rotating field; maintaining a near-90° electrical offset between rotor and field maximizes torque.",
      "One mechanical revolution contains poleCount/2 electrical cycles; a 14-pole motor commutates 7 electrical cycles per shaft revolution.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 10. TORQUE AND KV
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "torque-and-kv",
    navTitle: "Torque & Kv",
    title: "Torque, Kv, and Why They Are the Same Constant",
    subtitle: "Force on a wire, radius as a lever, and the beautiful symmetry of Kv and Kt.",
    icon: "💪",
    vizType: "torque",
    presetInputs: {
      rotorConfig: "outrunner",
      topology: "slotted",
      motorOD: 33,
      slotCount: 12,
      poleCount: 14,
      airGap: 0.5,
      magnetThickness: 2.5,
      targetKv: 1400,
      supplyVoltage: 22.2,
    },
    sections: [
      {
        heading: "Where force appears",
        body: "Torque originates from the [[term:Lorentz force]]: a current-carrying conductor in a magnetic field experiences a force F = B × I × L, where B is the field strength in Tesla, I is current in amps, and L is the length of conductor crossing the field. In a motor, this is the active length of each conductor strand in the air gap — the stack length.\n\nThe torque visualization shows force arrows on each conductor in the gap. All conductors on one side of a pole are pushed the same direction (say, clockwise), while those on the opposite side are pushed counter-clockwise — together they produce a net turning force on the rotor. More poles means more conductors contributing simultaneously.",
        callout: {
          kind: "formula",
          title: "Torque from first principles",
          text: "`T = 2 * p * N_ph * B_g * L_stk * r_gap * k_w * I` — torque is proportional to pole pairs (p), turns (N_ph), gap field (B_g), stack length (L_stk), gap radius (r_gap), winding factor (k_w), and current (I).",
        },
      },
      {
        heading: "Why big diameter wins",
        body: "Notice that radius r_gap appears linearly in the torque equation. This might seem to put diameter on equal footing with length, but a crucial scaling law says otherwise: torque scales as **D² × L** (diameter squared times length). Diameter appears squared because a wider motor has both a larger radius (more lever arm) and a larger circumference (more conductors in parallel in the gap).\n\nThis D² scaling is why outrunners — which maximize the torque-producing radius — are so effective. Adding 5 mm of diameter to a 30 mm motor (17% increase) can raise torque by 37%. Adding 5 mm of stack length (33% increase on a 15 mm stack) only gives 33%. **Diameter is the master knob.**",
      },
      {
        heading: "Kv and Kt: two faces of one constant",
        body: "When a motor spins in a magnetic field, Faraday's law says the spinning flux linkage generates a voltage in the coils — the [[term:back-EMF]]. This back-EMF is exactly K_e × omega (K_e in V·s/rad, omega in rad/s). At no-load the applied voltage equals back-EMF: V = K_e × omega, giving omega = V / K_e, from which Kv = 60/(2π × K_e_ll) in RPM/V.\n\nFrom power balance: electrical power in equals mechanical power out in a lossless motor, so K_e × I = T, meaning [[term:torque constant]] K_t = K_e in SI units. Kv and K_t are *the same electromagnetic constant expressed in different units*. The practical conversion: K_t [N·m/A] approximately equals 8.27 / Kv [RPM/V].",
      },
      {
        heading: "Back-EMF as the speed limit",
        body: "As the motor accelerates, its back-EMF rises linearly with speed. When back-EMF equals the supply voltage, no net current can flow and torque drops to zero — this is the no-load (free-spinning) speed. At any speed below this, the current (and therefore torque) is proportional to the voltage difference between supply and back-EMF: I = (V_supply − V_back-EMF) / R_phase.\n\nThis is why Kv on a given voltage defines the top speed. A 1400 Kv motor on 22.2 V can spin to approximately 1400 × 22.2 ≈ 31 000 RPM unloaded. Under load it runs slower — enough slower that back-EMF drops below the supply, allowing current to flow and produce thrust.",
        tryThis: {
          text: "Change supplyVoltage from 11.1 V to 44.4 V and observe the predicted no-load speed.",
          fields: ["supplyVoltage"],
          apply: { supplyVoltage: 11.1 },
          observe: "The no-load speed scales almost linearly with voltage — doubling voltage roughly doubles max RPM for the same motor. The torque constant Kt does not change, so doubling voltage at the same load current also doubles power output.",
        },
      },
    ],
    keyTakeaways: [
      "Torque is produced by the Lorentz force on current-carrying conductors crossing the air-gap field: F = B × I × L.",
      "Motor torque scales as D squared × L — diameter has a quadratic advantage over stack length.",
      "Kv and Kt are the same electromagnetic constant: Kt [N·m/A] approximately equals 8.27 / Kv [RPM/V]. High Kv means low torque per amp.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 11. LOSSES AND EFFICIENCY
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "losses-and-efficiency",
    navTitle: "Efficiency",
    title: "Losses and Efficiency",
    subtitle: "Where the watts go — copper, iron, and why the efficiency hill has a peak.",
    icon: "🌡️",
    vizType: "performance-curves",
    presetInputs: {
      rotorConfig: "outrunner",
      topology: "slotted",
      motorOD: 33,
      slotCount: 12,
      poleCount: 14,
      airGap: 0.5,
      magnetThickness: 2.5,
      targetKv: 1400,
      supplyVoltage: 22.2,
      wireGauge: "AWG28",
    },
    sections: [
      {
        heading: "Copper loss: low-speed villain",
        body: "[[term:Copper loss]] is 3 × I² × R_phase. It dominates at low speed and high torque — when you are demanding a lot of current but the motor is barely spinning. Because it scales with I², this loss grows fast: doubling current quadruples heat. The efficiency dip you see at maximum thrust (full-throttle hover in a heavy drone) is largely copper loss.\n\nPhase resistance scales with N² (number of turns squared) because more turns means both longer wire *and* thinner wire to fit in the slot. A motor with twice the turns will have four times the resistance. This is why a high-Kv motor (few turns, thick wire, low resistance) can handle burst currents more readily than a low-Kv motor in the same package.",
      },
      {
        heading: "Iron loss: high-speed villain",
        body: "[[term:Iron loss]] occurs in the stator laminations as the magnetic field alternates direction with each passing pole. It has two components: **hysteresis loss** (proportional to frequency × B^1.6) and **eddy current loss** (proportional to frequency² × B²). Because electrical frequency = RPM × pole-pairs / 60, motors with many poles and high RPM push iron losses up rapidly.\n\nThinner laminations reduce eddy current loss by constraining the eddy current loops to smaller areas. Standard 0.35 mm M19 silicon steel is adequate for drone motors below about 1 500 Hz electrical frequency. Above that, 0.20 mm laminations (Arnon-grade) provide a meaningful efficiency improvement.",
        callout: {
          kind: "formula",
          title: "Steinmetz iron loss",
          text: "`P_iron = k_h * f * B^beta + k_e * f^2 * B^2` — hysteresis loss grows linearly with frequency; eddy current loss grows as f squared. At high RPM, iron losses eventually exceed copper losses and define the upper efficiency limit.",
        },
      },
      {
        heading: "The efficiency hill",
        body: "Plot efficiency against motor speed (at constant torque) and you get a hill with a clear peak. At very low speed, copper losses dominate — efficiency is poor because you are heating the windings with little mechanical output. As speed rises, copper loss stays roughly constant but power output rises, improving efficiency. Eventually iron losses grow fast enough to pull efficiency back down.\n\nThe peak efficiency point — typically 75–90% for a well-designed drone motor — occurs where the marginal iron loss from speeding up begins to outweigh the gain in power output. Operating near this peak is why prop and motor sizing for drones targets a hover throttle of 40–60%: that is where the efficiency hill peaks for typical motors.",
      },
      {
        heading: "Thermal reality",
        body: "All losses end up as heat in the motor. The winding is the primary heat source; heat must travel copper → slot insulation → stator iron → motor housing → ambient. The weakest link is typically the epoxy or insulation layer between copper and iron — its thermal conductivity is 10–100× lower than iron or copper. Slotless motors are worse here because the winding is surrounded by low-conductivity potting compound rather than iron teeth.\n\nDrone motors benefit from propeller wash — forced convection over the spinning bell — which can push surface heat transfer coefficients to 50–100 W/(m²·K). Even so, the winding thermal time constant (5–20 s) means short bursts can push winding temperature far above steady-state before heat can escape. This is why burst-current ratings are 2–4× the continuous rating.",
        tryThis: {
          text: "Observe the efficiency vs speed curve and identify where copper and iron losses cross over.",
          fields: ["poleCount", "targetKv"],
          apply: { poleCount: 14, targetKv: 1400 },
          observe: "With 14 poles and 1400 Kv, the efficiency peak occurs at a moderate fraction of top speed. Try switching to poleCount 22 — the efficiency curve shifts left, with iron losses rising sooner and peak efficiency dropping slightly at the same voltage.",
        },
      },
    ],
    keyTakeaways: [
      "Copper loss (I squared × R) dominates at low speed and high torque; iron loss (proportional to f and f squared) dominates at high speed.",
      "The efficiency hill peaks where marginal iron loss from faster speed exactly offsets the gain in power output — typically at 40–70% of no-load speed.",
      "Thermal management limits continuous torque long before electromagnetic limits are reached.",
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 12. DESIGN WALKTHROUGH
  // ─────────────────────────────────────────────────────────────────────────
  {
    id: "design-walkthrough",
    navTitle: "Design",
    title: "Designing Your First Motor",
    subtitle: "A concrete step-by-step recipe from requirements to a fully specified motor.",
    icon: "📐",
    vizType: "cross-section",
    presetInputs: {
      rotorConfig: "outrunner",
      topology: "slotted",
      motorOD: 33,
      stackLength: 8,
      slotCount: 12,
      poleCount: 14,
      airGap: 0.5,
      magnetThickness: 2.5,
      magnetGrade: "N42SH",
      magnetEmbrace: 0.85,
      targetKv: 1400,
      supplyVoltage: 22.2,
      wireGauge: "AWG28",
      windingLayers: 1,
      windingTermination: "wye",
    },
    sections: [
      {
        heading: "Step 1: Pick your configuration",
        body: "Start by answering two questions: **outrunner or inrunner?** and **slotted or slotless?**\n\nChoose **outrunner + slotted** if you need maximum torque efficiency — drone propellers, direct-drive wheels, large fans. Choose **outrunner + slotless** for a gimbal or precision positioning axis where zero cogging matters more than peak torque. Choose **inrunner + slotted** when you need high RPM and plan to use a gearbox — RC cars, high-speed spindles.\n\nOnce you have chosen, select a slot/pole combination. For an outrunner, start with **12S/14P**. For an inrunner at high speed, start with **12S/4P** or **9S/6P**.",
      },
      {
        heading: "Step 2: Size the motor from torque need",
        body: "Motor torque scales as D² × L (diameter squared times stack length). Use the target torque and a typical torque per rotor volume (TRV) of 20–30 kN·m/m³ for air-cooled outrunners to estimate rotor volume, then choose a diameter that fits your frame and solve for stack length.\n\nFor example: 0.5 N·m target, D = 33 mm, TRV = 25 kN·m/m³ gives L approximately 8.5 mm — a 33×8 motor is a perfectly proportioned starting point. Check that L/D is between 0.2 and 0.5; outside this range end-turn resistance grows disproportionately (too short) or the bell gets structurally difficult (too long).\n\nEnter motorOD and stackLength in the Design panel. The cross-section will update to show the proportioned motor.",
        callout: {
          kind: "tip",
          title: "The diameter leverage",
          text: "If your calculated torque falls short, add diameter first. Increasing from 30 mm to 35 mm (17% diameter increase) raises torque capacity by 36% — far more efficient than adding the same 5 mm to the stack.",
        },
      },
      {
        heading: "Step 3: Set Kv from voltage and target speed",
        body: "Target Kv = desired RPM / supply voltage. A drone motor intended to spin a 5-inch propeller at 25 000 RPM on 4S LiPo (16.8 V) needs Kv approximately 25 000 / 16.8 = 1 488 RPM/V — round to 1 500 RPM/V.\n\nEnter targetKv and supplyVoltage. The design engine back-calculates the required turns per tooth from your Kv, flux (from magnet selection and gap), and pole count. Check that the resulting turn count gives a sensible fill factor — if the slot is over-filled (above 0.5 for hand-wound), reduce turns and accept a higher Kv, or choose a thinner wire gauge.",
      },
      {
        heading: "Step 4: Magnets and gap — then verify",
        body: "Set magnetGrade to N42SH for any motor that will run hot. Set magnetThickness to 2.0–2.5 mm for a 30 mm motor and magnetEmbrace to 0.85. Set airGap to 0.5 mm — the minimum recommended for typical precision. If the design tool shows a warning about low air gap flux density, increase magnet thickness first (up to 3.5 mm) before widening the gap.\n\nOnce all four steps are entered, **read the warnings**. The tool will flag: iron saturation (reduce current density or increase tooth/yoke thickness), winding over-temperature (reduce current density or increase motor size), fill factor excess (adjust wire gauge), and demagnetization risk (switch to SH-grade magnets). Resolve each warning, then move to the Design tab where you can explore the performance curves and iterate until everything is green.",
        callout: {
          kind: "example",
          title: "A worked example",
          text: "Medium drone motor: 33 mm OD, 8 mm stack, 12S14P, N42SH magnets 2.5 mm, 0.5 mm gap, 1400 Kv on 22.2 V. The engine calculates approximately 8 turns per tooth in AWG28 wye, giving R_phase approximately 65 milliohms, Kt approximately 5.9 mN·m/A, peak efficiency approximately 87% at partial throttle.",
        },
        tryThis: {
          text: "Load the medium drone starting point and adjust magnetGrade between N52 and N42SH to see how thermal headroom changes.",
          fields: ["magnetGrade"],
          apply: { magnetGrade: "N52", magnetThickness: 2.5, airGap: 0.5, targetKv: 1400 },
          observe: "N52 gives slightly higher flux and torque, but the demagnetization margin shrinks at operating temperature. Switch to N42SH and the warning clears — you trade a few percent of peak torque for a reliable motor that will not permanently lose flux during a hot hover.",
        },
      },
    ],
    keyTakeaways: [
      "Choose topology and slot/pole combo first, then size OD from torque need using D squared L scaling.",
      "Kv = target RPM / supply voltage; the engine converts this directly to turns per tooth given your magnet and gap choices.",
      "Read every warning the tool generates — they flag real physical limits (saturation, demagnetization, thermal runaway) that will kill a physical motor.",
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// GLOSSARY
// ─────────────────────────────────────────────────────────────────────────────
export const GLOSSARY: GlossaryEntry[] = [
  {
    term: "BLDC motor",
    definition:
      "Brushless DC motor — a permanent-magnet synchronous machine whose commutation is handled electronically by an ESC rather than by physical brushes on a commutator.",
  },
  {
    term: "stator",
    definition:
      "The stationary part of the motor, consisting of laminated iron teeth, slots, and copper windings. In an outrunner it sits in the center; in an inrunner it forms the outer housing.",
  },
  {
    term: "rotor",
    definition:
      "The rotating part of the motor, carrying permanent magnets. In an outrunner the rotor is the outer spinning bell; in an inrunner it is the inner cylinder.",
  },
  {
    term: "ESC",
    definition:
      "Electronic Speed Controller — the circuit board that converts a throttle command into timed three-phase current pulses, creating the rotating magnetic field that drives the motor.",
  },
  {
    term: "permanent magnets",
    definition:
      "NdFeB (neodymium-iron-boron) sintered tiles bonded to the rotor. They provide the constant magnetic field that, when combined with stator currents, produces torque.",
  },
  {
    term: "air gap",
    definition:
      "The narrow clearance between the rotor magnets and the stator teeth (or winding surface in slotless motors). All torque is produced in this gap — smaller gaps mean stronger fields and more torque.",
  },
  {
    term: "yoke",
    definition:
      "A ring of iron (stator yoke or rotor yoke) that carries magnetic flux circumferentially between poles, completing the magnetic circuit without being in the direct flux-producing path.",
  },
  {
    term: "laminations",
    definition:
      "Thin silicon-steel discs (typically 0.2–0.5 mm) stacked axially to form the stator core. Each lamination is electrically insulated from its neighbors, confining eddy currents and dramatically reducing iron losses.",
  },
  {
    term: "windings",
    definition:
      "Insulated copper wire wound around the stator teeth in a specific pattern. The number of turns determines Kv and torque constant; the wire gauge sets resistance and current capacity.",
  },
  {
    term: "shaft",
    definition:
      "The central steel rod that transmits mechanical power from the spinning rotor to the load (propeller, wheel, gear). It is supported by bearings pressed into the stator housing.",
  },
  {
    term: "bearings",
    definition:
      "Precision ball bearings that allow low-friction rotation between the shaft and stator while supporting radial and axial loads. Bearing quality directly affects noise, runout, and service life.",
  },
  {
    term: "Kv",
    definition:
      "The motor's no-load speed constant in RPM per volt. A 1400 Kv motor spins at approximately 1400 times the supply voltage in RPM with no load. Kv is inversely proportional to turns per tooth.",
  },
  {
    term: "torque constant",
    definition:
      "K_t — the ratio of output torque to input current, in N·m/A. In SI units K_t equals the back-EMF constant K_e; in practice K_t approximately equals 8.27 divided by Kv.",
  },
  {
    term: "back-EMF",
    definition:
      "The voltage induced in the stator windings by the rotating rotor magnets. It opposes the applied voltage and rises linearly with speed, acting as the motor's natural speed limit.",
  },
  {
    term: "winding factor",
    definition:
      "A dimensionless efficiency factor (0–1) capturing how well the spatial distribution of coils aligns with the rotating magnetic field. Higher winding factor means more torque per amp. 12S14P achieves k_w of 0.933.",
  },
  {
    term: "cogging torque",
    definition:
      "A periodic reluctance force between the rotor magnets and the stator teeth that resists smooth rotation. Its frequency is LCM(slots, poles) cycles per revolution. Slotless motors have identically zero cogging.",
  },
  {
    term: "flux density",
    definition:
      "The intensity of the magnetic field at a point, measured in Tesla (T). The air gap flux density B_g (typically 0.7–1.0 T for slotted motors) directly sets how much torque each ampere of current produces.",
  },
  {
    term: "reluctance",
    definition:
      "The magnetic equivalent of electrical resistance — a material's opposition to carrying flux. Air has roughly 2 000–8 000 times more reluctance than silicon steel, so iron dramatically concentrates flux.",
  },
  {
    term: "NdFeB",
    definition:
      "Neodymium-iron-boron — the sintered permanent magnet material used in virtually all high-performance BLDC motors. Grades range from N35 (B_r approximately 1.17 T) to N52 (B_r approximately 1.43 T).",
  },
  {
    term: "magnet embrace",
    definition:
      "The fraction of each pole pitch covered by magnet material, typically 0.70–0.90. Higher embrace increases average flux and torque but also increases cogging. Denoted alpha_m in the design equations.",
  },
  {
    term: "copper loss",
    definition:
      "Resistive heating in the windings: P = 3 times I squared times R_phase. It dominates at high current (high torque, low speed) and rises with temperature because copper resistance increases with heat.",
  },
  {
    term: "iron loss",
    definition:
      "Energy dissipated in the stator laminations as the alternating magnetic field reverses with each passing pole. Composed of hysteresis loss (proportional to frequency) and eddy current loss (proportional to frequency squared).",
  },
  {
    term: "fill factor",
    definition:
      "The ratio of copper conductor area to total slot area. Hand-wound round wire achieves 0.30–0.40; machine-wound concentrated windings reach 0.50–0.60. Higher fill means lower resistance for the same turns.",
  },
  {
    term: "winding termination",
    definition:
      "How the three phase windings are electrically connected: wye (star) ties all phase ends to a common neutral; delta connects them in a triangle. Delta gives the square root of 3 times higher Kv than wye for the same turns.",
  },
  {
    term: "rotational inertia",
    definition:
      "The rotational equivalent of mass — how much a rotor resists changes in angular speed. Inrunners have low inertia (small, light rotor) enabling fast acceleration; outrunners have higher inertia.",
  },
  {
    term: "Lorentz force",
    definition:
      "The force on a current-carrying conductor in a magnetic field: F = B times I times L. This is the fundamental origin of torque in every electric motor.",
  },
  {
    term: "pole count",
    definition:
      "The total number of magnet poles on the rotor (always even). More poles allow thinner yokes and shorter end-turns but increase electrical frequency and iron losses at a given RPM.",
  },
  {
    term: "slot count",
    definition:
      "The number of slots (and corresponding teeth) on the stator. Together with pole count, slot count determines winding factor, cogging characteristics, and current path topology.",
  },
  {
    term: "stack length",
    definition:
      "The axial length of the stator lamination stack in mm. Torque scales linearly with stack length; the ratio of stack length to motor diameter (L/D) typically falls between 0.2 and 0.5.",
  },
  {
    term: "effective air gap",
    definition:
      "The magnetically equivalent gap seen by the flux, including the mechanical gap, Carter coefficient correction for slot openings (slotted), or the full winding thickness (slotless). Larger effective gap reduces flux density.",
  },
  {
    term: "wire gauge",
    definition:
      "The diameter of the copper conductor used in the windings, expressed in AWG (American Wire Gauge). Thicker wire (lower AWG number) has lower resistance and carries more current but allows fewer turns per slot.",
  },
];
