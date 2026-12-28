import * as THREE from 'three';

// Machine model builders. Each returns a THREE.Group sitting on the floor (y=0),
// centred on the origin, front face toward +Z (the camera).

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function cyl(r, h, mat, x, y, z, axis) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), mat);
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// ---- LATHE: long bed, headstock + chuck on left, tailstock right, tool post, legs ----
export function buildLatheModel(mats) {
  const { steelDark, steelMid, steelLight, painted, rubber } = mats;
  const g = new THREE.Group();
  // legs / cabinet base
  g.add(box(1.7, 0.7, 0.45, painted, 0, 0.35, 0));
  g.add(box(1.8, 0.1, 0.55, steelDark, 0, 0.74, 0));
  // long bed
  g.add(box(1.8, 0.16, 0.34, steelDark, 0, 0.87, 0));
  // headstock (left, tall)
  g.add(box(0.34, 0.62, 0.42, steelMid, -0.72, 1.22, 0));
  // chuck on headstock
  g.add(cyl(0.17, 0.14, steelLight, -0.5, 1.2, 0, 'x'));
  // chuck jaws (3 small blocks)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(box(0.05, 0.05, 0.05, steelLight, -0.5, 1.2 + Math.sin(a) * 0.1, Math.cos(a) * 0.1));
  }
  // chuck guard (hinged cover over chuck)
  g.add(box(0.42, 0.4, 0.06, painted, -0.5, 1.35, 0.22));
  // tailstock (right)
  g.add(box(0.2, 0.34, 0.3, steelMid, 0.62, 1.05, 0));
  g.add(cyl(0.04, 0.12, steelLight, 0.48, 1.05, 0, 'x'));
  // tool post + compound slide
  g.add(box(0.22, 0.12, 0.22, steelDark, 0.12, 1.02, 0));
  g.add(box(0.1, 0.16, 0.1, steelLight, 0.12, 1.14, 0));
  // carriage handwheel
  g.add(cyl(0.09, 0.04, steelLight, 0.12, 1.0, 0.24, 'z'));
  // feed / apron levers (left of carriage)
  g.add(box(0.05, 0.18, 0.05, steelLight, -0.1, 1.02, 0.2));
  // control panel on headstock front
  g.add(box(0.22, 0.16, 0.04, rubber, -0.72, 1.3, 0.22));
  return g;
}

// ---- DRILL: base, column, table, spindle head, belt guard, chuck key ----
export function buildDrillModel(mats) {
  const { steelDark, steelMid, steelLight, painted, rubber } = mats;
  const g = new THREE.Group();
  // heavy base
  g.add(box(0.7, 0.14, 0.6, steelDark, 0, 0.07, 0));
  // column
  g.add(cyl(0.09, 1.9, steelMid, -0.1, 1.0, -0.05));
  // table (with T-slots suggestion)
  g.add(box(0.5, 0.08, 0.42, steelDark, 0.1, 0.95, 0.02));
  // table clamp bracket
  g.add(box(0.14, 0.2, 0.16, steelMid, -0.1, 0.88, -0.02));
  // head casting on top of column
  g.add(box(0.5, 0.34, 0.4, steelMid, 0.06, 1.95, 0));
  // belt guard on top
  g.add(box(0.4, 0.22, 0.3, painted, -0.02, 2.2, -0.02));
  // spindle quill
  g.add(cyl(0.05, 0.34, steelLight, 0.18, 1.66, 0.02));
  // drill chuck
  g.add(cyl(0.07, 0.14, steelLight, 0.18, 1.46, 0.02));
  // drill bit
  g.add(cyl(0.015, 0.16, steelLight, 0.18, 1.33, 0.02));
  // feed handles (3-spoke capstan)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(box(0.04, 0.04, 0.22, steelLight, 0.06 + Math.cos(a) * 0.12, 1.86, Math.sin(a) * 0.12));
  }
  // motor at back
  g.add(cyl(0.13, 0.28, steelDark, -0.02, 2.02, -0.2, 'z'));
  // control box
  g.add(box(0.14, 0.18, 0.1, rubber, 0.34, 1.8, 0.12));
  return g;
}

// ---- GRINDER: stand, motor, two wheels, guards, tool rests, eye shields ----
export function buildGrinderModel(mats) {
  const { steelDark, steelMid, steelLight, painted } = mats;
  const g = new THREE.Group();
  // pedestal stand
  g.add(box(0.5, 0.08, 0.4, steelDark, 0, 0.04, 0));
  g.add(box(0.16, 1.0, 0.16, steelMid, 0, 0.54, 0));
  g.add(box(0.36, 0.06, 0.28, steelDark, 0, 1.06, 0));
  // motor housing
  g.add(box(0.6, 0.24, 0.26, steelMid, 0, 1.22, 0));
  // left wheel + guard
  g.add(cyl(0.2, 0.06, steelLight, -0.34, 1.22, 0, 'x'));
  g.add(box(0.28, 0.42, 0.34, painted, -0.34, 1.28, 0));
  // right wheel + guard
  g.add(cyl(0.2, 0.06, steelLight, 0.34, 1.22, 0, 'x'));
  g.add(box(0.28, 0.42, 0.34, painted, 0.34, 1.28, 0));
  // tool rests (in front, at wheel centre height)
  g.add(box(0.16, 0.03, 0.14, steelDark, -0.34, 1.04, 0.2));
  g.add(box(0.16, 0.03, 0.14, steelDark, 0.34, 1.04, 0.2));
  // eye shields on stalks
  g.add(box(0.02, 0.2, 0.02, steelLight, -0.34, 1.42, 0.16));
  g.add(box(0.24, 0.14, 0.02, painted, -0.34, 1.5, 0.16));
  g.add(box(0.02, 0.2, 0.02, steelLight, 0.34, 1.42, 0.16));
  g.add(box(0.24, 0.14, 0.02, painted, 0.34, 1.5, 0.16));
  // switch box
  g.add(box(0.1, 0.14, 0.08, steelDark, 0.2, 1.0, 0.16));
  return g;
}

