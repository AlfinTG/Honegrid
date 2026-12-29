export const READINESS = {
  READY: {
    label: 'Ready',
    short: 'READY',
    color: 'var(--ready)',
    line: (machine = 'machine') => `Cleared to run the ${machine} unsupervised on this task. Re-check every 30 days.`
  },
  SUPERVISED: {
    label: 'Supervised practice',
    short: 'SUPERVISED',
    color: 'var(--supervised)',
    line: (machine = 'machine') => 'Cleared only with a supervisor watching. Repeat the adapted drill before solo work.',
  },
  NOT_READY: {
    label: 'Not ready',
    short: 'NOT READY',
    color: 'var(--danger)',
    line: (machine = 'machine') => `Not cleared. A supervisor must retrain this worker before they touch the ${machine}.`
  },
};

export const STATUS = {
  correct: { label: 'Correct', tone: 'good' },
  completed_with_hint: { label: 'Correct, hint used', tone: 'warn' },
  out_of_order: { label: 'Out of order', tone: 'warn' },
  missed: { label: 'Skipped', tone: 'bad' },
};

export const MODE = {
  guided: { label: 'Guided run', blurb: 'Checklist and hints on' },
  targeted: { label: 'Adapted run', blurb: 'Focus on weak steps' },
  challenge: { label: 'Mastery check', blurb: 'Labels off, 90 second limit' },
};

export function fmtMs(ms) {
  if (ms == null) return '—';
  const s = Math.max(0, ms) / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return `${m}m ${r}s`;
}

export function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
    }) + ' IST';
  } catch {
    return iso || '';
  }
}
