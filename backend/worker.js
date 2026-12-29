// Honegrid — backend (Cloudflare Worker + D1) · Readiness, proven
// Zero dependencies. Serves /api/* and static frontend assets.
// The adaptive engine is rule-based and deterministic. No generative AI is used.

const MACHINES = {
  press: { id: 'press-precheck', title: 'Power press — pre-start safety check', steps: [
    { id: 'isolate', label: 'Switch isolator OFF (lock off)', short: 'Isolate', skill: 'Energy isolation' },
    { id: 'visual', label: 'Visual check of parts and leaks', short: 'Visual', skill: 'Pre-start inspection' },
    { id: 'flywheel', label: 'Turn flywheel by hand, check free motion', short: 'Flywheel', skill: 'Pre-start inspection' },
    { id: 'guard', label: 'Close and lock the mesh guard', short: 'Guard', skill: 'Machine guarding' },
    { id: 'twohand', label: 'Test the two-hand control', short: 'Two-hand', skill: 'Safety device test' },
    { id: 'footpedal', label: 'Test the foot pedal guard', short: 'Foot pedal', skill: 'Safety device test' },
    { id: 'oil', label: 'Check oil and lubrication points', short: 'Oil', skill: 'Maintenance check' },
    { id: 'estop', label: 'Test the emergency stop', short: 'E-stop', skill: 'Safety device test' },
  ] },
  lathe: { id: 'lathe-precheck', title: 'Centre lathe — pre-start safety check', steps: [
    { id: 'isolate', label: 'Switch isolator OFF (lock off)', short: 'Isolate', skill: 'Energy isolation' },
    { id: 'chuckkey', label: 'Remove chuck key from chuck', short: 'Chuck key', skill: 'Hand tool control' },
    { id: 'guard', label: 'Close chuck guard', short: 'Guard', skill: 'Machine guarding' },
    { id: 'visual', label: 'Visual check of bed, ways and tool post', short: 'Visual', skill: 'Pre-start inspection' },
    { id: 'oil', label: 'Check oil level and lubrication', short: 'Oil', skill: 'Maintenance check' },
    { id: 'estop', label: 'Test emergency stop', short: 'E-stop', skill: 'Safety device test' },
  ] },
  drill: { id: 'drill-precheck', title: 'Pedestal drilling machine — pre-start safety check', steps: [
    { id: 'isolate', label: 'Switch isolator OFF (lock off)', short: 'Isolate', skill: 'Energy isolation' },
    { id: 'chuckkey', label: 'Remove chuck key from chuck', short: 'Chuck key', skill: 'Hand tool control' },
    { id: 'guard', label: 'Close belt guard', short: 'Guard', skill: 'Machine guarding' },
    { id: 'visual', label: 'Visual check of drill, table and column', short: 'Visual', skill: 'Pre-start inspection' },
    { id: 'oil', label: 'Check lubrication points', short: 'Oil', skill: 'Maintenance check' },
    { id: 'estop', label: 'Test emergency stop', short: 'E-stop', skill: 'Safety device test' },
  ] },
  grinder: { id: 'grinder-precheck', title: 'Bench grinder — pre-start safety check', steps: [
    { id: 'isolate', label: 'Switch isolator OFF (lock off)', short: 'Isolate', skill: 'Energy isolation' },
    { id: 'toolrest', label: 'Set tool rest gap under 3 mm', short: 'Tool rest', skill: 'Machine setup' },
    { id: 'eyeshield', label: 'Lower eye shield', short: 'Eye shield', skill: 'Personal protection' },
    { id: 'guard', label: 'Check wheel guard in place', short: 'Guard', skill: 'Machine guarding' },
    { id: 'visual', label: 'Visual check of wheels and spindle', short: 'Visual', skill: 'Pre-start inspection' },
    { id: 'estop', label: 'Test emergency stop', short: 'E-stop', skill: 'Safety device test' },
  ] },
  moulder: { id: 'moulder-precheck', title: 'Injection moulding machine — pre-start safety check', steps: [
    { id: 'isolate', label: 'Switch isolator OFF (lock off)', short: 'Isolate', skill: 'Energy isolation' },
    { id: 'gate', label: 'Close and lock safety gate', short: 'Gate', skill: 'Machine guarding' },
    { id: 'heater', label: 'Check heater band and temperature', short: 'Heater', skill: 'Process check' },
    { id: 'visual', label: 'Visual check of clamp unit and hopper', short: 'Visual', skill: 'Pre-start inspection' },
    { id: 'oil', label: 'Check hydraulic oil level', short: 'Oil', skill: 'Maintenance check' },
    { id: 'estop', label: 'Test emergency stop', short: 'E-stop', skill: 'Safety device test' },
  ] },
  brake: { id: 'brake-precheck', title: 'Hydraulic press brake — pre-start safety check', steps: [
    { id: 'isolate', label: 'Switch isolator OFF (lock off)', short: 'Isolate', skill: 'Energy isolation' },
    { id: 'lightcurtain', label: 'Test light curtain', short: 'Light curtain', skill: 'Safety device test' },
    { id: 'twohand', label: 'Test two-hand control', short: 'Two-hand', skill: 'Safety device test' },
    { id: 'visual', label: 'Visual check of tooling and back gauge', short: 'Visual', skill: 'Pre-start inspection' },
    { id: 'oil', label: 'Check hydraulic oil level', short: 'Oil', skill: 'Maintenance check' },
    { id: 'estop', label: 'Test emergency stop', short: 'E-stop', skill: 'Safety device test' },
  ] },
};
const TASK = MACHINES.press;
function getTask(machineId) { if (MACHINES[machineId]) return MACHINES[machineId]; const base = String(machineId || '').replace(/-precheck$/, ''); return MACHINES[base] || MACHINES.press; }
const STEP_IDS = TASK.steps.map((s) => s.id);
const STEP_MAP = Object.fromEntries(TASK.steps.map((s) => [s.id, s]));
const PENALTY = { sequence: 10, missed: 15, critical: 25, hint: 5 };

