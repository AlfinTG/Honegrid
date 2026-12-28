# Honegrid — REALMS 2.0, Problem IND-03

**Team Zero · AITR Indore:** Alfin Tom George, Pawan Vishwakarma, Lakshya Malviya, Harsh Soni
**Product name:** Honegrid (approved by Alfin). Tagline: **Readiness, proven**.

A browser-based XR drill for power press operators, by Honegrid. The worker performs a 5-step pre-start
safety check in 3D. The system records every action, grades the round, adapts the next round
to that worker's weak steps, and delivers a finished competency report with score, errors,
readiness level and the next drill.

- **Live prototype:** https://xr-workforce-trainer-zero-40ftsf-preview.freebuff.site
- **Idea PPT:** `docs/Realms-2.0-Idea-PPT-Team-Zero.pptx`
- **Research dossier:** `docs/research-dossier.md`
- **Sample report PDF:** `docs/sample-competency-report.pdf`

---

## What the prototype truly does

1. **Landing page** with a live 3D power press (hero motion), method, evidence, honest
   scope, and one action dock.
2. **Trainee form** (`/train`): name, employee ID, plant. A session is created in the cloud
   database. An unfinished session resumes after reload.
3. **3D drill** (Three.js + WebXR, no install): 5 clickable steps on a power press.
   - Guided round 1: checklist + labels + hints on demand.
   - Every action is logged: step, time, order, hint used.
   - Power ON before isolate, inspect, guard and gloves = **critical safety error**. The
     round stops with a full-screen alert, the machine lights up, and the round is graded as
     a safety violation.
   - A "VR" button appears only when the browser reports WebXR VR support.
4. **Grading + adaptive engine** (backend, rule-based, deterministic, no generative AI):
   - Score: 100 − 10 per out-of-order step − 15 per skipped step − 5 per hint − 25 for a
     critical error (floor 0).
   - Readiness: **Ready** (≥85, clean final round, no critical) · **Supervised** (60–84 or
     hint-assisted clean pass) · **Not ready** (<60 or any critical error).
   - Next round mode: **Adapted run** (hints on only for weak steps) or **Mastery check**
     (labels and hints off, 90 s limit) after a clean round. Maximum 4 rounds.
5. **Result sheet** after each round: score ring, readiness, per-step status, errors, and
   what the next round will focus on.
6. **Competency report** (`/r/<id>`): shareable link, printable / save as PDF, per-step
   table with mastery, round-by-round adaptation log, weak skills, next drill, an optional
   **AI coaching note** for the supervisor (see below), and the full scoring method.
   Reports are stored in the database.
7. **Instructor view** (`/instructor`): cohort stats, weak-skill ranking, list of all
   reports. Three seeded sample records are labelled "sample"; real drills appear above them.

## AI coaching note (optional, switched off by default)

**To turn it on:** set the `GEMINI_API_KEY` secret on the Worker (Freebuff Sites → this site → Secrets, or `npx wrangler secret put GEMINI_API_KEY`) and redeploy; optional: `GEMINI_MODEL` (default `gemini-2.5-flash`).

- When the key is set, finishing a drill sends the round log, per-step results and weak
  skills to Gemini (`generateContent`, key in the `x-goog-api-key` header, 12 s timeout) and
  asks for exactly 3 short, specific actions for the next shift. The note is stored with the
  report and shown in a block labelled **AI note · Gemini**.
- The note never changes the score, readiness level, next drill or adaptation. Grading is
  still the deterministic rule engine.
- When the key is missing, Gemini fails, or the reply is not exactly 3 usable actions, the
  report shows **Rule-based guidance · AI note off** and says why. The landing page shows
  the live status from `/api/ai-status`.
- This deployment has **no Gemini key**, so the AI note is off on the live site and the
  rule-based text is shown. The Gemini path was tested only against a local mock server
  (`tools/mock_gemini.mjs`), not against the real Gemini API.

## What is NOT claimed

- No AI decides a grade, a readiness level or the next round. Scoring and adaptation are a
  deterministic rule engine, so every grade can be explained. The optional coaching note is
  the only AI step and it is switched off unless a Gemini key is configured.
- WebXR controller input is coded (controller raycast + `select`) but has **not** been tested
  on physical Quest hardware. Desktop mouse and touch input are tested.
- One task only: power press pre-start check.
- No measured training-time savings with real workers yet. Evidence numbers on the landing
  page are from external studies and are labelled with their sources.
- The instructor view has no login. It is read-only and fine for a demo; a real deployment
  needs authentication and role-based access.
- Worker data: name, employee ID, plant and round actions. No camera, no biometrics.
  A real deployment needs worker consent and a retention rule (DPDP Act, 2023).

## Demo path (what judges see, about 3 minutes)

