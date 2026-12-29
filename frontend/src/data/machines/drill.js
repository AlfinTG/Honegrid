export const machine = {
  id: 'drill',
  name: 'Pedestal Drilling Machine',
  make: 'BFW-40',
  steps: [
    { id: 'isolate', short: 'Isolate', label: 'Switch isolator OFF (lock off)', skill: 'Energy isolation', weight: 35,
      hint: 'Turn the main isolator to OFF and lock it before fitting or removing a drill.' },
    { id: 'chuckkey', short: 'Chuck key', label: 'Remove chuck key from chuck', skill: 'Hand tool control', weight: 20,
      hint: 'Take the chuck key out of the chuck and put it in its holder. A loose key can become a projectile.' },
    { id: 'guard', short: 'Guard', label: 'Close belt guard', skill: 'Machine guarding', weight: 15,
      hint: 'Close the belt and pulley guard so no moving parts are exposed.' },
    { id: 'visual', short: 'Visual', label: 'Visual check of drill, table and column', skill: 'Pre-start inspection', weight: 15,
      hint: 'Check the drill bit for wear or damage; check table height and clamping; check column for cracks.' },
    { id: 'oil', short: 'Oil', label: 'Check lubrication points', skill: 'Maintenance check', weight: 10,
      hint: 'Oil the spindle and table slide; check coolant level if fitted.' },
    { id: 'estop', short: 'E-stop', label: 'Test emergency stop', skill: 'Safety device test', weight: 5,
      hint: 'Press the E-stop and confirm the spindle stops and power is cut.' }
  ]
};