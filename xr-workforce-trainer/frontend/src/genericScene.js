import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MACHINE_BUILDERS } from './machines.js';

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
  else { scene.background = new THREE.Color(0x8a9098); scene.fog = new THREE.Fog(0x8a9098, 12, 30); }

  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 80);
  camera.position.set(0, 1.8, 3.5);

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

  // floor
  const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 32), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.1, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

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

  // frame camera to the machine so wide machines (brake) are not cut off
  const _box = new THREE.Box3().setFromObject(machineGroup);
  const _size = _box.getSize(new THREE.Vector3());
  const _center = _box.getCenter(new THREE.Vector3());
  const _span = Math.max(_size.x, _size.y, 0.5);
  const _dist = (_span / 2) / Math.tan((70 * Math.PI / 180) / 2) * 1.35;
  camera.position.set(_center.x, _center.y + _size.y * 0.1, _dist);

  // camera target
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(_center);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 1.0;
  controls.maxDistance = 9.0;

  // resize
  function resize() {
    const w = canvas.clientWidth || 800;
    const h = canvas.clientHeight || 600;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // hotspots
  const hotspots = {};
  const targets = [];
  const STEP_IDS = (opts.stepIds || []);
  if (isTrain) {
    STEP_IDS.forEach((id, i) => {
      const g = new THREE.Group();
      g.position.set((i - STEP_IDS.length / 2) * 0.3, 1.0, 0.5);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.userData.stepId = id;
      targets.push(hit);
      g.add(hit);
      g.userData = { id, hit, focus: false };
      scene.add(g);
      hotspots[id] = g;
    });
  }

  let state = { locked: false };
  function markDone(id) { const h = hotspots[id]; if (h) h.visible = false; }
  function resetRound(plan) { /* no-op for generic */ }
  function lock() { state.locked = true; }
  function unlock() { state.locked = false; }
  function setPlan(p) { /* no-op */ }
  function dispose() {
    window.removeEventListener('resize', resize);
    renderer.dispose();
  }

  // render loop
  let raf;
  function animate() {
    raf = requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  // click handling
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  function onClick(e) {
    if (state.locked) return;
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.stepId;
      if (id) onAction(id);
    }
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

  return { markDone, resetRound, lock, unlock, setPlan, dispose, targets, hotspots };
}