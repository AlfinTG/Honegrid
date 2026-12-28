export const machine = {
  id: 'brake',
  name: 'Hydraulic Press Brake',
  make: 'HMT-PB60',
  steps: [
    { id: 'isolate', short: 'Isolate', label: 'Switch isolator OFF (lock off)', skill: 'Energy isolation', weight: 35,
      hint: 'Turn the main isolator to OFF and lock it before reaching near the tooling.' },
    { id: 'lightcurtain', short: 'Light curtain', label: 'Test light curtain', skill: 'Safety device test', weight: 20,
      hint: 'Break the light curtain beam and confirm the ram stops immediately.' },
    { id: 'twohand', short: 'Two-hand', label: 'Test two-hand control', skill: 'Safety device test', weight: 15,
      hint: 'Press both two-hand buttons together; the ram must not descend unless both are pressed.' },
    { id: 'visual', short: 'Visual', label: 'Visual check of tooling and back gauge', skill: 'Pre-start inspection', weight: 15,
      hint: 'Check the punch and die for damage; check the back gauge position and clamping.' },
    { id: 'oil', short: 'Oil', label: 'Check hydraulic oil level', skill: 'Maintenance check', weight: 10,
      hint: 'Check the hydraulic oil level and look for leaks around the pump and cylinders.' },
    { id: 'estop', short: 'E-stop', label: 'Test emergency stop', skill: 'Safety device test', weight: 5,
      hint: 'Press the E-stop and confirm the ram stops and power is cut.' }
  ]
};