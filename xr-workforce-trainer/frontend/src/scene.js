// Three.js power-press scene. One scene powers the landing hero and the training drill.
// No external models: all geometry is built in code so the page loads fast and works offline.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { STEP_MAP, STEP_IDS } from './task.js';

const AMBER = 0xf2a03d;

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.65, roughness: 0.45, ...opts });
}

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function labelSprite(text) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);
  const r = 26;
  ctx.fillStyle = 'rgba(9,10,12,0.94)';
  ctx.beginPath(); ctx.roundRect(6, 18, 500, 92, r); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#f2a03d'; ctx.stroke();
  ctx.fillStyle = '#f4f1ea';
  ctx.font = '600 44px Inter, Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66, 460);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const sm = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sp = new THREE.Sprite(sm);
  sp.scale.set(1.32, 0.33, 1);
  sp.renderOrder = 20;
  return sp;
}

function numberSprite(n) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath(); ctx.arc(64, 64, 50, 0, Math.PI * 2);
  ctx.fillStyle = '#f2a03d'; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = '#0a0b0d'; ctx.stroke();
  ctx.fillStyle = '#0a0b0d';
  ctx.font = '700 66px Inter, Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(n), 64, 69);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  sp.scale.set(0.5, 0.5, 1);
  sp.renderOrder = 20;
  return sp;
}

