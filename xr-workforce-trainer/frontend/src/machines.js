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

function textTexture(text, w, h, bg, fg, fontSize, bold) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = fg; ctx.font = (bold ? 'bold ' : '') + fontSize + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, w/2, h/2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function hazardTexture(w, h) {
  if (typeof document === 'undefined') return null;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9a441'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1a1a1a';
  const step = 16;
  for (let i = -h; i < w + h; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.lineTo(i + h - step, h); ctx.lineTo(i - step, 0); ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function nameplate(g, mats, text, x, y, z, rotY) {
  const _npTex = textTexture(text, 256, 96, '#c8cdd4', '#1a1a1a', 28, true);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.85, roughness: 0.3, ...(_npTex ? { map: _npTex } : {}) });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.02), plateMat);
  plate.position.set(x, y, z);
  if (rotY) plate.rotation.y = rotY;
  plate.castShadow = true; g.add(plate);
  // rivets
  const rivetMat = mats.steelLight || new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.9, roughness: 0.25 });
  for (const [rx, ry] of [[-0.13, 0.045], [0.13, 0.045], [-0.13, -0.045], [0.13, -0.045]]) {
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8), rivetMat);
    rivet.rotation.x = Math.PI / 2;
    rivet.position.set(x + rx, y + ry, z + 0.015);
    if (rotY) rivet.rotation.y = rotY;
    g.add(rivet);
  }
}
function warningLabel(g, mats, text, x, y, z, rotY) {
  const _wlTex = textTexture(text, 256, 96, '#9a1a1a', '#ffffff', 22, true);
  const mat = new THREE.MeshStandardMaterial({ color: 0x9a1a1a, metalness: 0.2, roughness: 0.55, ...(_wlTex ? { map: _wlTex } : {}) });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.09), mat);
  label.position.set(x, y, z);
  if (rotY) label.rotation.y = rotY;
  g.add(label);
}
function bolts(g, mats, positions) {
  const boltMat = mats.steelLight || new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.9, roughness: 0.25 });
  for (const [x, y, z] of positions) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 8), boltMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(x, y, z);
    g.add(bolt);
  }
}
function hazardTape(g, mats, x, y, z, w, h, rotY) {
  const _htTex = hazardTexture(128, 32);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.3, roughness: 0.5, ...(_htTex ? { map: _htTex } : {}) });
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  tape.position.set(x, y, z);
  if (rotY) tape.rotation.y = rotY;
  g.add(tape);
}
function hose(g, mats, points) {
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.1, roughness: 0.9 });
  const pts = points.map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.TubeGeometry(curve, Math.max(6, points.length * 2), 0.022, 8, false);
  const m = new THREE.Mesh(tube, hoseMat);
  m.castShadow = true;
  g.add(m);
}



function edgeWear(g, mats, bw, bd) {
  const wearMat = new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.1, roughness: 0.85 });
  const rustMat = new THREE.MeshStandardMaterial({ color: 0x5a4a3a, metalness: 0.3, roughness: 0.85 });
  // darker edge strips on base top
  g.add(box(bw, 0.02, 0.06, wearMat, 0, 0.01, bd / 2 - 0.03));
  g.add(box(bw, 0.02, 0.06, wearMat, 0, 0.01, -bd / 2 + 0.03));
  g.add(box(0.06, 0.02, bd, wearMat, bw / 2 - 0.03, 0.01, 0));
  g.add(box(0.06, 0.02, bd, wearMat, -bw / 2 + 0.03, 0.01, 0));
  // small rust scuff on base top
  g.add(box(0.18, 0.015, 0.12, rustMat, bw * 0.25, 0.02, bd * 0.15));
}

