// Arms and hands for Studio avatars, whatever they are driven by.
//
// A sample is { t, L, R } (ms; a side is null when unseen). A side is
//   { conf, wrist, elbow, f, n, fingers }
// in avatar space (x to her left, y up, z toward the viewer), measured from that shoulder in arm lengths:
//   wrist, elbow  positions (elbow may be null)      f  wrist to middle knuckle      n  the way the palm faces
//   fingers       five [bend, bend, bend, spread] in degrees, thumb first, spread toward the thumb
// The camera and the rehearsal poses both make samples, so neither the filter nor the solver knows which it got.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { RELAXED } from './arm-poses.js?v=1';

export const SIDES = ['L', 'R'];
const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'], DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const finite = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
const good = h => h && h.conf >= .5 && finite(h.wrist) && finite(h.f) && finite(h.n);

// ---- Smoothing, and what happens when a hand goes missing
export const HOLD = 260, LET_GO = 620, TAKE_UP = 360;   // ms: keep the last pose, ease to rest, ease back in
export function createArmFilter() {
  const make = () => ({ w: 0, seen: -Infinity, on: false, raw: null, v: null, vel: new Float64Array(3) });
  const side = { L: make(), R: make() };
  const vec = (o, to, k) => { for (let i = 0; i < 3; i++) o[i] += (to[i] - o[i]) * k; return o; };
  const unit = o => { const l = Math.hypot(...o) || 1; for (let i = 0; i < 3; i++) o[i] /= l; return o; };
  const copy = h => ({ wrist: [...h.wrist], elbow: finite(h.elbow) ? [...h.elbow] : null, f: unit([...h.f]), n: unit([...h.n]), fingers: (h.fingers || RELAXED).map(a => [...a]) });
  function one(s, h, now, dt) {
    if (good(h)) { s.raw = h; s.seen = now; }
    const lost = now - s.seen;
    s.on = lost <= HOLD;
    s.w = clamp(s.w + (s.on ? dt / TAKE_UP : -dt / LET_GO) * 1000, 0, 1);
    if (s.w === 0) { s.v = null; return; }
    // A hand that comes back from rest starts where it is seen; its weight brings it in.
    if (!s.v) { s.v = copy(s.raw); s.vel.fill(0); return; }
    if (lost > 0 && !good(h)) return;                        // unseen: hold still, never drift
    const to = s.raw, v = s.v, step = Math.max(dt, 1e-3);
    // Steady when slow, quick when fast (a one-euro filter), so a wave keeps up and a still hand doesn't shiver.
    let speed = 0; for (let i = 0; i < 3; i++) { const d = (to.wrist[i] - v.wrist[i]) / step; s.vel[i] += (d - s.vel[i]) * (1 - Math.exp(-dt * 12)); speed += s.vel[i] ** 2; }
    const cut = 2 * Math.PI * (2.2 + 3.2 * Math.sqrt(speed)), k = 1 - Math.exp(-dt * cut);
    // A swapped or misread hand can jump across the body in one frame. Nothing human covers more than this.
    const far = Math.hypot(...to.wrist.map((x, i) => x - v.wrist[i])) * k, most = 9 * dt, kw = far > most ? k * most / far : k;
    vec(v.wrist, to.wrist, kw);
    if (finite(to.elbow)) v.elbow ? vec(v.elbow, to.elbow, kw) : (v.elbow = [...to.elbow]); else v.elbow = null;
    const turn = 1 - Math.exp(-dt * Math.max(14, cut * .8));
    unit(vec(v.f, unit([...to.f]), turn)); unit(vec(v.n, unit([...to.n]), turn));
    const grip = 1 - Math.exp(-dt * 20), fingers = to.fingers || RELAXED;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if (Number.isFinite(fingers[i]?.[j])) v.fingers[i][j] += (fingers[i][j] - v.fingers[i][j]) * grip;
  }
  let last = null;
  return {
    update(sample, now) {
      const dt = last === null ? 1 / 60 : clamp((now - last) / 1000, 0, .1); last = now;
      const out = {};
      for (const k of SIDES) { one(side[k], sample?.[k], now, dt); out[k] = side[k].v && side[k].w > 0 ? { ...side[k].v, weight: ease(side[k].w), seen: side[k].on } : null; }
      return out;
    },
    reset() { side.L = make(); side.R = make(); last = null; }
  };
}