// ---------- grading ----------
function gradeRound(actions, durationMs, task) {
  task = task || TASK;
  const STEP_IDS = task.steps.map((s) => s.id);
  const STEP_MAP = Object.fromEntries(task.steps.map((s) => [s.id, s]));
  const clean = [];
  const seen = new Set();
  for (const a of Array.isArray(actions) ? actions : []) {
    if (!a || !STEP_MAP[a.step] || seen.has(a.step)) continue;
    seen.add(a.step);
    clean.push({ step: a.step, at: Math.max(0, Math.round(Number(a.at) || 0)), hint: !!a.hint });
  }
  clean.sort((x, y) => x.at - y.at);

  let expectedIdx = 0;
  let critical = false;
  let criticalStep = null;
  const status = {};
  const hintUsed = {};
  const timeAt = {};
  let seqErrors = 0;

  for (const a of clean) {
    // advance pointer past steps already done
    while (expectedIdx < STEP_IDS.length && status[STEP_IDS[expectedIdx]]) expectedIdx++;
    const expected = STEP_IDS[expectedIdx];
    hintUsed[a.step] = a.hint;
    timeAt[a.step] = a.at;

    if (a.step !== 'isolate' && !critical && STEP_IDS.includes('isolate')) {
      if (!status['isolate']) {
        critical = true;
        criticalStep = a.step;
      }
    }
    if (a.step === expected) {
      status[a.step] = 'done_in_order';
      expectedIdx++;
    } else {
      status[a.step] = 'out_of_order';
      seqErrors++;
    }
  }

  const stepResults = task.steps.map((s) => {
    let st;
    if (!status[s.id]) st = 'missed';
    else if (status[s.id] === 'out_of_order') st = 'out_of_order';
    else if (hintUsed[s.id]) st = 'completed_with_hint';
    else st = 'correct';
    return {
      id: s.id,
      short: s.short,
      label: s.label,
      skill: s.skill,
      status: st,
      hintUsed: !!hintUsed[s.id],
      atMs: timeAt[s.id] ?? null,
      points: st === 'correct' ? 1 : st === 'completed_with_hint' ? 0.75 : 0,
    };
  });

  const missedSteps = stepResults.filter((s) => s.status === 'missed');
  const outOfOrderSteps = stepResults.filter((s) => s.status === 'out_of_order');
  const hintSteps = stepResults.filter((s) => s.hintUsed);
  const completed = stepResults.filter((s) => s.status !== 'missed').length;
  const hintsUsed = hintSteps.length;

  const deductions =
    PENALTY.sequence * outOfOrderSteps.length +
    PENALTY.missed * missedSteps.length +
    PENALTY.hint * hintsUsed +
    (critical ? PENALTY.critical : 0);
  const score = Math.max(0, 100 - deductions);

  const accuracy = Math.round(
    (stepResults.reduce((sum, s) => sum + s.points, 0) / task.steps.length) * 100
  );

  const weakSteps = stepResults.filter((s) => s.status !== 'correct').map((s) => s.id);

  let readiness;
  if (critical || score < 60) readiness = 'NOT_READY';
  else if (score >= 85 && weakSteps.length === 0) readiness = 'READY';
  else readiness = 'SUPERVISED';

  const duration = Math.max(0, Math.round(Number(durationMs) || 0));

  return {
    score,
    accuracy,
    completed,
    totalSteps: task.steps.length,
    critical,
    criticalStep,
    seqErrors,
    missedCount: missedSteps.length,
    hintsUsed,
    durationMs: duration,
    deductions,
    readiness,
    weakSteps,
    stepResults,
    errors: [
      ...(critical ? [{ type: 'critical', step: criticalStep || 'flywheel', text: 'A moving part (flywheel / two-hand / foot pedal) was tested before the machine was isolated and locked off.' }] : []),
      ...outOfOrderSteps.map((s) => ({ type: 'sequence', step: s.id, text: `"${s.short}" was done before an earlier step.` })),
      ...missedSteps.map((s) => ({ type: 'missed', step: s.id, text: `"${s.short}" was skipped.` })),
    ],
  };
}

