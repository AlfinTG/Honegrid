import React from 'react';
import { MACHINES } from './data/machines/index.js';
import { Logo } from './Bits.jsx';

// Simple one-colour line drawings of each machine silhouette.
function MachineGlyph({ id }) {
  const common = {
    viewBox: '0 0 64 48',
    width: 64,
    height: 48,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };
  if (id === 'press') {
    return (
      <svg {...common}>
        <path d="M14 44V8h26v8H22v10h18v8H22v10" />
        <circle cx="48" cy="16" r="8" />
        <path d="M14 44h34" />
      </svg>
    );
  }
  if (id === 'lathe') {
    return (
      <svg {...common}>
        <path d="M6 34h52v8H6z" />
        <path d="M10 34V20h12v14" />
        <circle cx="26" cy="27" r="5" />
        <path d="M44 34V24h8v10" />
        <path d="M32 34v-6h6v6" />
      </svg>
    );
  }
  if (id === 'drill') {
    return (
      <svg {...common}>
        <path d="M10 44h20" />
        <path d="M20 44V10" />
        <path d="M14 10h26v8H14z" />
        <path d="M30 18v10" />
        <path d="M26 28h8" />
        <path d="M14 32h16" />
      </svg>
    );
  }
  if (id === 'grinder') {
    return (
      <svg {...common}>
        <path d="M26 44h12" />
        <path d="M32 44V26" />
        <path d="M14 26h36v8H14z" />
        <circle cx="16" cy="18" r="7" />
        <circle cx="48" cy="18" r="7" />
      </svg>
    );
  }
  if (id === 'moulder') {
    return (
      <svg {...common}>
        <path d="M6 44h52v-8H6z" />
        <path d="M10 36V16h14v20" />
        <path d="M30 36V24h20v12" />
        <path d="M40 24V10h8v14" />
        <path d="M24 36h6" />
      </svg>
    );
  }
  // brake
  return (
    <svg {...common}>
      <path d="M8 44h48" />
      <path d="M12 44V8h6v36" />
      <path d="M46 44V8h6v36" />
      <path d="M12 8h40v8H12z" />
      <path d="M18 26h28v6H18z" />
      <path d="M18 36h28" />
    </svg>
  );
}

export default function Machines({ navigate }) {
  return (
    <div className="machines-page">
      <header className="app-top">
        <Logo onClick={() => navigate('/')} />
        <button className="btn line small" onClick={() => navigate('/')}>Back</button>
      </header>
      <main className="machines-wrap">
        <h1 className="display machines-title">Pick a machine to train on</h1>
        <p className="machines-sub">Each machine has its own pre-start safety checklist and competency assessment.</p>
        <div className="machine-grid">
          {MACHINES.map((m) => (
            <button
              key={m.id}
              className="machine-card"
              onClick={() => navigate(`/train?machine=${m.id}`)}
              aria-label={`${m.name}, ${m.make}, ${m.steps.length} steps`}
            >
              <span className="machine-glyph"><MachineGlyph id={m.id} /></span>
              <span className="machine-copy">
                <span className="machine-name">{m.name}</span>
                <span className="machine-make">{m.make}</span>
                <span className="machine-steps">{m.steps.length} steps</span>
              </span>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}