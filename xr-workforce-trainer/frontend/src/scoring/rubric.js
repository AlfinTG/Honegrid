// Competency rubric engine.
// Input: a run record with steps (ordered), marks per step, timings, mistakes, recovery events.
// Output: { parts: {safetySequence, hazardRecognition, accuracy, time, recovery}, total, level, reason }

const WEIGHTS = { safetySequence: 35, hazardRecognition: 25, accuracy: 25, time: 10, recovery: 5 };

export const LEVELS = [
  { min: 90, label: 'Proficient' },
  { min: 75, label: 'Competent' },
  { min: 60, label: 'Developing' },
  { min: 40, label: 'Beginner' },
  { min: 0,  label: 'Not yet competent' },
];

export function levelFor(total) {
  for (const l of LEVELS) if (total >= l.min) return l.label;
  return LEVELS[LEVELS.length - 1].label;
}

// safetySequence: 0-100. Safe order = critical safety steps (isolate, guard, estop) done before hazards.
export function scoreSafetySequence(run) {
  const critical = ['isolate', 'guard', 'estop'];
  const order = run.stepOrder || [];
  let score = 100;
  // isolate must come before any touch step
  const isoIdx = order.indexOf('isolate');
  const touchSteps = order.filter((s) => s !== 'isolate');
  for (const s of touchSteps) {
    if (isoIdx === -1 || order.indexOf(s) < isoIdx) { score -= 25; break; }
  }
  // guard before flywheel/drill/etc
  const guardIdx = order.indexOf('guard');
  const motionSteps = order.filter((s) => ['flywheel', 'twohand', 'footpedal'].includes(s));
  for (const s of motionSteps) {
    if (guardIdx === -1 || order.indexOf(s) < guardIdx) { score -= 15; }
  }
  return Math.max(0, Math.min(100, score));
}

// hazardRecognition: did worker call out hazard before touching, when step needed it.
export function scoreHazardRecognition(run) {
  const needed = run.hazardSteps || [];
  if (needed.length === 0) return 100;
  const called = run.hazardCalled || [];
  const ratio = called.length / needed.length;
  return Math.round(ratio * 100);
}

// accuracy: how many steps done wrong or skipped.
export function scoreAccuracy(run) {
  const total = (run.steps || []).length;
  if (total === 0) return 0;
  const correct = (run.marks || []).filter((m) => m === 'correct').length;
  return Math.round((correct / total) * 100);
}

// time: compared with target time for that machine.
export function scoreTime(run) {
  const target = run.targetTimeSec || 180;
  const actual = run.durationSec || target;
  if (actual <= target) return 100;
  const over = (actual - target) / target;
  return Math.max(0, Math.round(100 - over * 100));
}

// recovery: how worker handled a mistake (stopped and re-checked after wrong step).
export function scoreRecovery(run) {
  const mistakes = run.mistakes || 0;
  if (mistakes === 0) return 100;
  const recovered = run.recoveries || 0;
  return Math.min(100, Math.round((recovered / mistakes) * 100));
}

export function scoreAttempt(run) {
  const parts = {
    safetySequence: scoreSafetySequence(run),
    hazardRecognition: scoreHazardRecognition(run),
    accuracy: scoreAccuracy(run),
    time: scoreTime(run),
    recovery: scoreRecovery(run),
  };
  const total = Math.round(
    parts.safetySequence * (WEIGHTS.safetySequence / 100) +
    parts.hazardRecognition * (WEIGHTS.hazardRecognition / 100) +
    parts.accuracy * (WEIGHTS.accuracy / 100) +
    parts.time * (WEIGHTS.time / 100) +
    parts.recovery * (WEIGHTS.recovery / 100)
  );
  const level = levelFor(total);
  // reason: 2-3 plain sentences naming parts that pulled up or down.
  const reasons = [];
  const sorted = Object.entries(parts).sort((a, b) => a[1] - b[1]);
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];
  if (lowest[1] < 60) reasons.push(`The ${labelFor(lowest[0])} score pulled the level down.`);
  if (highest[1] >= 80) reasons.push(`The ${labelFor(highest[0])} score pulled the level up.`);
  if (reasons.length === 0) reasons.push('All parts were steady, so the level reflects an even performance.');
  const reason = reasons.join(' ');
  return { parts, total, level, reason };
}

function labelFor(key) {
  const map = { safetySequence: 'safety sequence', hazardRecognition: 'hazard recognition', accuracy: 'accuracy', time: 'time', recovery: 'recovery' };
  return map[key] || key;
}

export { WEIGHTS };