// ---------- adaptive engine ----------
// Adapts the next round to this worker and this machine. The plan is stored per session,
// so two workers on the same machine get different drills after different mistakes.
function planForNextRound(task, roundNo, lastResult, history) {
  task = task || TASK;
  const STEP_IDS = task.steps.map((s) => s.id);
  const STEP_MAP = Object.fromEntries(task.steps.map((s) => [s.id, s]));
  const stepOrder = STEP_IDS.slice();
  const nextRound = roundNo + 1;
  const historyList = Array.isArray(history) ? history : [];
  const criticalSoFar = historyList.filter((h) => h && h.result && h.result.critical).length + (lastResult && lastResult.critical ? 1 : 0);
  const repeatedCritical = criticalSoFar >= 2;

  if (!lastResult) {
    return {
      round: 1,
      mode: 'guided',
      focus: [],
      hintSteps: [],
      showChecklist: true,
      timeLimitSec: null,
      title: 'Guided run',
      message: 'Follow the checklist in order. Hints are available on every step.',
      stepOrder,
      hazardSteps: [],
      replaySteps: [],
      difficulty: 'guided',
      adaptedReason: 'First round for this worker: all steps are guided.',
      adaptation: {
        reason: 'First round for this worker: all steps are guided.',
        focus: [],
        replaySteps: [],
        difficulty: 'guided',
        timeLimitSec: null,
        hintSteps: [],
        stepOrder,
        hazardSteps: [],
        repeatedCritical: false,
      },
    };
  }

  const weak = lastResult.weakSteps || [];
  const criticalStep = lastResult.criticalStep && STEP_MAP[lastResult.criticalStep] ? lastResult.criticalStep : null;

  if (lastResult.critical) {
    const replaySteps = ['isolate', criticalStep].filter((s, i, a) => s && STEP_MAP[s] && a.indexOf(s) === i);
    const hintSteps = Array.from(new Set([...replaySteps, ...weak]));
    const reason = repeatedCritical
      ? 'Critical safety error repeated: the worker tested a moving part before isolation again. This round re-teaches isolate first, with hints on the failed steps, and the supervisor must watch.'
      : 'Critical safety error: a moving part was tested before isolation. This round re-teaches the safe order, with hints on the failed steps.';
    return {
      round: nextRound,
      mode: 'targeted',
      focus: replaySteps.length ? replaySteps : weak,
      hintSteps,
      showChecklist: true,
      timeLimitSec: null,
      title: repeatedCritical ? 'Supervised replay' : 'Targeted retry',
      message: repeatedCritical
        ? 'Critical error repeated. Isolate first, then every check, with the supervisor watching.'
        : 'A moving part was touched before isolation. This round re-teaches the order: isolate first, then every check.',
      stepOrder,
      hazardSteps: criticalStep ? [criticalStep] : [],
      replaySteps,
      difficulty: repeatedCritical ? 'supervised-replay' : 'guided-replay',
      adaptedReason: reason,
      adaptation: {
        reason,
        focus: replaySteps.length ? replaySteps : weak,
        replaySteps,
        difficulty: repeatedCritical ? 'supervised-replay' : 'guided-replay',
        timeLimitSec: null,
        hintSteps,
        stepOrder,
        hazardSteps: criticalStep ? [criticalStep] : [],
        repeatedCritical,
      },
    };
  }

  if (weak.length === 0) {
    const reason = 'Clean round: no weak steps, so the next round becomes a timed mastery check with labels and hints off.';
    return {
      round: nextRound,
      mode: 'challenge',
      focus: [],
      hintSteps: [],
      showChecklist: false,
      timeLimitSec: 90,
      title: 'Mastery check',
      message: 'Clean round. Hints and labels are off. Finish within 90 seconds to confirm the skill.',
      stepOrder,
      hazardSteps: [],
      replaySteps: [],
      difficulty: 'mastery',
      adaptedReason: reason,
      adaptation: {
        reason,
        focus: [],
        replaySteps: [],
        difficulty: 'mastery',
        timeLimitSec: 90,
        hintSteps: [],
        stepOrder,
        hazardSteps: [],
        repeatedCritical: false,
      },
    };
  }

  const weakLabels = weak.map((w) => (STEP_MAP[w] ? STEP_MAP[w].short : w));
  const reason = `Adapted to this worker: round ${roundNo} missed or hinted ${weakLabels.join(', ')}, so round ${nextRound} targets only those steps with hints on and a 120 second limit.`;
  return {
    round: nextRound,
    mode: 'targeted',
    focus: weak,
    hintSteps: weak,
    showChecklist: true,
    timeLimitSec: 120,
    title: 'Adapted run',
    message: `This round focuses on: ${weakLabels.join(', ')}. Hints turn on for those steps only.`,
    stepOrder,
    hazardSteps: weak.filter((w) => (STEP_MAP[w] && /safety|guard/i.test(STEP_MAP[w].skill || ''))),
    replaySteps: weak,
    difficulty: 'adapted',
    adaptedReason: reason,
    adaptation: {
      reason,
      focus: weak,
      replaySteps: weak,
      difficulty: 'adapted',
      timeLimitSec: 120,
      hintSteps: weak,
      stepOrder,
      hazardSteps: weak.filter((w) => (STEP_MAP[w] && /safety|guard/i.test(STEP_MAP[w].skill || ''))),
      repeatedCritical: false,
    },
  };
}

// ---------- helpers ----------
const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

const nowIso = () => new Date().toISOString();
const shortId = () => Math.random().toString(36).slice(2, 10);
const clean = (v, max = 80) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max);

