import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import { fmtDate, fmtMs } from './format.js';
import { Logo, ReadinessChip } from './Bits.jsx';

export default function Instructor({ navigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api
      .instructorOverview()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message || 'Could not load the overview.'));
    return () => { alive = false; };
  }, []);

  return (
    <div className="app-page">
      <header className="app-top">
        <Logo onClick={navigate} />
        <div className="top-actions">
          <button className="btn line small" onClick={() => navigate('/')}>Home</button>
          <button className="btn primary small" onClick={() => navigate('/train')}>Start the drill</button>
        </div>
      </header>

      <main className="container inst-main">
        <h1 className="display inst-title">Instructor view.</h1>
        <p className="lead">
          Every completed Honegrid drill lands here: readiness, score, rounds and the skills to coach next. Open a row
          to see the full competency report.
        </p>

        {error && <p className="form-error">{error}</p>}
        {!data && !error && <p className="muted">Loading cohort…</p>}

        {data && (
          <>
            {data.stats.sampleCount > 0 && (
              <div className="sample-banner">
                {data.stats.sampleCount} of {data.stats.total} records are sample data, seeded so the view is not empty.
                New drills you run appear above them.
              </div>
            )}

            <div className="istats">
              <div className="istat">
                <span className="istat-val display">{data.stats.total}</span>
                <span className="istat-lab">Reports on record</span>
              </div>
              <div className="istat">
                <span className="istat-val display" style={{ color: 'var(--ready)' }}>{data.stats.ready}</span>
                <span className="istat-lab">Ready for solo work</span>
              </div>
              <div className="istat">
                <span className="istat-val display">{data.stats.avgScore}</span>
                <span className="istat-lab">Average score</span>
              </div>
              <div className="istat">
                <span className="istat-val display" style={{ color: 'var(--danger)' }}>{data.stats.criticalRate}%</span>
                <span className="istat-lab">Had a critical safety error</span>
              </div>
            </div>

            <section className="inst-sec">
              <h2 className="display sec-h">Where the cohort is weak</h2>
              {data.weakSkills.length === 0 ? (
                <p className="muted">No weak skills recorded yet.</p>
              ) : (
                <div className="weak-bars">
                  {data.weakSkills.map((w) => {
                    const max = data.weakSkills[0].count || 1;
                    return (
                      <div className="wbar" key={w.skill}>
                        <span className="wbar-name">{w.skill}</span>
                        <div className="wbar-track"><div className="wbar-fill" style={{ width: `${(w.count / max) * 100}%` }} /></div>
                        <span className="wbar-num mono">{w.count}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="inst-sec">
              <h2 className="display sec-h">Trainees</h2>
              <div className="itable">
                <div className="itable-head mono">
                  <span>Trainee</span><span>Plant</span><span>Readiness</span><span>Score</span><span>Rounds</span><span>Practice time</span><span>Completed</span>
                </div>
                {data.reports.map((r) => (
                  <a
                    className="itable-row"
                    key={r.reportId}
                    href={`/r/${r.reportId}`}
                    onClick={(e) => { e.preventDefault(); navigate(`/r/${r.reportId}`); }}
                  >
                    <span className="it-name">
                      {r.traineeName}
                      <small className="mono">{r.machine} · {r.employeeId}{r.isSample ? ' · sample' : ''}{r.criticalRepeated ? ' · critical repeated' : ''}</small>
                    </span>
                    <span>{r.plant}</span>
                    <span><ReadinessChip readiness={r.readiness} /></span>
                    <span className="mono">{r.score}</span>
                    <span className="mono">{r.rounds}</span>
                    <span className="mono">{fmtMs(r.totalDurationMs)}</span>
                    <span className="mono it-date">{fmtDate(r.createdAt)}</span>
                  </a>
                ))}
                {data.reports.length === 0 && <p className="muted">No reports yet.</p>}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
