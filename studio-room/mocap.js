/* Webcam face motion capture, in the browser, no install. No DOM and no rendering engine needed.
 * Contract agreed with Astra (Avatar Studio):
 *   import { createMocap } from "./mocap.js";
 *   const mocap = createMocap();            // nothing loads until start()
 *   await mocap.start();                    // opens the camera itself, or:
 *   await mocap.start(videoOrMediaStream);  // reuse a webcam stream that is already open
 *   const off = mocap.subscribe(pose => {}) // called once per tracked video frame
 *   mocap.calibrate();                      // current head position becomes neutral
 *   mocap.stop();
 * pose = { tracking, confidence, timestamp, yaw, pitch, roll, x, y,
 *          blinkLeft, blinkRight, mouthOpen, smile, browLeft, browRight }
 * Angles are radians, already mirrored (lean left on camera = avatar leans to your left on screen).
 * x / y are head position, -1..1. Expressions are 0..1. Left/right are screen left/right.
 * Video frames never leave the page: tracking runs locally with MediaPipe Face Landmarker.
 * The tracker (about 10 MB) loads from jsDelivr and the face model (about 4 MB) from Google's model host, the first time the camera is turned on.
 */
const VERSION = "0.10.14"; // MediaPipe tasks-vision (Apache-2.0), loaded from the jsDelivr CDN
const DEFAULTS = {
  bundle: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/vision_bundle.mjs`,
  wasm: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`,
  model: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  smoothing: 0.45 // 0 = raw, closer to 1 = smoother and laggier
};

export const NEUTRAL = Object.freeze({ tracking: false, confidence: 0, timestamp: 0, yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, blinkLeft: 0, blinkRight: 0, mouthOpen: 0, smile: 0, browLeft: 0, browRight: 0 });

export function createMocap(options) {
  const o = Object.assign({}, DEFAULTS, options || {});
  const pose = Object.assign({}, NEUTRAL);
  let landmarker = null, video = null, stream = null, ownStream = false, ownVideo = false, raf = 0, running = false, lastTime = -1, lost = 0, calib = null;
  const listeners = new Set();

  function shape(cats, name) { for (let i = 0; i < cats.length; i++) if (cats[i].categoryName === name) return cats[i].score; return 0; }
  const lerp = (a, b) => a + (b - a) * (1 - o.smoothing);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function read(res) {
    const lm = res.faceLandmarks && res.faceLandmarks[0];
    pose.timestamp = performance.now();
    if (!lm) { if (++lost > 12) { pose.tracking = false; pose.confidence = 0; ["yaw", "pitch", "roll", "x", "y", "mouthOpen", "smile", "browLeft", "browRight", "blinkLeft", "blinkRight"].forEach(k => { pose[k] *= 0.85; }); } return; }
    lost = 0;
    let yaw = 0, pitch = 0, roll = 0;
    const mat = res.facialTransformationMatrixes && res.facialTransformationMatrixes[0];
    if (mat) { // column-major 4x4
      const m = mat.data;
      pitch = Math.asin(clamp(-m[9], -1, 1)); yaw = Math.atan2(m[8], m[10]); roll = Math.atan2(m[1], m[5]);
    }
    const nose = lm[1];
    let x = (0.5 - nose.x) * 2, y = (0.5 - nose.y) * 2;
    if (!calib) calib = { yaw, pitch, roll, x, y }; // first tracked frame = neutral pose
    yaw -= calib.yaw; pitch -= calib.pitch; roll -= calib.roll; x -= calib.x; y -= calib.y;
    const c = (res.faceBlendshapes && res.faceBlendshapes[0] && res.faceBlendshapes[0].categories) || [];
    pose.tracking = true; pose.confidence = 1; // the tracker reports a face or none; it gives no score
    pose.yaw = lerp(pose.yaw, -yaw); pose.pitch = lerp(pose.pitch, pitch); pose.roll = lerp(pose.roll, -roll);
    pose.x = lerp(pose.x, clamp(x, -1, 1)); pose.y = lerp(pose.y, clamp(y, -1, 1));
    // mirrored: your left eye drives the eye on the left of the screen
    pose.blinkLeft = lerp(pose.blinkLeft, shape(c, "eyeBlinkRight")); pose.blinkRight = lerp(pose.blinkRight, shape(c, "eyeBlinkLeft"));
    pose.mouthOpen = lerp(pose.mouthOpen, shape(c, "jawOpen"));
    pose.smile = lerp(pose.smile, (shape(c, "mouthSmileLeft") + shape(c, "mouthSmileRight")) / 2);
    const inner = shape(c, "browInnerUp");
    pose.browLeft = lerp(pose.browLeft, Math.max(inner, shape(c, "browOuterUpRight"))); pose.browRight = lerp(pose.browRight, Math.max(inner, shape(c, "browOuterUpLeft")));
  }

  function loop() {
    if (!running) return;
    if (video.readyState >= 2 && video.currentTime !== lastTime) {
      lastTime = video.currentTime;
      try { read(landmarker.detectForVideo(video, performance.now())); } catch (e) { /* skip a bad frame */ }
      listeners.forEach(fn => fn(pose));
    }
    raf = requestAnimationFrame(loop);
  }

  async function start(source) {
    if (running) return pose;
    const isVideo = source && typeof source.videoWidth === "number";
    ownStream = !source; ownVideo = !isVideo;
    if (isVideo) { video = source; stream = source.srcObject || null; }
    else if (source) stream = source;
    else {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("This browser has no camera access.");
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false });
    }
    try {
      if (!landmarker) {
        const vision = await import(/* @vite-ignore */ o.bundle);
        const files = await vision.FilesetResolver.forVisionTasks(o.wasm);
        const make = delegate => vision.FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: o.model, delegate }, runningMode: "VIDEO", numFaces: 1,
          outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true
        });
        try { landmarker = await make("GPU"); }
        catch (e) { try { landmarker = await make("CPU"); } catch (e2) { throw new Error("the face tracking model didn't download. Check the connection and try again."); } }
      }
      if (ownVideo) {
        video = document.createElement("video");
        video.playsInline = true; video.muted = true; video.srcObject = stream;
        await video.play();
      }
    } catch (e) { if (ownStream && stream) stream.getTracks().forEach(t => t.stop()); stream = null; video = null; throw e; }
    running = true; calib = null; lost = 0; loop();
    return pose;
  }

  function stop() {
    running = false; cancelAnimationFrame(raf);
    if (ownStream && stream) stream.getTracks().forEach(t => t.stop()); // a stream we were handed stays open
    stream = null; video = null; Object.assign(pose, NEUTRAL);
  }

  return {
    pose, start, stop,
    calibrate() { calib = null; },
    get running() { return running; },
    get video() { return video; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  };
}
