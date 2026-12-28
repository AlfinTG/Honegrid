import { machine as press } from './press.js';
import { machine as lathe } from './lathe.js';
import { machine as drill } from './drill.js';
import { machine as grinder } from './grinder.js';
import { machine as moulder } from './moulder.js';
import { machine as brake } from './brake.js';

export const MACHINES = [press, lathe, drill, grinder, moulder, brake];
export const MACHINE_MAP = Object.fromEntries(MACHINES.map((m) => [m.id, m]));
export function getMachine(id) { return MACHINE_MAP[id] || MACHINES[0]; }