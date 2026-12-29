import React, { useEffect, useRef, useState } from 'react';
import { createPressScene } from './scene.js';
import { createGenericScene } from './genericScene.js';
import { api } from './api.js';
import { getMachine } from './data/machines/index.js';
import { scoreAttempt } from './scoring/rubric.js';
import { MODE, READINESS, STATUS, fmtMs } from './format.js';
import { Logo, ScoreRing, StatusChip, ReadinessChip } from './Bits.jsx';

const STORAGE_KEY = 'xwt-session-v1';

export default function Training({ navigate }) {
  const params = new URLSearchParams(window.location.search);
  const machineId = params.get('machine') || 'press';
  const machine = getMachine(machineId);
  const TASK = { id: machine.id + '-precheck', title: machine.name + ' — pre-start safety check', steps: machine.steps };
  const STEP_IDS = machine.steps.map((s) => s.id);
  const STEP_MAP = Object.fromEntries(machine.steps.map((s) => [s.id, s]));
  const [phase, setPhase] = useState('loading'); // loading | form | run | result
  const [drillMode, setDrillMode] = useState(typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('arTest') === '1' ? 'ar' : 'firstperson'); // ar | firstperson
  const [arMode, setArMode] = useState(false);
  const [arFallbackNote, setArFallbackNote] = useState('');
  const [arReadiness, setArReadiness] = useState(null);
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
  const [stepConfirm, setStepConfirm] = useState(null);
  const [showFallback, setShowFallback] = useState(false);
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
  const tapCountRef = useRef(0);
  const confirmTimer = useRef(null);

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

  const stepOrder = (plan && Array.isArray(plan.stepOrder) && plan.stepOrder.length) ? plan.stepOrder : STEP_IDS;
  const expected = stepOrder.find((s) => !done.includes(s));

  // resume an unfinished session
  useEffect(() => {
    let alive = true;
    const saved = localStorage.getItem(STORAGE_KEY);
    const arTest = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('arTest') === '1';
    if (arTest) {
      setDrillMode('ar');
      (async () => {
        try {
          const secure = !!window.isSecureContext;
          const xrPresent = !!navigator.xr;
          let immersiveAr = false;
          if (xrPresent) {
            try { immersiveAr = await navigator.xr.isSessionSupported('immersive-ar'); } catch (e) { immersiveAr = false; }
          }
          setArReadiness({ secure, xrPresent, immersiveAr, hitTest: immersiveAr, anchors: immersiveAr });
        } catch (e) {
          setArReadiness({ secure: !!window.isSecureContext, xrPresent: !!navigator.xr, immersiveAr: false, hitTest: false, anchors: false });
        }
      })();
      // auto-start a session for the AR test route
      (async () => {
        try {
          const d = await api.createSession({ name: 'AR Test', employeeId: '', plant: 'Press Shop 2 · Indore', machine: machineId });
          localStorage.setItem(STORAGE_KEY, d.sessionId);
          beginRun(d.sessionId, d.trainee, d.plan, 1, true);
        } catch (e) {
          setError(e.message || 'Could not start the session.');
          setPhase('form');
        }
      })();
      return undefined;
    }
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
      const sceneOpts = {
        mode: 'train',
        ar: isAr,
        machine: machineId,
        stepIds: STEP_IDS,
        onAction: (id) => actionRef.current && actionRef.current(id),
        vrContainer: vrRef.current,
        onArFallback: (note) => { setArFallbackNote(note); setDrillMode('firstperson'); setArMode(false); },
        onHandStatus: (s) => { setHandStatus(s === 'slow' ? 'Hand tracking was slow, switched to tap.' : s === 'unavailable' ? 'Hand tracking unavailable on this device.' : ''); },
        onPlaced: () => setArPlaced(true),
      };
      if (machineId === 'press') {
        ctrl = createPressScene(canvasRef.current, sceneOpts);
      } else {
        ctrl = createGenericScene(canvasRef.current, sceneOpts);
      }
      sceneRef.current = ctrl;
      ctrl.resetRound(planRef.current);
      if (ctrl.setFocus && STEP_IDS.length) ctrl.setFocus(STEP_IDS[0]);
      const canvas = canvasRef.current;
      const onSceneTap = () => { tapCountRef.current += 1; };
      canvas.addEventListener('pointerdown', onSceneTap, true);
      canvas._onSceneTap = onSceneTap;
    } catch (e) {
      console.error('3D scene failed to start:', e);
      setError('3D view could not start: ' + (e && e.message ? e.message : String(e)));
      sceneRef.current = null;
    }
    return () => {
      const canvas2 = canvasRef.current;
      if (canvas2 && canvas2._onSceneTap) canvas2.removeEventListener('pointerdown', canvas2._onSceneTap, true);
      sceneRef.current = null;
      if (ctrl) ctrl.dispose();
      if (vrRef.current) vrRef.current.innerHTML = '';
    };
  }, [phase, drillMode]);

  // round timer
  useEffect(() => {
    if (phase !== 'run') return undefined;
    const t = setInterval(() => setElapsed(Math.round(performance.now() - startedRef.current)), 100);
    return () => clearInterval(t);
  }, [phase]);

  // fallback button after 8 taps with no progress
  useEffect(() => {
    if (phase !== 'run') return undefined;
    const t = setInterval(() => {
      if (tapCountRef.current >= 6 && expected) setShowFallback(true);
    }, 250);
    return () => clearInterval(t);
  }, [phase, expected]);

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
    const order = (planRef.current && Array.isArray(planRef.current.stepOrder) && planRef.current.stepOrder.length) ? planRef.current.stepOrder : STEP_IDS;
    const expected = order.find((s) => !prev.some((a) => a.step === s));

    // critical: any step before isolation (only for machines that have isolate)
    if (id !== 'isolate' && STEP_IDS.includes('isolate')) {
      const missing = ['isolate'].filter((s) => !prev.some((a) => a.step === s));
      if (missing.length > 0) {
        actionsRef.current = [...prev, action];
        if (sceneRef.current) {
          sceneRef.current.markDone(id);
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
    tapCountRef.current = 0;
    setShowFallback(false);
    setDone((d) => [...d, id]);
    // short confirmation then next step
    const nextId = stepOrder.find((s) => ![...prev.map((a) => a.step), id].includes(s));
    const nextLabel = nextId ? STEP_MAP[nextId].label : null;
    const confirmText = nextLabel ? `Step done. Next: ${nextLabel}` : 'Step done.';
    setStepConfirm(confirmText);
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    confirmTimer.current = setTimeout(() => setStepConfirm(null), 2000);

    if (id === expected) showToast({ kind: 'good', text: `${STEP_MAP[id].short} — recorded in order` });
    else showToast({ kind: 'bad', text: `Out of order — ${STEP_MAP[id].short} was done before ${STEP_MAP[expected].short}` });

    if (actionsRef.current.length === machine.steps.length) {
      setTimeout(() => submitRef.current && submitRef.current(), 650);
    }
  }
  useEffect(() => {
    if (phase !== 'run' || !sceneRef.current || !expected) return;
    if (sceneRef.current.setFocus) sceneRef.current.setFocus(expected);
  }, [phase, expected]);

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
        machine: machineId,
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
              {TASK.title}. The worker performs {machine.steps.length} steps in 3D. The system grades the run, adapts the next round and
              produces the competency report.
            </p>
            <div className="field">
              <label>Drill mode</label>
              <div className="mode-picker">
                <button type="button" className={`mode-opt ${drillMode === 'ar' ? 'is-active' : ''}`} onClick={() => setDrillMode('ar')}>
                  <strong>AR: machine in your room</strong>
                  <span>{`Phone rear camera, place the ${machine.name} on your floor with one tap.`}</span>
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
          <span className="train-chip amber">{modeInfo.label}</span>
        </div>
        <button className="btn line small" onClick={exit}>Exit</button>
      </header>
      )}
      {arMode && (
        <button className="btn line small" onClick={exit} style={{ position: 'absolute', top: 12, right: 12, zIndex: 7 }}>Exit</button>
      )}

      <div className={`train-stage ${arMode ? 'ar-stage' : ''}`}>
        <canvas ref={canvasRef} className="scene-canvas" aria-label={`Interactive 3D ${machine.name}`} />
        {arMode && !arPlaced && (
          <div className="ar-place-hint">Point the phone at the floor, then tap once to place the machine.</div>
        )}
        {arMode && arReadiness && (
          <div className="ar-readiness" style={{ position: 'absolute', top: 60, left: 12, zIndex: 7, background: 'rgba(14,26,36,0.85)', color: '#e8edf2', padding: '10px 12px', borderRadius: 10, fontSize: 12, lineHeight: 1.6, border: '1px solid #2b4053' }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Device readiness</div>
            <div>Secure context: {arReadiness.secure ? 'Yes' : 'No'}</div>
            <div>WebXR (navigator.xr): {arReadiness.xrPresent ? 'Yes' : 'No'}</div>
            <div>immersive-ar: {arReadiness.immersiveAr ? 'Yes' : 'No'}</div>
            <div>Hit-test: {arReadiness.hitTest ? 'Yes' : 'No'}</div>
            <div>Anchors: {arReadiness.anchors ? 'Yes' : 'No'}</div>
          </div>
        )}
        {arFallbackNote && (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('arTest') === '1') && <div className="ar-fallback-note">{arFallbackNote}</div>}
        {handStatus && <div className="ar-fallback-note">{handStatus}</div>}

        {phase === 'run' && (
          <>
            {expected && (
              <div className="step-panel" role="region" aria-label="Current step">
                <div className="step-panel-kicker mono">Step {done.length + 1} of {machine.steps.length}</div>
                <div className="step-panel-label">{STEP_MAP[expected].label}</div>
                {(autoHint || hintArmed) && STEP_MAP[expected].hint && (
                  <div className="step-panel-hint">{STEP_MAP[expected].hint}</div>
                )}
                                 <div className="step-panel-action">{({ isolate: 'Tap the isolator switch', visual: 'Tap the inspection point', flywheel: 'Tap the flywheel', guard: 'Tap the guard to close it', twohand: 'Tap the two-hand buttons', footpedal: 'Tap the foot pedal guard', oil: 'Tap the oil sight glass', estop: 'Tap the E-stop', chuckkey: 'Tap the chuck key', toolrest: 'Tap the tool rest', eyeshield: 'Tap the eye shield', lightcurtain: 'Tap the light curtain', gate: 'Tap the safety gate', heater: 'Tap the heater band' })[expected] || ('Tap the ' + (STEP_MAP[expected]?.short || '').toLowerCase())}</div>
                {stepConfirm && <div className="step-panel-confirm">{stepConfirm}</div>}
                {showFallback && (
                  <button type="button" className="step-panel-fallback" onClick={() => {
                    hintArmedRef.current = true;
                    hintStepRef.current = expected;
                    handleAction(expected);
                  }}>Cannot reach it? Use keyboard</button>
                )}
              </div>
            )}
            {!expected && (
              <div className="step-panel" role="region" aria-label="All steps done">
                <div className="step-panel-confirm">All steps done.</div>
              </div>
            )}

            <aside className="ar-strip">
              <span className="ar-strip-current">{expected ? STEP_MAP[expected].short : 'Done'}{hintText ? ` — ${hintText}` : ''}</span>
              <span className="ar-strip-steps">
                {machine.steps.map((s, i) => (
                  <span key={s.id} className={`ar-strip-step ${done.includes(s.id) ? 'is-done' : s.id === expected ? 'is-next' : ''}`} aria-label={`Step ${i + 1}: ${s.short}`}>{done.includes(s.id) ? '✓' : i + 1}</span>
                ))}
              </span>
            </aside>

            {toast && <div className={`toast toast-${toast.kind}`} role="status">{toast.text}</div>}

            {criticalAlert && (
              <div className="critical" role="alertdialog" aria-label="Safety violation">
                <div className="critical-in">
                  <div className="critical-kicker mono">Critical safety error</div>
                  <h2 className="display critical-title">Energised too early.</h2>
                  <p>
                    The trainee switched power ON before: <strong>{criticalAlert.missing.join(', ')}</strong>. On a real
                    machine this is how hands get crushed. The round stops here and the report records a critical
                    violation (−25 points, not ready).
                  </p>
                  <button className="btn primary big" onClick={() => submitRef.current()} disabled={submitting}>
                    {submitting ? 'Grading…' : 'Grade this round'}
                  </button>
                </div>
              </div>
            )}

            <div className="vr-slot" ref={vrRef} style={{ position: 'absolute', bottom: 8, right: 8, zIndex: 6 }} />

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
                  <p>{READINESS[result.result.readiness].line(machine.name)}</p>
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
