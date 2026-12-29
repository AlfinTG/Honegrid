// Three.js power-press scene. One scene powers the landing hero and the training drill.
// No external models: all geometry is built in code so the page loads fast and works offline.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { createARController } from './arWebXR.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { STEP_MAP, STEP_IDS } from './task.js';

const AMBER = 0x6f7a84; // painted cast-iron slate grey (industrial, mid tone)

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.65, roughness: 0.45, ...opts });
}

// detailed painted-metal canvas texture for cast-iron surfaces
function paintTexture(baseHex) {
  const S = 512;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const hex = '#' + baseHex.toString(16).padStart(6, '0');
  ctx.fillStyle = hex; ctx.fillRect(0, 0, S, S);
  // base colour variation - subtle mottling
  for (let i = 0; i < 200; i++) {
    const x = Math.random() * S, y = Math.random() * S;
    const r = 20 + Math.random() * 40;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const v = (Math.random() - 0.5) * 0.12;
    const col = v < 0 ? 'rgba(0,0,0,' + Math.abs(v) + ')' : 'rgba(255,255,255,' + v + ')';
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // grime in recesses and corners
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * S, y = Math.random() * S;
    const r = 10 + Math.random() * 20;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(15,12,8,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // vertical wear streaks where hands grab
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * S;
    const grad = ctx.createLinearGradient(x, 0, x, S);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.3, 'rgba(255,255,255,0.06)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.04)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad; ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (Math.random()-0.5)*8, S); ctx.stroke();
  }
  // fine scratches
  for (let i = 0; i < 400; i++) {
    const x1 = Math.random() * S, y1 = Math.random() * S;
    const len = 4 + Math.random() * 16;
    const ang = Math.random() * Math.PI;
    ctx.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + Math.cos(ang)*len, y1 + Math.sin(ang)*len); ctx.stroke();
  }
  // oil staining (dark spots)
  for (let i = 0; i < 15; i++) {
    const x = Math.random() * S, y = Math.random() * S;
    const r = 10 + Math.random() * 20;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(30,25,15,0.22)'); g.addColorStop(0.6, 'rgba(30,25,15,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // dust on horizontal surfaces (light speckle)
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = 'rgba(200,195,180,0.06)';
    ctx.fillRect(Math.random() * S, Math.random() * S, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  return t;
}

// procedural normal map for painted surfaces (orange-peel feel)
function normalTexture() {
  const S = 256;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgb(128,128,255)'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * S, y = Math.random() * S;
    const r = 1 + Math.random() * 3;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(140,140,255,0.4)'); g.addColorStop(1, 'rgba(128,128,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * S, y = Math.random() * S;
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(100,100,255,0.3)' : 'rgba(156,156,255,0.3)';
    ctx.fillRect(x, y, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
  return t;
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

function orientToQuat(alpha, beta, gamma, screenAngle) {
  const deg = Math.PI / 180;
  const zee = new THREE.Vector3(0, 0, 1);
  const euler = new THREE.Euler();
  const q0 = new THREE.Quaternion();
  const q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // -90 deg around X
  euler.set(beta * deg, alpha * deg, -gamma * deg, 'YXZ');
  const q = new THREE.Quaternion().setFromEuler(euler);
  q.multiply(q1);
  q.multiply(q0.setFromAxisAngle(zee, -screenAngle * deg));
  return q;
}

export function createPressScene(canvas, opts = {}) {
  const mode = opts.mode || 'hero';
  const isTrain = mode === 'train';
  const ar = !!opts.ar;
  const arTest = ar && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('arTest') === '1';
  const onAction = opts.onAction || (() => {});
  const onArFallback = opts.onArFallback || (() => {});
  const onHandStatus = opts.onHandStatus || (() => {});
  const onPlaced = opts.onPlaced || (() => {});

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: ar, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  if (ar) renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.xr.enabled = isTrain;

  const scene = new THREE.Scene();
  if (ar) {
    scene.background = null;
  } else {
    scene.background = new THREE.Color(0x8a9098);
    scene.fog = new THREE.Fog(0x8a9098, 12, 30);
  }

  const camera = new THREE.PerspectiveCamera(ar ? 70 : 70, 1, 0.1, 80);
  // standing distance from the real bounding box (1.85 w x 3.05 h, plus flywheel)
  // span includes isolator (left) and flywheel (right): 3.1 m wide, 3.05 m tall
  const PRESS_SPAN_W = 3.1;
  const PRESS_SPAN_H = 3.05;
  function framingDist(aspect) {
    const vfov = (70 * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * Math.max(0.1, aspect));
    // reserve extra vertical space for the step dock at the bottom of the canvas
    const effH = PRESS_SPAN_H * 1.35;
    const effW = PRESS_SPAN_W * 1.15;
    const dv = (effH / 2) / Math.tan(vfov / 2);
    const dh = (effW / 2) / Math.tan(hfov / 2);
    return Math.max(dv, dh);
  }
  const standDist = framingDist(1);

  if (ar) camera.position.set(0, 1.5, 0);
  else { camera.position.set(0, 1.6, 2.8); camera.lookAt(0, 1.8, 0); }

  const rig = new THREE.Group();
  rig.add(camera);
  scene.add(rig);

  // HDRI environment for metal reflections (Polyhaven CC0)
  if (!ar) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    new RGBELoader().load('/textures/machine_shop_01.hdr', (tex) => {
      const envRT = pmrem.fromEquirectangular(tex);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.2;
      tex.dispose();
      pmrem.dispose();
    });
  }

  // ---- lights ----
  // no hemisphere fill - HDRI provides ambient; single strong key for shadow
  const key = new THREE.DirectionalLight(0xfff1dc, ar ? 8.0 : 9.0);
  key.position.set(-4.0, 8, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4; key.shadow.camera.right = 4;
  key.shadow.camera.top = 4; key.shadow.camera.bottom = -4;
  key.shadow.camera.near = 1; key.shadow.camera.far = 20;
  key.shadow.bias = -0.0005;
  scene.add(key);
  // soft fill at 1/3 of key
  const fill = new THREE.DirectionalLight(0xffffff, ar ? 2.5 : 3.0);
  fill.position.set(6, 4, -2);
  scene.add(fill);

  // ---- real PBR textures (Polyhaven CC0) - loaded before any material that uses them ----
  const texLoader = new THREE.TextureLoader();
  let texLoaded = 0;
  // load a diffuse texture and tint it toward a target colour while keeping the grain (luminance variation)
  function loadTintedTex(path, targetHex, rx, ry) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const tex = new THREE.Texture();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry); tex.colorSpace = THREE.SRGBColorSpace;
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height); const px = d.data;
      const tr = (targetHex >> 16) & 0xff, tg = (targetHex >> 8) & 0xff, tb = targetHex & 0xff;
      for (let i = 0; i < px.length; i += 4) {
        const lum = (px[i] * 0.299 + px[i+1] * 0.587 + px[i+2] * 0.114) / 255;
        px[i] = Math.round(tr * lum * 1.4); px[i+1] = Math.round(tg * lum * 1.4); px[i+2] = Math.round(tb * lum * 1.4);
        if (px[i] > 255) px[i] = 255; if (px[i+1] > 255) px[i+1] = 255; if (px[i+2] > 255) px[i+2] = 255;
      }
      ctx.putImageData(d, 0, 0);
      tex.image = c; tex.needsUpdate = true;
    };
    img.onerror = (e) => { console.error('texture FAILED:', path, e); };
    img.src = path;
    return tex;
  }
    const floorDiff = loadTintedTex('/textures/metal_plate_diff.jpg', 0x888888, 4, 4);

  // ---- floor (contact shadow in AR) ----
  let floor = null;
  if (!ar) {
    floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.9, map: floorDiff }));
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
    shadowPlane.position.set(0, 0, -standDist);
    scene.add(shadowPlane);
  }

  // ---- materials (dark industrial slate grey) ----
  // slate grey body: use normal/roughness/metalness maps for surface detail, but control colour with base colour (diffuse map is too dark/brown)
  // smooth painted cast iron (no photo map) for body panels, frame, columns, ram
  const steelDark = mat(0x46525c, { metalness: 0.15, roughness: 0.6 });
  const steelMid = mat(0x505c68, { metalness: 0.15, roughness: 0.55 });
  const amberPaint = mat(0x5a6570, { metalness: 0.15, roughness: 0.6 });
  // bare steel only on ram face, bolster, flywheel rim, fasteners
  const steelLight = mat(0xb0b8c0, { metalness: 0.85, roughness: 0.3 });
  const oiledSteel = mat(0x8890a0, { metalness: 0.85, roughness: 0.35 });
  const rubber = mat(0x1a1a1a, { metalness: 0.05, roughness: 0.95 });
  const rust = mat(0x5a4a3a, { metalness: 0.3, roughness: 0.85 });
  const cream = mat(0xe4dccb, { metalness: 0.05, roughness: 0.92 });
  const yellow = mat(0xd9a441, { metalness: 0.3, roughness: 0.5 });
  const redPaint = mat(0x9a1a1a, { metalness: 0.2, roughness: 0.55 });
  const blackMatte = mat(0x1a1a1a, { metalness: 0.1, roughness: 0.85 });
  const yellowPowder = mat(0xd9a441, { metalness: 0.2, roughness: 0.45 });
    // diamond-plate texture only on walkway floor, step plate, base plinth
  const arScale = 1;
  // ---- press machine: real C-frame power press, ~100 ton (Rajesh RCP-100T spec) ----
  // Overall 1.85 (W) x 1.825 (D) x 3.05 (H) m, bolster 0.914 x 0.635 m, shut height 0.483 m,
  // flywheel diameter 1.016 m, stroke 0.127 m, motor 10 HP / 1440 rpm, mass ~5500 kg.
  const press = new THREE.Group();
  press.scale.setScalar(arScale);
  press.position.set(0, 0, ar ? -standDist : 0);
  scene.add(press);

  // base / plinth
  press.add(box(1.85, 0.12, 1.825, steelDark, 0, 0.06, 0));
  press.add(box(1.95, 0.04, 1.9, steelMid, 0, 0.02, 0));
  // bolt heads on base plate
  for (const [bx, bz] of [[-0.8, -0.8], [-0.8, 0.0], [-0.8, 0.8], [0.0, -0.8], [0.0, 0.8], [0.8, -0.8], [0.8, 0.0], [0.8, 0.8]]) {
    const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12), steelLight);
    bb.rotation.x = Math.PI / 2; bb.position.set(bx, 0.12, bz);
    press.add(bb);
  }
  // legs
  for (const [lx, lz] of [[-0.75, -0.7], [0.75, -0.7], [-0.75, 0.7], [0.75, 0.7]]) {
    press.add(box(0.18, 0.55, 0.18, steelDark, lx, 0.34, lz));
    press.add(box(0.34, 0.05, 0.34, rust, lx, 0.025, lz));
  }
  // C-frame: two side columns + top crown
  press.add(box(0.42, 2.55, 1.5, steelMid, -0.72, 1.6, -0.1));
  press.add(box(0.42, 2.55, 1.5, steelMid, 0.72, 1.6, -0.1));
  // chamfer strips on column front edges
  for (const sx of [-0.72, 0.72]) {
    press.add(box(0.04, 2.55, 0.04, steelLight, sx + (sx < 0 ? -0.23 : 0.23), 1.6, 0.66));
  }
  press.add(box(1.85, 0.55, 1.5, steelDark, 0, 3.0, -0.1));
  press.add(box(1.88, 0.06, 1.54, amberPaint, 0, 2.72, -0.1));
  // back column
  press.add(box(1.5, 2.5, 0.38, steelDark, 0, 1.6, -0.85));
  // motor housing on back
  press.add(box(0.5, 0.4, 0.5, steelDark, 0.3, 1.2, -1.0));
  press.add(box(0.55, 0.06, 0.55, steelMid, 0.3, 1.42, -1.0));
  // V-belt pulley
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 24), steelLight);
  pulley.rotation.z = Math.PI / 2; pulley.position.set(0.3, 1.2, -0.7);
  press.add(pulley);
  // bolted flanges on side walls
  for (const sx of [-0.72, 0.72]) {
    for (const y of [0.9, 1.7, 2.5]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), steelLight);
      b.rotation.z = Math.PI / 2; b.position.set(sx + (sx < 0 ? -0.22 : 0.22), y, 0.72);
      press.add(b);
    }
  }
  // paint wear on crown edge
  press.add(box(1.85, 0.04, 0.06, steelLight, 0, 2.72, 0.74));
  // chamfer strips on crown front edge
  press.add(box(1.85, 0.05, 0.05, steelLight, 0, 2.74, 0.78));
  // lifting lugs on crown
  for (const sx of [-0.55, 0.55]) {
    const lug = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 16), steelMid);
    lug.rotation.x = Math.PI / 2; lug.position.set(sx, 3.32, 0.1);
    press.add(lug);
  }
  // bolt heads around crown top plate
  for (const [bx, bz] of [[-0.75, -0.55], [-0.75, 0.0], [-0.75, 0.55], [0.0, -0.55], [0.0, 0.55], [0.75, -0.55], [0.75, 0.0], [0.75, 0.55]]) {
    const bh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 12), steelLight);
    bh.rotation.x = Math.PI / 2; bh.position.set(bx, 3.3, bz);
    press.add(bh);
  }
  // ribbed stiffeners on C-frame side columns
  for (const sx of [-0.72, 0.72]) {
    for (let i = 0; i < 4; i++) {
      const rib = box(0.04, 0.08, 1.4, steelDark, sx + (sx < 0 ? -0.23 : 0.23), 0.9 + i * 0.5, -0.1);
      press.add(rib);
    }
  }
  // ram / slide (rectangular slide with die block bolted under)
  const ram = box(0.85, 0.62, 0.7, steelMid, 0, 1.95, 0.18);
  press.add(ram);
  // guide rails on both sides of the slide
  for (const sx of [-0.46, 0.46]) {
    press.add(box(0.06, 1.7, 0.08, steelLight, sx, 1.5, 0.18));
    press.add(box(0.08, 0.06, 0.1, steelLight, sx, 1.95, 0.55));
  }
  press.add(box(0.9, 0.07, 0.74, steelLight, 0, 1.62, 0.18));
  // faint oil streaks under the ram
  for (const [ox, oz] of [[-0.2, 0.3], [0.15, 0.25], [0.3, 0.35]]) {
    press.add(box(0.25, 0.005, 0.12, mat(0x1b1d21, { metalness: 0.1, roughness: 0.95 }), ox, 0.86, oz));
  }
  // die block + bolster plate
  press.add(box(1.0, 0.18, 0.85, steelLight, 0, 0.62, 0.2));
  press.add(box(0.72, 0.12, 0.58, oiledSteel, 0, 0.78, 0.2));
  // upper die half (attached to ram)
  press.add(box(0.72, 0.1, 0.58, oiledSteel, 0, 1.62, 0.2));
  // workpiece
  press.add(box(0.48, 0.03, 0.36, mat(0xc9ccd1, { metalness: 0.95, roughness: 0.2 }), 0, 0.86, 0.2));
  // pins & springs (inspect target)
  const inspectParts = new THREE.Group();
  for (const [px, pz] of [[-0.38, 0.38], [0.38, 0.38], [-0.38, 0.04], [0.38, 0.04]]) {
    const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 14), amberPaint);
    spring.position.set(px, 0.95, pz); spring.castShadow = true;
    inspectParts.add(spring);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 10), steelLight);
    pin.position.set(px, 0.97, pz + 0.08);
    inspectParts.add(pin);
  }
  press.add(inspectParts);
  // flywheel (right side, top)
  const flywheelGroup = new THREE.Group();
  flywheelGroup.position.set(1.35, 2.35, -0.25);
  press.add(flywheelGroup);
  // real flywheel: solid rim, hub, 6 solid spokes
  const flywheelMat = mat(0x5a6570, { metalness: 0.6, roughness: 0.35 });
  const flywheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.1, 16, 48), flywheelMat);
  flywheelRim.rotation.z = Math.PI / 2;
  flywheelRim.castShadow = true;
  flywheelGroup.add(flywheelRim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 20), flywheelMat);
  hub.rotation.z = Math.PI / 2;
  flywheelGroup.add(hub);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.4), flywheelMat);
    spoke.rotation.x = (i * Math.PI) / 3;
    flywheelGroup.add(spoke);
  }
  // crankshaft behind flywheel
  const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 16), steelMid);
  crank.rotation.z = Math.PI / 2; crank.position.set(0.95, 2.35, -0.25);
  press.add(crank);
  // clutch housing between flywheel and crown
  press.add(box(0.4, 0.55, 0.6, steelDark, 1.05, 2.6, -0.25));
  press.add(box(0.44, 0.06, 0.64, steelMid, 1.05, 2.88, -0.25));
  // pitman connecting rod from crown to ram (real, with pins at both ends)
  const pitmanLen = 0.85;
  const pitman = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, pitmanLen, 12), oiledSteel);
  pitman.position.set(0, 2.3, 0.18);
  pitman.rotation.x = Math.PI / 2 - 0.15;
  press.add(pitman);
  // pin at crown end
  const pinTop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 10), steelLight);
  pinTop.rotation.z = Math.PI / 2; pinTop.position.set(0, 2.7, 0.18);
  press.add(pinTop);
  // pin at ram end
  const pinBot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 10), steelLight);
  pinBot.rotation.z = Math.PI / 2; pinBot.position.set(0, 1.95, 0.18);
  press.add(pinBot);
  // warning label on crown
  const warnCanvas = document.createElement('canvas');
  warnCanvas.width = 512; warnCanvas.height = 96;
  const wctx = warnCanvas.getContext('2d');
  wctx.fillStyle = '#d92b1c'; wctx.fillRect(0, 0, 512, 96);
  wctx.strokeStyle = '#ffffff'; wctx.lineWidth = 4; wctx.strokeRect(4, 4, 504, 88);
  wctx.fillStyle = '#ffffff'; wctx.font = '700 34px Inter, Arial'; wctx.textAlign = 'center'; wctx.textBaseline = 'middle';
  wctx.fillText('DANGER · ROTATING PARTS', 256, 48);
  const warnTex = new THREE.CanvasTexture(warnCanvas);
  const warnMat = new THREE.MeshBasicMaterial({ map: warnTex });
  const warn = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.04), warnMat);
  warn.position.set(0, 2.9, 0.74);
  press.add(warn);
  // banner mounting brackets
  for (const bx of [-0.5, 0.5]) {
    press.add(box(0.04, 0.12, 0.08, steelLight, bx, 2.78, 0.74));
  }
  // bolts holding the banner
  for (const bx of [-0.55, 0.55]) {
    const wb = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 8), steelLight);
    wb.rotation.x = Math.PI / 2; wb.position.set(bx, 2.9, 0.76);
    press.add(wb);
  }
  // yellow warning sticker with black border
  const warnStickerCanvas = document.createElement('canvas');
  warnStickerCanvas.width = 128; warnStickerCanvas.height = 128;
  const wsc = warnStickerCanvas.getContext('2d');
  wsc.fillStyle = '#d9a441'; wsc.fillRect(0, 0, 128, 128);
  wsc.strokeStyle = '#1b1d21'; wsc.lineWidth = 6; wsc.strokeRect(3, 3, 122, 122);
  wsc.fillStyle = '#1b1d21'; wsc.font = '700 16px Inter, Arial'; wsc.textAlign = 'center'; wsc.textBaseline = 'middle';
  wsc.fillText('!', 64, 50);
  wsc.fillText('CAUTION', 64, 80);
  const warnStickerTex = new THREE.CanvasTexture(warnStickerCanvas);
  const warnSticker = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), new THREE.MeshBasicMaterial({ map: warnStickerTex }));
  warnSticker.position.set(-0.5, 2.7, 0.78);
  press.add(warnSticker);
  const warnSticker2 = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), new THREE.MeshBasicMaterial({ map: warnStickerTex }));
  warnSticker2.position.set(0.5, 2.7, 0.78);
  press.add(warnSticker2);

  // asset number plate
  const plateCanvas = document.createElement('canvas');
  plateCanvas.width = 256; plateCanvas.height = 64;
  const pctx = plateCanvas.getContext('2d');
  pctx.fillStyle = '#e8edf2'; pctx.fillRect(0, 0, 256, 64);
  pctx.fillStyle = '#0e1a24'; pctx.font = '700 16px Inter, Arial'; pctx.textAlign = 'left'; pctx.textBaseline = 'middle';
  pctx.fillText('ASSET PP-200 · 100 T', 12, 22);
  pctx.fillText('Serial 4821 · 2024', 12, 46);
  const plateTex = new THREE.CanvasTexture(plateCanvas);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshBasicMaterial({ map: plateTex }));
  plate.position.set(0.72, 2.4, 0.76);
  press.add(plate);
  // screws on plate corners
  for (const [sx, sy] of [[-0.17, 0.04], [0.17, 0.04], [-0.17, -0.04], [0.17, -0.04]]) {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 8), steelLight);
    sc.rotation.x = Math.PI / 2; sc.position.set(0.72 + sx, 2.4 + sy, 0.77);
    press.add(sc);
  }
  // lubrication point (oil)
  const oilPoint = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 16), mat(0x1b1d21, { metalness: 0.4, roughness: 0.4 }));
  oilPoint.rotation.x = Math.PI / 2; oilPoint.position.set(-0.72, 1.1, 0.8);
  press.add(oilPoint);
  press.add(box(0.12, 0.12, 0.04, amberPaint, -0.72, 1.0, 0.82));
  const oilGlass = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0.65, roughness: 0.05, transmission: 0.7, thickness: 0.1 }));
  oilGlass.position.set(-0.72, 1.1, 0.86);
  press.add(oilGlass);


  // foot pedal with guard (front-left of machine)
  const footPedalGroup = new THREE.Group();
  footPedalGroup.position.set(-0.6, 0, 1.0);
  press.add(footPedalGroup);
  footPedalGroup.add(box(0.5, 0.04, 0.35, steelMid, 0, 0.08, 0));
  footPedalGroup.add(box(0.55, 0.06, 0.4, steelDark, 0, 0.02, 0));
  // ribbed top on pedal
  for (let i = -4; i <= 4; i++) {
    footPedalGroup.add(box(0.02, 0.015, 0.35, steelLight, i * 0.055, 0.105, 0));
  }
  // pedal cable routed along the floor (not floating)
  const pedalCable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.6, 8), rubber);
  pedalCable.position.set(-0.1, 0.06, 0.8);
  pedalCable.rotation.y = 0.5;
  scene.add(pedalCable);
  const hazardCanvas = document.createElement('canvas'); hazardCanvas.width = 128; hazardCanvas.height = 32;
  const hctx = hazardCanvas.getContext('2d');
  for (let i = 0; i < 8; i++) { hctx.fillStyle = i % 2 === 0 ? '#d9a441' : '#1b1d21'; hctx.fillRect(i * 16, 0, 16, 32); }
  const hazardTex = new THREE.CanvasTexture(hazardCanvas);
  const hazardMat = mat(0xd9a441, { map: hazardTex, metalness: 0.3, roughness: 0.5 });
  const pedalGuard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.04), hazardMat);
  pedalGuard.position.set(0, 0.18, 0.2); pedalGuard.rotation.x = -0.3;
  footPedalGroup.add(pedalGuard);

  // ---- guard (hinged, with mesh) ----
  const guardPivot = new THREE.Group();
  guardPivot.position.set(0, 1.62, 0.78);
  press.add(guardPivot);
  // (transparent mesh panel removed - was see-through, replaced by solid panel above)
  // solid mesh panel (was transparent wireframe, replaced for realism)
  const meshPanel2 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.8), new THREE.MeshStandardMaterial({ color: 0x8a93a0, metalness: 0.3, roughness: 0.6, side: THREE.DoubleSide }));
  meshPanel2.position.y = -0.4; meshPanel2.position.z = 0.01;
  guardPivot.add(meshPanel2);
  guardPivot.add(box(1.48, 0.07, 0.07, amberPaint, 0, -0.02, 0));
  guardPivot.add(box(1.48, 0.07, 0.07, amberPaint, 0, -1.12, 0));
  guardPivot.add(box(0.07, 1.16, 0.07, amberPaint, -0.72, -0.56, 0));
  guardPivot.add(box(0.07, 1.16, 0.07, amberPaint, 0.72, -0.56, 0));
  for (let i = 1; i < 4; i++) guardPivot.add(box(0.03, 1.08, 0.03, amberPaint, -0.72 + i * 0.36, -0.56, 0));
  // hinge at top of guard
  for (const sx of [-0.6, 0.6]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 12), steelLight);
    hinge.rotation.z = Math.PI / 2; hinge.position.set(sx, 0.0, 0.04);
    guardPivot.add(hinge);
  }
  // latch at bottom
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), steelLight);
  latch.position.set(0, -1.18, 0.04);
  guardPivot.add(latch);
  const latchHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), steelLight);
  latchHandle.rotation.z = Math.PI / 2; latchHandle.position.set(0, -1.18, 0.1);
  guardPivot.add(latchHandle);
  guardPivot.rotation.x = -1.42; // open

  // ---- isolator post (left) ----
  const isoPost = new THREE.Group();
  isoPost.position.set(-1.25, 0, 0.35);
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
  const isoLampMat = new THREE.MeshStandardMaterial({ color: 0xb88a3c, emissive: 0x6a4a1a, emissiveIntensity: 0.6, roughness: 0.6, metalness: 0.7 });
  const isoLamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), isoLampMat);
  isoLamp.position.set(0, 1.05, 0.2);
  isoPost.add(isoLamp);
  isoPost.add(box(0.12, 0.12, 0.04, steelDark, 0, 1.05, 0.16));

  // ---- control cabinet (right) ----
  const ctrlPost = new THREE.Group();
  ctrlPost.position.set(1.0, 0, 0.6);
  scene.add(ctrlPost);
  ctrlPost.add(box(0.7, 1.35, 0.45, steelDark, 0, 0.68, 0)); // cabinet
  ctrlPost.add(box(0.74, 0.08, 0.49, steelMid, 0, 1.38, 0));
  ctrlPost.add(box(0.58, 0.55, 0.06, steelDark, 0, 1.05, 0.25));
  // start button with bezel
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 24), amberPaint);
  bezel.rotation.x = Math.PI / 2; bezel.position.set(-0.18, 1.2, 0.3);
  ctrlPost.add(bezel);
  const startBtnMat = new THREE.MeshStandardMaterial({ color: 0x3a1512, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.3 });
  const startBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 24), startBtnMat);
  startBtn.rotation.x = Math.PI / 2; startBtn.position.set(-0.18, 1.2, 0.33);
  ctrlPost.add(startBtn);
  const powerLampMat = new THREE.MeshStandardMaterial({ color: 0x3a1512, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.3 });
  const powerLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20), powerLampMat);
  powerLamp.rotation.x = Math.PI / 2; powerLamp.position.set(0.18, 1.2, 0.29);
  ctrlPost.add(powerLamp);
  const powerGlow = new THREE.PointLight(0x39e07a, 0, 3.2, 2);
  powerGlow.position.set(0.18, 1.2, 0.45);
  ctrlPost.add(powerGlow);
  // E-stop
  const estop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 24), mat(0xd92b1c, { metalness: 0.25, roughness: 0.35, emissive: 0x4a0a06, emissiveIntensity: 0.6 }));
  estop.rotation.x = Math.PI / 2; estop.position.set(0, 1.25, 0.40);
  ctrlPost.add(estop);

  // two-hand control buttons on control cabinet front
  const thLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0x3a1512, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.3 }));
  thLeft.rotation.x = Math.PI / 2; thLeft.position.set(-0.15, 0.92, 0.33);
  ctrlPost.add(thLeft);
  const thRight = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0x3a1512, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.3 }));
  thRight.rotation.x = Math.PI / 2; thRight.position.set(0.15, 0.92, 0.33);
  ctrlPost.add(thRight);

  // hydraulic hose from cabinet to ram (rubber black) - routed along the side, not floating
  const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 12), rubber);
  hose.position.set(0.85, 1.1, 0.4);
  hose.rotation.x = Math.PI / 2;
  scene.add(hose);
  // cable glands on cabinet (small cylinders)
  for (const [gx, gy] of [[-0.25, 0.3], [0.0, 0.3], [0.25, 0.3]]) {
    const gland = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 8), steelLight);
    gland.rotation.x = Math.PI / 2; gland.position.set(gx, gy, 0.25);
    ctrlPost.add(gland);
  }
  // conduit down the back of the press
  const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 8), rubber);
  conduit.position.set(0, 1.5, -0.95);
  press.add(conduit);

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
  const zoff = ar ? -standDist : 0;
  const anchors = {
    isolate: new THREE.Vector3(-1.25 * scale, 1.28 * scale, 0.35 * scale).add(new THREE.Vector3(0, 0, zoff)),
    visual: new THREE.Vector3(0 * scale, 1.0 * scale, 0.2 * scale).add(new THREE.Vector3(0, 0, zoff)),
    flywheel: new THREE.Vector3(1.35 * scale, 2.35 * scale, -0.25 * scale).add(new THREE.Vector3(0, 0, zoff)),
    guard: new THREE.Vector3(0 * scale, 1.62 * scale, 0.78 * scale).add(new THREE.Vector3(0, 0, zoff)),
    twohand: new THREE.Vector3(1.0 * scale, 0.94 * scale, 0.92 * scale).add(new THREE.Vector3(0, 0, zoff)),
    footpedal: new THREE.Vector3(-0.6 * scale, 0.15 * scale, 1.0 * scale).add(new THREE.Vector3(0, 0, zoff)),
    oil: new THREE.Vector3(-0.72 * scale, 1.1 * scale, 0.8 * scale).add(new THREE.Vector3(0, 0, zoff)),
    estop: new THREE.Vector3(1.0 * scale, 1.25 * scale, 0.95 * scale).add(new THREE.Vector3(0, 0, zoff)),
  };

  const LABEL_OFFSET = {
    isolate: { x: -0.1, y: 0.5 }, visual: { x: 0, y: 0.46 },
    flywheel: { x: 0, y: 0.5 }, guard: { x: -0.16, y: 0.5 },
    twohand: { x: 0.3, y: 0.5 }, footpedal: { x: 0, y: 0.4 },
    oil: { x: -0.1, y: 0.5 }, estop: { x: 0.3, y: 0.5 },
  };

  const hotspots = {};
  const targets = [];
  let currentStepId = null;
  const basicAmber = new THREE.MeshBasicMaterial({ color: AMBER });
  const basicAmberSoft = new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const basicAmberBright = new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });

  if (isTrain) {
    STEP_IDS.forEach((id) => {
      const g = new THREE.Group();
      if (anchors[id]) g.position.copy(anchors[id]);
      // move proxy slightly forward so nothing occludes it
      g.position.z += 0.2;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), new THREE.MeshBasicMaterial({ color: 0xf2a03d, transparent: true, opacity: 0.0, depthWrite: false, colorWrite: false }));
      hit.userData.stepId = id;
      targets.push(hit);
      g.add(hit);
      const marker = new THREE.Group();
      const markerRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
      markerRing.renderOrder = 9999;
      const markerCentre = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
      markerCentre.renderOrder = 9999;
      marker.add(markerRing);
      marker.add(markerCentre);
      marker.userData = { ring: markerRing, centre: markerCentre };
      marker.visible = false;
      scene.add(marker);
      g.userData = { id, hit, marker, focus: false };
      press.add(g);
      hotspots[id] = g;
    });
  }

  // ---- controls ----
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.825, ar ? -2.0 : 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  if (ar) {
    controls.enabled = false;
  } else {
    controls.minDistance = 1.0; controls.maxDistance = 9.0;
    controls.minPolarAngle = 0.4; controls.maxPolarAngle = 1.55;
    controls.minAzimuthAngle = -1.2; controls.maxAzimuthAngle = 1.2;
    controls.update();
  }
  const FRAME_TARGET = new THREE.Vector3(0, 1.825, 0);
  const FRAME_DIR = new THREE.Vector3(1.6, -0.025, 2.0).normalize();
  // AR distance: fit the whole press span (3.1 m wide x 3.05 m tall) with 10% margin
  function arStandDist() {
    const aspect = Math.max(0.1, camera.aspect);
    const vfov = (70 * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const dv = (PRESS_SPAN_H / 2) / Math.tan(vfov / 2);
    const dh = (PRESS_SPAN_W / 2) / Math.tan(hfov / 2);
    return Math.max(dv, dh) * 1.10;
  }
  let userMoved = false;
  let pressFrameTarget = new THREE.Vector3(0, 1.825, 0);
  let pressFrameEyeY = 2.425;
  let pressFrameCenterZ = 0;
  let pressFrameCenterX = 0;
  let pressFrameCorners = [];
  function pressFrameDistance(aspect) {
    press.updateWorldMatrix(true, true);
    const box = new THREE.Box3();
    press.traverse((o) => { if (o.isMesh && !(o.userData && o.userData.stepId)) box.expandByObject(o); });
    const center = box.getCenter(new THREE.Vector3());
    const corners = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
    pressFrameCorners = corners;
    const tmpCam = new THREE.PerspectiveCamera(70, aspect, 0.1, 80);
    tmpCam.updateProjectionMatrix();
    const MARGIN_X = 0.8;
    const MARGIN_Y_HI = 0.85;
    const MARGIN_Y_LO = -0.45;
    const desiredCenterNdc = (MARGIN_Y_HI + MARGIN_Y_LO) / 2;
    const tanHalfFov = Math.tan((70 * Math.PI / 180) / 2);
    function fit(targetY) {
      function ok(d) {
        tmpCam.position.set(center.x, center.y, center.z + d);
        tmpCam.lookAt(center.x, targetY, center.z);
        tmpCam.updateMatrixWorld();
        tmpCam.updateProjectionMatrix();
        const proj = new THREE.Matrix4().multiplyMatrices(tmpCam.projectionMatrix, tmpCam.matrixWorldInverse);
        for (const c of corners) {
          const v = c.clone().applyMatrix4(proj);
          if (v.x < -MARGIN_X || v.x > MARGIN_X) return false;
          if (v.y < MARGIN_Y_LO || v.y > MARGIN_Y_HI) return false;
        }
        return true;
      }
      let lo = 0.5, hi = 60;
      while (!ok(hi) && hi < 400) hi *= 2;
      for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
      return hi;
    }
    let targetY = center.y;
    let d = fit(targetY);
    for (let i = 0; i < 3; i++) {
      const offset = desiredCenterNdc * d * tanHalfFov;
      targetY = center.y - offset;
      d = fit(targetY);
    }
    pressFrameTarget = new THREE.Vector3(center.x, targetY, center.z);
    pressFrameEyeY = center.y;
    pressFrameCenterX = center.x;
    pressFrameCenterZ = center.z;
    return d;
  }
  function frameCamera() {
    if (!isTrain || ar) return;
    const w0 = canvas.clientWidth || 800;
    const h0 = canvas.clientHeight || 600;
    const aspect = Math.max(0.1, w0 / h0);
    camera.aspect = aspect;
    renderer.setSize(w0, h0, false);
    const narrow = aspect < 0.85;
    camera.fov = 70;
    controls.minDistance = 1.0;
    controls.maxDistance = narrow ? 20 : 12;
    if (!userMoved) {
      const d = pressFrameDistance(aspect);
      camera.position.set(pressFrameCenterX, pressFrameEyeY, pressFrameCenterZ + d);
      controls.target.copy(pressFrameTarget);
  
    }
    // measure
    try {
      camera.updateMatrixWorld();
      const proj = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
      for (const c of pressFrameCorners) {
        const v = c.clone().applyMatrix4(proj);
        minX=Math.min(minX,v.x); maxX=Math.max(maxX,v.x);
        minY=Math.min(minY,v.y); maxY=Math.max(maxY,v.y);
      }
      const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
      const meas = { machine:'press', distance: camera.position.z - pressFrameCenterZ, aspect: w/h, widthFill:(maxX-minX)/2, heightFill:(maxY-minY)/2, topPx:(1-maxY)*h/2, bottomPx:(1+minY)*h/2, w, h };
    

    } catch(e){ console.warn('measure failed', e); }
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
    const params = new URLSearchParams(window.location.search);
    const camYaw = parseFloat(params.get('camYaw') || '0');
    if (arTest && camYaw) {
      camera.rotation.y = -camYaw * (Math.PI / 180);
    } else {
      camera.lookAt(0, 1.525, -arStandDist());
    }
  }

  // ---- tween state ----
  let arController = null;
  if (ar) {
    arController = createARController({
      renderer, scene, camera, contentRoot: press, targets,
      onAction: (id) => { if (opts.onAction) opts.onAction(id); },
      onFallback: (note) => { if (opts.onArFallback) opts.onArFallback(note); },
      onStatus: (st) => { if (st === 'placed' && opts.onPlaced) opts.onPlaced(); },
    });
    const btn = document.createElement('button');
    btn.textContent = 'Start AR';
    btn.style.position = 'absolute';
    btn.style.bottom = '12px';
    btn.style.left = '50%';
    btn.style.transform = 'translateX(-50%)';
    btn.style.zIndex = '8';
    btn.style.padding = '10px 16px';
    btn.style.borderRadius = '999px';
    btn.style.border = '1px solid #f2a03d';
    btn.style.background = 'rgba(14,26,36,0.85)';
    btn.style.color = '#f2a03d';
    btn.style.fontWeight = '600';
    btn.style.cursor = 'pointer';
    if (canvas.parentElement) canvas.parentElement.appendChild(btn);
    btn.addEventListener('click', () => { arController.start(); });
  }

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
    if (id === 'visual') { tween(inspectParts.position, 'y', 0.0, 300); }
    if (id === 'flywheel') {
      // one full turn
      const start = flywheelGroup.rotation.x;
      tween(flywheelGroup.rotation, 'x', start + Math.PI * 2, 1200);
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) {
          const ctx = new Ctx();
          const o = ctx.createOscillator(); const g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = 220;
          g.gain.value = 0.08;
          o.connect(g); g.connect(ctx.destination);
          o.start(); o.stop(ctx.currentTime + 0.25);
        }
      } catch (e) {}
    }
    if (id === 'guard') { tween(guardPivot.rotation, 'x', 0, 760); }
    if (id === 'twohand') {
      tween(startBtn.position, 'z', 0.24, 200);
      powerLampMat.color.setHex(0x39e07a); powerLampMat.emissive.setHex(0x39e07a); powerLampMat.emissiveIntensity = 2.6;
    }
    if (id === 'footpedal') { tween(pedalGuard.rotation, 'x', 0.4, 500); }
    if (id === 'oil') { /* oil point touched; no motion */ }
    if (id === 'estop') {
      estop.position.z = 0.24;
      state.locked = true;
    }
  }

  function resetVisuals() {
    state.powered = false; state.locked = false; tweens.length = 0;
    isoLever.rotation.z = 0.35;
    isoLampMat.color.setHex(0xff3b30); isoLampMat.emissive.setHex(0xff2a1f); isoLampMat.emissiveIntensity = 1.8;
    guardPivot.rotation.x = -1.42;
    flywheelGroup.rotation.x = 0;
    startBtn.position.z = 0.33;
    powerLampMat.color.setHex(0x3a1512); powerLampMat.emissive.setHex(0x000000); powerLampMat.emissiveIntensity = 0;
    powerGlow.intensity = 0;
    estop.position.z = 0.3;
  }

  function markDone(id) { applyStepVisual(id); const h = hotspots[id]; if (h) { h.visible = false; const m = h.userData && h.userData.marker; if (m) m.visible = false; } }
  function setFocus(id) {
    currentStepId = id;
    STEP_IDS.forEach((sid) => {
      const h = hotspots[sid]; if (!h) return;
      const hit = h.userData && h.userData.hit;
      const marker = h.userData && h.userData.marker;
      const focused = sid === id;
      if (h.userData) h.userData.focus = focused;
      if (hit && hit.material) hit.material.opacity = 0;
      if (marker) {
        const ring = marker.userData && marker.userData.ring;
        const centre = marker.userData && marker.userData.centre;
        if (ring && ring.material) { ring.material.opacity = focused ? 0.9 : 0; ring.material.depthTest = false; ring.material.depthWrite = false; ring.renderOrder = 9999; }
        if (centre && centre.material) { centre.material.opacity = focused ? 0.45 : 0; centre.material.depthTest = false; centre.material.depthWrite = false; centre.renderOrder = 9999; }
        marker.renderOrder = 9999;
      }
    });
  }
  function setPlan(plan = {}) {
    if (!isTrain) return;
    if (!plan) return;
    const hintSteps = plan.hintSteps || [];
    if (plan.currentStep) setFocus(plan.currentStep);
    else if (hintSteps.length) setFocus(hintSteps[hintSteps.length-1]);
    STEP_IDS.forEach((id) => {
      const h = hotspots[id]; if (!h) return;
      if (h.userData) h.userData.focus = hintSteps.includes(id);
    });
  }
  function resetRound(plan) {
    resetVisuals();
    if (isTrain) { Object.keys(hotspots).forEach((id) => { if (hotspots[id]) hotspots[id].visible = true; }); setPlan(plan); }
    state.locked = false;
  }

  // ---- picking ----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pickFromRay(ray) {
    raycaster.ray.copy(ray);
    const hits = raycaster.intersectObjects(targets, false);
    let chosen = null;
    for (const h of hits) {
      const id = h.object.userData.stepId;
      const hs = hotspots[id];
      if (!hs || !hs.visible) continue;
      if (currentStepId && id === currentStepId) { chosen = id; break; }
      if (!chosen) chosen = id;
    }
    return chosen;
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
    if (id && id === currentStepId) onAction(id);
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
        if (id && id === currentStepId) onAction(id);
      });
      rig.add(c); xrControllers.push(c);
    }
    renderer.xr.addEventListener('sessionstart', () => { controls.enabled = false; rig.position.set(0, 0, 0); camera.position.set(1.6, 1.5, 0.6); camera.lookAt(0, 1.525, -standDist); });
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
  let baseAlpha = null, baseBeta = null, baseGamma = null;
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

  if (ar && false) {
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
        if (!placed) { if (ar) press.position.z = -arStandDist(); placed = true; state.placed = true; press.visible = true; if (hasOrient) { baseAlpha = orientAlpha; baseBeta = orientBeta; baseGamma = orientGamma; } onPlaced(); }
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
      if (ar) press.position.z = -arStandDist();
      press.visible = true;
      if (hasOrient) { baseAlpha = orientAlpha; baseBeta = orientBeta; baseGamma = orientGamma; }
      onPlaced();
      canvas.removeEventListener('pointerup', placeHandler);
    };
    press.position.z = -arStandDist();
    press.visible = true;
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
    if (ar) {
      const d = arStandDist();
      camera.lookAt(0, 1.525, -d);
      if (!placed) {
        press.position.z = -d;
        press.visible = true;
      }
    }
  }
  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  resize();

  // ---- loop ----
  const clock = new THREE.Clock();
  let spin = 0;
  let dwell = {}; // stepId -> accumulated ms
  renderer.setAnimationLoop((xrTime, frame) => {
    if (arController) arController.update(frame);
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
    flywheelGroup.rotation.x = spin;
    if (state.powered) {} // placeholder

    if (isTrain) {
      STEP_IDS.forEach((id) => {
        const h = hotspots[id];
        if (!h) return;
        const marker = h.userData && h.userData.marker;
        if (!marker) return;
        if (!h.visible) { marker.visible = false; return; }
        const focused = !!(h.userData && h.userData.focus);
        marker.visible = focused;
        if (!focused) return;
        const wp = new THREE.Vector3();
        h.getWorldPosition(wp);
        marker.position.copy(wp);
        marker.quaternion.copy(camera.quaternion);
        const dist = camera.position.distanceTo(wp);
        const fov = (camera.fov * Math.PI) / 180;
        const focal = (canvas.clientHeight || 600) / 2 / Math.tan(fov / 2);
        const desired = 11 * dist / Math.max(1, focal);
        marker.scale.setScalar(desired);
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
            if (id && id === currentStepId && hotspots[id] && hotspots[id].visible && !state.locked) {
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

    // AR device orientation look-around (relative to placement baseline)
    if (ar && hasOrient && placed) {
      const deg = Math.PI / 180;
      if (baseAlpha === null) { baseAlpha = orientAlpha; baseBeta = orientBeta; baseGamma = orientGamma; }
      const screenAngle = (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === 'number') ? window.screen.orientation.angle : (window.orientation || 0);
      const qCur = orientToQuat(orientAlpha, orientBeta, orientGamma, screenAngle);
      const qBase = orientToQuat(baseAlpha, baseBeta, baseGamma, screenAngle);
      const qRel = qBase.clone().invert().multiply(qCur);
      camera.quaternion.copy(qRel);
    }

    if (controls.enabled) controls.update();
    else if (!renderer.xr.isPresenting && controls.autoRotate) controls.update();

    // idle sway: 1-2 degree slow movement so it feels like a person standing
    if (!ar && !renderer.xr.isPresenting) {
      const t = performance.now() * 0.0003;
      camera.rotation.y += Math.sin(t) * 0.0003;
      camera.rotation.x += Math.cos(t * 0.7) * 0.0002;
    }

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


  return { setPlan, setFocus, resetRound, markDone, screenPoint, lock: () => { state.locked = true; }, unlock: () => { state.locked = false; }, dispose, resetVisuals, isAr: ar };
}
