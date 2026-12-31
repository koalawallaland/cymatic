import {createTracker} from '../../rig-lab/face-engine.js?v=live4';
import {neutralPose, readFace, makeBaseline, retarget, filterPose} from '../../rig-lab/face-solver.js?v=live4';

import {createArmReader} from './arm-camera.js?v=1';

const release = stream => stream?.getTracks().forEach(track => track.stop());
const messages = {
  off: 'Face tracking off.',
  starting: 'Allow camera access to start face tracking.',
  calibrating: 'Look straight ahead and relax your eyes and mouth.',
  live: 'Face tracking live.',
  lost: 'Face out of view. Look at the camera to resume.'
};

// Each start owns its own video, camera and detector. A late permission grant
// or model download must never replace a newer session or revive a stopped one.
const loadArms = () => import('./arm-camera.js?v=1').then(m => m.createArmTracker());
export function createTracking(onState, load = createTracker, {onArms = () => {}, armTracker = loadArms} = {}) {
  let current = null, wantArms = false;

  // Arms and hands ride on the face session's camera. They load after it, run on
  // their own beat, and can fail or stop without touching the face.
  async function startArms(s) {
    if (!wantArms || s !== current || !s.detector || s.arms || s.loadingArms) return;
    s.loadingArms = true;
    onArms('Loading arm and hand tracking…');
    let tracker;
    try { tracker = await armTracker(); }
    catch { s.loadingArms = false; if (s === current && wantArms) { wantArms = false; onArms('Could not load arm tracking. Your face is still live.', 'error'); } return; }
    s.loadingArms = false;
    if (s !== current || !wantArms) return tracker.close();
    s.arms = {tracker, reader: createArmReader(), turn: 0, last: -Infinity};
    onArms('Raise a hand to begin.', 'live');
  }
  function stopArms(s) {
    const a = s?.arms;
    if (a) { s.arms = null; try { a.tracker.close(); } catch {} }
  }
  function sampleArms(s, now) {
    const a = s.arms;
    if (!a || now - a.last < 1000 / 24) return;
    a.last = now;
    try {
      // One detector a frame: the body, then the hands.
      if (a.turn++ % 2 === 0) a.reader.body(a.tracker.body(s.canvas, now), now);
      else a.reader.hands(a.tracker.hands(s.canvas, now), now);
    } catch {
      wantArms = false; stopArms(s); onArms('Arm tracking stopped. Your face is still live.', 'error');
    }
  }

  function state(s, name, message = messages[name]) {
    if (s.state === name) return;
    s.state = name;
    onState(name, message);
  }

  function finish(s, error) {
    if (!s || s !== current) return;
    current = null;
    clearTimeout(s.timer);
    if (s.track) s.track.removeEventListener('ended', s.disconnect);
    release(s.stream);
    if (s.video) {
      s.video.pause();
      s.video.srcObject = null;
    }
    stopArms(s);
    try { s.detector?.close(); } catch {}
    state(s, error ? 'error' : 'off', error);
  }

  async function start() {
    if (current) return;
    const s = current = {};
    state(s, 'starting');
    if (!globalThis.navigator?.mediaDevices?.getUserMedia) {
      return finish(s, 'Camera unavailable. Open Studio over HTTPS in a browser with camera support.');
    }

    let failure = 'Could not open the camera. Check access and try again.';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {facingMode: {ideal: 'user'}, width: {ideal: 640}, height: {ideal: 480}, frameRate: {ideal: 30}},
        audio: false
      });
      if (s !== current) return release(stream);
      s.stream = stream;
      s.track = stream.getVideoTracks()[0];
      s.disconnect = () => finish(s, 'Camera disconnected. Start tracking again to reconnect.');
      if (!s.track || s.track.readyState === 'ended') return s.disconnect();
      s.track.addEventListener('ended', s.disconnect, {once: true});

      // Neither the camera nor the frame copy is attached to the stage.
      s.timer = setTimeout(() => finish(s, 'Face tracking took too long to start. Try again.'), 30000);
      const video = s.video = document.createElement('video');
      video.muted = video.defaultMuted = video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      if (s !== current) return;

      failure = 'Could not load face tracking. Check your connection and try again.';
      onState('starting', 'Loading face tracking…');
      s.canvas = document.createElement('canvas');
      s.context = s.canvas.getContext('2d', {alpha: false});
      const detector = await load('CPU');
      if (s !== current) return detector.close();
      clearTimeout(s.timer);
      s.detector = detector;
      s.lastFrame = -Infinity;
      recenter();
      startArms(s);
    } catch (error) {
      finish(s, !s.stream && error?.name === 'NotAllowedError'
        ? 'Camera permission denied. Allow camera access in browser settings to try again.'
        : failure);
    }
  }

  function recenter() {
    const s = current;
    if (!s?.detector) return;
    s.baseline = null;
    s.samples = [];
    s.filtered = neutralPose();
    s.lastSeen = null;
    state(s, 'calibrating');
  }

  function sample(s, now) {
    const {video, canvas, track} = s;
    const {videoWidth: w, videoHeight: h, currentTime} = video;
    if (track.readyState === 'ended') return s.disconnect();
    if (track.muted || video.paused || video.readyState < 2 || !w || !h ||
        now - s.lastFrame < 1000 / 24) return;
    // WebKit may advance its frame counter without changing the video clock.
    const decoded = video.webkitDecodedFrameCount;
    if (currentTime === s.lastTime && decoded === s.lastDecoded) return;
    s.lastDecoded = decoded;
    s.lastTime = currentTime;
    s.lastFrame = now;

    // Bound CPU work independently of camera resolution and display refresh.
    const scale = Math.min(1, 480 / Math.max(w, h));
    const width = Math.round(w * scale), height = Math.round(h * scale);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    s.context.drawImage(video, 0, 0, width, height);
    sampleArms(s, now);
    const face = readFace(s.detector.detectForVideo(canvas, now), width / height);
    if (!face) return;
    s.lastSeen = now;
    if (!s.baseline) {
      state(s, 'calibrating');
      s.samples.push(face);
      if (s.samples.length < 9) return;
      s.baseline = makeBaseline(s.samples);
      s.samples = [];
    }
    s.target = retarget(face, s.baseline);
    state(s, 'live');
  }

  function pose(now) {
    const s = current;
    if (!s?.detector) return neutralPose();
    const dt = (now - (s.lastPose ?? now)) / 1000;
    s.lastPose = now;
    s.lastSeen ??= now;
    try {
      sample(s, now);
    } catch {
      finish(s, 'Face tracking interrupted. Start tracking again.');
      return neutralPose();
    }
    if (s !== current) return neutralPose();
    // Ignore a missed frame. Longer gaps reset partial calibration and any
    // stale expression, but keep a completed baseline for reacquisition.
    if (now - s.lastSeen > 450 && s.state !== 'lost') {
      s.samples = [];
      s.filtered = neutralPose();
      state(s, 'lost');
    }
    return s.state === 'live' ? filterPose(s.filtered, s.target, dt) : neutralPose();
  }

  return {start, stop: () => finish(current), recenter, pose,
    arms: now => current?.arms ? current.arms.reader.sample(now) : null,
    setArms(on) { wantArms = !!on; if (!wantArms) { stopArms(current); onArms(''); } else if (current) startArms(current); else onArms('Starts with face tracking.'); }, get active() { return !!current; }};
}
