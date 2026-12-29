import React, { useEffect, useRef, useState } from 'react';

// Dev-only hand tracking test page. Not linked in nav or landing.
// Reuses the same MediaPipe HandLandmarker code path as AR mode.

const VISION_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm';
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export default function HandTest() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const landmarkerRef = useRef(null);
  const rafRef = useRef(null);
  const statsRef = useRef({ frames: 0, hands: 0, start: 0, last: 0 });
  const [status, setStatus] = useState('idle');
  const [frames, setFrames] = useState(0);
  const [handPct, setHandPct] = useState(0);
  const [leverAngle, setLeverAngle] = useState(0.35);
  const [videoSrc, setVideoSrc] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setStatus('loading model');
        const vision = await import(VISION_URL);
        const filesetResolver = await vision.FilesetResolver.forVisionTasks(WASM_URL);
        const lm = await vision.HandLandmarker.createFromOptions(filesetResolver, {
          baseOptions: { modelAssetPath: MODEL_URL },
          runningMode: 'VIDEO',
          numHands: 1,
        });
        if (cancelled) return;
        landmarkerRef.current = lm;
        setStatus('model ready');
      } catch (e) {
        setStatus('model failed: ' + (e && e.message ? e.message : e));
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const startLoop = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const lm = landmarkerRef.current;
    if (!video || !canvas || !lm) return;
    const ctx = canvas.getContext('2d');
    statsRef.current = { frames: 0, hands: 0, start: performance.now(), last: 0 };
    const tick = () => {
      if (video.readyState >= 2) {
        const now = performance.now();
        if (now - statsRef.current.last > 33) {
          statsRef.current.last = now;
          try {
            const res = lm.detectForVideo(video, now);
            statsRef.current.frames++;
            canvas.width = video.videoWidth || canvas.clientWidth;
            canvas.height = video.videoHeight || canvas.clientHeight;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (res && res.landmarks && res.landmarks.length > 0) {
              statsRef.current.hands++;
              const lm0 = res.landmarks[0];
              // draw landmarks
              ctx.fillStyle = '#f2a03d';
              for (const p of lm0) {
                ctx.beginPath();
                ctx.arc(p.x * canvas.width, p.y * canvas.height, 4, 0, Math.PI * 2);
                ctx.fill();
              }
              // connections
              const pairs = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
              ctx.strokeStyle = '#f2a03d';
              ctx.lineWidth = 2;
              for (const [a,b] of pairs) {
                ctx.beginPath();
                ctx.moveTo(lm0[a].x * canvas.width, lm0[a].y * canvas.height);
                ctx.lineTo(lm0[b].x * canvas.width, lm0[b].y * canvas.height);
                ctx.stroke();
              }
              // lever angle mapping: mirror tip x to 0.35..2.55
              const tip = lm0[8];
              const angle = 0.35 + (1 - tip.x) * (2.55 - 0.35);
              setLeverAngle(angle);
            }
            const f = statsRef.current.frames;
            const h = statsRef.current.hands;
            setFrames(f);
            setHandPct(f > 0 ? (h / f) * 100 : 0);
          } catch (e) { /* ignore */ }
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const onFile = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    setVideoSrc(url);
    setStatus('video loaded');
  };

  const loadSample = () => {
    setVideoSrc('/hand-clip.mp4');
    setStatus('sample loaded');
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoSrc) return;
    video.src = videoSrc;
    video.loop = true;
    video.muted = true;
    video.play().then(() => { startLoop(); }).catch(() => { startLoop(); });
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [videoSrc]);

  return (
    <div style={{ minHeight: '100vh', background: '#0e1a24', color: '#e8edf2', padding: 24, fontFamily: 'Inter, sans-serif' }}>
      <h1 style={{ color: '#f2a03d' }}>Hand tracking test (dev)</h1>
      <p>No nav link. MediaPipe HandLandmarker from CDN, same as AR mode.</p>
      <input type="file" accept="video/*" onChange={onFile} />
      <button onClick={loadSample} style={{ marginLeft: 12 }}>Load sample clip</button>
      <div style={{ position: 'relative', width: '640px', maxWidth: '100%', marginTop: 16 }}>
        <video ref={videoRef} style={{ width: '100%', display: 'block' }} playsInline />
        <canvas ref={canvasRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
      </div>
      <div style={{ marginTop: 16, fontFamily: 'JetBrains Mono, monospace' }}>
        <div>Status: {status}</div>
        <div>Frames processed: {frames}</div>
        <div>Hand found: {handPct.toFixed(1)}%</div>
        <div>Lever angle: {leverAngle.toFixed(3)} rad</div>
      </div>
    </div>
  );
}
