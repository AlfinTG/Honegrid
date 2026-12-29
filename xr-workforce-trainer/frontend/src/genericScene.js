import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MACHINE_BUILDERS } from './machines.js';
import { createARController } from './arWebXR.js';

export function createGenericScene(canvas, opts = {}) {
  const mode = opts.mode || 'hero';
  const isTrain = mode === 'train';
  const ar = !!opts.ar;
  const onAction = opts.onAction || (() => {});
  const machineId = opts.machine || 'press';

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: ar, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  if (ar) renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  if (ar) { scene.background = null; }
  else { scene.background = new THREE.Color(0x8a9098); scene.fog = new THREE.Fog(0x8a9098, 8, 28); }

  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 80);

  // lighting
  const key = new THREE.DirectionalLight(0xfff1dc, 9.0);
  key.position.set(4, 6, 3);
  key.castShadow = true;
  key.shadow.mapSize.width = 1024;
  key.shadow.mapSize.height = 1024;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 3.0);
  fill.position.set(-4, 4, -2);
  scene.add(fill);
  // HDRI
  import('three/addons/loaders/RGBELoader.js').then((m) => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    new m.RGBELoader().load('/textures/machine_shop_01.hdr', (tex) => {
      const envRT = pmrem.fromEquirectangular(tex);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.2;
      tex.dispose(); pmrem.dispose();
    });
  });

  // floor (same textured diamond-plate standard as the press)
  const texLoader = new THREE.TextureLoader();
  function loadTintedTex(path, targetHex, rx, ry) {
    const img = new Image(); img.crossOrigin = 'anonymous';
    const tex = new THREE.Texture();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry); tex.colorSpace = THREE.SRGBColorSpace;
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height); const px = d.data;
      const tr = (targetHex >> 16) & 0xff, tg = (targetHex >> 8) & 0xff, tb = targetHex & 0xff;
      for (let i = 0; i < px.length; i += 4) {
        const lum = (px[i] * 0.299 + px[i+1] * 0.587 + px[i+2] * 0.114) / 255;
        px[i] = Math.min(255, Math.round(tr * lum * 1.4)); px[i+1] = Math.min(255, Math.round(tg * lum * 1.4)); px[i+2] = Math.min(255, Math.round(tb * lum * 1.4));
      }
      ctx.putImageData(d, 0, 0); tex.image = c; tex.needsUpdate = true;
    };
    img.src = path; return tex;
  }
  const floorDiff = loadTintedTex('/textures/metal_plate_diff.jpg', 0x888888, 13, 13);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.9, map: floorDiff }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(24, 48, 0x26405a, 0x172836);
  grid.position.y = 0.004;
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  scene.add(grid);

  // build machine model
  const mats = {
    steelDark: new THREE.MeshStandardMaterial({ color: 0x46525c, metalness: 0.15, roughness: 0.6 }),
    steelMid: new THREE.MeshStandardMaterial({ color: 0x505c68, metalness: 0.15, roughness: 0.55 }),
    steelLight: new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.85, roughness: 0.3 }),
    painted: new THREE.MeshStandardMaterial({ color: 0x5a6570, metalness: 0.15, roughness: 0.6 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.05, roughness: 0.95 }),
  };
  const builder = MACHINE_BUILDERS[machineId];
  const machineGroup = builder ? builder(mats) : new THREE.Group();
  machineGroup.position.set(0, 0, 0);
  scene.add(machineGroup);

  // frame camera to the machine's bounding box, fitting width AND height for any aspect ratio
  machineGroup.updateWorldMatrix(true, true);
  // measure machine's own box only: exclude hotspot proxies
  const _box = new THREE.Box3();
  machineGroup.traverse((o) => { if (o.isMesh && !(o.userData && o.userData.stepId)) _box.expandByObject(o); });
  const _center = _box.getCenter(new THREE.Vector3());
  const _size = _box.getSize(new THREE.Vector3());
  const _corners = [];
  for (const x of [_box.min.x, _box.max.x]) for (const y of [_box.min.y, _box.max.y]) for (const z of [_box.min.z, _box.max.z]) _corners.push(new THREE.Vector3(x, y, z));
  const _target = _center.clone();
  _target.y = _center.y + Math.min(0.15, _size.y * 0.08);
  const _eyeFactor = machineId === 'moulder' ? 0.12 : 0.3;
  const EYE_Y = _target.y + Math.max(0.4, _size.y * _eyeFactor);
  // per-machine framing margins: drill needs >=56px top; grinder needs >=16px sides
  const _margins = machineId === 'drill' ? { x: 0.94, yHi: 0.86 }
    : machineId === 'grinder' ? { x: 0.90, yHi: 0.9 }
    : { x: 0.94, yHi: 0.9 };
  let _userMoved = false;
  let _measuredOnce = false;
  let _lastDistance = 0;
  function _fitDistance(aspect) {
    const tmpCam = new THREE.PerspectiveCamera(70, aspect, 0.1, 80);
    tmpCam.updateProjectionMatrix();
    function ok(d) {
      tmpCam.position.set(_center.x, EYE_Y, _center.z + d);
      tmpCam.lookAt(_target);
      tmpCam.updateMatrixWorld();
      tmpCam.updateProjectionMatrix();
      const proj = new THREE.Matrix4().multiplyMatrices(tmpCam.projectionMatrix, tmpCam.matrixWorldInverse);
      for (const c of _corners) {
        const v = c.clone().applyMatrix4(proj);
        const nx = v.x, ny = v.y;
        if (nx < -_margins.x || nx > _margins.x) return false;
        if (ny < -0.85 || ny > _margins.yHi) return false;
      }
      return true;
    }
    let lo = 0.5, hi = 60;
    while (!ok(hi) && hi < 400) hi *= 2;
    for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
    return hi;
  }
  function _frameCamera() {
    const w = canvas.clientWidth || 800;
    const h = canvas.clientHeight || 600;
    const aspect = Math.max(0.1, w / h);
    renderer.setSize(w, h, false);
    camera.fov = 70;
    camera.aspect = aspect;
    if (!_userMoved) {
      const d = _fitDistance(aspect);
      _lastDistance = d;
      camera.position.set(_center.x, EYE_Y, _center.z + d);
      controls.target.copy(_target);
      console.log('[genericScene] machine=' + machineId + ' aspect=' + aspect.toFixed(3) + ' distance=' + d.toFixed(3) + ' size=' + _size.x.toFixed(2) + 'x' + _size.y.toFixed(2) + 'x' + _size.z.toFixed(2));
    }
    camera.updateProjectionMatrix();
    controls.update();
    // measure on-screen box of the machine bounding box
    try {
      camera.updateMatrixWorld();
      const proj = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const c of _corners) {
        const v = c.clone().applyMatrix4(proj);
        minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
        minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
      }
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 600;
      const widthFill = (maxX - minX) / 2;
      const heightFill = (maxY - minY) / 2;
      const topPx = (1 - maxY) * h / 2;
      const bottomPx = (1 + minY) * h / 2;
      if (!_measuredOnce) {
        _measuredOnce = true;
        const meas = { machine: machineId, distance: _lastDistance, aspect: w / h, widthFill, heightFill, topPx, bottomPx, w, h };
        console.log('[frame] ' + machineId + ' distance=' + _lastDistance.toFixed(3) + ' widthFill=' + widthFill.toFixed(3) + ' heightFill=' + heightFill.toFixed(3) + ' topPx=' + topPx.toFixed(1) + ' bottomPx=' + bottomPx.toFixed(1));
        window.__frameMeasure = meas;
        window.__frameMeasureAll = window.__frameMeasureAll || {};
        window.__frameMeasureAll[machineId] = meas;
      }
    } catch (e) { console.warn('measure failed', e); }
  }

  // camera target
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(_target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 1.0;
  controls.maxDistance = 40;
  controls.addEventListener('start', () => { _userMoved = true; });

  _frameCamera();

  // resize
  const _ro = new ResizeObserver(() => _frameCamera());
  _ro.observe(canvas);
  window.addEventListener('resize', _frameCamera);

  // hotspots
  const hotspots = {};
  const targets = [];
  let currentStepId = null;
  const STEP_IDS = (opts.stepIds || []);
  const GENERIC_ANCHORS = {
    lathe: { isolate: [-0.72, 1.3, 0.28], chuckkey: [-0.5, 1.2, 0.14], guard: [-0.5, 1.35, 0.28], visual: [0, 1.0, 0.2], oil: [0.12, 1.0, 0.24], estop: [-0.72, 1.2, 0.28] },
    drill: { isolate: [0.34, 1.8, 0.18], chuckkey: [0.18, 1.46, 0.12], guard: [-0.02, 2.2, 0.16], visual: [0.1, 1.0, 0.12], oil: [0, 0.5, 0.1], estop: [0.34, 1.7, 0.18] },
    grinder: { isolate: [0.2, 1.0, 0.22], toolrest: [0.34, 1.04, 0.26], eyeshield: [-0.34, 1.5, 0.22], guard: [-0.34, 1.28, 0.2], visual: [0, 1.22, 0.18], estop: [0.2, 0.9, 0.22] },
    moulder: { isolate: [1.35, 1.05, 0.49], gate: [-0.15, 0.92, 0.52], heater: [0.6, 0.9, 0.12], visual: [-0.22, 0.95, 0.15], oil: [0.6, 0.75, -0.55], estop: [1.35, 0.92, 0.49] },
    brake: { isolate: [1.38, 1.0, 0.58], lightcurtain: [0, 0.68, 0.42], twohand: [0, 1.22, 0.1], visual: [0, 0.57, 0.1], oil: [0, 0.4, 0.0], estop: [1.38, 0.95, 0.58] },
  };
  if (isTrain) {
    STEP_IDS.forEach((id, i) => {
      const g = new THREE.Group();
      const a = GENERIC_ANCHORS[machineId] && GENERIC_ANCHORS[machineId][id];
      if (a) g.position.set(a[0], a[1], a[2] + 0.12);
      else g.position.set((i - STEP_IDS.length / 2) * 0.3, 1.0, 0.62);
      const hitMat = new THREE.MeshBasicMaterial({ color: 0xf2a03d, transparent: true, opacity: 0.0, depthWrite: false });
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), hitMat);
      hit.userData.stepId = id;
      targets.push(hit);
      g.add(hit);
      g.userData = { id, hit, focus: false };
      machineGroup.add(g);
      hotspots[id] = g;
    });
  }

  let arController = null;
  if (ar) {
    arController = createARController({
      renderer, scene, camera, contentRoot: machineGroup, targets,
      onAction: (id) => { if (opts.onAction) opts.onAction(id); },
      onFallback: (note) => { if (opts.onArFallback) opts.onArFallback(note); },
      onStatus: (s) => { if (s === 'placed' && opts.onPlaced) opts.onPlaced(); },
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

  let state = { locked: false };
  function markDone(id) { const h = hotspots[id]; if (h) h.visible = false; }
  function resetRound(plan) { if (isTrain) { Object.keys(hotspots).forEach((id) => { if (hotspots[id]) hotspots[id].visible = true; }); setPlan(plan); } }
  function lock() { state.locked = true; }
  function unlock() { state.locked = false; }
  function setFocus(id) {
    currentStepId = id;
    STEP_IDS.forEach((sid) => {
      const h = hotspots[sid];
      if (!h) return;
      const hit = h.children && h.children[0];
      const focused = sid === id;
      h.userData.focus = focused;
      if (hit && hit.material) {
        hit.material.opacity = focused ? 0.45 : 0.12;
      }
      h.scale.setScalar(focused ? 1.15 : 0.9);
    });
  }
  function setPlan(p) {
    if (p && p.currentStep) setFocus(p.currentStep);
    else if (p && Array.isArray(p.hintSteps) && p.hintSteps.length) setFocus(p.hintSteps[p.hintSteps.length-1]);
  }
  function dispose() {
    renderer.setAnimationLoop(null);
    window.removeEventListener('resize', _frameCamera);
    _ro.disconnect();
    renderer.dispose();
  }

  // render loop
  function animate(t, frame) {
    if (arController) arController.update(frame);
    controls.update();
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(animate);

  // click handling
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  function pickClient(x, y) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((x - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((y - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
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
  function onClick(e) {
    if (state.locked) return;
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const id = pickClient(e.clientX, e.clientY);
    if (id) onAction(id);
  }
  canvas.addEventListener('click', onClick);

  // touch handling
  function onTouch(e) {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((t.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((t.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.stepId;
      if (id) onAction(id);
    }
  }
  canvas.addEventListener('touchstart', onTouch, { passive: true });


  return { markDone, resetRound, lock, unlock, setPlan, setFocus, dispose, targets, hotspots };
}