// ---------- schema + sample cohort ----------
let schemaReady = null;
async function ensureSchema(env) {
  if (schemaReady) return schemaReady;
  schemaReady = (async () => {
    const stmts = [
      `CREATE TABLE IF NOT EXISTS trainees (id TEXT PRIMARY KEY, name TEXT NOT NULL, employee_id TEXT, plant TEXT, is_sample INTEGER DEFAULT 0, created_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, trainee_id TEXT NOT NULL, task_id TEXT NOT NULL, round INTEGER NOT NULL DEFAULT 0, plan_json TEXT, status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS rounds (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, trainee_id TEXT NOT NULL, round_no INTEGER NOT NULL, mode TEXT, actions_json TEXT, result_json TEXT, duration_ms INTEGER, created_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, trainee_id TEXT NOT NULL, trainee_name TEXT, employee_id TEXT, plant TEXT, readiness TEXT, score INTEGER, critical INTEGER, rounds INTEGER, snapshot_json TEXT, is_sample INTEGER DEFAULT 0, created_at TEXT NOT NULL)`,
    ];
    for (const sql of stmts) await env.DB.prepare(sql).run();
    await seedSamples(env);
  })().catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

async function seedSamples(env) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports').first();
  if (row && row.n > 0) return;
  const S = (step, at, hint) => ({ step, at, hint: !!hint });
  const samples = [
    {
      name: 'Ravi Patel', employeeId: 'PP-1042', plant: 'Press Shop 2 · Indore', daysAgo: 4,
      runs: [
        { actions: [ S('isolate', 3100), S('visual', 8900), S('flywheel', 13900), S('guard', 18200), S('twohand', 22400), S('footpedal', 26100), S('oil', 29800), S('estop', 33500) ], durationMs: 36000, mode: 'guided' },
        { actions: [ S('isolate', 2800), S('visual', 8100), S('flywheel', 12900), S('guard', 17100), S('twohand', 21000), S('footpedal', 24600), S('oil', 28000), S('estop', 31200) ], durationMs: 33500, mode: 'targeted' },
        { actions: [ S('isolate', 2600), S('visual', 7400), S('flywheel', 11800), S('guard', 15900), S('twohand', 19600), S('footpedal', 22900), S('oil', 26000), S('estop', 28900) ], durationMs: 31000, mode: 'challenge' },
      ],
    },
    {
      name: 'Sunita Verma', employeeId: 'PP-1057', plant: 'Press Shop 2 · Indore', daysAgo: 2,
      runs: [
        { actions: [ S('isolate', 6100), S('guard', 12400), S('twohand', 18900), S('estop', 26500), S('visual', 34100), S('flywheel', 40200), S('footpedal', 46000), S('oil', 51500, true) ], durationMs: 54000, mode: 'guided' },
        { actions: [ S('isolate', 4200), S('visual', 10700, true), S('guard', 16900), S('twohand', 22300), S('footpedal', 27100), S('flywheel', 31800), S('oil', 36000), S('estop', 40100) ], durationMs: 42500, mode: 'targeted' },
      ],
    },
    {
      name: 'Mohit Yadav', employeeId: 'PP-1061', plant: 'Press Shop 1 · Pithampur', daysAgo: 1,
      runs: [
        { actions: [ S('flywheel', 4800), S('isolate', 15200), S('guard', 21100) ], durationMs: 23600, mode: 'guided' },
        { actions: [ S('isolate', 5100), S('visual', 11600, true), S('guard', 18200, true), S('twohand', 24500), S('footpedal', 29800), S('flywheel', 34200), S('oil', 38500), S('estop', 42800) ], durationMs: 45000, mode: 'targeted' },
      ],
    },
  ];
  const base = Date.parse('2026-12-27T06:30:00.000Z');
  for (const s of samples) {
    const tId = 'sample-' + shortId();
    const sId = 'sample-' + shortId();
    const created = new Date(base - s.daysAgo * 86400000).toISOString();
    await env.DB.prepare('INSERT INTO trainees (id,name,employee_id,plant,is_sample,created_at) VALUES (?,?,?,?,1,?)')
      .bind(tId, s.name, s.employeeId, s.plant, created).run();
    let prev = null;
    let roundNo = 0;
    for (const run of s.runs) {
      roundNo += 1;
      const result = gradeRound(run.actions, run.durationMs);
      const rid = 'sample-' + shortId();
      await env.DB.prepare('INSERT INTO rounds (id,session_id,trainee_id,round_no,mode,actions_json,result_json,duration_ms,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
        .bind(rid, sId, tId, roundNo, run.mode, JSON.stringify(run.actions), JSON.stringify(result), run.durationMs, new Date(base - s.daysAgo * 86400000 + roundNo * 900000).toISOString()).run();
      prev = { roundNo, mode: run.mode, result, durationMs: run.durationMs };
    }
    await env.DB.prepare('INSERT INTO sessions (id,trainee_id,task_id,round,plan_json,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(sId, tId, TASK.id, roundNo, JSON.stringify(planForNextRound(TASK, roundNo, prev.result, s.runs.slice(0, roundNo).map((run, i) => ({ roundNo: i + 1, mode: run.mode, result: gradeRound(run.actions, run.durationMs) })))), 'completed', created, created).run();
    const snapshot = buildReportSnapshot({
      trainee: { name: s.name, employeeId: s.employeeId, plant: s.plant },
      task: TASK,
      history: s.runs.map((run, i) => ({ roundNo: i + 1, mode: run.mode, result: gradeRound(run.actions, run.durationMs), durationMs: run.durationMs })),
      plan: planForNextRound(TASK, roundNo, prev.result, s.runs.map((run, i) => ({ roundNo: i + 1, mode: run.mode, result: gradeRound(run.actions, run.durationMs), durationMs: run.durationMs }))),
    });
    const repId = 'S' + shortId().toUpperCase();
    await env.DB.prepare('INSERT INTO reports (id,session_id,trainee_id,trainee_name,employee_id,plant,readiness,score,critical,rounds,snapshot_json,is_sample,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,1,?)')
      .bind(repId, sId, tId, s.name, s.employeeId, s.plant, snapshot.readiness, snapshot.score, snapshot.critical ? 1 : 0, roundNo, JSON.stringify(snapshot), new Date(base - s.daysAgo * 86400000 + 3600000).toISOString()).run();
  }
}

function buildReportSnapshot({ trainee, task, machine, history, plan, createdAt }) {
  const latest = history[history.length - 1];
  const finalResult = latest.result;
  const machineName = (task.title || '').split(' — ')[0].trim() || machine || 'machine';
  // readiness prefers the latest round, but a critical error in the latest round blocks READY
  const readiness = finalResult.readiness;
  const first = history[0].result;
  const steps = task.steps.map((s) => {
    const r = finalResult.stepResults.find((x) => x.id === s.id);
    const everWrong = history.some((h) => {
      const sr = h.result.stepResults.find((x) => x.id === s.id);
      return sr && sr.status !== 'correct';
    });
    return {
      id: s.id, short: s.short, label: s.label, skill: s.skill,
      status: r.status, hintUsed: r.hintUsed, atMs: r.atMs,
      mastered: r.status === 'correct' && !everWrong,
    };
  });
  const weakSkills = [];
  for (const st of steps) {
    if (st.status !== 'correct') weakSkills.push(st.skill);
    else {
      const r = history[history.length - 1].result.stepResults.find((x) => x.id === st.id);
      const earlier = history.slice(0, -1).some((h) => h.result.stepResults.find((x) => x.id === st.id && x.status !== 'correct'));
      if (earlier && r && r.status === 'correct') weakSkills.push(st.skill);
    }
  }
  // rubric scoring (professional competency)
  const safetySequence = finalResult.critical ? 0 : Math.max(0, 100 - finalResult.seqErrors * 15);
  const hazardRecognition = 100; // hazard call-outs not tracked in this version
  const accuracy = finalResult.accuracy || 0;
  const targetTime = 180;
  const timeScore = finalResult.durationMs <= targetTime * 1000 ? 100 : Math.max(0, Math.round(100 - ((finalResult.durationMs / 1000 - targetTime) / targetTime) * 100));
  const recovery = finalResult.critical ? 0 : (history.length > 1 && finalResult.score > first.score ? 100 : 70);
  const rubricTotal = Math.round(safetySequence * 0.35 + hazardRecognition * 0.25 + accuracy * 0.25 + timeScore * 0.10 + recovery * 0.05);
  const rubricLevel = rubricTotal >= 90 ? 'Proficient' : rubricTotal >= 75 ? 'Competent' : rubricTotal >= 60 ? 'Developing' : rubricTotal >= 40 ? 'Beginner' : 'Not yet competent';
  const rubric = { safetySequence, hazardRecognition, accuracy, time: timeScore, recovery, total: rubricTotal, level: rubricLevel };

  const trend =
    history.length > 1 && finalResult.score > first.score
      ? 'improved'
      : history.length > 1 && finalResult.score < first.score
      ? 'declined'
      : 'stable';

  const nextDrill = (() => {
    if (readiness === 'READY') {
      if (weakSkills.length) return `Passed. Coach ${weakSkills.join(', ')} once more in the first week on the job, then move to the next task: safe operating cycle. Re-check this drill every 30 days.`;
      return 'Move to the next machine task: safe operating cycle. Re-check this drill every 30 days.';
    }
    const weak = steps.filter((s) => s.status !== 'correct').map((s) => s.short);
    if (finalResult.critical) return `Supervisor-led repeat: isolate first, then every check. Do not run the ${machineName} unsupervised.`;
    if (weak.length) return `Repeat the adapted drill for: ${weak.join(', ')}.`;
    return 'Repeat one clean guided round with the supervisor watching.';
  })();

  return {
    reportId: null,
    createdAt: createdAt || nowIso(),
    machine: machine || task.id.split('-')[0],
    machineName,
    task: { id: task.id, title: task.title, totalSteps: task.steps.length },
    trainee,
    readiness,
    score: finalResult.score,
    accuracy: finalResult.accuracy,
    critical: finalResult.critical,
    criticalStep: finalResult.criticalStep,
    rounds: history.length,
    durationMs: finalResult.durationMs,
    totalDurationMs: history.reduce((a, h) => a + (h.durationMs || 0), 0),
    hintsUsed: finalResult.hintsUsed,
    steps,
    weakSkills: [...new Set(weakSkills)],
    trend,
    nextDrill,
    rubric,
    adaptedReason: (plan && plan.adaptedReason) ? plan.adaptedReason : null,
    repeatedCritical: history.filter((h) => h.result && h.result.critical).length >= 2,
    adaptationLog: history.map((h) => ({
      roundNo: h.roundNo,
      mode: h.mode,
      score: h.result.score,
      readiness: h.result.readiness,
      critical: !!h.result.critical,
      errors: h.result.errors.length,
      weakSteps: h.result.weakSteps,
      durationMs: h.durationMs,
    })),
    finalRound: finalResult,
    nextPlan: plan,
  };
}

// ---------- AI coaching note (optional Gemini step) ----------
// Scoring, adaptation and readiness above are rule-based and never change because of this note.
// The note is only written when GEMINI_API_KEY is set on the Worker; otherwise the rule-based
// guidance below is used and the report says that the AI note is off.
const AI_SYSTEM =
  'You are a coaching assistant inside Honegrid, a machine safety training tool used in Indian factories. ' +
  'Write a short coaching note for the shift supervisor, using ONLY the training data in the user message. ' +
  'Rules: 1) Give exactly 3 actions for the next shift. 2) Each action must name the exact step or skill from ' +
  'the data and say what the supervisor should do or check. 3) No general safety advice, no statistics, no ' +
  'numbers that are not in the data, no invented people or facts. 4) Simple English, 22 words or fewer per action. ' +
  '5) Reply with exactly 3 lines, each starting with "- ", and nothing else.';

const RESULT_WORD = {
  correct: 'correct',
  completed_with_hint: 'correct, hint used',
  out_of_order: 'done out of order',
  missed: 'skipped',
};

// Rule-based fallback: always available, built only from the recorded round data.
function ruleBasedCoach(snap) {
  const actions = [];
  const finalSteps = snap.steps || [];
  const weakLabels = finalSteps.filter((s) => s.status !== 'correct').map((s) => s.label);
  const weakSkills = snap.weakSkills || [];
  if (snap.critical) {
    const cs = snap.criticalStep ? (STEP_MAP[snap.criticalStep] ? STEP_MAP[snap.criticalStep].short : snap.criticalStep) : 'a moving part';
    actions.push(`Critical safety error: ${cs} was tested before isolation. Next shift: supervised repeat, isolate first, then every check in order.`);
  }
  if (weakLabels.length > 0) {
    actions.push(`Run the adapted drill on ${weakLabels.slice(0, 3).join(', ')} with hints on before the worker starts the ${snap.machineName || 'machine'}.`);
  } else if (snap.adaptationLog && snap.adaptationLog.length > 1 && snap.adaptationLog[0].weakSteps && snap.adaptationLog[0].weakSteps.length) {
    const earlier = snap.adaptationLog[0].weakSteps.map((w) => (STEP_MAP[w] ? STEP_MAP[w].label : w));
    actions.push(`Watch the worker do ${earlier.slice(0, 2).join(' and ')} once at the start of the shift and sign it off.`);
  }
  if (weakSkills.length > 0) {
    actions.push(`Coach ${weakSkills.slice(0, 2).join(' and ')} at the ${snap.machineName || 'machine'} today: check the step, then record one clean supervised run.`);
  }
  const fillers = [
    'Before each shift, watch one full pre-start check and tick all eight steps on the paper checklist.',
    'After one week, repeat this drill and compare the score and errors with this report.',
    'Ask the worker to say the five steps aloud before touching the isolator on the next shift.',
  ];
  for (const f of fillers) {
    if (actions.length >= 3) break;
    actions.push(f);
  }
  return { source: 'rule-based', model: null, actions: actions.slice(0, 3) };
}

function coachPrompt(snap) {
  const data = {
    task: snap.task && snap.task.title,
    worker: 'new operator',
    readiness: snap.readiness,
    score: snap.score,
    roundsCompleted: snap.rounds,
    finalRound: {
      durationSeconds: Math.round((snap.durationMs || 0) / 100) / 10,
      criticalSafetyError: !!snap.critical,
      steps: ((snap.finalRound && snap.finalRound.stepResults) || []).map((s) => ({
        step: s.label, skill: s.skill, result: RESULT_WORD[s.status] || s.status, hintUsed: !!s.hintUsed,
      })),
      errors: ((snap.finalRound && snap.finalRound.errors) || []).map((e) => e.text),
    },
    earlierRounds: (snap.adaptationLog || []).map((a) => ({ round: a.roundNo, mode: a.mode, score: a.score, errors: a.errors })),
    weakSteps: (snap.steps || []).filter((s) => s.status !== 'correct').map((s) => s.label),
    weakSkills: snap.weakSkills || [],
    ruleBasedNextDrill: snap.nextDrill,
  };
  return JSON.stringify(data, null, 1);
}

function parseCoachActions(text) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    let line = raw.trim();
    if (!line) continue;
    line = line.replace(/^[-*\u2022]\s+/, '').replace(/^\d+[.)]\s+/, '').replace(/^["\u201c]|["\u201d]$/g, '').trim();
    if (line.length < 12) continue;
    if (/^(here (are|is)|sure|certainly)/i.test(line)) continue;
    out.push(line.slice(0, 240));
    if (out.length === 3) break;
  }
  return out;
}

