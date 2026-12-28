export const machine = {
  id: 'lathe',
  name: 'Centre Lathe',
  make: 'HMT-NH26',
  steps: [
    { id: 'isolate', short: 'Isolate', label: 'Switch isolator OFF (lock off)', skill: 'Energy isolation', weight: 35,
      hint: 'Turn the main isolator to OFF and lock it before touching the chuck or bed.' },
    { id: 'chuckkey', short: 'Chuck key', label: 'Remove chuck key from chuck', skill: 'Hand tool control', weight: 20,
      hint: 'Take the chuck key out of the chuck and put it in its holder. A loose key can become a projectile.' },
    { id: 'guard', short: 'Guard', label: 'Close chuck guard', skill: 'Machine guarding', weight: 15,
      hint: 'Swing the chuck guard down so it covers the chuck and locks shut.' },
    { id: 'visual', short: 'Visual', label: 'Visual check of bed, ways and tool post', skill: 'Pre-start inspection', weight: 15,
      hint: 'Check the bed and ways for damage, chips or foreign objects; check tool post and holder tightness.' },
    { id: 'oil', short: 'Oil', label: 'Check oil level and lubrication', skill: 'Maintenance check', weight: 10,
      hint: 'Check headstock and gearbox oil levels; oil the ways and lead screw.' },
    { id: 'estop', short: 'E-stop', label: 'Test emergency stop', skill: 'Safety device test', weight: 5,
      hint: 'Press the E-stop and confirm the spindle stops and power is cut.' }
  ]
};