// ---- MOULDER: injection moulding machine (Windsor-50) ----
// Horizontal clamp unit on a machine base, tall hopper with sloping feed throat,
// barrel with visible heater bands, nozzle against a fixed platen, moving platen on
// tie bars, big toggle clamp at the far end, safety gate in front, control panel on
// the side, shot-size and tonnage plate on the front. Nothing floats.
export function buildMoulderModel(mats) {
  const { steelDark, steelMid, steelLight, painted } = mats;
  const rubber = mats.rubber || painted;
  const heaterMat = new THREE.MeshStandardMaterial({ color: 0xb84a2a, metalness: 0.3, roughness: 0.6, emissive: 0x3a1208, emissiveIntensity: 0.15 });
  const g = new THREE.Group();
  // machine base (grounded)
  g.add(box(2.3, 0.45, 0.95, steelDark, 0, 0.225, 0));
  g.add(box(2.4, 0.06, 1.05, steelMid, 0, 0.03, 0));
  // fixed platen (injection side, right of centre)
  g.add(box(0.14, 0.85, 0.72, steelMid, 0.45, 0.9, 0));
  // moving platen
  g.add(box(0.14, 0.75, 0.62, steelMid, -0.15, 0.85, 0));
  // tie bars (4) connecting platens, grounded through platens
  for (const [ty, tz] of [[0.55, 0.22], [0.55, -0.22], [1.1, 0.22], [1.1, -0.22]]) {
    g.add(cyl(0.04, 1.15, steelLight, -0.35, ty, tz, 'x'));
  }
  // toggle clamp mechanism at far (left) end
  g.add(box(0.4, 0.7, 0.55, steelMid, -0.85, 0.85, 0));
  g.add(box(0.12, 0.55, 0.14, steelLight, -0.85, 1.35, 0.22));
  g.add(cyl(0.09, 0.5, steelLight, -0.85, 1.35, 0)); // hydraulic cylinder on top
  g.add(box(0.22, 0.08, 0.22, steelMid, -0.85, 1.62, 0));
  // barrel support bracket (grounded to base)
  g.add(box(0.18, 0.45, 0.24, steelMid, 0.95, 0.45, 0));
  // barrel (horizontal, injection unit on right)
  g.add(cyl(0.13, 0.95, steelMid, 0.95, 0.85, 0, 'x'));
  // heater bands (4 visible rings)
  for (let i = 0; i < 4; i++) {
    g.add(cyl(0.145, 0.07, heaterMat, 0.6 + i * 0.23, 0.85, 0, 'x'));
  }
  // nozzle against fixed platen
  g.add(cyl(0.045, 0.16, steelLight, 0.5, 0.85, 0, 'x'));
  // hopper (tall) on top of barrel
  g.add(box(0.34, 0.55, 0.34, steelDark, 1.0, 1.35, 0));
  g.add(box(0.38, 0.07, 0.38, steelMid, 1.0, 1.64, 0));
  // sloping feed throat (connects hopper to barrel)
  g.add(box(0.2, 0.28, 0.2, steelMid, 0.95, 1.05, 0));
  // safety gate in front of clamp
  g.add(box(1.3, 0.72, 0.05, painted, -0.15, 0.85, 0.48));
  g.add(box(1.3, 0.06, 0.06, steelLight, -0.15, 1.22, 0.48));
  g.add(box(1.3, 0.06, 0.06, steelLight, -0.15, 0.49, 0.48));
  g.add(box(0.06, 0.72, 0.06, steelLight, -0.78, 0.85, 0.48));
  g.add(box(0.06, 0.72, 0.06, steelLight, 0.48, 0.85, 0.48));
  // ejector pins (grounded under moving platen)
  for (const ex of [-0.3, -0.1, 0.05]) {
    g.add(cyl(0.015, 0.18, steelLight, ex, 0.5, 0.2));
  }
  // control panel on side
  g.add(box(0.38, 0.42, 0.1, steelDark, 1.18, 1.0, 0.48));
  g.add(box(0.3, 0.22, 0.02, rubber, 1.18, 1.08, 0.54));
  g.add(box(0.08, 0.08, 0.04, steelLight, 1.05, 1.0, 0.54));
  g.add(box(0.08, 0.08, 0.04, steelLight, 1.31, 1.0, 0.54));
  // shot-size and tonnage plate on front
  g.add(box(0.55, 0.14, 0.03, steelLight, 0, 0.42, 0.49));
  g.add(box(0.4, 0.02, 0.02, rubber, 0, 0.4, 0.505));
  return g;
}

