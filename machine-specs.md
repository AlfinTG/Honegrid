# Machine specifications — Honegrid press

Source of record: **Rajesh Power Press, RCP-100T C-Frame Mechanical Power Press** (100 ton class).
Single source of truth for every dimension used in `frontend/src/scene.js`. Where a number is not in the datasheet, it is marked **(modelled)** or **(assumed)**.

Primary source (full cross-model spec table, RCP-100T column):
- https://rajeshpowerpress.ae/c-frame-power-press  (Rajesh Power Press, UAE site, "Technical Parameters" table, RCP-100T column)

Secondary source (manufacturer product page, India site — conflicting, larger numbers; see note):
- https://rajeshpowerpressindia.com/rcp-100-ton-c-frame-power-press  (Rajesh Power Press, India site, "RCP-100T Press Machine Specifications")

## RCP-100T — published numbers used (UAE table, RCP-100T column)

| Quantity | Value | Source |
|---|---|---|
| Model | RCP-100T | UAE table, "Model No." row |
| Tonnage (capacity) | 100 ton | UAE table, "Tonnage" row |
| Frame type | C-frame, fabricated from IS-2062 graded rolled steel plates | UAE page, "FRAME CONSTRUCTION" |
| Overall length | 1850 mm | UAE table, "Length" row |
| Overall width | 1825 mm | UAE table, "Width" row |
| Overall height | 3050 mm | UAE table, "Height" row |
| Bed size (bolster) L × W | 914 × 635 mm | UAE table, "Bed size" row |
| Shut height (die height, bed to ram at BDC) | 483 mm | UAE table, "Distance Bed to Ram" row |
| Stroke length | 127 mm | UAE table, "Stroke Length" row |
| Stroke adjustment | 13 – 127 mm | UAE table, "Stroke Adjustment" row |
| Crankshaft diameter | 134 mm | UAE table, "Crank Shaft Diameter" row |
| Hole in ram (shank hole) | 51 mm | UAE table, "Hole in Ram" row |
| Hole in bed | 178 mm | UAE table, "Hole in Bed" row |
| Flywheel diameter | 1016 mm | UAE table, "Ffy Wheel Diameter" row |
| Motor power | 10 HP | UAE table, "Motor H.P. Required" row |
| Motor speed | 1440 rpm (assumed) | Not in datasheet; standard 4-pole, 50 Hz induction motor. |
| Approx. weight | 5500 kg | UAE table, "Weight Approx Kgs" row |

## Geometry used in the 3D model (`frontend/src/scene.js`)

- Overall envelope used: 1.85 (L) × 1.825 (W) × 3.05 (H) m → matches the table.
- Bolster plate: 0.914 × 0.635 m (table bed size).
- Shut height 0.483 m used for the ram-to-bolster gap.
- Flywheel diameter 1.016 m → radius 0.508 m (table).
- Stroke 0.127 m noted in comments; the ram is shown at mid-stroke.
- Mass ~5500 kg (table) used for the asset plate text only.

## Parts modelled from the source photos and standard press construction (not dimensioned in the datasheet)

- C-frame body: two side columns + top crown, back column, base plinth and four legs — proportions taken from the photos on the Rajesh pages and standard C-frame press proportions; not dimensioned in the UAE table.
- Crown warning plate, asset number plate, control cabinet, isolator switch box, two-hand control buttons, foot pedal with guard, lubrication (oil) point, cable, warning stripes — modelled from the Rajesh standard-equipment list ("Flywheel & Gear Guard, Oil Cups, Self-Lubrication System, Motor Pulley, Knock Out System, Slide Adj. Spanner, Die Clamp, Clutch Key") and from reference photos of real presses. No published dimensions for these; sizes are approximate and marked (modelled).
- Die block and workpiece on the bolster — modelled; bolster size is from the table.
- Hinged mesh guard — modelled from the Maharashtra DISH circular (inter-locked barrier guard / fixed barrier guard with slip plate, Schedule VIII-A, clause 3) and from reference photos.
- Isolator switch — modelled; "before any energy source is switched on" (Circular 10/2020, section A) is the source for the step, not the part geometry.

## What could not be sourced

- A single authoritative **cross-shaft (double-crank) C-frame 100 ton** datasheet with full dimensions. The RCP-100T as documented is a **single-crank (eccentric) C-frame** press. The user asked for a cross-shaft type; I could not find one published cross-shaft 100 ton C-frame table with complete dimensions in the time available, so the closest well-documented C-frame 100 ton (Rajesh RCP-100T) is used. Cross-shaft reference specs for comparison: Bansal bNX-110 (bolster 1150 × 680 mm, stroke 160 mm, 10 HP) and SEW SNX-2 110 T (bolster 1880 × 680 mm, stroke 180 mm, 10 HP) — see web search notes. The model is single-crank; if a cross-shaft variant is required, the frame and crankshaft geometry must be rebuilt from one of those sheets.
- Motor rpm (1440) — not in the datasheet; assumed standard 4-pole 50 Hz motor.
- Material/finish colours, wear patterns, paint — modelled from reference photos; no paint spec in the datasheet.
- The India-site Rajesh page lists different (larger) numbers for the same model name (stroke 250 mm, flywheel 1400 mm, bed 1200 × 800 mm, motor 50 HP, 2500 × 2200 × 3200 mm). These conflict with the UAE table. The UAE table is used as the source of record because it is the comprehensive cross-model table and its dimensions match the proportions already modelled; the India-page numbers are recorded here as a conflicting source and should be reconciled with the manufacturer before claiming them.

