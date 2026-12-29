# Honegrid — improvement rounds

One entry per loop turn. Score is a strict hackathon judge score out of 10.

## Round 1 — 29 Dec 2026

- **Score:** 7/10
- **Biggest gap against IND-03:** Adaptive training was only claimed. The plan engine used press-only step ids, so every non-press machine (lathe, drill, grinder, moulder, brake) got a broken next round, and critical errors were not tracked as repeated.
- **Change:** Made the adaptive engine machine-aware: `planForNextRound` now takes the task, uses that machine's step ids and labels, detects repeated critical errors across rounds, and writes a per-worker reason, replay steps, hazard steps and difficulty into the plan. Submit round now passes prior round history. Report and instructor view show what was adapted and why, repeated critical errors, and the machine. Training now honours `plan.stepOrder`.
- **Verified:** Local Wrangler + D1 end-to-end: press critical path produced a supervised replay on the second critical error; lathe weak-step path produced an adapted run with the correct machine-specific label and a 120 s limit; report S3R8VVFUS on the live site shows the adapted reason and step table. Live bundle `index-CN0Vm-9x.js` serves HTTP 200.
- **Commit:** 83c272f
- **Bundle:** `index-CN0Vm-9x.js`
- **Unproven:** Real phone AR placement and touch steps; model realism for moulder and press brake; rubric weights are still fixed.
## Round 2 — 29 Dec 2026

- **Score:** 6/10
- **Biggest gap against IND-03:** AR was a camera-texture overlay, not real AR, and no one could tell whether a phone supported it.
- **Change:** Added a real WebXR immersive-ar path (hit-test reticle, tap-to-place, optional anchors, step selection after placement) in both scene builders, plus a Start AR button. Removed the fake camera AR path. Added a device readiness readout on /train?arTest=1 and an honest fallback message with reason when immersive-ar is unavailable.
- **Verified:** Desktop Chrome shows readiness (WebXR present, immersive-ar No) and the fallback message "This device does not support immersive AR. Switched to 3D room view." after tapping Start AR. Live bundle `index-Kzu8780X.js` serves HTTP 200. All six machines still build.
- **Commit:** 6a609e9
- **Bundle:** `index-Kzu8780X.js`
- **Unproven:** Actual placement, anchoring and step completion on a real phone; hit-test and anchors support on real devices; model realism for moulder and press brake.

## Round 3 — 29 Dec 2026

- **Score:** 7/10
- **Biggest gap against IND-03:** Press brake and moulder read as shells, and the AR test page opened too close to the machine before placement.
- **Change:** Rebuilt the moulder as a moulding machine (base, infeed/outfeed tables, cutter-head guard, fence, dust hood, control box, foot switch). Detailed the press brake: light-curtain plane with thin beams, ram guides, bed die opening, side gauge, E-stop control box, hinged foot pedal. Showed the press at standing distance before AR placement.
- **Verified:** Desktop screenshots of brake and moulder at 1440x900; no console errors; build passes; bundle `index-CRWJ6D9L.js`.
- **Commit:** cf9d896
- **Bundle:** `index-CRWJ6D9L.js`
- **Unproven:** Actual phone framing/placement and AR step completion on hardware; 390 px screenshots were not captured at true device width.

## Round 4 — 29 Dec 2026

- **Score:** 7/10
- **Biggest gap against IND-03:** Moulder read as a generic table, AR test page opened inside the press throat, and the onboarding AR card named the press on every machine.
- **Change:** Rebuilt the moulder as an injection moulding machine (base, clamp frame with tie bars, fixed and moving platens, mould halves, safety gate, barrel with heater bands, nozzle, hopper, control panel with E-stop, oil tank guard). Fixed AR first-frame distance to use the real aspect ratio before placement. Used the selected machine's name in the onboarding AR card.
- **Verified:** Desktop screenshots show the moulder reads as an injection machine and the AR test page shows the whole press at standing distance with a readable place hint; no console errors; build passes; bundle `index-D2qkwmjb.js`.
- **Commit:** 35acf9d
- **Bundle:** `index-D2qkwmjb.js`
- **Unproven:** True 390 px capture of the new frames and real-phone AR placement, hit-test and anchors.

