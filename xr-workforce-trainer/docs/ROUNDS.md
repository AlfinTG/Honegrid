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