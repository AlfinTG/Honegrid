import React, { useEffect, useRef, useState } from 'react';
import { createPressScene } from './scene.js';
import { api } from './api.js';
import { TASK, STEP_IDS, STEP_MAP } from './task.js';
import { MODE, READINESS, STATUS, fmtMs } from './format.js';
import { Logo, ScoreRing, StatusChip, ReadinessChip } from './Bits.jsx';

const STORAGE_KEY = 'xwt-session-v1';

export default function Training({ navigate }) {
  const [phase, setPhase] = useState('loading'); // loading | form | run | result
  const [drillMode, setDrillMode] = useState('ar'); // ar | firstperson
  const [arMode, setArMode] = useState(false);
  const [arFallbackNote, setArFallbackNote] = useState('');
  const [arPlaced, setArPlaced] = useState(false);
  const [handStatus, setHandStatus] = useState('');
  const [arExpanded, setArExpanded] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', employeeId: '', plant: 'Press Shop 2 · Indore' });
  const [formBusy, setFormBusy] = useState(false);

  const [trainee, setTrainee] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [roundNo, setRoundNo] = useState(1);
  const [plan, setPlan] = useState(null);
  const [done, setDone] = useState([]);
  const [elapsed, setElapsed] = useState(0);
  const [hintStep, setHintStep] = useState(null);
  const [hintArmed, setHintArmed] = useState(false);
  const [toast, setToast] = useState(null);
  const [criticalAlert, setCriticalAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [nextPlan, setNextPlan] = useState(null);
  const [canFinish, setCanFinish] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const canvasRef = useRef(null);
  const vrRef = useRef(null);
  const sceneRef = useRef(null);
  const actionsRef = useRef([]);
  const planRef = useRef(null);
  const startedRef = useRef(0);
  const hintArmedRef = useRef(false);
  const hintStepRef = useRef(null);
  const submittingRef = useRef(false);
  const submitRef = useRef(null);
  const actionRef = useRef(null);
  const traineeRef = useRef(null);
  const sessionRef = useRef(null);
  const toastTimer = useRef(null);

  function clearRoundState(newPlan) {
    actionsRef.current = [];
    planRef.current = newPlan;
    hintArmedRef.current = false;
    hintStepRef.current = null;
    setPlan(newPlan);
    setDone([]);
    setElapsed(0);
    setHintStep(null);
    setHintArmed(false);
    setToast(null);
    setCriticalAlert(null);
    startedRef.current = performance.now();
  }

  function beginRun(sid, tr, newPlan, round, fresh) {
    sessionRef.current = sid;
    traineeRef.current = tr;
    setSessionId(sid);
    setTrainee(tr);
    setRoundNo(round);
    setResult(null);
    setNextPlan(null);
    clearRoundState(newPlan);
    // round is started inside clearRoundState; keep roundNo consistent
    setPhase('run');
  }

  // resume an unfinished session
  useEffect(() => {
    let alive = true;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      setPhase('form');
      return undefined;
    }
    api
      .getSession(saved)
      .then((d) => {
        if (!alive) return;
        if (d.status === 'completed' && d.reportId) {
          localStorage.removeItem(STORAGE_KEY);
          navigate(`/r/${d.reportId}`);
          return;
        }
        beginRun(d.sessionId, d.trainee, d.plan, d.round + 1, false);
      })
      .catch(() => {
        if (!alive) return;
        localStorage.removeItem(STORAGE_KEY);
        setPhase('form');
      });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 3D scene lives while a round is running
  useEffect(() => {
    if (phase !== 'run' || !canvasRef.current) return undefined;
    let ctrl = null;
    try {
      const isAr = drillMode === 'ar';
      setArMode(isAr);
      ctrl = createPressScene(canvasRef.current, {
        mode: 'train',
        ar: isAr,
        onAction: (id) => actionRef.current && actionRef.current(id),
        vrContainer: vrRef.current,
        onArFallback: (note) => { setArFallbackNote(note); setDrillMode('firstperson'); setArMode(false); },
        onHandStatus: (s) => { setHandStatus(s === 'slow' ? 'Hand tracking was slow, switched to tap.' : s === 'unavailable' ? 'Hand tracking unavailable on this device.' : ''); },
        onPlaced: () => setArPlaced(true),
      });
      sceneRef.current = ctrl;
      window.__xwtScene = ctrl;
      ctrl.resetRound(planRef.current);
    } catch (e) {
      setError('3D view could not start on this device. Use a browser with WebGL enabled.');
      sceneRef.current = null;
    }
    return () => {
      sceneRef.current = null;
      if (window.__xwtScene === ctrl) window.__xwtScene = null;
      if (ctrl) ctrl.dispose();
      if (vrRef.current) vrRef.current.innerHTML = '';
    };
  }, [phase]);

  // round timer
  useEffect(() => {
    if (phase !== 'run') return undefined;
    const t = setInterval(() => setElapsed(Math.round(performance.now() - startedRef.current)), 100);
    return () => clearInterval(t);
  }, [phase]);

  function showToast(next) {
    setToast(next);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }

  function playClick() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square'; o.frequency.value = 660;
      g.gain.value = 0.05;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.06);
      setTimeout(() => ctx.close(), 120);
    } catch (e) {}
  }

  function handleAction(id) {
    if (submittingRef.current || criticalAlert) return;
    playClick();
    const current = planRef.current;
    if (!current) return;
    const prev = actionsRef.current;
    if (prev.some((a) => a.step === id)) return;

    const at = Math.round(performance.now() - startedRef.current);
    const usedHint = hintArmedRef.current && hintStepRef.current === id;
    const action = { step: id, at, hint: usedHint };
    const expected = STEP_IDS.find((s) => !prev.some((a) => a.step === s));

    // critical: power on before the four pre-start steps are done
    if (id === 'power') {
      const missing = ['isolate', 'inspect', 'guard', 'gloves'].filter((s) => !prev.some((a) => a.step === s));
      if (missing.length > 0) {
        actionsRef.current = [...prev, action];
        if (sceneRef.current) {
          sceneRef.current.markDone('power');
          sceneRef.current.lock();
        }
        hintArmedRef.current = false;
        hintStepRef.current = null;
        setHintArmed(false);
        setToast(null);
        setCriticalAlert({ missing: missing.map((s) => STEP_MAP[s].short) });
        return;
      }
    }

    actionsRef.current = [...prev, action];
    if (sceneRef.current) sceneRef.current.markDone(id);
    hintArmedRef.current = false;
    hintStepRef.current = null;
    setHintArmed(false);
    setHintStep(null);
    setDone((d) => [...d, id]);

    if (id === expected) showToast({ kind: 'good', text: `${STEP_MAP[id].short} — recorded in order` });
    else showToast({ kind: 'bad', text: `Out of order — ${STEP_MAP[id].short} was done before ${STEP_MAP[expected].short}` });

    if (actionsRef.current.length === TASK.steps.length) {
      setTimeout(() => submitRef.current && submitRef.current(), 650);
    }
  }
  actionRef.current = handleAction;

  async function submitRound() {
    if (submittingRef.current || !sessionRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    if (sceneRef.current) sceneRef.current.lock();
    const durationMs = Math.round(performance.now() - startedRef.current);
    try {
      const res = await api.submitRound(sessionRef.current, { actions: actionsRef.current, durationMs });
      setResult(res);
      setNextPlan(res.nextPlan);
      setCanFinish(res.canFinish);
      setRoundNo(res.roundNo);
      setCriticalAlert(null);
      setPhase('result');
      window.scrollTo(0, 0);
    } catch (e) {
      showToast({ kind: 'bad', text: e.message || 'Could not grade this round.' });
      if (sceneRef.current) sceneRef.current.unlock();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }
  submitRef.current = submitRound;

  function startNextRound() {
    if (!nextPlan) return;
    setResult(null);
    clearRoundState(nextPlan);
    setRoundNo(nextPlan.round);
    setPhase('run');
  }

  async function finishAndOpenReport() {
    if (finishing || !sessionRef.current) return;
    setFinishing(true);
    try {
      const res = await api.finishSession(sessionRef.current);
      localStorage.removeItem(STORAGE_KEY);
      navigate(`/r/${res.reportId}`);
    } catch (e) {
      showToast({ kind: 'bad', text: e.message || 'Could not finish the session.' });
    } finally {
      setFinishing(false);
    }
  }

  async function onFormSubmit(e) {
    e.preventDefault();
    if (formBusy) return;
    if (form.name.trim().length < 2) {
      setError('Enter the trainee name (2 characters or more).');
      return;
    }
    setError('');
    setFormBusy(true);
    try {
      const d = await api.createSession({
        name: form.name.trim(),
        employeeId: form.employeeId.trim(),
        plant: form.plant.trim(),
      });
      localStorage.setItem(STORAGE_KEY, d.sessionId);
      beginRun(d.sessionId, d.trainee, d.plan, 1, true);
    } catch (e2) {
      setError(e2.message || 'Could not start the session.');
    } finally {
      setFormBusy(false);
    }
  }

  function exit() {
    if (phase === 'run' && actionsRef.current.length > 0) {
      const ok = window.confirm('Exit the drill? Your progress in this round is not saved until the round is graded.');
      if (!ok) return;
    }
    navigate('/');
  }

  const expected = STEP_IDS.find((s) => !done.includes(s));
  const allowHints = plan && plan.showChecklist !== false;
  const autoHint = plan && plan.hintSteps && expected && plan.hintSteps.includes(expected);
  const hintText = expected && (autoHint || hintArmed) ? STEP_MAP[expected].hint : null;

  function revealHint() {
    if (!expected || !allowHints) return;
    hintArmedRef.current = true;
    hintStepRef.current = expected;
    setHintArmed(true);
    setHintStep(expected);
    if (sceneRef.current && plan) {
      sceneRef.current.setPlan({ ...plan, hintSteps: Array.from(new Set([...(plan.hintSteps || []), expected])) });
    }
  }

  // ---------- render ----------
  if (phase === 'loading') {
    return (
      <div className="app-page center-page">
        <Logo onClick={navigate} />
        <p className="muted">Loading session…</p>
      </div>
    );
  }

  if (phase === 'form') {
    return (
      <div className="app-page">
        <header className="app-top">
          <Logo onClick={navigate} />
          <button className="btn line small" onClick={exit}>Back</button>
        </header>
        <main className="form-wrap">
          <div className="form-card">
            <h1 className="display form-title">New trainee.</h1>
            <p className="lead">
              {TASK.title}. The worker performs 5 steps in 3D. The system grades the run, adapts the next round and
              produces the competency report.
            </p>
            <div className="field">
              <label>Drill mode</label>
              <div className="mode-picker">
                <button type="button" className={`mode-opt ${drillMode === 'ar' ? 'is-active' : ''}`} onClick={() => setDrillMode('ar')}>
                  <strong>AR: machine in your room</strong>
                  <span>Phone rear camera, place the press on your floor with one tap.</span>
                </button>
                <button type="button" className={`mode-opt ${drillMode === 'firstperson' ? 'is-active' : ''}`} onClick={() => setDrillMode('firstperson')}>
                  <strong>Headset / laptop: first person</strong>
                  <span>3D scene in the browser, mouse, touch or Quest controller.</span>
                </button>
              </div>
              <p className="form-note">Phone camera AR uses your real room. Meta Ray-Ban glasses cannot show this yet; Quest 3 passthrough is the headset path.</p>
            </div>
            <form onSubmit={onFormSubmit} className="form">
              <div className="field">
                <label htmlFor="name">Trainee name</label>
                <input
                  id="name" name="name" autoComplete="off" maxLength={60} placeholder="e.g. Ravi Patel"
                  value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="emp">Employee ID (optional)</label>
                  <input
                    id="emp" name="emp" autoComplete="off" maxLength={30} placeholder="e.g. PP-1042"
                    value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="plant">Plant / line</label>
                  <input
                    id="plant" name="plant" autoComplete="off" maxLength={60}
                    value={form.plant} onChange={(e) => setForm({ ...form, plant: e.target.value })}
                  />
                </div>
              </div>
              {error && <p className="form-error">{error}</p>}
              <div className="form-actions">
                <button className="btn primary" type="submit" disabled={formBusy}>{formBusy ? 'Starting…' : 'Start round 1'}</button>
                <span className="form-note">Mouse, trackpad or touch. On a headset browser, use the VR button in the drill.</span>
              </div>
            </form>
            <div className="privacy-note">
              <strong>What is stored:</strong> name, employee ID, plant, and the actions of each round. No camera, no
              biometrics. Written consent should be taken from workers in a real deployment (DPDP Act, 2023).
            </div>
          </div>
        </main>
      </div>
    );
  }

  // run + result share the stage
  const modeInfo = plan ? MODE[plan.mode] || MODE.guided : MODE.guided;
  const timeLimit = plan && plan.timeLimitSec;
  const overTime = timeLimit && elapsed > timeLimit * 1000;

  return (
    <div className="train-root">
      {!arMode && (
      <header className="train-top">
        <Logo onClick={exit} />
        <div className="train-meta">
          <span className="mono">{trainee ? trainee.name : ''}</span>
          <span className="train-chip">Round {roundNo}</span>
          <span className="train-chip amber">{modeInfo.label}</span>
        </div>
        <button className="btn line small" onClick={exit}>Exit</button>
      </header>
      )}
      {arMode && (
        <button className="btn line small" onClick={exit} style={{ position: 'absolute', top: 12, right: 12, zIndex: 7 }}>Exit</button>
      )}

      <div className={`train-stage ${arMode ? 'ar-stage' : ''}`}>
        <canvas ref={canvasRef} className="scene-canvas" aria-label="Interactive 3D power press" />
        {arMode && !arPlaced && (
          <div className="ar-place-hint">Point the phone at the floor, then tap once to place the machine.</div>
        )}
        {arFallbackNote && <div className="ar-fallback-note">{arFallbackNote}</div>}
        {handStatus && <div className="ar-fallback-note">{handStatus}</div>}

        {phase === 'run' && (
          <>
            {arMode ? (
              <aside className="ar-strip" onClick={() => setArExpanded((v) => !v)}>
                <span className="ar-strip-current">{expected ? STEP_MAP[expected].short : 'Done'}{hintText ? ` — ${hintText}` : ''}</span>
                <span className="ar-strip-steps">
                  {TASK.steps.map((s, i) => (
                    <span key={s.id} className={`ar-strip-step ${done.includes(s.id) ? 'is-done' : s.id === expected ? 'is-next' : ''}`}>{done.includes(s.id) ? '✓' : i + 1}</span>
                  ))}
                </span>
                <span className="mono" style={{ fontSize: 11, color: 'var(--mute)' }}>tap to expand</span>
              </aside>
            ) : (
            <aside className="hud-panel">
              <div className="hud-mode mono">Round {roundNo} · {modeInfo.label}</div>
              <h2 className="hud-title">{TASK.title}</h2>
              <p className="hud-msg">{plan ? plan.message : ''}</p>
              {plan && plan.showChecklist !== false ? (
                <ol className="checklist">
                  {TASK.steps.map((s, i) => {
                    const isDone = done.includes(s.id);
                    const isNext = s.id === expected;
                    const isFocus = plan.hintSteps && plan.hintSteps.includes(s.id);
                    return (
                      <li key={s.id} className={`check ${isDone ? 'is-done' : ''} ${isNext ? 'is-next' : ''} ${isFocus && !isDone ? 'is-focus' : ''}`}>
                        <span className="check-dot">{isDone ? '✓' : i + 1}</span>
                        <span className="check-name">{s.short}</span>
                        {isFocus && !isDone && <span className="check-focus">focus</span>}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="challenge-box">
                  <span className="challenge-count mono">{done.length} / {TASK.steps.length} steps</span>
                  <p>Labels are hidden. Click the right parts in the right order from memory.</p>
                </div>
              )}
            </aside>
            )}

            {toast && <div className={`toast toast-${toast.kind}`} role="status">{toast.text}</div>}

            {criticalAlert && (
              <div className="critical" role="alertdialog" aria-label="Safety violation">
                <div className="critical-in">
                  <div className="critical-kicker mono">Critical safety error</div>
                  <h2 className="display critical-title">Power on<br />too early.</h2>
                  <p>
                    The trainee switched power ON before: <strong>{criticalAlert.missing.join(', ')}</strong>. On a real
                    press this is how hands get crushed. The round stops here and the report records a critical
                    violation (−25 points, not ready).
                  </p>
                  <button className="btn primary big" onClick={() => submitRef.current()} disabled={submitting}>
                    {submitting ? 'Grading…' : 'Grade this round'}
                  </button>
                </div>
              </div>
            )}

            {!criticalAlert && !arMode && (
              <div className="dock train-dock">
                {allowHints && expected && (
                  <button className="dock-btn primary" onClick={revealHint} disabled={hintArmed}>
                    {hintArmed || autoHint ? 'Hint shown' : 'Show hint'}
                  </button>
                )}
                <div className={`dock-timer mono ${overTime ? 'over' : ''}`}>
                  {fmtMs(elapsed)}{timeLimit ? ` / ${timeLimit}s` : ''}
                </div>
                <div className="vr-slot" ref={vrRef} />
              </div>
            )}

            {hintText && !criticalAlert && !arMode && (
              <div className="hint-bubble" role="note">
                <span className="mono">{autoHint ? 'Adapted hint' : 'Hint'}</span>
                <p>{hintText}</p>
              </div>
            )}

            {error && <div className="stage-error">{error}</div>}
          </>
        )}

        {phase === 'result' && result && (
          <div className="sheet-backdrop">
            <div className="sheet" role="dialog" aria-label="Round result">
              <div className="sheet-top">
                <span className="mono muted">Round {result.roundNo} graded · {MODE[result.mode]?.label || result.mode}</span>
                <span className="mono muted">{trainee ? `${trainee.name} · ${trainee.employeeId}` : ''}</span>
              </div>

              <div className="sheet-hero">
                <ScoreRing
                  value={result.result.score}
                  color={result.result.readiness === 'READY' ? 'var(--ready)' : result.result.readiness === 'SUPERVISED' ? 'var(--supervised)' : 'var(--danger)'}
                />
                <div className="sheet-hero-copy">
                  <ReadinessChip readiness={result.result.readiness} big />
                  <p>{READINESS[result.result.readiness].line}</p>
                  <p className="mono sheet-facts">
                    Accuracy {result.result.accuracy}% · {fmtMs(result.result.durationMs)} · errors {result.result.errors.length}
                    {result.result.overTime ? ' · over time limit' : ''}
                  </p>
                </div>
              </div>

              <div className="sheet-steps">
                {result.result.stepResults.map((s, i) => (
                  <div className="sstep" key={s.id}>
                    <span className="mono sstep-idx">{String(i + 1).padStart(2, '0')}</span>
                    <span className="sstep-name">{s.label}</span>
                    <StatusChip status={s.status} />
                  </div>
                ))}
              </div>

              {result.result.errors.length > 0 && (
                <ul className="err-list">
                  {result.result.errors.map((er, i) => (
                    <li key={i}>
                      <span className={`err-tag err-${er.type}`}>{er.type}</span>
                      <span>{er.text}</span>
                    </li>
                  ))}
                </ul>
              )}

              {nextPlan && (
                <div className="adapt-block">
                  <div className="mono adapt-kicker">Next round {nextPlan.round} · {MODE[nextPlan.mode]?.label}</div>
                  <p>{nextPlan.message}</p>
                </div>
              )}

              <div className="sheet-actions">
                {result.roundNo < 4 && nextPlan && (
                  <button
                    className={`btn ${result.result.readiness === 'READY' && canFinish ? 'line' : 'primary'}`}
                    onClick={startNextRound}
                  >
                    Start round {nextPlan.round}: {MODE[nextPlan.mode]?.label}
                  </button>
                )}
                {canFinish && (
                  <button
                    className={`btn ${result.result.readiness === 'READY' || result.roundNo >= 4 ? 'primary' : 'line'}`}
                    onClick={finishAndOpenReport}
                    disabled={finishing}
                  >
                    {finishing ? 'Writing report…' : 'Finish and open report'}
                  </button>
                )}
                {!canFinish && <span className="form-note">At least two rounds are needed before the final report.</span>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