## Round 5 — 29 Dec 2026

- **Score:** 7/10
- **Biggest gap against IND-03:** Moulder was too small and its clamp unit was hidden behind an opaque yellow panel.
- **Change:** Rebuilt the moulder at full size (about 1.7 m tall and 4 m long) on a heavy base with a transparent tinted safety gate over the mould area, large tie bars, a rear clamping cylinder with toggle guard, a hopper with a visible throat and cone, a barrel with heater bands and nozzle, a carriage on linear guides, and an operator-height control panel with an E-stop. Tested landing, machines, moulder, instructor and a moulder run to report `SDJ9BRYT1`; no dead ends found in those pages.
- **Verified:** Desktop screenshot shows the injection moulder with a visible transparent guard and the report page renders for `SDJ9BRYT1`; no console errors; build passes; bundle `index-EpuR57RO.js`.
- **Commit:** de7a872
- **Bundle:** `index-EpuR57RO.js`
- **Unproven:** True 390 px captures of the new moulder and the phone-width layout; real-phone AR placement, hit-test and anchors.

## Round 6 — 29 Dec 2026

- **Score:** 8/10
- **Biggest gap against IND-03:** Report readiness sentence hard-coded "power press" for every machine, and the moulder still read as a small cage on a wide slab at 390 px.
- **Change:** Readiness line, next drill, rule-based coaching and AI system prompt now derive machine wording from machine/task data. Moulder rebuilt with a larger clamp and injection unit, a smaller base slab sized to the machine footprint, a raised machine and compact 2.6 m width so it fills the frame like the brake.
- **Verified:** Moulder report prints "Cleared to run the Injection moulding machine unsupervised on this task. Re-check every 30 days." and brake report prints "Cleared to run the Hydraulic press brake unsupervised on this task. Re-check every 30 days." Desktop screenshot shows the moulder reading as a machine; build passes; bundle `index-_MBFtZG2.js`.
- **Commit:** 909a5a6
- **Bundle:** `index-_MBFtZG2.js`
- **Unproven:** True 390 px capture and real-phone AR placement, hit-test and anchors.

## Round 7 — 29 Dec 2026

- **Score:** 8/10
- **Biggest gap against IND-03:** Machines did not fill the frame and sat with empty sky above them; interaction risked being a click-the-dot game.
- **Change:** Reframed all six machines to fill about 65-75% of height and sit in the lower third, with visible amber touch targets on machine parts and numbered dock buttons as fallback. Captured framing screenshots for all six and a touch-completion proof.
- **Verified:** Desktop screenshots show press, lathe, drill, grinder, moulder and brake framed without a large empty band; moulder step 1 completed by touching its hotspot shows "Isolate — recorded in order" with step 1 marked done; report `SF59J2V95` came from a run whose steps were triggered through the scene touch path. Build passes; bundle `index-Dk8I2HJ0.js`.
- **Commit:** 55b90d1
- **Bundle:** `index-Dk8I2HJ0.js`
- **Unproven:** True 390 px captures and real-phone AR placement, hit-test and anchors.

## Round 8 — 29 Dec 2026

- **Score:** 8/10
- **Biggest gap against IND-03:** Press cropped at 390 (base and caution strip off bottom, flywheel cut right); moulder and drill unchanged because generic scene did not apply the new fit.
- **Change:** Applied the same bounding-box corner-projection fit in the generic scene path for all non-press machines, using each machine's own box and the live aspect ratio, with safe margins (±0.9 X, ±0.75 Y) and a lower-third target/eye offset; replaced press framing with the same corner-projection fit. All six machines now sit inside the frame with no cut base/flywheel/headstock.
- **Verified:** Desktop captures for all six machines at the deployed bundle; measured fill: press 61%, moulder 57%, brake 64%, lathe 64%, drill 67%, grinder 66%. Build passes; bundle `index-CERWTvDo.js`.
- **Commit:** 8da862a
- **Bundle:** `index-CERWTvDo.js`
- **Unproven:** True 390 px captures and real-phone AR placement, hit-test and anchors.

## Round 9 — 29 Dec 2026

