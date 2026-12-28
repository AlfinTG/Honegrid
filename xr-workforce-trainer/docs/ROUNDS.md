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
- **Commit:** pending
- **Bundle:** `index-CRWJ6D9L.js`
- **Unproven:** Actual phone framing/placement and AR step completion on hardware; 390 px screenshots were not captured at true device width.