## Pre-start safety check source

Government of Maharashtra, Directorate of Industrial Safety and Health, **Circular No. 10/2020**, "Guide lines for Operating Industries using Power Presses", dated 29 May 2020, published at https://mahadish.in/media/post_image/Operating_Industries_using_Power_Presses.pdf, which cites **Schedule VIII-A under Rule 57 of the Maharashtra Factories Rules, 1963** (notified 4 August 2017) and **Section 21 of the Factories Act, 1948**.

Real checks, in the source's own words (Circular 10/2020, "Standard Operating Procedure for Work Resumption after any shut down for power presses"):

A) Visual checks of the entire power press machine should be conducted, before any energy source is switched on:
- i) "The appearance of each part should be checked;"
- ii) "The machine should not have any abnormal conditions such as cracks, damages, dents, foreign items and missing items;"
- iii) "The tightness of all parts should be examined;"
- iv) "All parts should be fastened properly, including the tensioning of V-belts, chains, etc;"
- v) "The tightness of all mounting bolts and nuts;"
- vi) "Any leakage of gas, air, oil, water, coolants,"
- vii) "Check any physical damage to Presence-sensing devices, two hand control devices, Sensors of safety guards, gates, doors, etc."

B) Safety devices:
- i) "Check the working and operation of two hand control devices fitted to each machine."
- ii) "Where two or more workers are engaged in operation of single press, check the working of separate two hand control devices provided for each worker."
- iii) "Working of Presence Sensing Safety Devices fitted to each power press machine shall be checked."
- iv) "Fixed barrier guard with slip plate fitted to each power press machine shall be checked thoroughly."
- v) "Check the operation of foot pedal provided to each power press machine and ensure that the foot pedal is provided with the substantial guard placed over the pedal to prevent accidental actuation of stroke. Also check that pad with a nonslip contact area firmly attached to the pedal." (also Schedule VIII-A, clause 5)

C) Punch and die setting: safety block inserted before setting/removing dies; starting/stopping mechanism safety stop.

D) General: "Check each setup and make sure the operator knows how to run the press safely before beginning work." and "Operator shall be trained before start up."

Schedule VIII-A (Maharashtra Factories Rules, 1963) adds:
- Clause 3: "Each power press machine shall be provided with a fixed barrier guard with a slip plate on the underside enclosing the front and all sides of the tool."
- Clause 5 (foot pedal): "On every foot operated power press machine a substantial guard shall be placed over the treadle to prevent accidental actuation of stroke. A pad with a nonslip contact area shall be firmly attached to the pedal. The pedal return spring shall be of compression type."
- Clause 11(2): "Every power press machine and every safety device thereon ... shall be inspected and tested by a trained person every day. A log book shall be maintained."

## 8 steps built from the above (step id → source)

1. isolate — "before any energy source is switched on" (Circular 10/2020, section A) + standard lock-off practice. Action: pull isolator lever down; machine goes dead; indicator changes.
2. visual — A) i)–vii) (appearance, cracks/damage/dents/foreign/missing, tightness, fastening incl. V-belts/chains, mounting bolts/nuts, leakage, damage to safety devices). Action: hand on ram/die area; nothing moves because the machine is locked off (correct).
3. flywheel — turning the flywheel by hand to check free motion is standard practice (not a verbatim circular line); supports A) iii)–iv) (tightness of parts, V-belts/chains). Action: hand behind flywheel in a circle; flywheel turns one turn; a tone plays.
4. guard — A) vii) + B) iv) + Schedule VIII-A clause 3 (fixed barrier guard with slip plate). Action: hand pushes mesh guard; it swings on its hinge and locks.
5. twohand — B) i)–ii) + Circular section 14(a) (two-hand control: simultaneous use of both hands, anti-tie-down). Action: both hands press the two-hand buttons together; the press only accepts both together.
6. footpedal — B) v) + Schedule VIII-A clause 5 (substantial guard over treadle, non-slip pad, compression return spring). Action: hand swings foot pedal guard; step near it.
7. oil — A) vi) (leakage of gas, air, oil, water, coolants) + general maintenance. Action: hand on oil point. (Air pressure and filter drain are general practice, not verbatim.)
8. estop — B) i)–iii) (safety devices working) + D) (operator knows how to run safely). Action: hand on e-stop button.

Critical safety violation (backend): a moving part (flywheel, two-hand or foot pedal) is tested before isolation (step 'isolate' not done). Graded as critical, score penalised, readiness NOT_READY.

## What is real data vs modelled

Real data: all numbers in the table above, with source links.
Modelled: part geometry, colours, wear, cable routing, plate text, guard mesh, isolator box, control cabinet layout, oil point placement.
Could not be tested without a phone: AR camera background and true-scale placement in a real room; hand tracking (MediaPipe) speed and gesture recognition; WebXR. These are exercised only via the `arTest=1` office-image stand-in and pointer drag fallback.
