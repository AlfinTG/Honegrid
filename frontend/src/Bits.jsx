import React from 'react';

export function Logo({ onClick }) {
  return (
    <a className="brand" href="/" onClick={(e) => { if (onClick) { e.preventDefault(); onClick('/'); } }}>
      <img className="brand-logo" src="/logo.svg" alt="" width="28" height="28" aria-hidden="true" />
      <span className="brand-name">Honegrid</span>
      <span className="brand-by">Readiness, proven</span>
    </a>
  );
}

export function ScoreRing({ value, size = 168, stroke = 10, color = 'var(--amber)', label = 'Score' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={stroke} className="ring-track" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-mid">
        <span className="ring-val">{v}</span>
        <span className="ring-label">{label}</span>
      </div>
    </div>
  );
}

export function StatusChip({ status }) {
  const map = {
    correct: 'Correct',
    completed_with_hint: 'Hint used',
    out_of_order: 'Out of order',
    missed: 'Skipped',
  };
  return <span className={`chip chip-${status}`}>{map[status] || status}</span>;
}

export function ReadinessChip({ readiness, big = false }) {
  const map = { READY: 'Ready', SUPERVISED: 'Supervised', NOT_READY: 'Not ready' };
  return <span className={`rchip rchip-${readiness} ${big ? 'rchip-big' : ''}`}>{map[readiness] || readiness}</span>;
}
