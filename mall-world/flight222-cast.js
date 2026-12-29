// flight222-cast.js: KT and Sonny aboard Flight 222, and Kudos's two hands. Same models and shading as everywhere else:
// KT's look and springs from kt-look.js and kt-springs.js, her stride from kt-body.js, Sonny from daycare-sonny.js.
// Kudos is only ever hands and sleeves (KT, 27 Dec 2026: first person for his scenes). There is no face to find in here.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dressKT, celShade } from './review-engine/kt-look.js?v=night4';
import { mountRig, withoutChains } from './review-engine/kt-springs.js?v=2';
import { celRamp } from '../studio/rig-lab/kt-model.js?v=night4';
import { runShare, strideFor } from './kt-body.js?v=walk1';
import { createSonny } from './daycare-sonny.js?v=night4';
const ease = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));

// a soft dark patch under the feet, so nobody floats
let patch = null; const shade = size => { if (!patch) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(6,3,14,.95)'); r.addColorStop(.38, 'rgba(6,3,14,.62)'); r.addColorStop(1, 'rgba(8,4,16,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); patch = new T.CanvasTexture(c); }
  const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: patch, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.rotation.x = -Math.PI / 2; m.position.y = .015; m.renderOrder = 3; return m; };

export function makeKT({ phone = false, calm = () => false } = {}) {
  const root = new T.Group(), inner = new T.Group(), blob = shade(.95), bones = {}, clips = {}, posed = []; root.add(inner, blob);
  let mixer = null, rig = null, face = null, phase = 0, gait = 0, run = 0, sit = 0, yaw = 0, tip = 0, smile = .12, ok = false; const s = { speed: 0, sit: 0, yaw: 0, tip: 0, smile: .12, arm: 0 };
  const ready = new GLTFLoader().loadAsync(new URL('./models/kt.glb?v=rig4', import.meta.url).href).then(m => {
    const g = m.scene, b = new T.Box3().setFromObject(g), k = 1.66 / (b.max.y - b.min.y), mid = b.getCenter(new T.Vector3()); face = dressKT(g, { patch: true }); g.scale.setScalar(k); g.position.set(-mid.x * k, -b.min.y * k, -mid.z * k); inner.add(g);
    g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; } if (o.name) bones[o.name] ||= o; }); mixer = new T.AnimationMixer(g); rig = mountRig(g, { phone, calm });
    for (let a of m.animations) { if (rig) a = withoutChains(a.clone(), rig); const n = a.name.toLowerCase(); if (['idle', 'walk', 'run'].includes(n)) { clips[n] = mixer.clipAction(a).play().setEffectiveWeight(n === 'idle' ? 1 : 0); if (n !== 'idle') clips[n].timeScale = 0; } }
    g.traverse(o => { if (o.isBone) posed.push({ b: o, q: o.quaternion.clone(), p: o.position.clone() }); }); ok = true; api.update(0);
  });
  const api = { root, ready, bones, state: s, get rig() { return rig; }, snap() { sit = s.sit; gait = s.speed > .12 ? 1 : 0; run = runShare(s.speed); yaw = s.yaw; tip = s.tip; rig?.reset(); },
    update(dt) { if (!ok) return; const v = s.speed, moving = v > .12; gait = ease(gait, moving ? 1 : 0, moving ? 11 : 8, dt); run = ease(run, runShare(v), 9, dt); phase = (phase + v * dt / strideFor(v, run)) % 1; sit = s.sit; yaw = ease(yaw, s.yaw, 4, dt); tip = ease(tip, s.tip, 4, dt); smile = ease(smile, s.smile, 3, dt);
      clips.walk?.setEffectiveWeight(gait * (1 - run)); clips.run?.setEffectiveWeight(gait * run); clips.idle?.setEffectiveWeight(1 - gait); for (const n of ['walk', 'run']) if (clips[n]) clips[n].time = phase * clips[n].getClip().duration;
      for (const o of posed) { o.b.quaternion.copy(o.q); o.b.position.copy(o.p); } mixer.update(dt); for (const o of posed) { o.q.copy(o.b.quaternion); o.p.copy(o.b.position); }
      inner.rotation.x = .1 * run * gait; if (sit > .01) for (const S of ['L', 'R']) { bones['Hip' + S]?.rotateX(-1.42 * sit); bones['Knee' + S]?.rotateX(.95 * sit); bones['Shoulder' + S]?.rotateX(-.42 * sit); bones['Elbow' + S]?.rotateX(-.5 * sit); }
      bones.Neck?.rotateY(yaw * .4); bones.Head?.rotateY(yaw * .6); bones.Head?.rotateX(tip); blob.visible = sit < .5; face?.update?.({ smile }, dt);
      if (rig) { const f = .5 * run * gait; rig.arms(); rig.hands.set('R', 'fist', f); rig.hands.set('L', 'fist', f); rig.update(dt); } } };
  return api;
}