async function geminiCoach(env, snap) {
  if (!env.GEMINI_API_KEY) return null;
  const base = String(env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '');
  const model = String(env.GEMINI_MODEL || 'gemini-2.5-flash');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: AI_SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: 'Training data for this worker:\n' + coachPrompt(snap) }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 400, candidateCount: 1 },
      }),
      signal: controller.signal,
    });
    if (!res.ok) return { error: 'http_' + res.status };
    const data = await res.json();
    const parts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = parts.map((p) => (p && typeof p.text === 'string' ? p.text : '')).join('\n');
    const actions = parseCoachActions(text);
    if (actions.length < 3) return { error: 'unusable_reply' };
    return { source: 'gemini', model, actions, generatedAt: nowIso() };
  } catch {
    return { error: 'request_failed' };
  } finally {
    clearTimeout(timer);
  }
}

async function buildAiNote(env, snap) {
  const ai = await geminiCoach(env, snap);
  if (ai && ai.source === 'gemini') return { ...ai, status: 'ok' };
  const reason = env.GEMINI_API_KEY ? 'gemini-error' : 'no-key';
  return { ...ruleBasedCoach(snap), status: 'fallback', reason };
}

// ---------- API ----------
async function createSession(env, body) {
  const name = clean(body.name, 60);
  const employeeId = clean(body.employeeId, 30) || 'NA';
  const plant = clean(body.plant, 60) || 'Press Shop 2 · Indore';
  const machineId = clean(body.machine, 30) || 'press';
  const task = getTask(machineId);
  if (name.length < 2) return json({ error: 'Name is required (2 characters or more).' }, 400);
  const tId = crypto.randomUUID();
  const sId = crypto.randomUUID();
  const ts = nowIso();
  const plan = planForNextRound(task, 0, null);
  await env.DB.prepare('INSERT INTO trainees (id,name,employee_id,plant,is_sample,created_at) VALUES (?,?,?,?,0,?)')
    .bind(tId, name, employeeId, plant, ts).run();
  await env.DB.prepare('INSERT INTO sessions (id,trainee_id,task_id,round,plan_json,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)')
    .bind(sId, tId, task.id, 0, JSON.stringify(plan), 'active', ts, ts).run();
  return json({
    sessionId: sId,
    trainee: { id: tId, name, employeeId, plant },
    task: task,
    machine: machineId,
    round: 1,
    plan,
  }, 201);
}

