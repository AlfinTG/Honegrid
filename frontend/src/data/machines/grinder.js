export const machine = {
  id: 'grinder',
  name: 'Bench Grinder',
  make: 'Usha-200',
  steps: [
    { id: 'isolate', short: 'Isolate', label: 'Switch isolator OFF (lock off)', skill: 'Energy isolation', weight: 35,
      hint: 'Turn the main isolator to OFF and lock it before adjusting the tool rest.' },
    { id: 'toolrest', short: 'Tool rest', label: 'Set tool rest gap under 3 mm', skill: 'Machine setup', weight: 20,
      hint: 'Adjust the tool rest so the gap between rest and wheel is less than 3 mm.' },
    { id: 'eyeshield', short: 'Eye shield', label: 'Lower eye shield', skill: 'Personal protection', weight: 15,
      hint: 'Pull the eye shield down over the wheel so sparks and fragments are deflected.' },
    { id: 'guard', short: 'Guard', label: 'Check wheel guard in place', skill: 'Machine guarding', weight: 15,
      hint: 'Check both wheel guards are fitted and the tongue guard is within 3 mm of the wheel.' },
    { id: 'visual', short: 'Visual', label: 'Visual check of wheels and spindle', skill: 'Pre-start inspection', weight: 10,
      hint: 'Check the grinding wheels for cracks or chips; check the spindle for free rotation.' },
    { id: 'estop', short: 'E-stop', label: 'Test emergency stop', skill: 'Safety device test', weight: 5,
      hint: 'Press the E-stop and confirm the wheels stop and power is cut.' }
  ]
};