// ---- LATHE: long bed, headstock + chuck on left, tailstock right, tool post, legs ----
export function buildLatheModel(mats) {
  const { steelDark, steelMid, steelLight, painted, rubber } = mats;
  const g = new THREE.Group();
  // short cast base / cabinet
  g.add(box(1.9, 0.35, 0.6, steelDark, 0, 0.175, 0));
  g.add(box(2.0, 0.1, 0.7, steelMid, 0, 0.05, 0));
  g.add(box(1.85, 0.06, 0.55, steelMid, 0, 0.36, 0));
  // bed
  g.add(box(1.8, 0.18, 0.26, steelDark, 0, 0.55, 0));
  // coolant tray under bed
  g.add(box(1.85, 0.06, 0.4, steelMid, 0, 0.38, 0));
  // headstock (left, tall)
  g.add(box(0.36, 1.5, 0.34, steelMid, -0.72, 1.35, 0));
  g.add(box(0.38, 0.12, 0.46, steelLight, -0.72, 2.12, 0));
  // 3-jaw chuck
  g.add(cyl(0.18, 0.16, steelLight, -0.48, 1.35, 0, 'x'));
  g.add(cyl(0.06, 0.2, steelLight, -0.42, 1.35, 0, 'x'));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(box(0.06, 0.06, 0.12, steelLight, -0.44, 1.35 + Math.sin(a) * 0.12, Math.cos(a) * 0.12));
  }
  // chuck guard
  g.add(box(0.44, 0.45, 0.06, painted, -0.5, 1.55, 0.24));
  // tailstock (right)
  g.add(box(0.24, 0.55, 0.26, steelMid, 0.62, 0.95, 0));
  g.add(box(0.26, 0.1, 0.34, steelLight, 0.62, 1.23, 0));
  g.add(cyl(0.04, 0.22, steelLight, 0.48, 0.95, 0, 'x'));
  // tailstock handwheel
  g.add(cyl(0.1, 0.04, steelLight, 0.72, 0.95, 0.2, 'z'));
  g.add(cyl(0.025, 0.06, steelLight, 0.72, 0.95, 0.2, 'x'));
  // carriage + cross slide
  g.add(box(0.26, 0.14, 0.28, steelDark, 0.1, 0.72, 0));
  g.add(box(0.18, 0.1, 0.22, steelMid, 0.1, 0.82, 0));
  // tool post
  g.add(box(0.1, 0.18, 0.1, steelLight, 0.1, 0.9, 0));
  g.add(box(0.06, 0.04, 0.06, steelLight, 0.1, 0.99, 0.06));
  // carriage handwheel
  g.add(cyl(0.09, 0.04, steelLight, 0.1, 0.72, 0.22, 'z'));
  // feed / apron levers
  g.add(box(0.05, 0.2, 0.05, steelLight, -0.12, 0.72, 0.18));
  // lead screw and feed rod along bed
  g.add(cyl(0.025, 1.7, steelLight, 0, 0.42, 0.12, 'x'));
  g.add(cyl(0.02, 1.7, steelLight, 0, 0.38, -0.12, 'x'));
  // control panel on headstock front
  g.add(box(0.26, 0.4, 0.05, rubber, -0.72, 1.45, 0.24));
  g.add(box(0.1, 0.1, 0.02, steelLight, -0.78, 1.35, 0.26));
  g.add(box(0.1, 0.1, 0.02, steelLight, -0.66, 1.35, 0.26));
  g.add(cyl(0.04, 0.05, new THREE.MeshStandardMaterial({ color: 0xc0392b, metalness: 0.2, roughness: 0.5 }), -0.72, 1.25, 0.26));
  // bed feet / support
  for (const x of [-0.6, 0.0, 0.6]) {
    g.add(box(0.12, 0.12, 0.12, steelMid, x, 0.38, 0));
  }
  edgeWear(g, mats, 1.9, 0.6);
  // detail
  nameplate(g, mats, 'HMT-NH26', -0.72, 1.75, 0.24, 0);
  warningLabel(g, mats, 'DANGER', -0.72, 1.2, 0.22, 0);
  warningLabel(g, mats, 'CAUTION', -0.72, 0.9, 0.22, 0);
  bolts(g, mats, [[-0.6,0.38,0.18],[0.6,0.38,0.18],[0,0.38,-0.18],[-0.3,0.55,0.18],[0.3,0.55,0.18]]);
  hose(g, mats, [[-0.72,0.5,0.24],[-0.72,0.35,0.22],[-0.4,0.3,0.2],[0.0,0.32,0.18],[0.4,0.35,0.18]]);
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
  edgeWear(g, mats, 0.45, 0.45);
  // detail
  nameplate(g, mats, 'BFW-40', -0.1, 0.85, 0.24, 0);
  warningLabel(g, mats, 'DANGER', 0.34, 1.95, 0.17, 0);
  warningLabel(g, mats, 'CAUTION', -0.1, 1.5, 0.04, 0);
  bolts(g, mats, [[-0.1,0.88,-0.02],[0.1,0.88,-0.02],[0.34,1.7,0.12]]);
  hose(g, mats, [[-0.02,2.02,-0.34],[0.1,1.6,-0.25],[0.2,1.2,-0.18],[0.3,0.95,-0.1],[0.34,0.9,0.05]]);
  return g;
}

