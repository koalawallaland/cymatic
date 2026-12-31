// Turns MediaPipe's body and hand landmarks into arm samples (see arm-solver.js). Same library and version as the
// face tracker; the models download only when someone turns arms on, and every frame stays on this device.
import {RELAXED} from './arm-poses.js?v=1';
const version = '0.10.14', cdn = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + version;
const models = 'https://storage.googleapis.com/mediapipe-models/';

export async function createArmTracker(delegate = 'CPU') {
  const {PoseLandmarker, HandLandmarker, FilesetResolver} = await import(cdn + '/+esm');
  const files = await FilesetResolver.forVisionTasks(cdn + '/wasm');
  const body = await PoseLandmarker.createFromOptions(files, {baseOptions: {modelAssetPath: models + 'pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', delegate}, runningMode: 'VIDEO', numPoses: 1});
  let hands;
  try { hands = await HandLandmarker.createFromOptions(files, {baseOptions: {modelAssetPath: models + 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate}, runningMode: 'VIDEO', numHands: 2}); }
  catch (e) { body.close(); throw e; }
  return {body: (c, t) => body.detectForVideo(c, t), hands: (c, t) => hands.detectForVideo(c, t), close() { try { body.close(); } catch {} try { hands.close(); } catch {} }};
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = len(a) || 1; return a.map(v => v / l); };
const less = (a, n) => { const d = dot(a, n); return a.map((v, i) => v - n[i] * d); };
// Image space has y down and z away from the camera; avatar space has y up and z toward the viewer. x agrees.
const at = p => [p.x, -p.y, -p.z], angle = (a, b) => Math.acos(Math.min(1, Math.max(-1, dot(unit(a), unit(b))))) * 180 / Math.PI;
const JOINTS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];

/** 21 hand landmarks to the palm's direction and finger bends. x: 1 her left, -1 her right. */
export function readHand(points, x) {
  if (points?.length !== 21) return null;
  const p = points.map(at), f = unit(sub(p[9], p[0])), th = unit(less(sub(p[5], p[17]), f)), n = cross(f, th).map(v => v * x);
  if (![...f, ...n].every(Number.isFinite)) return null;
  const fingers = JOINTS.map((j, i) => {
    const s = [sub(p[j[1]], p[j[0]]), sub(p[j[2]], p[j[1]]), sub(p[j[3]], p[j[2]])];
    if (!i) return [Math.max(0, angle(s[0], less(s[0], n)) - 10) * .5, angle(s[0], s[1]) * 1.1, angle(s[1], s[2]), RELAXED[0][3] + Math.max(0, 45 - angle(less(s[0], n), f)) * .5];
    const flat = less(s[0], n), open = len(flat) / (len(s[0]) || 1);
    const curl = Math.atan2(dot(s[0], n), dot(s[0], f)) * 180 / Math.PI;          // toward the palm is positive
    const side = Math.atan2(dot(flat, th), Math.max(1e-6, dot(flat, f))) * 180 / Math.PI;
    return [curl, angle(s[0], s[1]), angle(s[1], s[2]), open > .6 && Math.abs(side) < 30 ? side : 0];
  });
  return {f, n, fingers};
}

/** Joins the two detectors' answers. Each may be a frame old; the arm says where, the hand says how it is held. */
export function createArmReader() {
  const arm = {L: null, R: null}, size = {L: 0, R: 0}, held = {L: null, R: null};
  let wrists = null;
  return {
    body(result, now) {
      const w = result?.worldLandmarks?.[0], im = result?.landmarks?.[0]; wrists = null; arm.L = arm.R = null;
      if (!w || w.length < 17) return;
      wrists = im && {L: im[15], R: im[16]};
      for (const [k, s, e, h] of [['L', 11, 13, 15], ['R', 12, 14, 16]]) {
        const conf = Math.min(w[s].visibility ?? 1, w[h].visibility ?? 1), S = at(w[s]), E = at(w[e]), H = at(w[h]), l = len(sub(E, S)) + len(sub(H, E));
        if (!(l > .05)) continue;
        size[k] = size[k] ? size[k] + (l - size[k]) * .05 : l;    // her own arm, so any body fits any avatar
        arm[k] = {t: now, conf, wrist: sub(H, S).map(v => v / size[k]), elbow: (w[e].visibility ?? 1) > .5 ? sub(E, S).map(v => v / size[k]) : null, fore: unit(sub(H, E))};
      }
    },
    hands(result, now) {
      const near = [];
      // Left and right come from the body, not from the hand's own label, which is a guess about mirroring.
      (result?.landmarks || []).forEach((im, i) => { if (wrists) for (const k of ['L', 'R']) near.push([Math.hypot(im[0].x - wrists[k].x, im[0].y - wrists[k].y), k, i]); });
      const usedHand = new Set(), usedSide = new Set();
      for (const [d, k, i] of near.sort((a, b) => a[0] - b[0])) {
        if (d > .16 || usedHand.has(i) || usedSide.has(k)) continue;
        const h = readHand(result.worldLandmarks?.[i], k === 'L' ? 1 : -1); if (!h) continue;
        usedHand.add(i); usedSide.add(k); held[k] = {t: now, ...h};
      }
    },
    sample(now) {
      const out = {t: now, L: null, R: null};
      for (const k of ['L', 'R']) {
        const a = arm[k], h = held[k] && now - held[k].t < 220 ? held[k] : null; if (!a || now - a.t > 180 || a.conf < .5) continue;
        // An arm hanging out of the picture is a guess. Only follow it when a hand is seen or the wrist is up.
        if (!h && a.wrist[1] < -.55) continue;
        out[k] = {conf: a.conf, wrist: a.wrist, elbow: a.elbow, f: h ? h.f : a.fore, n: h ? h.n : less([k === 'L' ? -1 : 1, 0, .2], a.fore), fingers: h ? h.fingers : RELAXED};
      }
      return out;
    }
  };
}