export function createPressScene(canvas, opts = {}) {
  const mode = opts.mode || 'hero';
  const isTrain = mode === 'train';
  const ar = !!opts.ar;
  const onAction = opts.onAction || (() => {});
  const onArFallback = opts.onArFallback || (() => {});
  const onHandStatus = opts.onHandStatus || (() => {});
  const onPlaced = opts.onPlaced || (() => {});

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: ar, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  if (ar) renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.xr.enabled = isTrain;

  const scene = new THREE.Scene();
  if (ar) {
    scene.background = null;
  } else {
    scene.background = new THREE.Color(0x0b141c);
    scene.fog = new THREE.Fog(0x0b141c, 14, 26);
  }

  const camera = new THREE.PerspectiveCamera(ar ? 55 : 38, 1, 0.1, 80);
  if (ar) camera.position.set(0, 1.4, 0);
  else camera.position.set(6.3, 3.9, 7.6);

  const rig = new THREE.Group();
  rig.add(camera);
  scene.add(rig);

  // ---- lights ----
  scene.add(new THREE.HemisphereLight(0xcfe0f5, 0x2a2418, ar ? 0.9 : 1.05));
  const key = new THREE.DirectionalLight(0xfff1dc, ar ? 2.6 : 3.4);
  key.position.set(5.5, 9, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -7; key.shadow.camera.right = 7;
  key.shadow.camera.top = 7; key.shadow.camera.bottom = -7;
  key.shadow.camera.near = 1; key.shadow.camera.far = 26;
  key.shadow.bias = -0.0004;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xf2a03d, 1.4);
  rim.position.set(-6, 4.5, -5);
  scene.add(rim);

  // ---- floor (contact shadow in AR) ----
  let floor = null;
  if (!ar) {
    floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: 0x101d28, metalness: 0.25, roughness: 0.82 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const grid = new THREE.GridHelper(24, 48, 0x26405a, 0x172836);
    grid.position.y = 0.004;
    grid.material.transparent = true;
    grid.material.opacity = 0.55;
    scene.add(grid);
    const dangerRing = new THREE.Mesh(new THREE.RingGeometry(2.85, 2.95, 96), new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.34, side: THREE.DoubleSide }));
    dangerRing.rotation.x = -Math.PI / 2;
    dangerRing.position.set(-0.2, 0.006, 0.1);
    scene.add(dangerRing);
  } else {
    // transparent shadow catcher
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.45 }));
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.receiveShadow = true;
    shadowPlane.position.set(0, 0, -2.0);
    scene.add(shadowPlane);
  }

  // ---- materials ----
  const steelDark = mat(0x3a3f47, { metalness: 0.62, roughness: 0.46 });
  const steelMid = mat(0x59606a, { metalness: 0.55, roughness: 0.48 });
  const steelLight = mat(0xa9b0b9, { metalness: 0.8, roughness: 0.3 });
  const amberPaint = mat(AMBER, { metalness: 0.35, roughness: 0.45 });
  const rubber = mat(0x0d0e10, { metalness: 0.1, roughness: 0.9 });
  const cream = mat(0xe4dccb, { metalness: 0.05, roughness: 0.92 });
  const yellow = mat(0xd9a441, { metalness: 0.3, roughness: 0.5 });

  // ---- press machine (rebuilt: C-frame power press) ----
  const press = new THREE.Group();
  const arScale = ar ? 0.65 : 1;
  press.scale.setScalar(arScale);
  press.position.set(0, 0, ar ? -2.0 : 0);
  scene.add(press);

  // base / plinth
  press.add(box(2.6, 0.28, 1.8, steelDark, 0, 0.14, 0));
  press.add(box(2.8, 0.06, 2.0, steelMid, 0, 0.03, 0));
  // C-frame: two side columns + top crown (C shape)
  press.add(box(0.5, 2.2, 1.4, steelMid, -1.05, 1.38, -0.1));
  press.add(box(0.5, 2.2, 1.4, steelMid, 1.05, 1.38, -0.1));
  press.add(box(2.6, 0.55, 1.4, steelDark, 0, 2.72, -0.1));
  press.add(box(2.64, 0.08, 1.44, amberPaint, 0, 2.44, -0.1));
  // back column
  press.add(box(2.1, 2.0, 0.4, steelDark, 0, 1.3, -0.9));
  // ram
  const ram = box(0.95, 0.7, 0.7, steelMid, 0, 1.9, 0.15);
  press.add(ram);
  press.add(box(1.0, 0.08, 0.76, steelLight, 0, 1.52, 0.15));
  // die + bolster
  press.add(box(1.2, 0.16, 0.95, steelLight, 0, 0.5, 0.2));
  press.add(box(0.8, 0.12, 0.62, steelMid, 0, 0.64, 0.2));
  // workpiece
  press.add(box(0.56, 0.03, 0.4, mat(0xc9ccd1, { metalness: 0.95, roughness: 0.2 }), 0, 0.72, 0.2));
  // pins & springs
  const inspectParts = new THREE.Group();
  for (const [px, pz] of [[-0.44, 0.42], [0.44, 0.42], [-0.44, 0.02], [0.44, 0.02]]) {
    const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 14), amberPaint);
    spring.position.set(px, 0.82, pz); spring.castShadow = true;
    inspectParts.add(spring);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 10), steelLight);
    pin.position.set(px, 0.84, pz + 0.09);
    inspectParts.add(pin);
  }
  press.add(inspectParts);
  // flywheel
  const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.28, 36), steelMid);
  flywheel.rotation.z = Math.PI / 2;
  flywheel.position.set(1.5, 2.15, -0.3);
  flywheel.castShadow = true;
  press.add(flywheel);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 20), amberPaint);
  hub.rotation.z = Math.PI / 2; hub.position.copy(flywheel.position);
  press.add(hub);
  for (let i = 0; i < 4; i++) {
    const spoke = box(0.3, 0.07, 0.95, steelDark, 1.5, 2.15, -0.3);
    spoke.rotation.x = (i * Math.PI) / 4;
    press.add(spoke);
  }
  // warning label (small plane on crown)
  const warnCanvas = document.createElement('canvas');
  warnCanvas.width = 256; warnCanvas.height = 64;
  const wctx = warnCanvas.getContext('2d');
  wctx.fillStyle = '#f2a03d'; wctx.fillRect(0, 0, 256, 64);
  wctx.fillStyle = '#0e1a24'; wctx.font = '700 22px Inter, Arial'; wctx.textAlign = 'center'; wctx.textBaseline = 'middle';
  wctx.fillText('DANGER · ROTATING PARTS', 128, 32);
  const warnTex = new THREE.CanvasTexture(warnCanvas);
  const warnMat = new THREE.MeshBasicMaterial({ map: warnTex });
  const warn = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), warnMat);
  warn.position.set(0, 2.78, 0.56);
  press.add(warn);
  // cable
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 8), rubber);
  cable.position.set(1.4, 0.8, 0.9); cable.rotation.z = 0.4;
  press.add(cable);

  // ---- guard (hinged, with mesh) ----
  const guardPivot = new THREE.Group();
  guardPivot.position.set(0, 1.62, 0.78);
  press.add(guardPivot);
  const meshPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.12), new THREE.MeshStandardMaterial({
    color: 0xff7a36, transparent: true, opacity: 0.32, side: THREE.DoubleSide, metalness: 0.2, roughness: 0.35,
    emissive: 0xff6a2b, emissiveIntensity: 0.18,
  }));
  meshPanel.position.y = -0.56;
  guardPivot.add(meshPanel);
  guardPivot.add(box(1.48, 0.07, 0.07, amberPaint, 0, -0.02, 0));
  guardPivot.add(box(1.48, 0.07, 0.07, amberPaint, 0, -1.12, 0));
  guardPivot.add(box(0.07, 1.16, 0.07, amberPaint, -0.72, -0.56, 0));
  guardPivot.add(box(0.07, 1.16, 0.07, amberPaint, 0.72, -0.56, 0));
  for (let i = 1; i < 4; i++) guardPivot.add(box(0.03, 1.08, 0.03, amberPaint, -0.72 + i * 0.36, -0.56, 0));
  guardPivot.rotation.x = -1.42; // open

  // ---- isolator post (left) ----
  const isoPost = new THREE.Group();
  isoPost.position.set(-1.9, 0, 0.6);
  scene.add(isoPost);
  isoPost.add(box(0.4, 1.25, 0.32, steelDark, 0, 0.62, 0));
  isoPost.add(box(0.48, 0.06, 0.4, steelMid, 0, 1.28, 0));
  const isoLever = new THREE.Group();
  isoLever.position.set(0, 1.28, 0.12);
  isoPost.add(isoLever);
  isoLever.add(box(0.08, 0.5, 0.08, mat(0xd8332a, { metalness: 0.3, roughness: 0.5 }), 0, 0.25, 0));
  isoLever.add(box(0.18, 0.12, 0.12, steelLight, 0, 0, 0));
  // handle knob
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), mat(0x1b1d21, { metalness: 0.4, roughness: 0.4 }));
  knob.position.set(0, 0.52, 0);
  isoLever.add(knob);
  isoLever.rotation.z = 0.35; // ON (up)
  const isoLampMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2a1f, emissiveIntensity: 1.8, roughness: 0.3 });
  const isoLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20), isoLampMat);
  isoLamp.rotation.x = Math.PI / 2; isoLamp.position.set(0, 1.05, 0.2);
  isoPost.add(isoLamp);

  // ---- control cabinet (right) ----
  const ctrlPost = new THREE.Group();
  ctrlPost.position.set(1.9, 0, 0.6);
  scene.add(ctrlPost);
  ctrlPost.add(box(0.7, 1.35, 0.45, steelDark, 0, 0.68, 0)); // cabinet
  ctrlPost.add(box(0.74, 0.08, 0.49, steelMid, 0, 1.38, 0));
  ctrlPost.add(box(0.58, 0.55, 0.06, mat(0x1b1d21, { metalness: 0.2, roughness: 0.7 }), 0, 1.05, 0.25));
  // start button with bezel
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 24), amberPaint);
  bezel.rotation.x = Math.PI / 2; bezel.position.set(0, 1.15, 0.3);
  ctrlPost.add(bezel);
  const startBtnMat = new THREE.MeshStandardMaterial({ color: 0x3a1512, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.3 });
  const startBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 24), startBtnMat);
  startBtn.rotation.x = Math.PI / 2; startBtn.position.set(0, 1.15, 0.33);
  ctrlPost.add(startBtn);
  const powerLampMat = new THREE.MeshStandardMaterial({ color: 0x3a1512, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.3 });
  const powerLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20), powerLampMat);
  powerLamp.rotation.x = Math.PI / 2; powerLamp.position.set(0.22, 1.2, 0.29);
  ctrlPost.add(powerLamp);
  const powerGlow = new THREE.PointLight(0x39e07a, 0, 3.2, 2);
  powerGlow.position.set(0.22, 1.2, 0.45);
  ctrlPost.add(powerGlow);
  // E-stop
  const estop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 24), mat(0xd92b1c, { metalness: 0.25, roughness: 0.35, emissive: 0x4a0a06, emissiveIntensity: 0.6 }));
  estop.rotation.x = Math.PI / 2; estop.position.set(-0.2, 1.15, 0.3);
  ctrlPost.add(estop);

  // ---- glove stand (left) ----
  const stand = new THREE.Group();
  stand.position.set(-2.0, 0, 1.15);
  scene.add(stand);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 12), steelMid);
  pole.position.y = 0.78; pole.castShadow = true; stand.add(pole);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.06, 24), steelDark);
  foot.position.y = 0.03; stand.add(foot);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 10), steelMid);
  bar.rotation.z = Math.PI / 2; bar.position.set(0.24, 1.52, 0); stand.add(bar);
  const gloves = new THREE.Group();
  gloves.position.set(0.36, 1.3, 0); stand.add(gloves);
  gloves.add(box(0.2, 0.24, 0.06, cream, 0, 0, 0));
  for (let i = 0; i < 4; i++) gloves.add(box(0.04, 0.15, 0.05, cream, -0.075 + i * 0.05, 0.17, 0));
  const thumb = box(0.05, 0.11, 0.05, cream, -0.125, 0.04, 0);
  thumb.rotation.z = 0.5; gloves.add(thumb);
  gloves.add(box(0.21, 0.08, 0.07, rubber, 0, -0.15, 0));
  // hook
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 16), steelLight);
  hook.position.set(0.36, 1.55, 0); hook.rotation.x = Math.PI / 2; stand.add(hook);

  // ---- anchors (scaled for AR) ----
  const scale = arScale;
  const anchors = {
    isolate: new THREE.Vector3(-1.72 * scale, 1.95 * scale, 0.7 * scale).add(new THREE.Vector3(0, 0, ar ? -1.5 : 0)),
    inspect: new THREE.Vector3(-0.42 * scale, 0.98 * scale, 0.8 * scale).add(new THREE.Vector3(0, 0, ar ? -1.5 : 0)),
    guard: new THREE.Vector3(0.58 * scale, 1.82 * scale, 0.9 * scale).add(new THREE.Vector3(0, 0, ar ? -1.5 : 0)),
    gloves: new THREE.Vector3(-1.96 * scale, 2.08 * scale, 1.15 * scale).add(new THREE.Vector3(0, 0, ar ? -1.5 : 0)),
    power: new THREE.Vector3(1.95 * scale, 1.95 * scale, 0.72 * scale).add(new THREE.Vector3(0, 0, ar ? -1.5 : 0)),
  };
  // adjust anchors to actual positions (press center offset)
  if (ar) {
    // press is at z=-1.5 already; anchors above added offset; fix x by scale only (press centered at 0)
  }

  const LABEL_OFFSET = {
    isolate: { x: -0.1, y: 0.5 }, inspect: { x: 0, y: 0.46 },
    guard: { x: -0.16, y: 0.5 }, gloves: { x: -0.06, y: 0.94 },
    power: { x: 0.3, y: 0.5 },
  };

  const hotspots = {};
  const targets = [];
  const basicAmber = new THREE.MeshBasicMaterial({ color: AMBER });
  const basicAmberSoft = new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const basicAmberBright = new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });

  if (isTrain) {
    STEP_IDS.forEach((id) => {
      const g = new THREE.Group();
      g.position.copy(anchors[id]);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 20), basicAmber);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 12, 44), basicAmber);
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.4, 44), basicAmberSoft);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      const label = labelSprite(STEP_MAP[id].short);
      const off = LABEL_OFFSET[id] || { x: 0, y: 0.46 };
      label.position.set(off.x, off.y, 0);
      [core, ring, halo, hit].forEach((m) => { m.userData.stepId = id; g.add(m); targets.push(m); });
      g.add(label);
      g.userData = { id, core, ring, halo, label, focus: false };
      scene.add(g);
      hotspots[id] = g;
    });
  }

  // ---- controls ----
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.45, ar ? -2.0 : 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  if (ar) {
    controls.enabled = false;
  } else {
    controls.minDistance = 6.2; controls.maxDistance = 13.5;
    controls.minPolarAngle = 0.55; controls.maxPolarAngle = 1.46;
    controls.minAzimuthAngle = -1.15; controls.maxAzimuthAngle = 1.15;
    controls.update();
  }
  const FRAME_TARGET = new THREE.Vector3(0, 1.45, 0);
  const FRAME_DIR = new THREE.Vector3(6.3, 2.45, 7.6).normalize();
  let userMoved = false;
  function frameCamera() {
    if (!isTrain || ar) return;
    const aspect = Math.max(0.1, camera.aspect);
    const narrow = aspect < 0.85;
    camera.fov = narrow ? 42 : 38;
    controls.minDistance = narrow ? 9 : 6.2;
    controls.maxDistance = narrow ? 26 : 13.5;
    if (!userMoved) {
      camera.position.copy(FRAME_TARGET).addScaledVector(FRAME_DIR, narrow ? 16.4 : 10.38);
      controls.target.copy(FRAME_TARGET);
    }
    camera.updateProjectionMatrix();
    controls.update();
  }
  if (isTrain && !ar) {
    controls.addEventListener('start', () => { userMoved = true; });
    frameCamera();
  }
  if (!isTrain) {
    controls.enabled = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.55;
    camera.position.set(5.7, 3.5, 7.4);
    controls.update();
  }
  if (ar) {
    camera.lookAt(0, 1.4, -2.0);
  }

  // ---- tween state ----
  const state = { powered: false, locked: false, placed: false };
  const tweens = [];
  function tween(obj, prop, to, ms = 520) {
    const from = obj[prop];
    for (let i = tweens.length - 1; i >= 0; i--) {
      if (tweens[i].obj === obj && tweens[i].prop === prop) tweens.splice(i, 1);
    }
    tweens.push({ obj, prop, from, to, t: 0, ms });
  }
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  function applyStepVisual(id) {
    if (id === 'isolate') {
      tween(isoLever.rotation, 'z', 2.55, 620);
      isoLampMat.color.setHex(0x2fd36a); isoLampMat.emissive.setHex(0x2fd36a); isoLampMat.emissiveIntensity = 2;
    }
    if (id === 'guard') { tween(guardPivot.rotation, 'x', 0, 760); }
    if (id === 'gloves') { tween(gloves.position, 'y', 0.95, 500); gloves.visible = false; }
    if (id === 'inspect') { tween(inspectParts.position, 'y', 0.0, 300); }
    if (id === 'power') {
      state.powered = true;
      tween(startBtn.position, 'z', 0.3, 200);
      powerLampMat.color.setHex(0x39e07a); powerLampMat.emissive.setHex(0x39e07a); powerLampMat.emissiveIntensity = 2.6;
      tween(powerGlow, 'intensity', 16, 500);
    }
  }

  function resetVisuals() {
    state.powered = false; tweens.length = 0;
    isoLever.rotation.z = 0.35;
    isoLampMat.color.setHex(0xff3b30); isoLampMat.emissive.setHex(0xff2a1f); isoLampMat.emissiveIntensity = 1.8;
    guardPivot.rotation.x = -1.42;
    gloves.visible = true; gloves.position.y = 1.3;
    startBtn.position.z = 0.33;
    powerLampMat.color.setHex(0x3a1512); powerLampMat.emissive.setHex(0x000000); powerLampMat.emissiveIntensity = 0;
    powerGlow.intensity = 0;
  }

  function markDone(id) { applyStepVisual(id); const h = hotspots[id]; if (h) h.visible = false; }
  function setPlan(plan = {}) {
    if (!isTrain) return;
    const showLabels = plan.showChecklist !== false;
    const hintSteps = plan.hintSteps || [];
    STEP_IDS.forEach((id, i) => {
      const h = hotspots[id]; if (!h) return;
      h.userData.focus = hintSteps.includes(id);
      const compact = camera.aspect < 0.85;
      const key = compact ? `num${i + 1}` : `txt${i + 1}`;
      if (h.userData.labelKey !== key) {
        if (h.userData.label) h.remove(h.userData.label);
        let sp;
        if (compact) { sp = numberSprite(i + 1); sp.position.set(0, 0.42, 0); }
        else { sp = labelSprite(`${i + 1} · ${STEP_MAP[id].short}`); const off = LABEL_OFFSET[id] || { x: 0, y: 0.46 }; sp.position.set(off.x, off.y, 0); }
        h.add(sp); h.userData.label = sp; h.userData.labelKey = key;
      }
      h.userData.label.visible = showLabels;
      h.userData.halo.visible = showLabels;
      h.userData.halo.material = h.userData.focus ? basicAmberBright : basicAmberSoft;
      h.userData.ring.scale.setScalar(h.userData.focus ? 1.22 : 0.92);
      h.userData.core.scale.setScalar(h.userData.focus ? 1.25 : 0.9);
    });
  }
  function resetRound(plan) {
    resetVisuals();
    if (isTrain) { STEP_IDS.forEach((id) => { if (hotspots[id]) hotspots[id].visible = true; }); setPlan(plan); }
    state.locked = false;
  }

  // ---- picking ----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pickFromRay(ray) {
    raycaster.ray.copy(ray);
    const hits = raycaster.intersectObjects(targets, false);
    for (const h of hits) {
      const id = h.object.userData.stepId;
      const hs = hotspots[id];
      if (hs && hs.visible) return id;
    }
    return null;
  }
  function pickClient(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    return pickFromRay(raycaster.ray);
  }

  let downX = 0, downY = 0, downId = null;
  function onPointerDown(e) { downX = e.clientX; downY = e.clientY; downId = e.pointerId; }
  function onPointerUp(e) {
    if (!isTrain || state.locked || e.pointerId !== downId) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
    const id = pickClient(e.clientX, e.clientY);
    if (id) onAction(id);
  }
  if (isTrain) { canvas.addEventListener('pointerdown', onPointerDown); canvas.addEventListener('pointerup', onPointerUp); }

  // ---- WebXR controllers ----
  const xrControllers = [];
  if (isTrain && renderer.xr) {
    for (let i = 0; i < 2; i++) {
      const c = renderer.xr.getController(i);
      c.addEventListener('select', () => {
        if (state.locked) return;
        const r = new THREE.Raycaster();
        r.ray.origin.setFromMatrixPosition(c.matrixWorld);
        r.ray.direction.set(0, 0, -1).transformDirection(c.matrixWorld);
        const id = pickFromRay(r.ray);
        if (id) onAction(id);
      });
      rig.add(c); xrControllers.push(c);
    }
    renderer.xr.addEventListener('sessionstart', () => { controls.enabled = false; rig.position.set(0, 0, 3.3); camera.position.set(0, 1.55, 0); });
    renderer.xr.addEventListener('sessionend', () => { rig.position.set(0, 0, 0); userMoved = false; if (!ar) { controls.enabled = true; frameCamera(); } });
    if (opts.vrContainer && navigator.xr && navigator.xr.isSessionSupported) {
      const slot = opts.vrContainer;
      navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
        if (!ok) return;
        const btn = VRButton.createButton(renderer); btn.classList.add('vr-btn'); slot.appendChild(btn);
      }).catch(() => {});
    }
  }

  // ---- AR: camera background + placement ----
  let video = null;
  let placed = false;
  let handLandmarker = null;
  let lastHandTime = 0;
  let handFps = 0;
  let handFrames = 0;
  let handStart = performance.now();
  let handFallback = false;
  let lowFpsStreak = 0;
  let hasOrient = false;
  let orientAlpha = 0, orientBeta = 0, orientGamma = 0;
  const gloveCursor = ar ? document.createElement('div') : null;
  if (gloveCursor) {
    gloveCursor.style.position = 'absolute';
    gloveCursor.style.width = '64px'; gloveCursor.style.height = '64px';
    gloveCursor.style.borderRadius = '50%';
    gloveCursor.style.background = 'rgba(242,160,61,0.28)';
    gloveCursor.style.border = '2px solid #f2a03d';
    gloveCursor.style.pointerEvents = 'none';
    gloveCursor.style.zIndex = '7';
    gloveCursor.style.display = 'none';
    canvas.parentElement.appendChild(gloveCursor);
  }
  // AR hand overlay canvas
  const handCanvas = ar ? document.createElement('canvas') : null;
  if (handCanvas) {
    handCanvas.style.position = 'absolute';
    handCanvas.style.inset = '0';
    handCanvas.style.width = '100%';
    handCanvas.style.height = '100%';
    handCanvas.style.pointerEvents = 'none';
    handCanvas.style.zIndex = '6';
    canvas.parentElement.appendChild(handCanvas);
  }

  const arTest = ar && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('arTest') === '1';
  if (ar) {
    if (arTest) {
      // test mode: use office photo as background
      const bg = document.createElement('div');
      bg.style.position = 'absolute'; bg.style.inset = '0';
      bg.style.backgroundImage = "url('/office.jpg')";
      bg.style.backgroundSize = 'cover'; bg.style.backgroundPosition = 'center';
      bg.style.zIndex = '0';
      canvas.parentElement.insertBefore(bg, canvas);
      canvas.style.background = 'transparent';
      // auto-place after short delay
      setTimeout(() => {
        if (!placed) { placed = true; state.placed = true; press.visible = true; onPlaced(); }
      }, 500);
      onHandStatus('');
    } else if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onArFallback('This browser cannot access the camera.');
    } else {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
        .then((stream) => {
          video = document.createElement('video');
          video.srcObject = stream;
          video.setAttribute('playsinline', '');
          video.muted = true;
          video.style.position = 'absolute';
          video.style.inset = '0';
          video.style.width = '100%';
          video.style.height = '100%';
          video.style.objectFit = 'cover';
          video.style.zIndex = '0';
          canvas.parentElement.insertBefore(video, canvas);
          canvas.style.background = 'transparent';
          video.play().then(() => {}).catch(() => {});
          // ensure stream is live
          setTimeout(() => {
            if (!video || video.readyState < 2) {
              onArFallback('Rear camera did not start. Switched to first-person mode.');
            }
          }, 3000);
          // load hand landmarker
          loadHandLandmarker();
          // device orientation (best effort)
          if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
            // request on first tap (placeHandler)
          } else {
            window.addEventListener('deviceorientation', (e) => {
              if (e.alpha == null) return;
              orientAlpha = e.alpha; orientBeta = e.beta; orientGamma = e.gamma; hasOrient = true;
            });
          }
        })
        .catch((err) => {
          onArFallback(err && err.name === 'NotAllowedError' ? 'Camera permission denied. Switched to first-person mode.' : 'Camera could not start. Switched to first-person mode.');
        });
    }

    // one-tap placement
    const placeHandler = (e) => {
      if (placed) return;
      // request device orientation permission if needed
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then((perm) => {
          if (perm === 'granted') {
            window.addEventListener('deviceorientation', (ev) => {
              if (ev.alpha == null) return;
              orientAlpha = ev.alpha; orientBeta = ev.beta; orientGamma = ev.gamma; hasOrient = true;
            });
          }
        }).catch(() => {});
      }
      placed = true;
      state.placed = true;
      press.visible = true;
      onPlaced();
      canvas.removeEventListener('pointerup', placeHandler);
    };
    press.visible = false;
    canvas.addEventListener('pointerup', placeHandler);
  }

  async function loadHandLandmarker() {
    try {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
      const filesetResolver = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      handLandmarker = await vision.HandLandmarker.createFromOptions(filesetResolver, {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' },
        runningMode: 'VIDEO',
        numHands: 1,
      });
      onHandStatus('ok');
    } catch (e) {
      onHandStatus('unavailable');
    }
  }

  // ---- resize ----
  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = Math.max(1, parent.clientWidth);
    const h = Math.max(1, parent.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!ar) frameCamera();
  }
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  // ---- loop ----
  const clock = new THREE.Clock();
  let spin = 0;
  let dwell = {}; // stepId -> accumulated ms
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt * 1000;
      const k = Math.min(1, tw.t / tw.ms);
      tw.obj[tw.prop] = tw.from + (tw.to - tw.from) * ease(k);
      if (k >= 1) tweens.splice(i, 1);
    }

    spin += dt * (state.powered ? 3.2 : 0.35);
    flywheel.rotation.x = spin;
    if (state.powered) {} // placeholder

    if (isTrain) {
      STEP_IDS.forEach((id, i) => {
        const h = hotspots[id];
        if (!h || !h.visible) return;
        h.quaternion.copy(camera.quaternion);
        const focused = h.userData.focus;
        const pulse = 1 + Math.sin(t * 3 + i) * 0.08;
        h.userData.ring.scale.setScalar((focused ? 1.22 : 0.92) * pulse);
        h.userData.halo.rotation.z = t * 0.4;
      });
    }

    // AR hand tracking
    if (ar && video && video.readyState >= 2 && handLandmarker) {
      const now = performance.now();
      if (now - lastHandTime > 80) { // ~12fps cap input
        lastHandTime = now;
        try {
          const res = handLandmarker.detectForVideo(video, now);
          handFrames++;
          const elapsed = now - handStart;
          if (elapsed > 1000) {
            const fps = (handFrames / elapsed) * 1000;
            handFps = fps;
            if (fps < 8) {
              lowFpsStreak = (lowFpsStreak || 0) + 1;
            } else {
              lowFpsStreak = 0;
              if (handFallback) {
                handFallback = false;
                onHandStatus('ok');
              }
            }
            if (lowFpsStreak >= 5 && !handFallback) {
              handFallback = true;
              onHandStatus('slow');
              if (gloveCursor) gloveCursor.style.display = 'none';
              if (handCanvas) { const c = handCanvas.getContext('2d'); c && c.clearRect(0,0,handCanvas.width,handCanvas.height); }
            }
            handFrames = 0; handStart = now;
          }
          if (!handFallback && res && res.landmarks && res.landmarks.length > 0) {
            const lm = res.landmarks[0];
            const tip = lm[8];
            const rect = canvas.getBoundingClientRect();
            const sx = (1 - tip.x) * rect.width; // mirror
            const sy = tip.y * rect.height;
            if (gloveCursor) {
              gloveCursor.style.display = 'block';
              gloveCursor.style.left = (sx - 32) + 'px';
              gloveCursor.style.top = (sy - 32) + 'px';
            }
            // draw hand on overlay canvas
            if (handCanvas) {
              if (handCanvas.width !== canvas.width || handCanvas.height !== canvas.height) {
                handCanvas.width = canvas.width; handCanvas.height = canvas.height;
              }
              const cctx = handCanvas.getContext('2d');
              cctx.clearRect(0, 0, handCanvas.width, handCanvas.height);
              const pairs = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
              cctx.strokeStyle = '#f2a03d'; cctx.lineWidth = 2;
              for (const [a,b] of pairs) {
                cctx.beginPath();
                cctx.moveTo(lm[a].x * handCanvas.width, lm[a].y * handCanvas.height);
                cctx.lineTo(lm[b].x * handCanvas.width, lm[b].y * handCanvas.height);
                cctx.stroke();
              }
              cctx.fillStyle = '#f2a03d';
              for (const p of lm) {
                cctx.beginPath(); cctx.arc(p.x * handCanvas.width, p.y * handCanvas.height, 3, 0, Math.PI*2); cctx.fill();
              }
              // glove on knuckles (landmark 9)
              const k = lm[9];
              cctx.beginPath(); cctx.arc(k.x * handCanvas.width, k.y * handCanvas.height, 14, 0, Math.PI*2);
              cctx.fillStyle = 'rgba(242,160,61,0.35)'; cctx.fill();
              cctx.strokeStyle = '#f2a03d'; cctx.lineWidth = 2; cctx.stroke();
            }
            // dwell trigger
            const id = pickClient(sx + rect.left, sy + rect.top);
            if (id && hotspots[id] && hotspots[id].visible && !state.locked) {
              dwell[id] = (dwell[id] || 0) + dt * 1000;
              if (dwell[id] > 600) {
                dwell[id] = 0;
                onAction(id);
              }
            } else {
              for (const k in dwell) dwell[k] = 0;
            }
          } else {
            if (gloveCursor) gloveCursor.style.display = 'none';
            if (handCanvas) { const c = handCanvas.getContext('2d'); c && c.clearRect(0,0,handCanvas.width,handCanvas.height); }
          }
        } catch (e) { /* ignore */ }
      }
    }

    // AR device orientation look-around
    if (ar && hasOrient) {
      const deg = Math.PI / 180;
      // alpha: compass heading (yaw), beta: front-back tilt, gamma: left-right roll
      camera.rotation.order = 'YXZ';
      camera.rotation.y = -orientAlpha * deg;
      camera.rotation.x = (orientBeta - 90) * deg;
      camera.rotation.z = orientGamma * deg * 0.1;
    }

    if (controls.enabled) controls.update();
    else if (!renderer.xr.isPresenting && controls.autoRotate) controls.update();

    renderer.render(scene, camera);
  });

  function dispose() {
    renderer.setAnimationLoop(null);
    ro.disconnect();
    if (isTrain) { canvas.removeEventListener('pointerdown', onPointerDown); canvas.removeEventListener('pointerup', onPointerUp); }
    controls.dispose();
    if (video) {
      try { const s = video.srcObject; if (s) s.getTracks().forEach((t) => t.stop()); } catch (e) {}
    }
    if (gloveCursor && gloveCursor.parentElement) gloveCursor.parentElement.removeChild(gloveCursor);
    if (handCanvas && handCanvas.parentElement) handCanvas.parentElement.removeChild(handCanvas);
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      }
    });
    renderer.dispose();
  }

  function screenPoint(id) {
    const h = hotspots[id];
    if (!h || !h.visible) return null;
    const v = h.position.clone().project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  return { setPlan, resetRound, markDone, screenPoint, lock: () => { state.locked = true; }, unlock: () => { state.locked = false; }, dispose, resetVisuals, isAr: ar };
}