// ---- PRESS BRAKE: hydraulic press brake (HMT-PB60) ----
// Two tall C-shaped side frames with a wide open gap, long upper ram with a punch
// across the full width, straight lower bed with a V-die, two cylinders on top,
// back gauge behind the die, light curtain posts at each end of the opening, foot
// pedal at the base, control pendant on one side. Long and wide, not small or boxy.
export function buildBrakeModel(mats) {
  const { steelDark, steelMid, steelLight, painted } = mats;
  const rubber = mats.rubber || painted;
  const safetyMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.2, roughness: 0.5 });
  const g = new THREE.Group();
  // base (grounded, wide)
  g.add(box(2.9, 0.18, 1.0, steelDark, 0, 0.09, 0));
  g.add(box(3.0, 0.06, 1.1, steelMid, 0, 0.03, 0));
  // left C-shaped side frame
  g.add(box(0.22, 1.75, 0.38, steelMid, -1.25, 0.95, -0.25)); // back column
  g.add(box(0.22, 0.26, 0.95, steelMid, -1.25, 1.75, 0.12));   // top arm
  g.add(box(0.22, 0.16, 0.85, steelMid, -1.25, 0.3, 0.05));    // bottom arm
  // right C-shaped side frame
  g.add(box(0.22, 1.75, 0.38, steelMid, 1.25, 0.95, -0.25));
  g.add(box(0.22, 0.26, 0.95, steelMid, 1.25, 1.75, 0.12));
  g.add(box(0.22, 0.16, 0.85, steelMid, 1.25, 0.3, 0.05));
  // top beam / crown connecting frames
  g.add(box(2.6, 0.32, 0.5, steelDark, 0, 1.75, -0.2));
  g.add(box(2.62, 0.06, 0.52, steelMid, 0, 1.92, -0.2));
  // two hydraulic cylinders on top
  g.add(cyl(0.1, 0.42, steelLight, -0.6, 2.0, -0.2));
  g.add(cyl(0.1, 0.42, steelLight, 0.6, 2.0, -0.2));
  g.add(box(0.24, 0.07, 0.24, steelMid, -0.6, 2.23, -0.2));
  g.add(box(0.24, 0.07, 0.24, steelMid, 0.6, 2.23, -0.2));
  // upper ram (long, full width)
  g.add(box(2.5, 0.2, 0.38, steelLight, 0, 1.35, 0.1));
  // punch tooling under ram
  g.add(box(2.4, 0.09, 0.14, steelLight, 0, 1.22, 0.1));
  // lower bed (straight, full width)
  g.add(box(2.5, 0.26, 0.62, steelMid, 0, 0.4, 0.0));
  // V-die on bed
  g.add(box(2.3, 0.12, 0.16, steelDark, 0, 0.57, 0.1));
  g.add(box(2.3, 0.06, 0.06, steelLight, 0, 0.64, 0.1));
  // back gauge behind the die
  g.add(box(2.2, 0.32, 0.09, steelLight, 0, 0.72, -0.32));
  g.add(box(0.12, 0.32, 0.2, steelMid, -0.9, 0.62, -0.22));
  g.add(box(0.12, 0.32, 0.2, steelMid, 0.9, 0.62, -0.22));
  // light curtain posts at each end of opening
  g.add(box(0.07, 1.15, 0.07, safetyMat, -1.0, 0.68, 0.42));
  g.add(box(0.07, 1.15, 0.07, safetyMat, 1.0, 0.68, 0.42));
  g.add(box(2.0, 0.05, 0.05, safetyMat, 0, 1.2, 0.42));
  // foot pedal at base (front)
  g.add(box(0.48, 0.04, 0.34, steelMid, 0, 0.08, 0.72));
  g.add(box(0.55, 0.03, 0.4, steelDark, 0, 0.04, 0.72));
  // ribbed top on pedal
  for (let i = -4; i <= 4; i++) g.add(box(0.02, 0.015, 0.34, steelLight, i * 0.055, 0.105, 0.72));
  // control pendant on right side
  g.add(box(0.09, 1.05, 0.09, steelMid, 1.38, 0.58, 0.5));
  g.add(box(0.28, 0.34, 0.14, steelDark, 1.38, 1.12, 0.5));
  g.add(box(0.22, 0.2, 0.02, rubber, 1.38, 1.14, 0.58));
  g.add(box(0.06, 0.06, 0.04, steelLight, 1.28, 1.0, 0.58));
  g.add(box(0.06, 0.06, 0.04, steelLight, 1.48, 1.0, 0.58));
  return g;
}

export const MACHINE_BUILDERS = {
  press: null, // press is built in scene.js (the reference build)
  lathe: buildLatheModel,
  drill: buildDrillModel,
  grinder: buildGrinderModel,
  moulder: buildMoulderModel,
  brake: buildBrakeModel,
};