// ---- One rig's arms
// bones: { L: { arm, fore, hand, fingers: { Thumb: [3 joints], ... } }, R }   any finger may be missing
// opts: { head, headY, headR, hold, fingers }   hold: nothing else poses these arms, so start each frame from rest
const FOLD = 40 * DEG, STRAIGHT = 172 * DEG, WRIST_MOST = 62 * DEG, TWIST_SHARE = .45, TWIST_MOST = 1.15;
export function createArmSolver(root, bones, opts = {}) {
  root.updateMatrixWorld(true);
  const V = () => new Vector3(), Q = () => new Quaternion();
  const S = V(), E = V(), H = V(), to = V(), el = V(), pole = V(), F = V(), N = V(), Th = V(), a1 = V(), a2 = V(), q = Q(), pq = Q(), rootQ = Q(), m = new Matrix4();
  const at = (o, v = V()) => root.worldToLocal(o.getWorldPosition(v)), quat = (o, out) => o.getWorldQuaternion(out).premultiply(root.getWorldQuaternion(rootQ).invert());
  const thumb = (f, n, x, out) => out.crossVectors(n, f).multiplyScalar(x);
  const frame = (f, n, x) => { thumb(f, n, x, Th); return m.makeBasis(f, Th, a2.crossVectors(f, Th)); };
  const arms = {};
  for (const k of SIDES) {
    const b = bones[k]; if (!b?.arm || !b.fore || !b.hand) continue;
    const x = k === 'L' ? 1 : -1, s = at(b.arm), e = at(b.fore), h = at(b.hand);
    const knuckle = b.knuckle || b.fingers?.Middle?.[0], f = knuckle ? at(knuckle).sub(h) : h.clone().sub(e); f.normalize();
    // At rest every humanoid holds its thumb forward, arms out or down; that gives the way the palm faces.
    const th = new Vector3(0, 0, 1).addScaledVector(f, -f.z).normalize(), n = V().crossVectors(f, th).multiplyScalar(x);
    const arm = { x, ...b, bones: [b.arm, b.fore, b.hand], rest: [b.arm, b.fore, b.hand].map(o => o.quaternion.clone()), own: [Q(), Q(), Q()], up: s.distanceTo(e), low: e.distanceTo(h),
      basis0: frame(f, n, x).clone().invert(), q0: quat(b.hand, Q()), handLen: knuckle ? at(knuckle).distanceTo(h) * 2 : e.distanceTo(h) * .6, joints: [], S: s, bend: 0, wristBend: 0 };
    arm.length = arm.up + arm.low;
    if (opts.fingers !== false) FINGERS.forEach((name, i) => (b.fingers?.[name] || []).forEach((j, c) => {
      if (!j) return;
      const inv = quat(j, Q()).invert(), next = b.fingers[name][c + 1], along = next ? at(next).sub(at(j)).normalize() : f.clone();
      const bend = name === 'Thumb' ? V().crossVectors(along, a1.copy(n).multiplyScalar(.55).addScaledVector(th, -.7)) : V().crossVectors(f, n);
      arm.joints.push({ j, i, c, rest: j.quaternion.clone(), bend: bend.normalize().applyQuaternion(inv).normalize(), spread: V().crossVectors(f, th).applyQuaternion(inv).normalize() });
    }));
    arms[k] = arm;
  }
  const list = Object.values(arms); if (!list.length) return null;
  const half = Math.max(...list.map(a => Math.abs(a.S.x))), depth = opts.depth ?? half * 1.05, headR = opts.headR || half, headY = opts.headY ?? list[0].S.y + half * 1.4;

  // Keep a hand out of her chest and head: slide it forward off the body, or straight out of the head.
  const out = V();
  function clear(p, y0, r) {
    out.set(0, 0, 0);
    if (p.y < y0 + r && Math.abs(p.x) < half * 1.1) { const front = depth * Math.sqrt(Math.max(0, 1 - (p.x / (half * 1.25)) ** 2)) + r; if (p.z < front) out.z = (front - p.z) * ease((y0 + r - p.y) / (r * 2)); }
    a1.set(p.x, p.y - headY, p.z); const d = a1.length(), need = headR + r;
    if (d < need) { a1.z += need * .35; a1.normalize(); out.addScaledVector(a1, need - d); }
    return out;
  }
  function worldTurn(b, from, dir) { q.setFromUnitVectors(from, dir); quat(b.parent, pq); q.premultiply(pq.clone().invert()).multiply(pq); b.quaternion.premultiply(q); b.updateMatrixWorld(true); }
  function twist(b, axis, angle) { q.setFromAxisAngle(axis, angle); quat(b.parent, pq); q.premultiply(pq.clone().invert()).multiply(pq); b.quaternion.premultiply(q); b.updateMatrixWorld(true); }

  function solve(a, h) {
    const L = a.length, r = a.handLen * .3;
    at(a.arm, S); F.fromArray(h.f).normalize(); N.fromArray(h.n); N.addScaledVector(F, -N.dot(F)); if (N.lengthSq() < 1e-4) N.set(0, 0, 1).addScaledVector(F, -F.z); N.normalize();
    H.fromArray(h.wrist).multiplyScalar(L).add(S);
    for (let i = 0; i < 2; i++) { H.add(clear(a2.copy(H).addScaledVector(F, a.handLen * .5), S.y, r)); H.add(clear(a2.copy(H), S.y, r * .7)); }
    // Reach: an elbow neither locks straight nor folds flat.
    to.copy(H).sub(S); let d = to.length() || 1e-6; to.divideScalar(d);
    const span = ang => Math.sqrt(a.up ** 2 + a.low ** 2 - 2 * a.up * a.low * Math.cos(ang)); d = clamp(d, span(FOLD), span(STRAIGHT));
    // Elbows hang down and a little out. A seen elbow steers them, but never behind her or into her side.
    pole.set(a.x * .5, -1, -.12);
    if (h.elbow) { el.fromArray(h.elbow).multiplyScalar(L); el.addScaledVector(to, -el.dot(to)); if (el.length() > L * .06) { el.normalize(); el.x = a.x * Math.max(-.1, el.x * a.x); el.z = Math.max(-.35, el.z); pole.normalize().multiplyScalar(.35).addScaledVector(el, .65); } }
    pole.addScaledVector(to, -pole.dot(to)); if (pole.lengthSq() < 1e-4) pole.set(a.x, 0, 0).addScaledVector(to, -a.x * to.x); pole.normalize();
    const c = clamp((a.up ** 2 + d * d - a.low ** 2) / (2 * a.up * d), -1, 1);
    el.copy(S).addScaledVector(to, a.up * c).addScaledVector(pole, a.up * Math.sqrt(1 - c * c)); H.copy(S).addScaledVector(to, d);
    a.bend = Math.acos(clamp((a.up ** 2 + a.low ** 2 - d * d) / (2 * a.up * a.low), -1, 1)) / DEG;
    const upper = el.clone().sub(S).normalize(), lower = H.clone().sub(el).normalize();
    worldTurn(a.arm, at(a.fore, E).sub(S).normalize(), upper);
    at(a.fore, E); worldTurn(a.fore, at(a.hand, a1).sub(E).normalize(), lower);
    // The wrist bends only so far from the forearm.
    const w = Math.acos(clamp(F.dot(lower), -1, 1)); if (w > WRIST_MOST) { a1.copy(F).addScaledVector(lower, -F.dot(lower)); if (a1.lengthSq() < 1e-6) a1.copy(N); a1.normalize(); F.copy(lower).multiplyScalar(Math.cos(WRIST_MOST)).addScaledVector(a1, Math.sin(WRIST_MOST)); N.addScaledVector(F, -N.dot(F)).normalize(); }
    a.wristBend = Math.min(w, WRIST_MOST) / DEG;
    const want = new Quaternion().setFromRotationMatrix(frame(F, N, a.x).multiply(a.basis0)).multiply(a.q0);
    // Share the turn of the palm with the forearm, as an arm does.
    const now = quat(a.hand, Q()), rel = want.clone().multiply(now.invert()); let t = 2 * Math.atan2(rel.x * lower.x + rel.y * lower.y + rel.z * lower.z, rel.w); if (t > Math.PI) t -= 2 * Math.PI; if (t < -Math.PI) t += 2 * Math.PI;
    twist(a.fore, lower, clamp(t * TWIST_SHARE, -TWIST_MOST, TWIST_MOST));
    a.hand.quaternion.copy(quat(a.hand.parent, pq).invert().multiply(want));
  }
  const q1 = Q(), q2 = Q();
  function pose(a, fingers, w) {
    for (const g of a.joints) {
      const v = RELAXED[g.i][g.c] + (fingers[g.i][g.c] - RELAXED[g.i][g.c]) * w; q1.setFromAxisAngle(g.bend, clamp(v, -12, g.c === 1 ? 105 : 90) * DEG);
      if (g.c === 0) q1.premultiply(q2.setFromAxisAngle(g.spread, clamp((fingers[g.i][3] - RELAXED[g.i][3]) * w, -25, 25) * DEG));
      g.j.quaternion.copy(g.rest).multiply(q1);
    }
  }
  return {
    arms,
    /** Pose both arms from the filter's answer. A side with nothing to say is left as it is. */
    apply(state) {
      for (const k of SIDES) {
        const a = arms[k], h = state?.[k]; if (!a) continue;
        if (opts.hold) a.bones.forEach((b, i) => b.quaternion.copy(a.rest[i]));
        if (h) {
          a.bones.forEach((b, i) => a.own[i].copy(b.quaternion)); root.updateMatrixWorld(true); solve(a, h);
          if (h.weight < 1) a.bones.forEach((b, i) => b.quaternion.slerp(a.own[i], 1 - h.weight));
        }
        pose(a, h?.fingers || RELAXED, h?.weight || 0); opts.onHand?.(k, h?.fingers, h?.weight || 0);
      }
    }
  };
}

