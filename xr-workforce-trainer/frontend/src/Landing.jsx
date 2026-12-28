import React, { useEffect, useRef, useState } from 'react';
import { createPressScene } from './scene.js';
import { api } from './api.js';
import { Logo } from './Bits.jsx';

const STATS = [
  {
    val: '59%',
    text: 'of injured auto workers had only informal on-the-job training from a senior, not formal safety instruction.',
    src: 'Safe in India Foundation, Crushed series',
  },
  {
    val: '1,256',
    text: 'auto workers were assisted after injury in 2024, up 35% from 926 in 2023. 875 lost fingers.',
    src: 'Safe in India Foundation, Crushed 2025 · Indian Express, 19 Jul 2025',
  },
  {
    val: '−89%',
    text: 'errors in complex assembly tasks after VR training, in a study of 112 factory workers with no prior VR experience.',
    src: 'Springer, Quality and User Experience, May 2026',
  },
  {
    val: '₹18.9 bn',
    text: 'India XR market in 2025, forecast to ₹43.6 bn by 2030. Manufacturing is the largest enterprise segment.',
    src: 'Counterpoint Research, Oct 2026',
  },
];

export default function Landing({ navigate }) {
  const canvasRef = useRef(null);
  const [sampleBusy, setSampleBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);

  useEffect(() => {
    let alive = true;
    api.aiStatus().then((d) => alive && setAiStatus(d)).catch(() => alive && setAiStatus({ enabled: false, model: null }));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    let ctrl;
    try {
      ctrl = createPressScene(canvasRef.current, { mode: 'hero' });
    } catch (e) {
      return undefined;
    }
    return () => ctrl && ctrl.dispose();
  }, []);

  function openSample() {
    setSampleBusy(true);
    api
      .instructorOverview()
      .then((d) => {
        const first = (d.reports || [])[0];
        if (first) navigate(`/r/${first.reportId}`);
        else navigate('/instructor');
      })
      .catch(() => navigate('/instructor'))
      .finally(() => setSampleBusy(false));
  }

  return (
    <div className="landing">
      <header className="topbar">
        <div className="container topbar-in">
          <Logo onClick={navigate} />
          <nav className="nav">
            <a href="/machines" onClick={(e) => { e.preventDefault(); navigate('/machines'); }}>Machines</a>
            <a href="#how" onClick={(e) => { e.preventDefault(); document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' }); }}>Method</a>
            <a href="#evidence" onClick={(e) => { e.preventDefault(); document.getElementById('evidence')?.scrollIntoView({ behavior: 'smooth' }); }}>Evidence</a>
            <a href="/instructor" onClick={(e) => { e.preventDefault(); navigate('/instructor'); }}>Instructors</a>
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1 className="display">
              Safe<br />on day<br />one<span className="amber">.</span>
            </h1>
            <p className="hero-sub">
              Honegrid checks the operator on this machine and decides if he is ready to run it. The worker runs the real
              pre-start safety check of a 100-ton C-frame power press in 3D. The system catches every miss, adapts the
              next round to weak steps, and hands over a finished competency report.
            </p>
            <p className="hero-meta mono">Readiness, proven · WebXR · laptop, phone and headset browser · no install</p>
          </div>
          <div className="hero-stage">
            <canvas ref={canvasRef} aria-label="3D power press machine" />
            <div className="hero-stage-cap mono">
              <span>PP-200 power press</span>
              <span>Live 3D · drag not needed</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="container">
          <h2 className="display section-title">The system does the work.</h2>
          <p className="lead">
            This is not a video library or a checklist tool. It trains the worker, grades the attempt, changes the
            next attempt, and writes the report.
          </p>
          <div className="steps3">
            <div className="step">
              <span className="num mono">01</span>
              <h3>The worker does the task</h3>
              <p>
                Five steps on a power press: isolate, inspect pins and springs, close and lock the guard, wear gloves,
                release E-stop and power on. Each step is a real action in the 3D scene, in a real order.
              </p>
            </div>
            <div className="step">
              <span className="num mono">02</span>
              <h3>The system adapts</h3>
              <p>
                Every action is recorded: what, when, in which order, and whether a hint was opened. Missed steps and
                wrong order are marked. The next round turns hints on for those steps only, or removes all labels and
                starts a timed mastery check when the run is clean.
              </p>
            </div>
            <div className="step">
              <span className="num mono">03</span>
              <h3>You get the report</h3>
              <p>
                Score, per-step result, errors, time, the adaptation history, weak skills, a readiness level, and the
                next drill. Shareable by link. Printable. Stored with the trainee's record.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="readiness">
        <div className="container">
          <h2 className="display section-title">Three answers a supervisor can act on.</h2>
          <p className="lead">
            The report ends in one readiness level. It is computed from the last round, not from attendance.
          </p>
          <div className="readiness3">
            <div className="rcol">
              <span className="rword ready">Ready</span>
              <p>Clean run, score 85 or more, no critical safety error. The worker can run this task unsupervised. Re-check in 30 days.</p>
            </div>
            <div className="rcol">
              <span className="rword supervised">Supervised</span>
              <p>Score 60 to 84, or a clean pass after a hint. The worker runs the task only with a supervisor watching, and repeats the adapted drill.</p>
            </div>
            <div className="rcol">
              <span className="rword notready">Not ready</span>
              <p>Score under 60, or power switched on before the machine was safe. Supervisor-led retraining before the worker touches the press.</p>
            </div>
          </div>
          <p className="rubric mono">
            Score = 100 − 10 per step out of order − 15 per skipped step − 5 per hint used − 25 for a critical safety violation.
          </p>
        </div>
      </section>

      <section className="section" id="evidence">
        <div className="container">
          <h2 className="display section-title">Why this, why now.</h2>
          <div className="stats4">
            {STATS.map((s) => (
              <div className="stat" key={s.val}>
                <span className="stat-val display">{s.val}</span>
                <p>{s.text}</p>
                <span className="stat-src mono">{s.src}</span>
              </div>
            ))}
          </div>
          <p className="foot-note">
            Full source list with links in the research dossier. External studies are evidence for the approach, not
            results of this prototype.
          </p>
        </div>
      </section>

      <section className="section" id="honest">
        <div className="container honest-grid">
          <div>
            <h2 className="display section-title">Built honestly.</h2>
          </div>
          <div className="honest-cols">
            <div>
              <h3>Runs live in this prototype</h3>
              <ul>
                <li>3D pre-start safety check with 5 interactive steps</li>
                <li>Rule-based adaptive engine that changes the next round per worker</li>
                <li>Scoring, error detection and critical safety violation on power-on before guard</li>
                <li>Finished competency report, shareable link and printable view</li>
                <li>Cloud database of trainees, rounds and reports, with an instructor overview</li>
                <li>WebXR entry button for headset browsers</li>
                <li>Phone camera AR: the machine stands in the worker's real room, placed with one tap</li>
                <li>Real hand tracking from the phone camera drives the lever, guard, gloves and start button</li>
                <li>
                  Optional AI coaching note: one Gemini call that writes 3 specific actions for the next shift from the
                  report data. It is labelled as AI, never changes a score, and falls back to rule-based text when off.{' '}
                  <strong className="ai-state">
                    {aiStatus === null
                      ? 'Checking status…'
                      : aiStatus.enabled
                      ? `On now · ${aiStatus.model}`
                      : 'Off in this deployment · no API key set'}
                  </strong>
                </li>
              </ul>
            </div>
            <div>
              <h3>Not claimed</h3>
              <ul>
                <li>No AI decides a grade, a readiness level or the next round. Scoring and adaptation are a deterministic rule engine, so every grade can be explained.</li>
                <li>Headset controller input is coded but not yet tested on physical Quest hardware.</li>
                <li>Phone camera AR runs in the browser; it is not a headset and not glasses.</li>
                <li>Meta Ray-Ban glasses cannot show this yet. Quest 3 passthrough is the headset path.</li>
                <li>Six machines: press, lathe, drill, grinder, moulder and press brake. Each has its own checklist and assessment.</li>
                <li>No measured training-time savings with real workers yet. Results in the evidence section are from external studies.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-in">
          <div>
            <Logo onClick={navigate} />
            <p className="muted">Honegrid · Readiness, proven · Team Zero · AITR Indore · REALMS 2.0, problem IND-03</p>
          </div>
          <p className="muted">Prototype for the REALMS 2.0 idea round, December 2026.</p>
        </div>
      </footer>

      <div className="dock" role="navigation" aria-label="Main actions">
        <button className="dock-btn primary" onClick={() => navigate('/machines')}>Pick a machine</button>
        <button className="dock-btn" onClick={openSample} disabled={sampleBusy}>{sampleBusy ? 'Opening…' : 'See a report'}</button>
        <button className="dock-btn" onClick={() => navigate('/instructor')}>Instructor view</button>
      </div>
    </div>
  );
}