async function getSession(env, sessionId) {
  const session = await env.DB.prepare('SELECT * FROM sessions WHERE id = ?').bind(sessionId).first();
  if (!session) return json({ error: 'Session not found.' }, 404);
  const trainee = await env.DB.prepare('SELECT id,name,employee_id AS employeeId,plant FROM trainees WHERE id = ?').bind(session.trainee_id).first();
  const rounds = (await env.DB.prepare('SELECT round_no AS roundNo, mode, result_json, duration_ms AS durationMs, created_at AS createdAt FROM rounds WHERE session_id = ? ORDER BY round_no').bind(sessionId).all()).results
    .map((r) => ({ roundNo: r.roundNo, mode: r.mode, result: JSON.parse(r.result_json), durationMs: r.durationMs, createdAt: r.createdAt }));
  const report = await env.DB.prepare('SELECT id FROM reports WHERE session_id = ? ORDER BY created_at DESC LIMIT 1').bind(sessionId).first();
  const task = getTask(session.task_id);
  return json({
    sessionId,
    status: session.status,
    trainee: { id: trainee.id, name: trainee.name, employeeId: trainee.employeeId, plant: trainee.plant },
    task: task,
    machine: session.task_id,
    rounds,
    round: rounds.length,
    plan: JSON.parse(session.plan_json || '{}'),
    reportId: report ? report.id : null,
  });
}

