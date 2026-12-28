import React from 'react';
import { MACHINES } from './data/machines/index.js';

export default function Machines({ navigate }) {
  return (
    <div className="machines-page">
      <h1>Pick a machine to train on</h1>
      <div className="machine-grid">
        {MACHINES.map((m) => (
          <button key={m.id} className="machine-card" onClick={() => navigate(`/train?machine=${m.id}`)}>
            <div className="machine-icon">{m.id.toUpperCase().slice(0, 2)}</div>
            <div className="machine-name">{m.name}</div>
            <div className="machine-make">{m.make}</div>
            <div className="machine-steps">{m.steps.length} steps</div>
          </button>
        ))}
      </div>
    </div>
  );
}