1. Open the live link. Watch the 3D press on the landing page.
2. Click **Start the drill**, enter a name, start round 1.
3. Do **Inspect** first (out of order), then Isolate, Guard, Gloves. Press **Show hint**, then
   Power on. Result: score 85, Supervised, next round targets Inspect and Power on.
4. Start round 2 (Adapted run). The checklist marks Inspect and Power on as "focus" and a
   hint appears for them. Do the steps in order. Result: 100, Ready.
5. **Finish and open report.** Show the report: readiness, steps, adaptation log, weak skills,
   Print / save PDF.
6. Open **Instructor view** and open a report row.
7. Optional critical-error path: start a new trainee, click **Power on** first. The
   full-screen safety violation appears. Grade the round: Not ready, score 5, and round 2
   re-teaches the order.

Screenshots in `docs/shots/` (Honegrid): landing (desktop, mobile), ✓ honest section with the
AI status line, form (mobile), guided/adapted rounds, result sheet, critical alert and its
result, report with the coaching note (desktop, mobile), instructor view (desktop, mobile).
Slide renders for the overflow check are in `docs/render/` (Spire free-edition watermark at
top-left; text and layout are valid).

## Folder layout

```
xr-workforce-trainer/
  README.md
  deploy.json              Sites deploy manifest (Worker + static assets)
  frontend/                Vite + React + Three.js single-page app
    index.html
    package.json
    vite.config.js
    src/
      main.jsx  App.jsx           routes: /, /train, /r/:id, /instructor
      Landing.jsx  Training.jsx  Report.jsx  Instructor.jsx
      scene.js                   Three.js power press + pick + WebXR
      task.js  format.js  api.js  Bits.jsx
      styles.css                 full design system + print styles
    dist/                      production build (deployed)
  backend/
    worker.js                Cloudflare Worker: REST API, grading, adaptive engine, AI note, D1
  docs/
    logo.svg                   Honegrid logo (vector, exact mark)
    assets/logo-round-512.png  rounded logo used on PPT slide 1
    research-dossier.md        sources, numbers, links, user voices, metric
    Realms-2.0-Idea-PPT-Team-Zero.pptx
    render/                    PNG renders of all 7 slides (overflow check, see notes)
    sample-competency-report.pdf
    shots/                     screenshots from the live site
  template/
    Realms-2.0-Idea-PPT-Template.pptx   official template (untouched)
  tools/
    build_ppt.py               fills the template into docs/...pptx
    render_ppt.py              renders the PPTX to PNG with Spire.Presentation (free)
    test-api.mjs               API checks against a local or live worker
    mock_gemini.mjs            local fake Gemini endpoint for offline tests
    run_local_ai_tests.sh      runs test-api.mjs with mock Gemini and with no key
    wrangler.local.jsonc       local Worker + D1 + assets config (mock Gemini vars)
    wrangler.local.nokey.jsonc same, without Gemini vars
```

## Tech stack

| Layer | Tool | Purpose |
|---|---|---|
| 3D / XR | Three.js, WebXR Device API | Procedural power press, picking, VR entry button |
| Frontend | React 18, Vite 5, plain CSS | Landing, drill HUD, result sheet, report, instructor view |
| Backend | Cloudflare Worker (JavaScript, no deps) | REST API, grading, adaptive engine, sample seed |
| Data | Cloudflare D1 (SQLite) | trainees, sessions, rounds, reports |
| AI (optional) | Gemini API (`generateContent`, REST) | 3-action supervisor coaching note; off without `GEMINI_API_KEY` |
| Host | Freebuff Sites (Workers + assets + D1) | public HTTPS link |
| Fonts | Archivo Black, Inter, JetBrains Mono (bundled) | type |
| Tools | Node 24, Wrangler 4, Python 3 + python-pptx, Spire.Presentation (PPT render) | local Worker tests, PPT build and render check |

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | liveness |
| GET | `/api/ai-status` | whether the AI coaching note is on (`enabled`, `model`); never exposes the key |
| GET | `/api/task` | task definition |
| POST | `/api/session` | create trainee + session, returns round-1 plan |
| GET | `/api/session/:id` | resume state |
| POST | `/api/session/:id/round` | grade actions, return result + next plan |
| POST | `/api/session/:id/finish` | write report snapshot, returns report id (idempotent) |
| GET | `/api/report/:id` | full report snapshot |
| GET | `/api/instructor/overview` | cohort stats, weak skills, report list |

Tables are created automatically on first API call (`CREATE TABLE IF NOT EXISTS`). Three
sample reports are seeded only when the reports table is empty.

## Run locally

