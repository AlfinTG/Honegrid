// End-to-end API test against a running local worker (wrangler dev on :8787)
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const j = async (path, opts) => {
  const r = await fetch(BASE + path, { headers: { 'content-type': 'application/json' }, ...opts });
  const d = await r.json();
  return { status: r.status, d };
};
const post = (p, body) => j(p, { method: 'POST', body: JSON.stringify(body || {}) });
let fails = 0;
const check = (name, cond, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`);
  if (!cond) fails++;
};

const ov0 = await j('/api/instructor/overview');
check('overview returns sample cohort', ov0.status === 200 && ov0.d.status === undefined && ov0.d.stats.total >= 3, `total=${ov0.d.stats?.total} weak=${JSON.stringify(ov0.d.weakSkills)}`);

const s = await post('/api/session', { name: 'Test Worker', employeeId: 'T-1', plant: 'Test Line' });
check('create session', s.status === 201 && s.d.plan.mode === 'guided' && !!s.d.sessionId);
const sid = s.d.sessionId;

// round 1: out of order + hint + missed last step (stop at 4 steps: inspect before isolate)
let r1 = await post(`/api/session/${sid}/round`, {
  actions: [
    { step: 'inspect', at: 2000, hint: false },
    { step: 'isolate', at: 4000, hint: false },
    { step: 'guard', at: 6000, hint: false },
    { step: 'gloves', at: 8000, hint: true },
  ],
  durationMs: 9000,
});
// inspect out of order (-10), gloves hint (-5), power missed (-15) => 70
check('r1 graded', r1.status === 201 && r1.d.result.score === 100 - 10 - 5 - 15, `score=${r1.d.result.score} weak=${r1.d.result.weakSteps}`);
check('r1 weak steps = inspect,gloves,power', JSON.stringify(r1.d.result.weakSteps) === JSON.stringify(['inspect', 'gloves', 'power']));
check('r1 next plan targeted', r1.d.nextPlan.mode === 'targeted' && r1.d.nextPlan.hintSteps.includes('inspect') && !r1.d.nextPlan.hintSteps.includes('isolate'));
check('r1 cannot finish', r1.d.canFinish === false);

// round 2: critical (power before guard)
let r2 = await post(`/api/session/${sid}/round`, {
  actions: [
    { step: 'isolate', at: 1000 }, { step: 'inspect', at: 2000 }, { step: 'power', at: 3000 },
  ],
  durationMs: 4000,
});
check('r2 critical detected', r2.d.result.critical === true && r2.d.result.readiness === 'NOT_READY', `score=${r2.d.result.score}`);
check('r2 next plan targeted incl power', r2.d.nextPlan.mode === 'targeted' && r2.d.nextPlan.hintSteps.includes('power'));
check('r2 can finish', r2.d.canFinish === true);

// round 3: clean but with hint -> SUPERVISED
let r3 = await post(`/api/session/${sid}/round`, {
  actions: [
    { step: 'isolate', at: 900 }, { step: 'inspect', at: 1800, hint: true }, { step: 'guard', at: 2700 },
    { step: 'gloves', at: 3600 }, { step: 'power', at: 4500 },
  ],
  durationMs: 5000,
});
check('r3 supervised (hint)', r3.d.result.score === 95 && r3.d.result.readiness === 'SUPERVISED', `score=${r3.d.result.score} readiness=${r3.d.result.readiness}`);

// finish early -> report from round 3
const fin = await post(`/api/session/${sid}/finish`);
check('finish returns reportId', fin.status === 201 && /^S/.test(fin.d.reportId || ''), fin.d.reportId);
const rep = await j(`/api/report/${fin.d.reportId}`);
check('report snapshot', rep.status === 200 && rep.d.readiness === 'SUPERVISED' && rep.d.adaptationLog.length === 3 && rep.d.isSample === false);
check('report weak skills includes power', rep.d.weakSkills.includes('Safe start') && rep.d.weakSkills.includes('Pre-start inspection'), JSON.stringify(rep.d.weakSkills));
check('finish is idempotent', (await post(`/api/session/${sid}/finish`)).d.reportId === fin.d.reportId);
check('session marked completed', (await j(`/api/session/${sid}`)).d.status === 'completed');
check('cannot add round after finish', (await post(`/api/session/${sid}/round`, { actions: [], durationMs: 1 })).status === 409);

// AI coaching note: depends on how the local worker was started (AI_MODE=mock | nokey)
const MOCK = process.env.MOCK_GEMINI || 'http://127.0.0.1:8799';
const ai = rep.d.aiNote;
if (process.env.AI_MODE === 'mock') {
  check('AI note from Gemini (mock) with 3 actions', ai && ai.source === 'gemini' && ai.status === 'ok' && ai.actions.length === 3, `${ai && ai.source} model=${ai && ai.model}`);
  check('AI note model comes from env', ai && ai.model === 'gemini-mock');
  const lastReq = await (await fetch(MOCK + '/last')).json();
  check('Gemini request sends key only in header', lastReq.hasKeyHeader === true && !JSON.stringify(lastReq.body).includes('test-key-local') && lastReq.url.includes('gemini-mock:generateContent'));
  const sent = lastReq.body.contents[0].parts[0].text;
  check('Gemini prompt carries round log, steps and weak skills', sent.includes('earlierRounds') && sent.includes('finalRound') && sent.includes('weakSkills') && sent.includes('"step": "Release E-stop') && sent.includes('"hintUsed"'));
  check('scoring untouched by AI note', rep.d.score === 95 && rep.d.readiness === 'SUPERVISED');
  const st = await j('/api/ai-status');
  check('ai-status reports enabled with model', st.d.enabled === true && st.d.model === 'gemini-mock');
} else if (process.env.AI_MODE === 'nokey') {
  check('no key -> rule-based fallback note', ai && ai.source === 'rule-based' && ai.status === 'fallback' && ai.reason === 'no-key' && ai.actions.length === 3, `reason=${ai && ai.reason}`);
  check('no key -> rule-based actions name real steps from the report', ai.actions.some((a) => a.includes('Inspect pins and springs')) || ai.actions.some((a) => a.includes('Release E-stop')), ai.actions[0]);
  const st = await j('/api/ai-status');
  check('ai-status reports disabled, no model', st.d.enabled === false && st.d.model === null);
  const sampleId = ov0.d.reports && ov0.d.reports[0] && ov0.d.reports[0].reportId;
  const old = await j(`/api/report/${sampleId}`);
  check('seeded/older report gets fallback note', old.status === 200 && old.d.aiNote && old.d.aiNote.source === 'rule-based' && old.d.aiNote.reason === 'not-generated' && old.d.aiNote.actions.length === 3, `id=${sampleId}`);
}
if (process.env.AI_MODE === 'mock') {
  await fetch(MOCK + '/fail-on', { method: 'POST' });
}

// clean adaptive path: clean round 1 -> challenge; clean challenge within 90s -> READY
const s2 = await post('/api/session', { name: 'Clean Worker' });
const sid2 = s2.d.sessionId;
const order = ['isolate', 'inspect', 'guard', 'gloves', 'power'];
let c1 = await post(`/api/session/${sid2}/round`, { actions: order.map((step, i) => ({ step, at: 1000 + i * 1000 })), durationMs: 6000 });
check('clean r1 -> READY, next challenge', c1.d.result.readiness === 'READY' && c1.d.nextPlan.mode === 'challenge' && c1.d.nextPlan.showChecklist === false && c1.d.nextPlan.timeLimitSec === 90);
let c2 = await post(`/api/session/${sid2}/round`, { actions: order.map((step, i) => ({ step, at: 1000 + i * 1000 })), durationMs: 95000 });
check('overtime mastery check -> SUPERVISED', c2.d.result.overTime === true && c2.d.result.readiness === 'SUPERVISED', `score=${c2.d.result.score}`);
const fin2 = await post(`/api/session/${sid2}/finish`);
const rep2 = await j(`/api/report/${fin2.d.reportId}`);
check('clean report READY? (final was overtime SUPERVISED)', rep2.d.readiness === 'SUPERVISED');
if (process.env.AI_MODE === 'mock') {
  const a2 = rep2.d.aiNote;
  check('Gemini failure -> rule-based fallback, reason gemini-error', a2 && a2.source === 'rule-based' && a2.status === 'fallback' && a2.reason === 'gemini-error' && a2.actions.length === 3, `reason=${a2 && a2.reason}`);
  await fetch(MOCK + '/fail-off', { method: 'POST' });
}

// validation
check('missing name -> 400', (await post('/api/session', { name: '' })).status === 400);
check('bad session -> 404', (await j('/api/session/nope')).status === 404);
check('bad report -> 404', (await j('/api/report/nope')).status === 404);

const ov = await j('/api/instructor/overview');
check('overview grows', ov.d.stats.total === ov0.d.stats.total + 2, `total=${ov.d.stats.total} avg=${ov.d.stats.avgScore}`);

console.log(fails === 0 ? '\nALL API CHECKS PASSED' : `\n${fails} CHECK(S) FAILED`);
process.exit(fails === 0 ? 0 : 1);