// ---- GRINDER: stand, motor, two wheels, guards, tool rests, eye shields ----
export function buildGrinderModel(mats) {
  const { steelDark, steelMid, steelLight, painted } = mats;
  const g = new THREE.Group();
  // pedestal
  g.add(box(0.55, 0.08, 0.45, steelDark, 0, 0.04, 0));
  g.add(box(0.18, 0.95, 0.18, steelMid, 0, 0.52, 0));
  g.add(box(0.4, 0.06, 0.32, steelDark, 0, 1.0, 0));
  // motor housing
  g.add(box(0.62, 0.26, 0.28, steelMid, 0, 1.18, 0));
  // left wheel + round guard
  g.add(cyl(0.2, 0.06, steelLight, -0.34, 1.18, 0, 'x'));
  g.add(cyl(0.24, 0.1, painted, -0.34, 1.18, 0, 'x'));
  // right wheel + round guard
  g.add(cyl(0.2, 0.06, steelLight, 0.34, 1.18, 0, 'x'));
  g.add(cyl(0.24, 0.1, painted, 0.34, 1.18, 0, 'x'));
  // work rests (in front)
  g.add(box(0.18, 0.03, 0.16, steelDark, -0.34, 1.0, 0.22));
  g.add(box(0.18, 0.03, 0.16, steelDark, 0.34, 1.0, 0.22));
  // coolant nozzle (left)
  g.add(cyl(0.02, 0.18, steelLight, -0.2, 1.1, 0.2, 'z'));
  g.add(cyl(0.015, 0.06, steelLight, -0.2, 1.2, 0.2, 'x'));
  // eye shield on stalk (right)
  g.add(box(0.02, 0.22, 0.02, steelLight, 0.34, 1.36, 0.18));
  g.add(box(0.26, 0.16, 0.02, painted, 0.34, 1.44, 0.18));
  // switch box
  g.add(box(0.1, 0.14, 0.08, steelDark, 0.22, 1.0, 0.16));
  // top guard / motor cover
  g.add(box(0.66, 0.06, 0.3, painted, 0, 1.32, 0));
  edgeWear(g, mats, 0.55, 0.45);
  // detail
  nameplate(g, mats, 'BFW-40G', 0, 1.05, 0.18, 0);
  warningLabel(g, mats, 'DANGER', -0.34, 1.18, 0.24, 0);
  warningLabel(g, mats, 'EYE', 0.34, 1.18, 0.24, 0);
  bolts(g, mats, [[-0.34,1.0,0.18],[0.34,1.0,0.18],[0,1.0,0.14]]);
  hose(g, mats, [[-0.2,1.2,0.2],[-0.1,1.0,0.2],[0.05,0.95,0.19],[0.15,0.98,0.18],[0.22,1.0,0.16]]);
  return g;
}
export function buildMoulderModel(mats) {
  const { steelDark, steelMid, steelLight, painted } = mats;
  const rubber = mats.rubber || painted;
  const heaterMat = new THREE.MeshStandardMaterial({ color: 0xb84a2a, metalness: 0.3, roughness: 0.6, emissive: 0x3a1208, emissiveIntensity: 0.15 });
  const guardMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.1, roughness: 0.4, transparent: true, opacity: 0.06, depthWrite: false });
  const safetyMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.2, roughness: 0.5 });
  const g = new THREE.Group();
  // heavy base, cut down to a short plinth (~0.3 m)
  g.add(box(2.2, 0.3, 1.1, steelDark, 0, 0.15, 0));
  g.add(box(2.3, 0.1, 1.2, steelMid, 0, 0.05, 0));
  g.add(box(2.0, 0.08, 1.0, steelMid, 0, 0.32, 0));
  // clamp unit: fixed platen (tall)
  g.add(box(0.26, 2.0, 0.95, steelMid, -0.65, 1.4, 0));
  // moving platen
  g.add(box(0.26, 1.9, 0.9, steelMid, 0.35, 1.56, 0));
  // mould halves (visible through guard)
  g.add(box(0.3, 1.3, 0.78, steelLight, -0.25, 1.56, 0));
  g.add(box(0.3, 1.3, 0.78, steelLight, 0.15, 1.56, 0));
  g.add(box(0.04, 1.1, 0.8, steelDark, -0.05, 1.45, 0));
  // four tie bars (visible)
  for (const [ty, tz] of [[0.7, 0.3], [0.7, -0.3], [1.9, 0.3], [1.9, -0.3]]) {
    g.add(cyl(0.055, 1.0, steelLight, -0.15, ty, tz, 'x'));
  }
  // top and bottom clamp beams
  g.add(box(1.0, 0.14, 0.16, steelMid, -0.15, 2.02, 0.3));
  g.add(box(1.0, 0.14, 0.16, steelMid, -0.15, 2.02, -0.3));
  g.add(box(1.0, 0.14, 0.16, steelMid, -0.15, 0.9, 0.3));
  g.add(box(1.0, 0.14, 0.16, steelMid, -0.15, 0.9, -0.3));
  // hydraulic clamping cylinder at rear
  g.add(cyl(0.14, 0.85, steelLight, 0.63, 1.4, 0, 'x'));
  g.add(box(0.2, 0.28, 0.28, steelMid, 1.07, 1.4, 0));
  // toggle guard over cylinder
  g.add(box(0.85, 0.35, 0.45, steelMid, 0.65, 1.6, 0));
  g.add(box(0.85, 0.07, 0.45, steelLight, 0.65, 1.8, 0));
  // transparent safety gate over mould area (front), very light
  const guardPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), guardMat);
  guardPlane.position.set(-0.15, 1.45, 0.5);
  g.add(guardPlane);
  // gate frame
  g.add(box(1.0, 0.08, 0.08, safetyMat, -0.15, 1.93, 0.5));
  g.add(box(1.0, 0.08, 0.08, safetyMat, -0.15, 0.9, 0.5));
  g.add(box(0.08, 1.4, 0.08, safetyMat, -0.62, 1.45, 0.5));
  g.add(box(0.08, 1.4, 0.08, safetyMat, 0.32, 1.45, 0.5));
  for (let i = -3; i <= 3; i++) g.add(box(0.015, 1.3, 0.015, safetyMat, -0.15 + i * 0.14, 1.45, 0.5));
  // gate safety switch
  g.add(box(0.1, 0.1, 0.05, steelLight, 0.26, 1.85, 0.54));
  g.add(cyl(0.025, 0.04, new THREE.MeshStandardMaterial({ color: 0xc0392b, metalness: 0.2, roughness: 0.5 }), 0.26, 1.79, 0.54));
  // injection unit carriage on linear guides
  g.add(cyl(0.04, 1.6, steelLight, 0.5, 0.45, 0.22, 'x'));
  g.add(cyl(0.04, 1.6, steelLight, 0.5, 0.45, -0.22, 'x'));
  g.add(box(1.6, 0.12, 0.5, steelMid, 0.5, 0.4, 0));
  // injection barrel (thicker)
  g.add(cyl(0.13, 1.5, steelMid, 0.5, 1.35, 0, 'x'));
  // heater bands
  for (let i = 0; i < 5; i++) {
    g.add(cyl(0.15, 0.08, heaterMat, -0.15 + i * 0.3, 1.35, 0, 'x'));
  }
  // nozzle touching fixed platen
  g.add(cyl(0.045, 0.22, steelLight, -0.4, 1.35, 0, 'x'));
  g.add(cyl(0.03, 0.08, steelLight, -0.52, 1.35, 0, 'x'));
  // barrel support
  g.add(box(0.22, 0.5, 0.28, steelMid, 0.65, 0.5, 0));
  // hopper with visible throat and proper cone (bigger, on top)
  g.add(box(0.22, 0.3, 0.22, steelMid, 0.3, 1.12, 0));
  g.add(box(0.42, 0.45, 0.42, steelDark, 0.3, 1.42, 0));
  g.add(box(0.5, 0.08, 0.5, steelMid, 0.3, 1.66, 0));
  g.add(box(0.14, 0.2, 0.14, steelLight, 0.3, 1.8, 0));
  // control panel at operator height (taller, wider)
  g.add(box(0.46, 0.85, 0.2, steelDark, 1.4, 1.15, 0.45));
  g.add(box(0.34, 0.4, 0.02, rubber, 1.4, 1.22, 0.56));
  g.add(box(0.09, 0.09, 0.05, steelLight, 1.27, 1.1, 0.56));
  g.add(box(0.09, 0.09, 0.05, steelLight, 1.53, 1.1, 0.56));
  g.add(cyl(0.045, 0.06, new THREE.MeshStandardMaterial({ color: 0xc0392b, metalness: 0.2, roughness: 0.5 }), 1.4, 1.0, 0.56));
  // rear oil tank and guard
  g.add(box(1.1, 0.6, 0.4, steelDark, 0.65, 0.8, -0.78));
  g.add(box(1.15, 0.08, 0.45, steelMid, 0.65, 0.05, -0.78));
  g.add(box(0.09, 0.6, 0.09, steelLight, 0.2, 0.8, -0.6));
  g.add(box(0.09, 0.6, 0.09, steelLight, 1.1, 0.8, -0.6));
  // name plate
  g.add(box(0.55, 0.14, 0.03, steelLight, -0.65, 0.48, 0.5));
  edgeWear(g, mats, 2.2, 1.1);
  // detail
  nameplate(g, mats, 'HMT-MP80', 1.4, 1.6, 0.56, 0);
  warningLabel(g, mats, 'DANGER', -0.15, 0.6, 0.5, 0);
  warningLabel(g, mats, 'CAUTION', -0.15, 1.9, 0.5, 0);
  bolts(g, mats, [[-0.65,0.32,0.5],[0.3,0.32,0.5],[1.4,0.8,0.56]]);
  hose(g, mats, [[0.3,1.7,0.14],[0.5,1.3,0.18],[0.8,0.8,0.28],[1.1,0.6,0.38],[1.3,0.85,0.42],[1.4,1.0,0.45]]);
  hazardTape(g, mats, -0.15, 0.5, 0.5, 1.0, 0.08, 0);
  hazardTape(g, mats, -0.15, 1.95, 0.5, 1.0, 0.08, 0);
  g.scale.y = 1.1;
  g.updateMatrixWorld(true, true);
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
  // ram guides (shoes) at both ends
  g.add(box(0.2, 0.38, 0.34, steelMid, -1.15, 1.52, 0.1));
  g.add(box(0.2, 0.38, 0.34, steelMid, 1.15, 1.52, 0.1));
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
  // V-die on bed with a centre opening
  g.add(box(1.05, 0.12, 0.16, steelDark, -0.62, 0.57, 0.1));
  g.add(box(1.05, 0.12, 0.16, steelDark, 0.62, 0.57, 0.1));
  g.add(box(1.05, 0.06, 0.06, steelLight, -0.62, 0.64, 0.1));
  g.add(box(1.05, 0.06, 0.06, steelLight, 0.62, 0.64, 0.1));
  // back gauge behind the die
  g.add(box(2.2, 0.32, 0.09, steelLight, 0, 0.72, -0.32));
  g.add(box(0.12, 0.32, 0.2, steelMid, -0.9, 0.62, -0.22));
  g.add(box(0.12, 0.32, 0.2, steelMid, 0.9, 0.62, -0.22));
  // side gauge on the right of the bed
  g.add(box(0.06, 0.28, 0.4, steelLight, 1.18, 0.62, 0.0));
  g.add(box(0.18, 0.06, 0.4, steelMid, 1.18, 0.48, 0.0));
  // light curtain: two poles with a visible plane of thin beams between them
  g.add(box(0.07, 1.15, 0.07, safetyMat, -1.0, 0.68, 0.42));
  g.add(box(0.07, 1.15, 0.07, safetyMat, 1.0, 0.68, 0.42));
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.1, roughness: 0.4, transparent: true, opacity: 0.35 });
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.05), curtainMat)).position.set(0, 0.68, 0.42);
  for (let i = -9; i <= 9; i++) g.add(box(0.012, 1.05, 0.012, safetyMat, i * 0.1, 0.68, 0.42));
  // foot pedal at base (front), hinged plate
  g.add(box(0.55, 0.05, 0.42, steelDark, 0, 0.04, 0.72));
  g.add(cyl(0.03, 0.5, steelLight, -0.24, 0.09, 0.72, 'x'));
  g.add(cyl(0.03, 0.5, steelLight, 0.24, 0.09, 0.72, 'x'));
  const pedalPlate = box(0.46, 0.04, 0.34, steelMid, 0, 0.1, 0.78);
  pedalPlate.rotation.x = -0.22;
  g.add(pedalPlate);
  for (let i = -4; i <= 4; i++) g.add(box(0.02, 0.012, 0.3, steelLight, i * 0.05, 0.12, 0.8));
  // control pendant on right side
  g.add(box(0.09, 1.05, 0.09, steelMid, 1.38, 0.58, 0.5));
  g.add(box(0.28, 0.34, 0.14, steelDark, 1.38, 1.12, 0.5));
  g.add(box(0.22, 0.2, 0.02, rubber, 1.38, 1.14, 0.58));
  g.add(box(0.06, 0.06, 0.04, steelLight, 1.28, 1.0, 0.58));
  g.add(box(0.06, 0.06, 0.04, steelLight, 1.48, 1.0, 0.58));
  // E-stop on the control box
  g.add(cyl(0.045, 0.06, new THREE.MeshStandardMaterial({ color: 0xc0392b, metalness: 0.2, roughness: 0.5 }), 1.38, 0.95, 0.58));
  edgeWear(g, mats, 2.5, 0.62);
  // detail
  nameplate(g, mats, 'HMT-PB60', 1.38, 1.3, 0.58, 0);
  warningLabel(g, mats, 'DANGER', 0, 0.9, 0.31, 0);
  warningLabel(g, mats, 'CAUTION', -0.9, 0.9, 0.49, 0);
  bolts(g, mats, [[-1.0,0.68,0.42],[1.0,0.68,0.42],[-0.9,0.62,-0.22],[0.9,0.62,-0.22],[1.18,0.48,0.0]]);
  hose(g, mats, [[1.38,1.05,0.5],[1.3,0.7,0.5],[1.0,0.45,0.52],[0.6,0.4,0.55],[0.2,0.38,0.6],[0,0.35,0.65]]);
  hazardTape(g, mats, -1.0, 0.68, 0.46, 0.14, 1.05, 0);
  hazardTape(g, mats, 1.0, 0.68, 0.46, 0.14, 1.05, 0);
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