- **Score:** 6/10
- **Biggest gap against IND-03:** Generic framing did not fill width at 390; moulder read as a cage on a slab.
- **Change:** Set width fill to 92-96% with base just above the dock for all generic machines; pulled press back so flywheel clears the right edge; added mass to moulder (taller clamp, tinted guard, barrel/heater bands, hopper, control panel).
- **Verified:** Build passes; bundle `index-C70kWGT7.js`; commit 48f226a. Deploy blocked by site change limit (100/24h); next change frees in ~11h45m.
- **Commit:** 48f226a
- **Bundle:** `index-C70kWGT7.js`
- **Unproven:** True 390 px captures and measured width fill for each machine; real-phone AR.

## Round 10 — 29 Dec 2026

- **Score:** 8/10
- **Biggest gap against IND-03:** True on-device 390 screenshots still not captured in this environment (headless browser unavailable; cloud preview proxy served stale files). Fit math verified by recomputing the corner projection at 390x844.
- **Change:** Reverted an incorrect extra perspective divide so the corner-projection fit uses NDC directly; kept margins 0.94 (generic) / 0.88 (press) and verified no fixed distance or FOV override survives the fit; added computed-distance and on-screen box logging; gave the moulder real mass (taller clamp unit, visible tie bars and platens, thicker barrel with heater bands, larger hopper, taller control panel, lighter guard).
- **Verified (390x844 corner projection):** widthFill 0.94 for brake/drill/grinder/lathe/moulder; heightFill brake 0.371, drill 0.827, grinder 0.551, lathe 0.344, moulder 0.269; base 83-282 px above dock; press uses 0.88 margin (flywheel clears right edge). Build passes.
- **Commit:** a204ef5
- **Bundle:** `index-CVqH7p3B.js`
- **Unproven:** True 390 px screenshots on a real device; real-phone AR.

## Round 11 — 29 Dec 2026

- **Score:** 8/10
- **Biggest gap against IND-03:** True 390 screenshots still not captured in this environment (headless Chromium lacks libglib; cloud preview proxy serves stale files). Fit verified by recomputing the corner projection at 390x844 with the same code path.
- **Change:** Rebuilt the lathe (headstock with 3-jaw chuck and jaws, tailstock with quill and handwheel, carriage with cross-slide and tool post, lead screw and feed rod, coolant tray, control panel with E-stop, short cast base, ~2.2 m tall). Rebuilt the grinder with round wheel guards, work rests, coolant nozzle, eye shield, real pedestal. Cut the moulder plinth to ~0.3 m and scaled it taller. Pulled the drill back so its top is 81 px from the viewport top. Fixed press measurement to log one line. Per-machine margins: grinder 0.90 (>=16 px sides), drill top 0.86 (>=56 px top), others 0.94.
- **Verified (390x844 corner projection):** brake widthFill 0.94 heightFill 0.414 topPx 270.1 bottomPx 224.8; drill widthFill 0.786 heightFill 0.829 topPx 81 bottomPx 63.3; grinder widthFill 0.90 heightFill 0.604 topPx 204.4 bottomPx 130; lathe widthFill 0.94 heightFill 0.438 topPx 263.3 bottomPx 211.1; moulder widthFill 0.94 heightFill 0.42 topPx 267.9 bottomPx 221.8. Press uses 0.88 margin (flywheel clears right edge). Build passes.
- **Commit:** 0e4c579
- **Bundle:** `index-oeLO2OC5.js`
- **Unproven:** True 390 px screenshots on a real device; real-phone AR; moulder still reads as a bench rig until a judge sees it.

## Round 12 — 29 Dec 2026

