# Research Dossier — IND-03
## Adaptive XR-Based Workforce Training and Competency Assessment System
Team Zero (Alfin Tom George, Pawan Vishwakarma, Lakshya Malviya, Harsh Soni), AITR Indore
REALMS 2.0 (KJSSE x riidl) · Product: **Honegrid** — Readiness, proven

Every number below has a source, a year and a link. Nothing here is a marketing claim from
us. All links were checked on 27 Dec 2026.

---

## 1. Problem statement (3 lines)

- **User:** A new helper or machine operator (18–30 years old, often 8th–12th pass, migrant
  worker) on a power press or similar machine in an auto-component factory in Haryana,
  Maharashtra or Madhya Pradesh.
- **Pain:** In 59% of injury cases the worker received only informal on-the-job training from
  a senior, and helpers legally not allowed to run presses are told to run them after
  "10–15 minutes" of showing. Nobody checks if the worker is actually ready, and no record
  proves competency.
- **Root cause:** No verified, repeatable, per-worker competency check exists before a
  worker touches a hazardous machine. Training is one-time, generic and unrecorded, so
  gaps are invisible until an injury happens.

**Formula:** [New helper / operator on a factory floor] + [is sent to a hazardous machine
after informal, one-time training with no skill proof] + [because no affordable system
measures each worker's competency and re-trains their weak steps] + [practice on real
machines is dangerous, costly and needs a trainer who is not there].

---

## 2. Evidence sheet

| # | Fact (exact claim) | Source, year | Link |
|---|---|---|---|
| 1 | Registered factories in India reported **1,131 deaths** in 2024. | DGOSH / DGFASLI data compiled by Predco (2026 update) | https://www.predco.ai/blog/industrial-accident-statistics-india |
| 2 | Safe in India Foundation assisted **1,256 injured auto workers in 2024**, up 35% from 926 in 2023. **875** had crush injuries (lost fingers). | Safe in India Foundation, *Crushed 2025*, reported by Indian Express, 19 Jul 2025 | https://indianexpress.com/article/business/workers-in-automotive-industry-face-safety-risk-as-injuries-rise-35-per-cent-yoy-safe-in-india-foundation-report-10135876 |
| 3 | **59% of injured workers received only on-the-job training** from seniors or co-workers, not formal safety instruction. | Safe in India Foundation, *Crushed* series (Altiorem research summary), 2026 | https://altiorem.org/research/crushed-series |
| 4 | **70% of cases: machinery inspection happens only when it is not working** or before an audit, not daily before start. 91% of workers who flagged a faulty machine were ignored. | Safe in India Foundation, *Crushed 2025*, Indian Express, 19 Jul 2025 | https://indianexpress.com/article/business/workers-in-automotive-industry-face-safety-risk-as-injuries-rise-35-per-cent-yoy-safe-in-india-foundation-report-10135876 |
| 5 | **59% of 33.47 lakh PMKVY 4.0 candidates were assessed** and 56% certified: steep drop at the assessment stage. | Standing Committee on Labour, 17th Report, Mar 2026 | https://sansad.in/getFile/app/lsscommittee/Labour,%20Textiles%20and%20Skill%20Development/18_Labour_Textiles_and_Skill_Development_17.pdf?source=app |
| 6 | Only **3.74% of Indians aged 12–59** received vocational or technical training in 2023-24; **88% of the workforce** is in low-competency jobs. | Competitiveness Institute (PLFS analysis), Jun 2025 | https://competitiveness.in/wp-content/uploads/2025/06/Report_Skill_Roadmap_Final_Compressed.pdf |
| 7 | VR training **reduced safety errors by 55.8%** and raised skill test scores to 82.6 vs 74.3 (traditional) among 72 new power-company employees. | ACM DEIT 2026 conference paper, Apr 2026 | https://dl.acm.org/doi/10.1145/3802607.3802650 |
| 8 | VR training **cut training time per worker by 25%**, improved complex industrial assembly performance by **27.9%** and reduced error rates by **89%** with 112 factory workers. | Springer, *Quality and User Experience*, May 2026 | https://link.springer.com/article/10.1007/s41233-026-00078-9 |
| 9 | VR safety training outperformed traditional training **47 times** vs 13 ties in a meta-analysis of 52 studies (2013–2021); only **36%** of studies measured long-term retention. | *Safety Science*, Mar 2024 | https://www.sciencedirect.com/science/article/pii/S0925753523003144 |
| 10 | **Adaptive** VR training (support that fades as skill grows) significantly improved user experience and reduced workload versus non-adaptive training (study with 36 participants). | ACM PACM HCI, Jun 2025 | https://dl.acm.org/doi/10.1145/3734187 |
| 11 | A Chennai factory that trained ~50,000 staff in VR reported its Lost Time Injury Frequency Rate fell **more than 53%**. | The Hindu, 12 Mar 2024 | https://www.thehindu.com/news/cities/bangalore/digitisation-of-industrial-training-gives-xr-extended-reality-start-ups-a-shot-in-the-arm/article67938999.ece |
| 12 | India's XR market: **INR 18.9 billion (2025) to INR 43.6 billion (2030)** at 18% CAGR. Manufacturing alone INR 7.6 bn in 2025. Enterprises are 95% of value. | Counterpoint Research, Oct 2026 | https://counterpointresearch.com/en/insights/indias-xr-market-to-reach-inr-43-6-billion-by-2030-as-enterprise-adoption-accelerates |
| 13 | PwC VR soft-skills study: VR learners trained **4x faster** than classroom and were **275% more confident** to act on what they learned. | PwC, 2020 | https://lookingglassxr.com/wp-content/uploads/2020/10/pwc-understanding-the-effectiveness-of-soft-skills-training-in-the-enterprise-a-study.pdf |
| 14 | All 7-slide / 2-day constraints aside: 91% of flagged faulty machines were ignored; 94% of power-press injuries involved machines without safety sensors. | Safe in India Foundation, *Crushed 2025*, India Today, 23 Jul 2025 | https://www.indiatoday.in/india-today-insight/story/crushed-fingers-why-worker-injuries-in-india-remain-undercounted-2760057-2025-07-23 |

