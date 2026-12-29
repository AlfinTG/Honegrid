// Mirrors the backend task definition (backend/worker.js -> TASK).
// The backend is the source of truth for grading; this copy drives the 3D scene and labels.
export const TASK = {
  id: 'press-precheck',
  title: 'Power press — pre-start safety check',
  steps: [
    { id: 'isolate', short: 'Isolate', label: 'Switch isolator OFF (lock off)', skill: 'Energy isolation',
      hint: 'Turn the main isolator lever down to OFF and lock it off before you reach into the machine.' },
    { id: 'visual', short: 'Visual', label: 'Visual check of parts and leaks', skill: 'Pre-start inspection',
      hint: 'Check every part for cracks, damage, dents, foreign items or missing items; check tightness of bolts and nuts; look for oil, air, water or coolant leaks.' },
    { id: 'flywheel', short: 'Flywheel', label: 'Turn flywheel by hand, check free motion', skill: 'Pre-start inspection',
      hint: 'Turn the flywheel by hand behind the guard and feel for free motion; check the ram and die sit correctly and the bolster is clean.' },
    { id: 'guard', short: 'Guard', label: 'Close and lock the mesh guard', skill: 'Machine guarding',
      hint: 'Push the mesh guard down on its hinge so it covers the die area and locks shut.' },
    { id: 'twohand', short: 'Two-hand', label: 'Test the two-hand control', skill: 'Safety device test',
      hint: 'Press both two-hand buttons together at the same time; the press must not stroke unless both are pressed together.' },
    { id: 'footpedal', short: 'Foot pedal', label: 'Test the foot pedal guard', skill: 'Safety device test',
      hint: 'Swing the guard over the foot pedal and check it prevents accidental actuation; check the pedal pad and return spring.' },
    { id: 'oil', short: 'Oil', label: 'Check oil and lubrication points', skill: 'Maintenance check',
      hint: 'Check oil level and that every lubrication point is fed; check air pressure and drain air filters.' },
    { id: 'estop', short: 'E-stop', label: 'Test the emergency stop', skill: 'Safety device test',
      hint: 'Press the emergency stop button and confirm it disconnects power and is easy to reach.' },
  ],
};

export const STEP_IDS = TASK.steps.map((s) => s.id);
export const STEP_MAP = Object.fromEntries(TASK.steps.map((s) => [s.id, s]));