// ---- The two kinds of rig Studio has
export function ktArms(rig, HANDS) {
  const get = n => rig.root.getObjectByName(n), s = k => k.toLowerCase();
  const bones = Object.fromEntries(SIDES.map(k => [k, { arm: get('upperarm_' + s(k)), fore: get('lowerarm_' + s(k)), hand: get('hand_' + s(k)), knuckle: get('middle_01_' + s(k)) }]));
  // Her own module bends her fingers (kt-springs.js knows each joint's hinge), so hand it the numbers as a pose.
  for (const k of SIDES) HANDS['studio' + k] = Object.fromEntries(FINGERS.map((n, i) => [n, [...RELAXED[i]]]));
  return createArmSolver(rig.root, bones, { headY: rig.faceY, headR: rig.height * .068, depth: rig.height * .085, fingers: false,
    onHand(k, fingers, w) { if (!rig.rig) return; if (fingers) FINGERS.forEach((n, i) => { for (let j = 0; j < 4; j++) HANDS['studio' + k][n][j] = fingers[i][j]; }); rig.rig.hands.set(k, w > 0 ? 'studio' + k : 'relaxed', w); } });
}
export function vrmArms(root, bone, { faceY, height }) {
  const bones = Object.fromEntries([['L', 'left'], ['R', 'right']].map(([k, s]) => {
    const j = (n, parts) => parts.map(p => bone(s + n + p)), three = ['Proximal', 'Intermediate', 'Distal'], old = [bone(s + 'ThumbProximal'), bone(s + 'ThumbIntermediate'), bone(s + 'ThumbDistal')];
    return [k, { arm: bone(s + 'UpperArm'), fore: bone(s + 'LowerArm'), hand: bone(s + 'Hand'), fingers: { Thumb: bone(s + 'ThumbMetacarpal') ? j('Thumb', ['Metacarpal', 'Proximal', 'Distal']) : old, Index: j('Index', three), Middle: j('Middle', three), Ring: j('Ring', three), Pinky: j('Little', three) } }];
  }));
  const crown = Math.max(height - faceY, height * .04);
  return createArmSolver(root, bones, { headY: faceY + crown * .1, headR: crown * .95, hold: true });
}
