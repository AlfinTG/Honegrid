export const machine = {
  id: 'press',
  name: 'C-frame Power Press',
  make: 'RCP-100T',
  steps: [
    { id: 'isolate', short: 'Isolate', label: 'Switch isolator OFF (lock off)', skill: 'Energy isolation', weight: 35,
      hint: 'Turn the main isolator lever down to OFF and lock it off before you reach into the machine.' },
    { id: 'visual', short: 'Visual', label: 'Visual check of parts and leaks', skill: 'Pre-start inspection', weight: 25,
      hint: 'Check every part for cracks, damage, dents, foreign items or missing items; check tightness of bolts and nuts; look for oil, air, water or coolant leaks.' },
    { id: 'flywheel', short: 'Flywheel', label: 'Turn flywheel by hand, check free motion', skill: 'Pre-start inspection', weight: 15,
      hint: 'Turn the flywheel by hand behind the guard and feel for free motion; check the ram and die sit correctly and the bolster is clean.' },
    { id: 'guard', short: 'Guard', label: 'Close and lock the mesh guard', skill: 'Machine guarding', weight: 15,
      hint: 'Push the mesh guard down on its hinge so it covers the die area and locks shut.' },
    { id: 'twohand', short: 'Two-hand', label: 'Test the two-hand control', skill: 'Safety device test', weight: 10,
      hint: 'Press both two-hand buttons together at the same time; the press must not stroke unless both are pressed together.' },
    { id: 'footpedal', short: 'Foot pedal', label: 'Test the foot pedal guard', skill: 'Safety device test', weight: 10,
      hint: 'Swing the guard over the foot pedal and check it prevents accidental actuation; check the pedal pad and return spring.' },
    { id: 'oil', short: 'Oil', label: 'Check oil and lubrication points', skill: 'Maintenance check', weight: 10,
      hint: 'Check oil level and that every lubrication point is fed; check air pressure and drain air filters.' },
    { id: 'estop', short: 'E-stop', label: 'Test the emergency stop', skill: 'Safety device test', weight: 10,
      hint: 'Press the emergency stop button and confirm it disconnects power and is easy to reach.' },
  ]
};