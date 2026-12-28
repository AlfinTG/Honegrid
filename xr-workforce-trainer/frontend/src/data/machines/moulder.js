export const machine = {
  id: 'moulder',
  name: 'Injection Moulding Machine',
  make: 'Windsor-50',
  steps: [
    { id: 'isolate', short: 'Isolate', label: 'Switch isolator OFF (lock off)', skill: 'Energy isolation', weight: 35,
      hint: 'Turn the main isolator to OFF and lock it before opening the safety gate.' },
    { id: 'gate', short: 'Gate', label: 'Close and lock safety gate', skill: 'Machine guarding', weight: 20,
      hint: 'Close the safety gate and confirm it locks; the machine must not run with the gate open.' },
    { id: 'heater', short: 'Heater', label: 'Check heater band and temperature', skill: 'Process check', weight: 15,
      hint: 'Check the heater band is intact and the barrel temperature is at set point.' },
    { id: 'visual', short: 'Visual', label: 'Visual check of clamp unit and hopper', skill: 'Pre-start inspection', weight: 15,
      hint: 'Check the clamp unit for damage; check the hopper for foreign material; check the mould for wear.' },
    { id: 'oil', short: 'Oil', label: 'Check hydraulic oil level', skill: 'Maintenance check', weight: 10,
      hint: 'Check the hydraulic oil level and look for leaks around the pump and valves.' },
    { id: 'estop', short: 'E-stop', label: 'Test emergency stop', skill: 'Safety device test', weight: 5,
      hint: 'Press the E-stop and confirm all motion stops and power is cut.' }
  ]
};