async function submitRound(env, sessionId, body) {
  const session = await env.DB.prepare('SELECT * FROM sessions WHERE id = ?').bind(sessionId).first();
  if (!session) return json({ error: 'Session not found.' }, 404);
  if (session.status === 'completed') return json({ error: 'Session is already completed.' }, 409);
  const lastRow = await env.DB.prepare('SELECT COALESCE(MAX(round_no),0) AS n FROM rounds WHERE session_id = ?').bind(sessionId).first();
  const roundNo = (lastRow?.n || 0) + 1;
  if (roundNo > 4) return json({ error: 'Maximum rounds reached.' }, 409);
  const currentPlan = JSON.parse(session.plan_json || '{}');
  const task = getTask(session.task_id);
  const result = gradeRound(body.actions, body.durationMs, task);

  // Mastery check: over the time limit counts as not ready for a clean pass
  if (currentPlan.mode === 'challenge' && currentPlan.timeLimitSec && result.durationMs > currentPlan.timeLimitSec * 1000 && result.readiness === 'READY') {
    result.readiness = 'SUPERVISED';
    result.overTime = true;
    result.errors.push({ type: 'time', step: null, text: `Mastery check took longer than ${currentPlan.timeLimitSec}s.` });
  }

  const roundId = crypto.randomUUID();
  const ts = nowIso();
  await env.DB.prepare('INSERT INTO rounds (id,session_id,trainee_id,round_no,mode,actions_json,result_json,duration_ms,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(roundId, sessionId, session.trainee_id, roundNo, currentPlan.mode || 'guided', JSON.stringify(body.actions || []), JSON.stringify(result), result.durationMs, ts).run();

  const priorRounds = (await env.DB.prepare('SELECT round_no AS roundNo, mode, result_json FROM rounds WHERE session_id = ? ORDER BY round_no').bind(sessionId).all()).results
    .map((r) => ({ roundNo: r.roundNo, mode: r.mode, result: JSON.parse(r.result_json) }))
    .filter((r) => r.roundNo < roundNo);
  const nextPlan = planForNextRound(task, roundNo, result, priorRounds);
  await env.DB.prepare('UPDATE sessions SET round = ?, plan_json = ?, updated_at = ? WHERE id = ?')
    .bind(roundNo, JSON.stringify(nextPlan), ts, sessionId).run();

  return json({
    roundNo,
    mode: currentPlan.mode || 'guided',
    result,
    nextPlan,
    canFinish: roundNo >= 2,
    reportId: null,
  }, 201);
}

async function finishSession(env, sessionId) {
  const session = await env.DB.prepare('SELECT * FROM sessions WHERE id = ?').bind(sessionId).first();
  if (!session) return json({ error: 'Session not found.' }, 404);
  const existing = await env.DB.prepare('SELECT id FROM reports WHERE session_id = ? ORDER BY created_at DESC LIMIT 1').bind(sessionId).first();
  if (existing) return json({ reportId: existing.id, createdAt: session.updated_at });
  const trainee = await env.DB.prepare('SELECT name,employee_id AS employeeId,plant FROM trainees WHERE id = ?').bind(session.trainee_id).first();
  const rows = (await env.DB.prepare('SELECT round_no AS roundNo, mode, result_json, duration_ms AS durationMs FROM rounds WHERE session_id = ? ORDER BY round_no').bind(sessionId).all()).results;
  if (rows.length === 0) return json({ error: 'Complete at least one round before finishing.' }, 400);
  const history = rows.map((r) => ({ roundNo: r.roundNo, mode: r.mode, result: JSON.parse(r.result_json), durationMs: r.durationMs }));
  const task = getTask(session.task_id);
  const snapshot = buildReportSnapshot({
    trainee,
    task: task,
    machine: String(session.task_id || '').replace(/-precheck$/, ''),
    history,
    plan: JSON.parse(session.plan_json || '{}'),
  });
  const reportId = 'S' + shortId().toUpperCase();
  snapshot.reportId = reportId;
  // Optional AI coaching note. Falls back to rule-based guidance when no key is set or Gemini fails.
  snapshot.aiNote = await buildAiNote(env, snapshot);
  const ts = nowIso();
  await env.DB.prepare('INSERT INTO reports (id,session_id,trainee_id,trainee_name,employee_id,plant,readiness,score,critical,rounds,snapshot_json,is_sample,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,0,?)')
    .bind(reportId, sessionId, session.trainee_id, trainee.name, trainee.employeeId, trainee.plant, snapshot.readiness, snapshot.score, snapshot.critical ? 1 : 0, history.length, JSON.stringify(snapshot), ts).run();
  await env.DB.prepare("UPDATE sessions SET status = 'completed', updated_at = ? WHERE id = ?").bind(ts, sessionId).run();
  return json({ reportId, createdAt: ts }, 201);
}

async function getReport(env, id) {
  const row = await env.DB.prepare('SELECT snapshot_json, is_sample, created_at FROM reports WHERE id = ?').bind(id).first();
  if (!row) return json({ error: 'Report not found.' }, 404);
  const snap = JSON.parse(row.snapshot_json);
  snap.reportId = id;
  snap.createdAt = row.created_at;
  snap.isSample = !!row.is_sample;
  if (!snap.aiNote) {
    // reports created before the AI step existed (and seeded sample reports)
    snap.aiNote = { ...ruleBasedCoach(snap), status: 'fallback', reason: 'not-generated' };
  }
  return json(snap);
}

async function instructorOverview(env) {
  const rows = (await env.DB.prepare('SELECT id, trainee_name, employee_id, plant, readiness, score, critical, rounds, is_sample, created_at, snapshot_json FROM reports ORDER BY created_at DESC LIMIT 60').all()).results;
  const reports = rows.map((r) => {
    const snap = JSON.parse(r.snapshot_json);
    return {
      reportId: r.id, traineeName: r.trainee_name, employeeId: r.employee_id, plant: r.plant,
      readiness: r.readiness, score: r.score, critical: !!r.critical, rounds: r.rounds,
      isSample: !!r.is_sample, createdAt: r.created_at,
      weakSkills: snap.weakSkills || [], totalDurationMs: snap.totalDurationMs || 0,
      criticalEver: (snap.adaptationLog || []).some((a) => a.critical),
      criticalRepeated: !!snap.repeatedCritical,
      adaptedReason: snap.adaptedReason || null,
      aiSource: (snap.aiNote && snap.aiNote.source) || 'rule-based',
      machine: r.snapshot_json ? (JSON.parse(r.snapshot_json).machine || 'press') : 'press',
    };
  });
  const n = reports.length;
  const avg = n ? Math.round(reports.reduce((a, r) => a + r.score, 0) / n) : 0;
  const stats = {
    total: n,
    ready: reports.filter((r) => r.readiness === 'READY').length,
    supervised: reports.filter((r) => r.readiness === 'SUPERVISED').length,
    notReady: reports.filter((r) => r.readiness === 'NOT_READY').length,
    avgScore: avg,
    criticalRate: n ? Math.round((reports.filter((r) => r.criticalEver).length / n) * 100) : 0,
    sampleCount: reports.filter((r) => r.isSample).length,
  };
  const skillCount = {};
  for (const r of reports) for (const s of r.weakSkills) skillCount[s] = (skillCount[s] || 0) + 1;
  const weakSkills = Object.entries(skillCount).sort((a, b) => b[1] - a[1]).map(([skill, count]) => ({ skill, count }));
  return json({ task: { id: TASK.id, title: TASK.title }, stats, reports, weakSkills });
}

async function handleApi(request, env, url) {
  const path = url.pathname.replace(/\/+$/, '');
  const method = request.method;
  if (method === 'GET' && path === '/api/health') return json({ ok: true, task: TASK.id, time: nowIso() });
  if (method === 'GET' && path === '/api/ai-status') {
    const enabled = !!env.GEMINI_API_KEY;
    return json({ provider: 'gemini', enabled, model: enabled ? String(env.GEMINI_MODEL || 'gemini-2.5-flash') : null });
  }
  if (method === 'GET' && path === '/api/task') return json({ task: TASK });
  if (method === 'POST' && path === '/api/session') return createSession(env, await safeBody(request));
  let m = path.match(/^\/api\/session\/([^/]+)\/round$/);
  if (method === 'POST' && m) return submitRound(env, m[1], await safeBody(request));
  m = path.match(/^\/api\/session\/([^/]+)\/finish$/);
  if (method === 'POST' && m) return finishSession(env, m[1]);
  m = path.match(/^\/api\/session\/([^/]+)$/);
  if (method === 'GET' && m) return getSession(env, m[1]);
  m = path.match(/^\/api\/report\/([^/]+)$/);
  if (method === 'GET' && m) return getReport(env, m[1]);
  if (method === 'GET' && path === '/api/instructor/overview') return instructorOverview(env);
  return json({ error: 'Not found.' }, 404);
}

async function safeBody(request) {
  try {
    const b = await request.json();
    return b && typeof b === 'object' ? b : {};
  } catch {
    return {};
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        await ensureSchema(env);
        return await handleApi(request, env, url);
      } catch (err) {
        return json({ error: 'Server error.', detail: String(err && err.message ? err.message : err) }, 500);
      }
    }
    // static assets
    const res = await env.ASSETS.fetch(request);
    if (res.status === 404 && request.method === 'GET' && !/\.[a-z0-9]+$/i.test(url.pathname)) {
      const indexUrl = new URL('/', url.origin);
      const indexRes = await env.ASSETS.fetch(new Request(indexUrl.toString(), request));
      if (indexRes.status === 200) {
        return new Response(indexRes.body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
      }
    }
    return res;
  },
};