> Note on #1: Predco is a secondary compilation; the primary data is DGOSH / DGFASLI and
> the Labour Bureau. Use it as "DGOSH data reported for 2024", or quote the Rajya Sabha
> answer (fatal injuries 1,129 in 2023, 1,148 in 2024): https://sansad.in/getFile/lsapps/loksabhaquestions/annex/189/AU15_vVFPRd.pdf?source=lsapps

---

## 3. Current solutions and gaps

| Solution | What it does | What it fails to do (gap) |
|---|---|---|
| Classroom / induction training | One-time theory session for a group | Generic, not per worker, no practice, no proof of skill on the machine |
| On-the-job training by a senior ("10–15 min, then operate") | Fast, cheap, real machine | Unstructured, no check of readiness, dangerous on a live machine, depends on the senior |
| E-learning videos / LMS | Cheap, repeatable, tracked completion | Watches ≠ does; no step-level error data; no adaptivity; completion is not competency |
| Global VR platforms (Strivr, Pixaera, SkillsVR, Cornerstone/Talespin) | Rich content libraries, headset fleets, analytics dashboards | Headset-first, USD-priced, content-heavy; dashboards report usage, not a per-step adaptive plan a supervisor can act on |
| Indian XR trainers (Skillveri, others) | Good welding/spray-painting simulators, scorecards; 400+ installations | Skill-specific hardware simulators (cost); limited adaptivity; aimed at training centres and large OEMs, not SME press shops |
| Adaptive VR research (UHasselt, ACM 2025) | Shows support that fades with skill works | Lab prototypes; not packaged as a report a factory can keep |

**Where we differ:** (1) browser-first WebXR: no install, no headset required, works on a
laptop, phone or Quest browser; (2) the system does the work: it grades the run, changes
the next run for that worker's weak steps, and delivers a finished competency report with
readiness level; (3) built around the exact failure points in the evidence (pre-start
inspection, guard, order of steps, PPE), not general content; (4) cheap enough for an SME.

---

## 4. User voices (public, attributed)

1. **Kanchan Sharma**, power press operator, injured in 2024 — at the Crushed 2025
   launch, reported by The Hindu BusinessLine (21 Jul 2025):
   > "I was not informed that the machine's key had a tendency to get stuck. During my
   > work, the key jammed, causing the machine to descend unexpectedly and injuring my hand."
   https://www.thehindubusinessline.com/specials/corporate-file/crushing-injuries/article69831289.ece

2. **Kanchan Sharma**, from the Safe in India report (translated from Hindi), on new
   recruits:
   > "New recruits are asked to run the machine for 10–15 minutes. If they make 2–3 parts in
   > a hurry, they are passed and sent to work on the machine. That should not happen. You
   > must see if they are really an operator. They should have a certificate."
   https://www.safeinindia.org/post/crushed2025-worker-safety-india-s-unlocked-productivity-potential

3. **Rajesh Kumar**, worker with a crush injury, reported by India Today (23 Jul 2025):
   > "Contractors frequently present untrained helpers as machine operators. Factory
   > supervisors, instead of verifying their skills, allow these helpers to operate
   > hazardous machines."
   https://www.indiatoday.in/india-today-insight/story/crushed-fingers-why-worker-injuries-in-india-remain-undercounted-2760057-2025-07-23

We did NOT get a live interview in this window. The next step is 2–3 phone interviews with
trainers/supervisors in Indore (AITR has nearby auto-component units) — listed as an open
item.

---

## 5. Success metric

**Goal: cut trainer-led pre-start safety checks to zero misses and get a worker to a
"Ready" competency report in 3 adaptive rounds (about 12–15 minutes).**

How a judge can check it live: do round 1 (make 1–2 mistakes on purpose), see the system
change round 2 for those steps, finish, and read the report: readiness level, per-step
accuracy, error count, time and the recommended next drill. We do not claim a % training
time cut until we measure it with real workers; the 25–55% figures in the evidence are
from outside studies.

---

## 6. XR and tech reality

- **Final round devices:** Meta Quest 2/3/3S (browser WebXR, enter VR from the page),
  Android phone (WebXR AR or touch), any laptop browser (mouse/trackpad). No install.
  Microsoft HoloLens is not needed and is costly.
- **What we track:** actions (which step, which order, when), missed steps, sequence
  errors, critical safety errors (power on before guard), hints used, time per step,
  rounds needed. No camera, no biometrics.
- **Privacy:** Digital Personal Data Protection Act, 2023. We collect the minimum (name,
  employee ID, plant, session actions). Purpose is stated; no biometric data; a worker
  can request deletion; sample cohort data in the demo is labelled as sample data.

---

## 7. Open question

Which single task gets the highest adoption in an Indian SME press shop: the pre-start
safety check (chosen here) or the safe operating cycle? Decide with 2–3 supervisor
interviews.