```bash
# frontend
cd frontend && npm install && npm run build

# local Worker with local D1, assets from frontend/dist
cd ../tools && npm install
npx wrangler dev --config wrangler.local.jsonc --port 8787 --ip 127.0.0.1
# open http://127.0.0.1:8787

# API checks (against local worker, or BASE=https://... for live)
node test-api.mjs

# API checks incl. AI paths: mocked Gemini, then no key (needs tools/node_modules)
bash run_local_ai_tests.sh

# rebuild the PPT from the template, then render all slides to PNG
cd .. && python3 tools/build_ppt.py
python3 tools/render_ppt.py docs/Realms-2.0-Idea-PPT-Team-Zero.pptx docs/render
```

## Deploy (Freebuff Sites)

`deploy.json` points at `backend/worker.js` (module `worker.js`, type `esm`) and
`frontend/dist`. D1 binding `DB` is attached to the site. After a frontend build:
`sites deploy` with `manifestPath: xr-workforce-trainer/deploy.json`, environment preview.
The preview environment is published at the URL above.

## Verification record (27 Dec 2026, Honegrid delivery)

- **Rename + logo + palette:** live site title `Honegrid — Readiness, proven`, header/footer,
  report header/footer, instructor view, README, PPT and dossier carry Honegrid. Logo SVG is
  the favicon, the header mark (28×28, from a 512 px source) and the report header mark.
  Palette uses the logo colours (`#0E1A24`, `#E8EDF2`, `#F2A03D`, `#FF6A2B`, `#2B4053`).
- **PPT overflow check:** all 7 slides rendered to PNG at 1600×900 with Spire.Presentation
  (free) + Carlito, using a local fontconfig in this VM (no LibreOffice available). Every
  slide was looked at: no text overflow, no bad wraps, nothing overlapping. Slide 1 now has
  the Honegrid wordmark, tagline and rounded logo in the free top-right corner; template boxes
  are untouched. Small fixes: blank line on slide 2, cleaned REST line + Gemini step on slide
  5, honest status note on slide 6. Renders (with the free-edition watermark) in `docs/render/`.
  PowerPoint itself was not available, so PowerPoint-exact rendering (font substitution,
  auto-fit) is not verified.
- **AI coaching note:** `bash tools/run_local_ai_tests.sh` runs `test-api.mjs` twice. With the
  mock Gemini (`AI_MODE=mock`) all checks pass: note stored with `source=gemini`, model from
  `GEMINI_MODEL`, key only in the `x-goog-api-key` header, prompt carries the round log, step
  results and weak skills, score/readiness unchanged, and a forced Gemini 500 falls back to
  rule-based (`gemini-error`). With no key (`AI_MODE=nokey`) all checks pass: `source=rule-based`,
  `reason=no-key`, `/api/ai-status` reports `enabled:false`, seeded/older reports get the
  fallback note. **Not tested against the real Gemini API (no key).**
- **Live end-to-end** (cloud browser, live preview after deploy 0014):
  - Desktop 1440×900: landing (title, logo, ✓ AI status "Off in this deployment · no API key
    set") → form → round 1 (Inspect first, hint → 85 Supervised) → adapted round 2 (100 Ready)
    → report `/r/SMABQAA64` (Honegrid header + logo, coaching note labelled "Rule-based guidance
    · AI note off", 3 rule-based actions, Honegrid footer) → instructor view.
  - Phone 390×844: landing (no horizontal overflow), form, drill (all 5 hotspots on screen),
    critical path (Power first → alert → grade 5 Not ready) → retry adapted round (100 Ready)
    → report `/r/SLR2P3ZQ8` (coach block, no horizontal overflow) → instructor view (no overflow).
    `docs/sample-competency-report.pdf` is a fresh Chromium print of that live report.
  - Live API: `/api/ai-status` = `{"provider":"gemini","enabled":false,"model":null}`; old live
    reports return a rule-based `aiNote`.
- Not verified: physical WebXR headset, Safari/iOS rendering, PowerPoint itself, the AI note
  against real Gemini (key absent), and print layout in a desktop PDF reader (the PDF is from
  Chromium print CSS).

## Open items before the 60% round

2. **2–3 user interviews** with press-shop supervisors/operators in Indore (Jan 2027) to
   confirm task choice, wording and pilot site.
3. **Headset pass**: test Quest browser WebXR controllers, scale UI for VR, add hand-tracking.
4. **More tasks** (safe operating cycle, die change, LOTO) as data-driven task definitions.
5. **Pilot measurement**: error rate per step and time-to-Ready versus current OJT on ~10
   workers; publish real numbers to replace external study figures.
6. **Accounts and roles** for instructor view; worker consent and retention policy (DPDP).
7. **Reports export**: CSV/PDF batch export for supervisors; Hindi UI option.
8. **Deeper adaptivity**: time per step, repeated-error weighting, spaced re-check scheduling.
