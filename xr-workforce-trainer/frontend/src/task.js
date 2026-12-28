// Mirrors the backend task definition (backend/worker.js -> TASK).
// The backend is the source of truth for grading; this copy drives the 3D scene and labels.
export const TASK = {
  id: 'press-precheck',
  title: 'Power press — pre-start safety check',
  steps: [
    {
      id: 'isolate', short: 'Isolate', label: 'Switch isolator OFF', skill: 'Energy isolation',
      hint: 'Turn the main isolator lever down to OFF before you reach into the machine.',
    },
    {
      id: 'inspect', short: 'Inspect', label: 'Inspect pins and springs', skill: 'Pre-start inspection',
      hint: 'Loose or broken pins and springs cause double strokes. Check them at the die area before start.',
    },
    {
      id: 'guard', short: 'Guard', label: 'Close and lock the guard', skill: 'Machine guarding',
      hint: 'Pull the interlocked guard down over the die area so hands cannot enter.',
    },
    {
      id: 'gloves', short: 'Gloves', label: 'Put on safety gloves', skill: 'PPE',
      hint: 'Pick up the cut-resistant gloves from the stand on your left and put them on.',
    },
    {
      id: 'power', short: 'Power on', label: 'Release E-stop and power ON', skill: 'Safe start',
      hint: 'Only after the first four steps: release the E-stop and switch power ON at the control post.',
    },
  ],
};

export const STEP_IDS = TASK.steps.map((s) => s.id);
export const STEP_MAP = Object.fromEntries(TASK.steps.map((s) => [s.id, s]));