export function makeSonny() {
  const S = createSonny(), blob = shade(.72); S.root.add(blob); const s = { speed: 0, yaw: 0, tip: 0, face: 'open', hold: null, pose: '' }; let t = 0, yaw = 0, tip = 0, head = null;
  return { root: S.root, ready: S.ready, state: s, blob, update(dt) { t += dt; S.face(s.face); S.hold(s.hold); S.pose(s.pose); S.update(t, dt, s.speed); head ??= S.root.getObjectByName('Head'); yaw = ease(yaw, s.yaw, 6, dt); tip = ease(tip, s.tip, 6, dt); if (head) { head.rotation.y += yaw; head.rotation.x += tip; } } };
}

/* ---------- Kudos's hands: one smooth form grown from rounded bones, then the other is its mirror ---------- */
const len = (x, y, z) => Math.hypot(x, y, z), mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function bonesOf(curl) {   // right hand, seen from its back: fingers up +y, palm toward -z, thumb on -x. [from, to, r0, r1, group]
  const B = [], finger = (x, y, l, r, fan, c, g) => { let p = [x, y, -.002], a = .10 + c * .35; for (const [k, share] of [.44, .31, .25].entries()) { const d = l * share, q = [p[0] + Math.sin(fan) * d * Math.cos(a), p[1] + Math.cos(fan) * Math.cos(a) * d, p[2] - Math.sin(a) * d]; B.push([p, q, r * (1 - k * .10), r * (.9 - k * .10), g]); p = q; a += .16 + c * .55; } };
  finger(-.031, .040, .076, .0094, -.13, curl * .8, 1); finger(-.0105, .046, .085, .0098, -.03, curl * .9, 2); finger(.0105, .043, .079, .0094, .06, curl, 3); finger(.0295, .034, .062, .0082, .17, curl * 1.15, 4);
  B.push([[-.026, -.034, -.008], [-.050, -.004, -.020], .0165, .0125, 5], [[-.050, -.004, -.020], [-.063, .022, -.031], .0122, .0108, 5], [[-.063, .022, -.031], [-.068, .042, -.040], .0106, .0088, 5]);
  B.push([[-.029, .036, 0], [-.018, -.040, 0], .0125, .015, 0], [[-.010, .042, .001], [-.006, -.040, .001], .0135, .016, 0], [[.0105, .039, 0], [.006, -.040, 0], .013, .0155, 0], [[.028, .031, -.001], [.017, -.040, -.001], .0115, .015, 0], [[-.012, -.045, 0], [-.013, -.15, 0], .0185, .021, 0], [[.012, -.045, 0], [.013, -.15, 0], .0185, .021, 0]); return B;
}
function handGeometry(curl, step) {
  const B = bonesOf(curl).map(([a, b, r, q, g]) => ({ a, d: b.map((v, i) => v - a[i]), r, q, g })), smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); }, part = new Float64Array(6);
  const f = (x, y, z) => { part.fill(1); for (const c of B) { const px = x - c.a[0], py = y - c.a[1], pz = z - c.a[2], t = clamp((px * c.d[0] + py * c.d[1] + pz * c.d[2]) / (c.d[0] ** 2 + c.d[1] ** 2 + c.d[2] ** 2)), v = len(px - c.d[0] * t, py - c.d[1] * t, pz - c.d[2] * t) - mix(c.r, c.q, t); part[c.g] = smin(part[c.g], v, c.g ? .004 : .012); } let m = part[0]; for (let i = 1; i < 6; i++) m = smin(m, part[i], i === 5 ? .014 : .007); return m; };
  const lo = [-.095, -.16, -.10], n = [.155, .30, .13].map(v => Math.ceil(v / step)), at = (i, j, k) => [lo[0] + i * step, lo[1] + j * step, lo[2] + k * step], id = (i, j, k) => i + (n[0] + 1) * (j + (n[1] + 1) * k), F = new Float32Array((n[0] + 1) * (n[1] + 1) * (n[2] + 1)); for (let k = 0; k <= n[2]; k++) for (let j = 0; j <= n[1]; j++) for (let i = 0; i <= n[0]; i++) F[id(i, j, k)] = f(...at(i, j, k));
  // surface nets: one corner in every cell the skin passes through, then a square across every edge it crosses
  const cell = new Map(), P = [], N = [], I = [], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { const v = C.map(c => F[id(i + c[0], j + c[1], k + c[2])]), neg = v.filter(x => x < 0).length; if (!neg || neg === 8) continue; let c = 0; const q = [0, 0, 0]; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); for (let x = 0; x < 3; x++) q[x] += mix(C[a][x], C[b][x], t); c++; }
    const p = [i, j, k].map((o, x) => lo[x] + (o + q[x] / c) * step), e = 8e-4, g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)], l = len(...g) || 1; cell.set(id(i, j, k), P.length / 3); P.push(...p); N.push(g[0] / l, g[1] / l, g[2] / l); }
  const quad = (a, b, c, d, flip) => { if ([a, b, c, d].some(x => x === undefined)) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) { const v = F[id(i, j, k)] < 0, g = (x, y, z) => cell.get(id(x, y, z)); if (v !== F[id(i + 1, j, k)] < 0) quad(g(i, j - 1, k - 1), g(i, j, k - 1), g(i, j, k), g(i, j - 1, k), !v); if (v !== F[id(i, j + 1, k)] < 0) quad(g(i - 1, j, k - 1), g(i - 1, j, k), g(i, j, k), g(i, j, k - 1), !v); if (v !== F[id(i, j, k + 1)] < 0) quad(g(i - 1, j - 1, k), g(i, j - 1, k), g(i, j, k), g(i - 1, j, k), !v); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export function makeHands({ phone = false } = {}) {
  const group = new T.Group(), toon = (o, k) => celShade(new T.MeshToonMaterial({ gradientMap: celRamp(), emissive: o.color, emissiveIntensity: .16, ...o }), { key: 'kudos-' + k, sheen: .2, shade: [.46, .32, .38] }), skin = toon({ color: '#c99a80' }, 'skin'), cloth = toon({ color: '#666b98', side: T.DoubleSide }, 'cloth'), rib = toon({ color: '#474b72', side: T.DoubleSide }, 'rib'), nail = toon({ color: '#eabba4' }, 'nail');
  const g = handGeometry(.35, phone ? .0042 : .0034), R = 34, prof = [[.034, -.088], [.041, -.092], [.0435, -.10], [.0425, -.128], [.0435, -.132], [.054, -.142], [.0585, -.165], [.056, -.19], [.0615, -.21], [.060, -.24], [.066, -.27], [.066, -.31], [.073, -.36], [.082, -.46], [.095, -.62]], tube = (a, b) => { const l = new T.LatheGeometry(prof.slice(a, b).map(p => new T.Vector2(...p)), R), P = l.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = Math.atan2(z, x), w = a ? 1 + .045 * Math.sin(q * 3 + y * 60) * clamp((-.135 - y) * 20) : 1 + .012 * Math.sin(q * 34); P.setXYZ(i, x * w, y + (a ? .006 * Math.sin(q * 2 + y * 30) * clamp((-.15 - y) * 20) : 0), z * w * .86); } l.computeVertexNormals(); return l; };
  const make = side => { const o = new T.Group(), w = new T.Group(); w.scale.x = side; o.add(w); w.add(new T.Mesh(g, skin), new T.Mesh(tube(0, 5), rib), new T.Mesh(tube(4, prof.length), cloth)); w.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = false; } }); group.add(o); return o; };
  return { group, right: make(1), left: make(-1) };
}
