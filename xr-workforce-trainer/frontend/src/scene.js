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
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);
  const r = 26;
  ctx.fillStyle = 'rgba(9,10,12,0.94)';
  ctx.beginPath();
  ctx.roundRect(6, 18, 500, 92, r);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#f2a03d';
  ctx.stroke();
  ctx.fillStyle = '#f4f1ea';
  ctx.font = '600 44px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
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
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.arc(64, 64, 50, 0, Math.PI * 2);
  ctx.fillStyle = '#f2a03d';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#0a0b0d';
  ctx.stroke();
  ctx.fillStyle = '#0a0b0d';
  ctx.font = '700 66px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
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
  const onAction = opts.onAction || (() => {});

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTrain ? 2 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.xr.enabled = isTrain;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b141c);
  scene.fog = new THREE.Fog(0x0b141c, 14, 26);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.set(6.3, 3.9, 7.6);

  const rig = new THREE.Group();
  rig.add(camera);
  scene.add(rig);

  // ---- lights ----
  scene.add(new THREE.HemisphereLight(0xcfe0f5, 0x2a2418, 1.05));
  const key = new THREE.DirectionalLight(0xfff1dc, 3.4);
  key.position.set(5.5, 9, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -7;
  key.shadow.camera.right = 7;
  key.shadow.camera.top = 7;
  key.shadow.camera.bottom = -7;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 26;
  key.shadow.bias = -0.0004;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xf2a03d, 1.8);
  rim.position.set(-6, 4.5, -5);
  scene.add(rim);
  const fill = new THREE.PointLight(0x8fb0ff, 34, 16, 2);
  fill.position.set(-4.2, 3.2, 4.8);
  scene.add(fill);
  const front = new THREE.DirectionalLight(0xe8eefc, 1.35);
  front.position.set(-3.5, 4, 9);
  scene.add(front);

  // ---- floor ----
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(16, 64),
    new THREE.MeshStandardMaterial({ color: 0x101d28, metalness: 0.25, roughness: 0.82 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(24, 48, 0x26405a, 0x172836);
  grid.position.y = 0.004;
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  scene.add(grid);

  const dangerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.85, 2.95, 96),
    new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
  );
  dangerRing.rotation.x = -Math.PI / 2;
  dangerRing.position.set(-0.2, 0.006, 0.1);
  scene.add(dangerRing);

  // ---- materials ----
  const steelDark = mat(0x3a3f47, { metalness: 0.62, roughness: 0.46 });
  const steelMid = mat(0x59606a, { metalness: 0.55, roughness: 0.48 });
  const steelLight = mat(0xa9b0b9, { metalness: 0.8, roughness: 0.3 });
  const amberPaint = mat(AMBER, { metalness: 0.35, roughness: 0.45 });
  const rubber = mat(0x0d0e10, { metalness: 0.1, roughness: 0.9 });
  const cream = mat(0xe4dccb, { metalness: 0.05, roughness: 0.92 });

  // ---- press machine ----
  const press = new THREE.Group();
  press.position.set(0, 0, 0);
  scene.add(press);

  press.add(box(2.5, 0.34, 1.7, steelDark, 0, 0.17, 0)); // base
  press.add(box(2.7, 0.05, 1.9, steelMid, 0, 0.03, 0)); // plinth
  press.add(box(1.7, 2.05, 0.55, steelDark, 0, 1.36, -0.62)); // back column
  press.add(box(0.46, 2.2, 1.35, steelMid, -1.02, 1.4, -0.18)); // left frame
  press.add(box(0.46, 2.2, 1.35, steelMid, 1.02, 1.4, -0.18)); // right frame
  press.add(box(2.52, 0.5, 1.45, steelDark, 0, 2.72, -0.18)); // crown
  press.add(box(2.56, 0.07, 1.49, amberPaint, 0, 2.46, -0.18)); // amber stripe on crown
  press.add(box(0.92, 0.78, 0.72, steelMid, 0, 1.86, 0.12)); // ram
  press.add(box(0.98, 0.08, 0.78, steelLight, 0, 1.45, 0.12)); // ram plate
  press.add(box(1.16, 0.14, 0.92, steelLight, 0, 0.45, 0.22)); // bolster plate
  press.add(box(0.78, 0.1, 0.6, steelMid, 0, 0.57, 0.22)); // lower die
  // workpiece
  const work = box(0.56, 0.03, 0.4, mat(0xc9ccd1, { metalness: 0.95, roughness: 0.2 }), 0, 0.635, 0.22);
  press.add(work);

  // pins & springs (the parts SII says fail and cause double strokes)
  const inspectParts = new THREE.Group();
  for (const [px, pz] of [[-0.44, 0.42], [0.44, 0.42], [-0.44, 0.02], [0.44, 0.02]]) {
    const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 14), amberPaint);
    spring.position.set(px, 0.74, pz);
    spring.castShadow = true;
    inspectParts.add(spring);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 10), steelLight);
    pin.position.set(px, 0.76, pz + 0.09);
    inspectParts.add(pin);
  }
  press.add(inspectParts);

  // flywheel
  const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.3, 40), steelMid);
  flywheel.rotation.z = Math.PI / 2;
  flywheel.position.set(1.52, 2.15, -0.34);
  flywheel.castShadow = true;
  press.add(flywheel);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.36, 24), amberPaint);
  hub.rotation.z = Math.PI / 2;
  hub.position.copy(flywheel.position);
  press.add(hub);
  for (let i = 0; i < 4; i++) {
    const spoke = box(0.34, 0.08, 1.05, steelDark, 1.52, 2.15, -0.34);
    spoke.rotation.x = (i * Math.PI) / 4;
    press.add(spoke);
  }

  // nameplate
  const plate = box(0.86, 0.26, 0.03, rubber, 0, 2.74, 0.56);
  press.add(plate);

  // ---- guard (hinged at the top, swings down to close) ----
  const guardPivot = new THREE.Group();
  guardPivot.position.set(0, 1.62, 0.74);
  press.add(guardPivot);
  const meshPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 1.12),
    new THREE.MeshStandardMaterial({
      color: 0xff7a36, transparent: true, opacity: 0.34, side: THREE.DoubleSide,
      metalness: 0.2, roughness: 0.35, emissive: 0xff6a2b, emissiveIntensity: 0.22,
    })
  );
  meshPanel.position.y = -0.58;
  guardPivot.add(meshPanel);
  guardPivot.add(box(1.46, 0.07, 0.07, amberPaint, 0, -0.02, 0));
  guardPivot.add(box(1.46, 0.07, 0.07, amberPaint, 0, -1.14, 0));
  guardPivot.add(box(0.07, 1.16, 0.07, amberPaint, -0.7, -0.58, 0));
  guardPivot.add(box(0.07, 1.16, 0.07, amberPaint, 0.7, -0.58, 0));
  for (let i = 1; i < 4; i++) guardPivot.add(box(0.035, 1.1, 0.035, amberPaint, -0.7 + i * 0.35, -0.58, 0));
  guardPivot.rotation.x = -1.42; // open

  // ---- isolator post (left) ----
  const isoPost = new THREE.Group();
  isoPost.position.set(-1.86, 0, 0.62);
  scene.add(isoPost);
  isoPost.add(box(0.38, 1.2, 0.3, steelDark, 0, 0.6, 0));
  isoPost.add(box(0.46, 0.06, 0.38, steelMid, 0, 1.23, 0));
  isoPost.add(box(0.42, 0.34, 0.04, mat(0x1b1d21, { metalness: 0.2, roughness: 0.7 }), 0, 0.86, 0.16));
  const isoLever = new THREE.Group();
  isoLever.position.set(0, 1.24, 0.1);
  isoPost.add(isoLever);
  const leverHandle = box(0.075, 0.46, 0.075, mat(0xd8332a, { metalness: 0.3, roughness: 0.5 }), 0, 0.21, 0);
  isoLever.add(leverHandle);
  isoLever.add(box(0.16, 0.1, 0.1, steelLight, 0, 0, 0));
  isoLever.rotation.z = 0.35; // ON (up)
  const isoLampMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2a1f, emissiveIntensity: 1.8, roughness: 0.3 });
  const isoLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 20), isoLampMat);
  isoLamp.rotation.x = Math.PI / 2;
  isoLamp.position.set(0, 1.02, 0.19);
  isoPost.add(isoLamp);

  // ---- control post with E-stop and power lamp (right) ----
  const ctrlPost = new THREE.Group();
  ctrlPost.position.set(1.86, 0, 0.62);
  scene.add(ctrlPost);
  ctrlPost.add(box(0.42, 1.18, 0.32, steelDark, 0, 0.59, 0));
  ctrlPost.add(box(0.5, 0.36, 0.1, mat(0x1b1d21, { metalness: 0.2, roughness: 0.7 }), 0, 1.03, 0.17));
  const estop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.12, 0.085, 24),
    mat(0xd92b1c, { metalness: 0.25, roughness: 0.35, emissive: 0x4a0a06, emissiveIntensity: 0.6 })
  );
  estop.rotation.x = Math.PI / 2;
  estop.position.set(-0.1, 1.06, 0.25);
  estop.castShadow = true;
  ctrlPost.add(estop);
  const estopBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 24), amberPaint);
  estopBase.rotation.x = Math.PI / 2;
  estopBase.position.set(-0.1, 1.06, 0.225);
  ctrlPost.add(estopBase);
  const powerLampMat = new THREE.MeshStandardMaterial({ color: 0x3a1512, emissive: 0x000000, emissiveIntensity: 0.0, roughness: 0.3 });
  const powerLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20), powerLampMat);
  powerLamp.rotation.x = Math.PI / 2;
  powerLamp.position.set(0.13, 1.12, 0.24);
  ctrlPost.add(powerLamp);
  const powerGlow = new THREE.PointLight(0x39e07a, 0, 3.2, 2);
  powerGlow.position.set(0.13, 1.12, 0.4);
  ctrlPost.add(powerGlow);

  // ---- glove stand (left) ----
  const stand = new THREE.Group();
  stand.position.set(-1.98, 0, 1.15);
  scene.add(stand);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 12), steelMid);
  pole.position.y = 0.78;
  pole.castShadow = true;
  stand.add(pole);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.06, 24), steelDark);
  foot.position.y = 0.03;
  stand.add(foot);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 10), steelMid);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0.24, 1.52, 0);
  stand.add(bar);
  const gloves = new THREE.Group();
  gloves.position.set(0.36, 1.3, 0);
  stand.add(gloves);
  const glovePalm = box(0.2, 0.24, 0.06, cream, 0, 0, 0);
  gloves.add(glovePalm);
  for (let i = 0; i < 4; i++) gloves.add(box(0.04, 0.15, 0.05, cream, -0.075 + i * 0.05, 0.17, 0));
  const thumb = box(0.05, 0.11, 0.05, cream, -0.125, 0.04, 0);
  thumb.rotation.z = 0.5;
  gloves.add(thumb);
  gloves.add(box(0.21, 0.08, 0.07, rubber, 0, -0.15, 0));

  // ---- hotspots ----
  const anchors = {
    isolate: new THREE.Vector3(-1.72, 1.95, 0.7),
    inspect: new THREE.Vector3(-0.42, 0.98, 0.8),
    guard: new THREE.Vector3(0.58, 1.82, 0.9),
    gloves: new THREE.Vector3(-1.96, 2.08, 1.15),
    power: new THREE.Vector3(1.95, 1.95, 0.72),
  };
  // label offsets in billboard space (x = screen right, y = screen up), tuned to avoid overlap
  const LABEL_OFFSET = {
    isolate: { x: -0.1, y: 0.5 },
    inspect: { x: 0, y: 0.46 },
    guard: { x: -0.16, y: 0.5 },
    gloves: { x: -0.06, y: 0.94 },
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
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 12),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      const label = labelSprite(STEP_MAP[id].short);
      const off = LABEL_OFFSET[id] || { x: 0, y: 0.46 };
      label.position.set(off.x, off.y, 0);
      [core, ring, halo, hit].forEach((m) => {
        m.userData.stepId = id;
        g.add(m);
        targets.push(m);
      });
      g.add(label);
      g.userData = { id, core, ring, halo, label, focus: false };
      scene.add(g);
      hotspots[id] = g;
    });
  }

  // ---- controls ----
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.45, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 6.2;
  controls.maxDistance = 13.5;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = 1.46;
  controls.minAzimuthAngle = -1.15;
  controls.maxAzimuthAngle = 1.15;
  controls.update();
  const FRAME_TARGET = new THREE.Vector3(0, 1.45, 0);
  const FRAME_DIR = new THREE.Vector3(6.3, 2.45, 7.6).normalize();
  let userMoved = false;
  function frameCamera() {
    if (!isTrain) return;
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
  if (isTrain) {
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

  // ---- tween state ----
  const state = { powered: false, locked: false };
  const tweens = [];
  function tween(obj, prop, to, ms = 520) {
    const from = obj[prop];
    // remove previous tween on same obj+prop
    for (let i = tweens.length - 1; i >= 0; i--) {
      if (tweens[i].obj === obj && tweens[i].prop === prop) tweens.splice(i, 1);
    }
    tweens.push({ obj, prop, from, to, t: 0, ms });
  }
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  function applyStepVisual(id) {
    if (id === 'isolate') {
      tween(isoLever.rotation, 'z', 2.55, 620);
      isoLampMat.color.setHex(0x2fd36a);
      isoLampMat.emissive.setHex(0x2fd36a);
      isoLampMat.emissiveIntensity = 2;
    }
    if (id === 'guard') {
      tween(guardPivot.rotation, 'x', 0, 760);
    }
    if (id === 'gloves') {
      tween(gloves.position, 'y', 0.95, 500);
      gloves.visible = false;
    }
    if (id === 'inspect') {
      tween(inspectParts.position, 'y', 0.0, 300);
    }
    if (id === 'power') {
      state.powered = true;
      tween(estop.position, 'z', 0.29, 320);
      powerLampMat.color.setHex(0x39e07a);
      powerLampMat.emissive.setHex(0x39e07a);
      powerLampMat.emissiveIntensity = 2.6;
      tween(powerGlow, 'intensity', 16, 500);
    }
  }

  function resetVisuals() {
    state.powered = false;
    tweens.length = 0;
    isoLever.rotation.z = 0.35;
    isoLampMat.color.setHex(0xff3b30);
    isoLampMat.emissive.setHex(0xff2a1f);
    isoLampMat.emissiveIntensity = 1.8;
    guardPivot.rotation.x = -1.42;
    gloves.visible = true;
    gloves.position.y = 1.3;
    estop.position.z = 0.25;
    powerLampMat.color.setHex(0x3a1512);
    powerLampMat.emissive.setHex(0x000000);
    powerLampMat.emissiveIntensity = 0;
    powerGlow.intensity = 0;
  }

  function markDone(id) {
    applyStepVisual(id);
    const h = hotspots[id];
    if (h) h.visible = false;
  }

  function setPlan(plan = {}) {
    if (!isTrain) return;
    const showLabels = plan.showChecklist !== false;
    const hintSteps = plan.hintSteps || [];
    STEP_IDS.forEach((id, i) => {
      const h = hotspots[id];
      if (!h) return;
      h.userData.focus = hintSteps.includes(id);
      // Narrow (phone) screens: numbered badges only, names live in the checklist above.
      const compact = camera.aspect < 0.85;
      const key = compact ? `num${i + 1}` : `txt${i + 1}`;
      if (h.userData.labelKey !== key) {
        if (h.userData.label) h.remove(h.userData.label);
        let sp;
        if (compact) {
          sp = numberSprite(i + 1);
          sp.position.set(0, 0.42, 0);
        } else {
          sp = labelSprite(`${i + 1} · ${STEP_MAP[id].short}`);
          const off = LABEL_OFFSET[id] || { x: 0, y: 0.46 };
          sp.position.set(off.x, off.y, 0);
        }
        h.add(sp);
        h.userData.label = sp;
        h.userData.labelKey = key;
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
    if (isTrain) {
      STEP_IDS.forEach((id) => {
        if (hotspots[id]) hotspots[id].visible = true;
      });
      setPlan(plan);
    }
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
  function onPointerDown(e) {
    downX = e.clientX; downY = e.clientY; downId = e.pointerId;
  }
  function onPointerUp(e) {
    if (!isTrain || state.locked || e.pointerId !== downId) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
    const id = pickClient(e.clientX, e.clientY);
    if (id) onAction(id);
  }
  if (isTrain) {
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);
  }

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
      rig.add(c);
      xrControllers.push(c);
    }
    renderer.xr.addEventListener('sessionstart', () => {
      controls.enabled = false;
      rig.position.set(0, 0, 3.3);
      camera.position.set(0, 1.55, 0);
    });
    renderer.xr.addEventListener('sessionend', () => {
      rig.position.set(0, 0, 0);
      userMoved = false;
      controls.enabled = true;
      frameCamera();
    });
    if (opts.vrContainer && navigator.xr && navigator.xr.isSessionSupported) {
      const slot = opts.vrContainer;
      navigator.xr
        .isSessionSupported('immersive-vr')
        .then((ok) => {
          if (!ok) return;
          const btn = VRButton.createButton(renderer);
          btn.classList.add('vr-btn');
          slot.appendChild(btn);
        })
        .catch(() => {});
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
    frameCamera();
  }
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  // ---- loop ----
  const clock = new THREE.Clock();
  let spin = 0;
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
    if (state.powered) fill.intensity = 34 + Math.sin(t * 6) * 2;

    if (isTrain) {
      STEP_IDS.forEach((id, i) => {
        const h = hotspots[id];
        if (!h || !h.visible) return;
        h.quaternion.copy(camera.quaternion);
        const focused = h.userData.focus;
        const pulse = 1 + Math.sin(t * 3 + i) * 0.08;
        h.userData.ring.scale.setScalar((focused ? 1.22 : 0.92) * pulse);
        h.userData.halo.rotation.z = t * 0.4;
        h.userData.core.material = basicAmber;
      });
    }

    if (controls.enabled) controls.update();
    else if (!renderer.xr.isPresenting && controls.autoRotate) controls.update();

    renderer.render(scene, camera);
  });

  function dispose() {
    renderer.setAnimationLoop(null);
    ro.disconnect();
    if (isTrain) {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
    }
    controls.dispose();
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
    renderer.dispose();
  }

  // Test aid: returns the client coordinates of a hotspot, or null when it is hidden.
  function screenPoint(id) {
    const h = hotspots[id];
    if (!h || !h.visible) return null;
    const v = h.position.clone().project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  return { setPlan, resetRound, markDone, screenPoint, lock: () => { state.locked = true; }, unlock: () => { state.locked = false; }, dispose, resetVisuals };
}