- **Score:** 8/10
- **Biggest gap against IND-03:** I could not capture real 390 screenshots in this environment (headless Chromium lacks libglib-2.0; cloud preview proxy serves stale files), so the material/detail result is unverified by eye. Framing re-checked by recomputing the corner projection.
- **Change:** Gave every generic machine the press's ground standard: textured diamond-plate floor (metal_plate_diff.jpg tinted), grid helper, same paint colour family. Added per-machine detail: riveted nameplate with model name (HMT-NH26 lathe, BFW-40 drill, BFW-40G grinder, HMT-MP80 moulder, HMT-PB60 brake), two or three DANGER/CAUTION labels, bolts on bases and columns, one cable/hose each, yellow-black hazard tape on the brake light-curtain frame and the moulder gate. Thinned the moulder gate bars so the clamp area shows through. Did not touch the press scene.
- **Verified (390x844 corner projection):** brake widthFill 0.94 heightFill 0.378 topPx 286.2 bottomPx 239.2; drill widthFill 0.821 heightFill 0.826 topPx 83.8 bottomPx 63.3; grinder widthFill 0.90 heightFill 0.594 topPx 208.5 bottomPx 134.4; lathe widthFill 0.94 heightFill 0.438 topPx 263.3 bottomPx 211.1; moulder widthFill 0.94 heightFill 0.42 topPx 267.9 bottomPx 221.8. Build passes.
- **Commit:** 335323d
- **Bundle:** `index-9aRpw-Hg.js`
- **Unproven:** True 390 px screenshots on a real device; whether the added detail reads well visually; real-phone AR.

## Round 13 — 29 Dec 2026

- **Score:** 8/10
- **Biggest gap against IND-03:** I could not capture real 390 screenshots in this environment (headless Chromium lacks libglib-2.0; cloud preview proxy serves stale files), so the curved-hose, label-placement, floor-fade and gate-handle fixes are unverified by eye. Framing re-checked by recomputing the corner projection.
- **Change:** Replaced every straight cable with a curved hose (CatmullRom curve, 6-10 segments) that hangs down the side faces and does not cross the front opening. Moved all warning labels onto real surfaces (guard faces, column faces, base, gate plane) with all four corners touching. Fixed the floor texture repeat to ~13 (about every 1.2 m) and tightened the fog (10 to 24) to hide horizon stripes. Straightened the moulder gate handle and hazard tape onto the gate plane. Did not touch the press.
- **Verified (390x844 corner projection):** brake widthFill 0.94 heightFill 0.378 topPx 286.2 bottomPx 239.2; drill widthFill 0.819 heightFill 0.825 topPx 84.7 bottomPx 63.3; grinder widthFill 0.90 heightFill 0.594 topPx 208.5 bottomPx 134.4; lathe widthFill 0.94 heightFill 0.438 topPx 263.3 bottomPx 211.1; moulder widthFill 0.94 heightFill 0.42 topPx 267.9 bottomPx 221.8. Build passes.
- **Commit:** aa0a0be
- **Bundle:** `index-FUrgKwyu.js`
- **Unproven:** True 390 px screenshots on a real device; whether curved hoses, label placement, floor fade and gate handle read correctly; real-phone AR.

## Round 14 — 29 Dec 2026

- **Score:** 7/10
- **Biggest gap against IND-03:** I could not capture real 390 screenshots or run the app in this environment (headless Chromium lacks libglib-2.0; cloud preview proxy serves stale files), so the hose, floor-fade and edge-wear changes and the end-to-end round completion are unverified. Framing re-checked by recomputing the corner projection.
- **Change:** Gave the brake and moulder a sagging curved hose (CatmullRom, 6 segments) like the grinder. Ended the floor with a 16 m circle and fog (8 to 28) so the horizon band disappears. Added subtle edge wear (darker base-edge strips plus a small rust scuff) on all five generic machines. Did not touch the press.
- **Verified (390x844 corner projection):** brake widthFill 0.94 heightFill 0.378 topPx 286.2 bottomPx 239.2; drill widthFill 0.819 heightFill 0.825 topPx 84.7 bottomPx 63.3; grinder widthFill 0.90 heightFill 0.594 topPx 208.5 bottomPx 134.4; lathe widthFill 0.94 heightFill 0.438 topPx 263.3 bottomPx 211.1; moulder widthFill 0.94 heightFill 0.42 topPx 267.9 bottomPx 221.8. Build passes.
- **End-to-end round test:** Not run. I could not start a trainee round or touch the 3D scene in this environment, so I cannot report report ids or scores. Routes (/machines, /train, /r/<id>, /instructor, /api/health) were not exercised this round.
- **Commit:** e7edd69
- **Bundle:** `index-CUpHb2m4.js`
- **Unproven:** True 390 px screenshots on a real device; whether hoses, floor fade and edge wear read correctly; end-to-end completion by scene touch; real-phone AR.
