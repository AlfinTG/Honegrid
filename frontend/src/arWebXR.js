import * as THREE from 'three';

// Real WebXR immersive-ar helper: hit-test placement, optional anchors, fallback reasons.
export function createARController({ renderer, scene, camera, contentRoot, targets, onAction, onFallback, onStatus }) {
  const state = { session: null, hitSource: null, refSpace: null, reticle: null, anchor: null, pending: false, placed: false };

  const reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.12, 0.15, 32),
    new THREE.MeshBasicMaterial({ color: 0xf2a03d, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  reticle.rotation.x = -Math.PI / 2;
  reticle.visible = false;
  scene.add(reticle);
  state.reticle = reticle;

  function reasonFromError(e) {
    if (!e) return 'AR could not start. Switched to 3D room view.';
    if (e.message === 'no-webxr') return 'This browser does not support WebXR. Switched to 3D room view.';
    if (e.message === 'no-immersive-ar') return 'This device does not support immersive AR. Switched to 3D room view.';
    if (e.name === 'NotAllowedError') return 'AR permission denied. Switched to 3D room view.';
    if (e.name === 'SecurityError') return 'AR needs a secure (HTTPS) context. Switched to 3D room view.';
    return 'AR could not start. Switched to 3D room view.';
  }

  async function start() {
    try {
      if (!navigator.xr) throw new Error('no-webxr');
      const supported = await navigator.xr.isSessionSupported('immersive-ar');
      if (!supported) throw new Error('no-immersive-ar');
      const session = await navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['anchors', 'dom-overlay', 'light-estimation'],
        domOverlay: { root: document.body },
      });
      state.session = session;
      renderer.xr.enabled = true;
      renderer.xr.setSession(session);
      state.refSpace = await session.requestReferenceSpace('local');
      const viewerSpace = await session.requestReferenceSpace('viewer');
      state.hitSource = await session.requestHitTestSource({ space: viewerSpace });

      session.addEventListener('select', () => {
        if (!state.placed) {
          if (reticle.visible) state.pending = true;
          return;
        }
        try {
          const raycaster = new THREE.Raycaster();
          raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
          const hits = raycaster.intersectObjects(targets || [], true);
          if (hits.length > 0 && hits[0].object && hits[0].object.userData && hits[0].object.userData.stepId) {
            if (onAction) onAction(hits[0].object.userData.stepId);
          }
        } catch (e) {}
      });
      session.addEventListener('end', () => {
        state.session = null;
        state.hitSource = null;
        reticle.visible = false;
        if (onStatus) onStatus('ended');
      });
      if (onStatus) onStatus('started');
    } catch (e) {
      if (onFallback) onFallback(reasonFromError(e));
    }
  }

  function update(frame) {
    if (!state.session || !state.hitSource || !frame || !state.refSpace) return;
    const results = frame.getHitTestResults(state.hitSource);
    if (results.length > 0) {
      const pose = results[0].getPose(state.refSpace);
      if (pose) {
        reticle.visible = true;
        reticle.matrix.fromArray(pose.transform.matrix);
        reticle.matrix.decompose(reticle.position, reticle.quaternion, reticle.scale);
        if (state.pending) {
          state.pending = false;
          state.placed = true;
          contentRoot.position.copy(reticle.position);
          contentRoot.quaternion.copy(reticle.quaternion);
          if (frame.createAnchor) {
            try {
              frame.createAnchor(results[0].getPose(state.refSpace).transform, state.refSpace)
                .then((a) => { state.anchor = a; })
                .catch(() => {});
            } catch (e) {}
          }
          if (onStatus) onStatus('placed');
        }
      }
    } else {
      reticle.visible = false;
    }
    if (state.anchor) {
      const pose = frame.getPose(state.anchor.anchorSpace, state.refSpace);
      if (pose) {
        contentRoot.position.set(pose.transform.position.x, pose.transform.position.y, pose.transform.position.z);
        contentRoot.quaternion.set(pose.transform.orientation.x, pose.transform.orientation.y, pose.transform.orientation.z, pose.transform.orientation.w);
      }
    }
  }

  function dispose() {
    if (state.session) {
      try { state.session.end(); } catch (e) {}
    }
    if (reticle.parent) reticle.parent.remove(reticle);
  }

  return { start, update, dispose, isPlaced: () => state.placed };
}