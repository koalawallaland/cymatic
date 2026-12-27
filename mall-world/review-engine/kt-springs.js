// kt-springs.js — what KT's skeleton does by itself: her hair and skirt swing, her shoulder lifts with her arm, her
// forearm shares a turn of the wrist, and her hands take named poses. Her model says how (the armature's extras.rig,
// written by mall-world/tools/rig/build.py), so the game and KT Live use the same file for both sets of joint names.
//
//   const rig = mountRig(model, { phone, calm: () => reducedMotion });   // null for a model without the new joints
//   each frame, after posing her: rig.arms(); rig.hands.set('R', 'peace'); rig.update(dt);
//
// Nothing is allocated per frame. The springs run at a fixed step, so they look the same at any frame rate.

// How each part swings, by how far down the chain. pull: springs per second (higher is stiffer). settle: 1 stops dead,
// lower rocks. air: how much it trails behind her. reach: the furthest it may stray from where it hangs, in metres.
const SWING = {
  hair: { pull: [15, 10.5, 8], settle: .42, air: 1.5, reach: [.05, .11, .17] },
  skirt: { pull: [17, 12.5, 10], settle: .5, air: 1.1, reach: [.035, .08, .13] },
};

// Bend at each joint, then spread, in degrees.
export const HANDS = {
  open: { Thumb: [-6, 6, 4, -10], Index: [2, 4, 2, 7], Middle: [2, 4, 2, 1], Ring: [3, 5, 2, -5], Pinky: [4, 6, 3, -12] },
  fist: { Thumb: [9, 46, 66, 21], Index: [72, 96, 58, 0], Middle: [76, 98, 58, 0], Ring: [78, 98, 58, 0], Pinky: [80, 96, 56, 0] },
  point: { Thumb: [11, 58, 44, 13], Index: [2, 4, 3, 0], Middle: [74, 98, 58, 0], Ring: [78, 98, 58, 0], Pinky: [80, 96, 56, 0] },
  peace: { Thumb: [22, 58, 52, 15], Index: [1, 3, 2, 9], Middle: [1, 3, 2, -9], Ring: [78, 98, 58, 0], Pinky: [80, 96, 56, 0] },
  hold: { Thumb: [14, 36, 30, 12], Index: [38, 46, 26, -2], Middle: [44, 50, 28, 0], Ring: [48, 52, 28, 1], Pinky: [52, 52, 28, 3] },
};
const DROOP = .55, TENT = [0, .75, .92, 1], STRETCH = 1.45;
const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'], DEG = Math.PI / 180;

const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// Small quaternion helpers on [x, y, z, w] arrays.
const mul = (o, a, b) => { const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; };
const conj = (o, a) => { o[0] = -a[0]; o[1] = -a[1]; o[2] = -a[2]; o[3] = a[3]; return o; };
const about = (o, x, y, z, angle) => { const s = Math.sin(angle / 2); o[0] = x * s; o[1] = y * s; o[2] = z * s; o[3] = Math.cos(angle / 2); return o; };
const turn = (o, q, x, y, z) => { const [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o; };
const load = (o, q) => { o[0] = q.x; o[1] = q.y; o[2] = q.z; o[3] = q.w; return o; };
const store = (q, a) => q.set(a[0], a[1], a[2], a[3]);
// The turn in a bone's world matrix, taking its size out first.
function worldTurn(o, e, s) {
  const k = 1 / s, a = e[0] * k, b = e[1] * k, c = e[2] * k, d = e[4] * k, f = e[5] * k, g = e[6] * k, h = e[8] * k, i = e[9] * k, j = e[10] * k, t = a + f + j;
  if (t > 0) { const r = .5 / Math.sqrt(t + 1); o[3] = .25 / r; o[0] = (g - i) * r; o[1] = (h - c) * r; o[2] = (b - d) * r; }
  else if (a > f && a > j) { const r = 2 * Math.sqrt(1 + a - f - j); o[3] = (g - i) / r; o[0] = .25 * r; o[1] = (d + b) / r; o[2] = (h + c) / r; }
  else if (f > j) { const r = 2 * Math.sqrt(1 + f - a - j); o[3] = (h - c) / r; o[0] = (d + b) / r; o[1] = .25 * r; o[2] = (i + g) / r; }
  else { const r = 2 * Math.sqrt(1 + j - a - f); o[3] = (b - d) / r; o[0] = (h + c) / r; o[1] = (i + g) / r; o[2] = .25 * r; }
  return o;
}

/** The clips carry hair and skirt too, for pages without springs. With springs those channels are wasted work. */
export function withoutChains(clip, rig) { const own = new Set(rig.chainJoints); clip.tracks = clip.tracks.filter(t => !own.has(t.name.split('.')[0])); return clip; }

export function mountRig(model, { phone = false, calm = () => false } = {}) {
  let info = null; const by = {};
  model.traverse(o => { if (o.userData?.rig?.version === 2) info ??= o.userData.rig; if (o.isBone) by[o.name] = o; });
  if (!info || !info.chains.every(c => c.joints.every(n => by[n]))) return null;
  const STEP = phone ? 1 / 30 : 1 / 60, MOST = phone ? 4 : 6;      // at most this many steps to catch up after a slow frame

  // ---- Hair and skirt
  const PTS = 4, n = info.chains.length * PTS * 3, G = new Float64Array(n), last = new Float64Array(n), X = new Float64Array(n), V = new Float64Array(n), O = new Float64Array(n), was = new Float64Array(n);
  const chains = info.chains.map((c, i) => ({ at: i * PTS * 3, root: by[c.root], bones: c.joints.map(j => by[j]), swing: SWING[c.kind], kind: c.kind,
    out: c.out, lat: c.lat, round: new Float64Array(3), give: [1, 1, 1], goals: c.goals.map(g => g.map(([j, w, x, y, z, leg]) => ({ e: by[j].matrixWorld, w, x, y, z, leg }))), rest: [0, 1, 2].map(k => c.points[k + 1].map((v, a) => v - c.points[k][a])) }));
  for (const c of chains) { c.len = c.rest.map(r => Math.hypot(...r)); c.tilt = c.rest.map(r => Math.atan2(Math.hypot(r[0], r[2]), -r[1])); }
  const solids = info.solids.map(s => ({ e: by[s.joint].matrixWorld, a: s.a, b: s.b, clear: s.clear, for: s.for, A: new Float64Array(3), B: new Float64Array(3), A0: new Float64Array(3), B0: new Float64Array(3) }));
  for (const k of Object.keys(SWING)) chains.filter(c => c.kind === k).forEach((c, i) => { c.solids = solids.filter(s => s.for === k); c.clear = c.solids.map(s => s.clear[i]); });
  const put = (o, i, m, x, y, z) => { const e = m.elements; o[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; o[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; o[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
  const p3 = new Float64Array(3), led = new Float64Array(12), lead = new Float64Array(3), spot = new Float64Array(3), hit = new Float64Array(4), pr = new Float64Array(4), nq = new Float64Array(4), dq = new Float64Array(4), cq = new Float64Array(4), v3 = new Float64Array(3);
  let started = false, bank = 0, since = 0, size = 1;   // bank: time not yet stepped; since: time since her last known place

  // Lift a point out of her. Skirt is lifted straight off a leg, never slid round to the other side of it (c.round: the way round, in the world).
  function push(o, c, k, f) {
    for (let q = 0; q < c.solids.length; q++) {
      const over = inside(c.solids[q], f, o[0], o[1], o[2], c.clear[q][k]); if (!(over > 0)) continue;
      if (c.kind === 'skirt') { const r = c.round, d = hit[0] * r[0] + hit[1] * r[1] + hit[2] * r[2]; for (let a = 0; a < 3; a++) hit[a] -= r[a] * d; }
      for (let a = 0; a < 3; a++) o[a] += hit[a] * over;
    }
  }
  // ---- Sitting: once both thighs are up, the skirt stops following a share of each joint and is laid along a path instead.
  // Front chains run over the thigh, past the knee, then fall. Side chains lie along the thigh and hang beside it. Back chains go down to the seat and out under her.
  const legs = ['L', 'R'].map(s => { const j = info.legs[s]; return { side: s === 'L' ? 1 : -1, hip: by[j.hip].matrixWorld, knee: by[j.knee].matrixWorld, foot: by[j.foot].matrixWorld, K: new Float64Array(3), H: new Float64Array(3), t: new Float64Array(3), n: new Float64Array(3), fall: new Float64Array(3) }; });
  const SEAT = info.seat, pelvis = chains.find(c => c.kind === 'skirt').root.matrixWorld, DOWN = [0, -1, 0], turnAt = new Float64Array(3), laid = new Float64Array(3); let sit = 0;
  function readLegs(e) {
    sit = 1;
    for (const g of legs) {
      let l = 0, m = 0, up = 0, fwd = 0, sf = 0, sd = 0; const h = g.hip.elements, k = g.knee.elements, a = g.foot.elements;
      for (let i = 0; i < 3; i++) { g.H[i] = h[12 + i]; g.K[i] = k[12 + i]; g.t[i] = k[12 + i] - h[12 + i]; l += g.t[i] ** 2; m += (a[12 + i] - k[12 + i]) ** 2; } l = Math.sqrt(l) || 1; m = Math.sqrt(m) || 1;
      for (let i = 0; i < 3; i++) { g.t[i] /= l; up += g.t[i] * e[4 + i] / size; fwd += g.t[i] * e[8 + i] / size; const v = (a[12 + i] - k[12 + i]) / m; sf += v * e[8 + i] / size; sd += v * DOWN[i]; }
      g.n[0] = (g.t[1] * e[2] - g.t[2] * e[1]) / size; g.n[1] = (g.t[2] * e[0] - g.t[0] * e[2]) / size; g.n[2] = (g.t[0] * e[1] - g.t[1] * e[0]) / size;   // the front of the thigh, which is on top when she sits
      const out = Math.max(0, sf) / Math.max(.2, sd); let q = 0; for (let i = 0; i < 3; i++) { g.fall[i] = DOWN[i] + e[8 + i] / size * out; q += g.fall[i] ** 2; } q = Math.sqrt(q); for (let i = 0; i < 3; i++) g.fall[i] /= q;
      sit = Math.min(sit, smooth(32, 58, Math.atan2(fwd, -up) / DEG));      // both thighs, so a stride never counts as sitting
    }
  }
  // Where a chain's point k lies when she sits, measured along the cloth from its first joint.
  function layCloth(c, k, e) {
    const [ox, , oz] = c.out, mid = Math.abs(ox) < .3, lat = c.lat, b = c.at; laid.fill(0); let far = 0; for (let i = 0; i < k; i++) far += c.len[i] * size * (i === 2 && oz > .3 ? SEAT.drop : 1);
    for (const g of legs) {
      if (!mid && g.side * ox < 0) continue; const w = mid ? .5 : 1, back = oz < -.3; let d = 0;
      for (let a = 0; a < 3; a++) {
        const x = e[a] / size * g.side * lat;
        turnAt[a] = back ? g.H[a] + (g.t[a] * SEAT.under[0] - g.n[a] * SEAT.under[1] + x) * size : oz > .3 ? g.K[a] + (g.t[a] * SEAT.over[0] + g.n[a] * SEAT.over[1] + x) * size : g.K[a] + (g.t[a] * SEAT.beside[0] + g.n[a] * SEAT.beside[1] + x) * size;
        d += (turnAt[a] - G[b + a]) ** 2;
      }
      d = Math.sqrt(d) || 1e-6; const r = Math.min(1, far / d), rest = Math.max(0, far - d), v = back ? g.t : g.fall; for (let a = 0; a < 3; a++) laid[a] += w * (G[b + a] + (turnAt[a] - G[b + a]) * r + v[a] * rest);
    }
  }
  function goals() {
    const e = chains[0].root.matrixWorld.elements; size = Math.hypot(e[0], e[1], e[2]); readLegs(pelvis.elements);
    for (const s of solids) { put(s.A, 0, s.e, s.a[0], s.a[1], s.a[2]); put(s.B, 0, s.e, s.b[0], s.b[1], s.b[2]); }
    for (const c of chains) { const r = c.root.matrixWorld.elements, u = c.out; for (let a = 0; a < 3; a++) c.round[a] = (r[a] * u[2] - r[8 + a] * u[0]) / size;
     for (let k = 0; k < PTS; k++) {
      led.fill(0); for (const g of c.goals[k]) { put(p3, 0, g.e, g.x, g.y, g.z); const o = g.leg * 4; led[o] += p3[0] * g.w; led[o + 1] += p3[1] * g.w; led[o + 2] += p3[2] * g.w; led[o + 3] += g.w; }
      let x = led[0], y = led[1], z = led[2]; const wl = led[7], wr = led[11];
      if (wl > .02 && wr > .02) {   // shared between her legs: it goes with whichever leg pushes it further out, as cloth does
        const r = c.root.matrixWorld.elements, u = c.out; let s = 0, t = wr / (wl + wr); for (let a = 0; a < 3; a++) s += (led[8 + a] / wr - led[4 + a] / wl) * (r[a] * u[0] + r[4 + a] * u[1] + r[8 + a] * u[2]) / size;
        s /= .05 * size; t += Math.min(t, 1 - t) * s / Math.sqrt(1 + s * s) * TENT[k]; const kl = (wl + wr) * (1 - t) / wl, kr = (wl + wr) * t / wr; x += led[4] * kl + led[8] * kr; y += led[5] * kl + led[9] * kr; z += led[6] * kl + led[10] * kr;
      } else { x += led[4] + led[8]; y += led[5] + led[9]; z += led[6] + led[10]; }
      if (c.kind === 'hair' && k) {   // hair hangs: tipped away from straight down more than it is when she stands, it falls part of the way back
        const lx = x, ly = y, lz = z, dx = x - lead[0], dy = y - lead[1], dz = z - lead[2], h = Math.hypot(dx, dz), t = Math.atan2(h, -dy), t0 = c.tilt[k - 1], l = Math.hypot(h, dy);
        lead[0] = lx; lead[1] = ly; lead[2] = lz; x = dx; y = dy; z = dz; if (t > t0 && h > 1e-6) { const to = t0 + (t - t0) * (1 - DROOP), m = Math.sin(to) * l / h; x = dx * m; y = -Math.cos(to) * l; z = dz * m; }
        const i = c.at + k * 3; x += G[i - 3]; y += G[i - 2]; z += G[i - 1];
      }
      if (k && sit > 0 && c.kind === 'skirt') { layCloth(c, k, pelvis.elements); x += (laid[0] - x) * sit; y += (laid[1] - y) * sit; z += (laid[2] - z) * sit; }
      if (k) { spot[0] = x; spot[1] = y; spot[2] = z; push(spot, c, k, 1); x = spot[0]; y = spot[1]; z = spot[2]; }
      const i = c.at + k * 3; if (!k) { const e = c.bones[0].matrixWorld.elements; G[i] = e[12]; G[i + 1] = e[13]; G[i + 2] = e[14]; lead[0] = e[12]; lead[1] = e[13]; lead[2] = e[14]; continue; }
      const px = G[i - 3], py = G[i - 2], pz = G[i - 1], l = Math.hypot(x - px, y - py, z - pz) || 1e-6, m = (c.give[k - 1] = c.kind === 'skirt' ? Math.min(STRETCH, Math.max(.92, l / (c.len[k - 1] * size))) : 1) * c.len[k - 1] * size / l; G[i] = px + (x - px) * m; G[i + 1] = py + (y - py) * m; G[i + 2] = pz + (z - pz) * m;   // a strand never stretches; her skirt gives a little
    } }
  }
  // How far a point is inside a capsule, and which way is out. hit: x, y, z, depth.
  function inside(s, f, x, y, z, r) {
    const g = 1 - f, ax = s.A0[0] * g + s.A[0] * f, ay = s.A0[1] * g + s.A[1] * f, az = s.A0[2] * g + s.A[2] * f, bx = s.B0[0] * g + s.B[0] * f - ax, by_ = s.B0[1] * g + s.B[1] * f - ay, bz = s.B0[2] * g + s.B[2] * f - az;
    const l = bx * bx + by_ * by_ + bz * bz, t = l > 1e-9 ? Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by_ + (z - az) * bz) / l)) : 0, dx = x - ax - bx * t, dy = y - ay - by_ * t, dz = z - az - bz * t, d = Math.hypot(dx, dy, dz) || 1e-6;
    hit[0] = dx / d; hit[1] = dy / d; hit[2] = dz / d; hit[3] = r > 0 ? r * size - d : 0; return hit[3];
  }
  function step(h, f, frame) {
    for (const c of chains) {
      const S = c.swing;
      for (let a = 0; a < 3; a++) X[c.at + a] = last[c.at + a] + (G[c.at + a] - last[c.at + a]) * f;
      for (let k = 1; k < PTS; k++) {
        const i = c.at + k * 3, w = S.pull[k - 1], rub = 2 * S.settle * w, den = 1 / (1 + h * (rub + S.air) + h * h * w * w);
        const gx = last[i] + (G[i] - last[i]) * f, gy = last[i + 1] + (G[i + 1] - last[i + 1]) * f, gz = last[i + 2] + (G[i + 2] - last[i + 2]) * f, ox = X[i], oy = X[i + 1], oz = X[i + 2];
        // Solved for the end of the step (implicit), so it can't blow up however stiff it is.
        let x = ox + h * (V[i] + h * (w * w * (gx - ox) + rub * (G[i] - last[i]) / frame)) * den, y = oy + h * (V[i + 1] + h * (w * w * (gy - oy) + rub * (G[i + 1] - last[i + 1]) / frame)) * den, z = oz + h * (V[i + 2] + h * (w * w * (gz - oz) + rub * (G[i + 2] - last[i + 2]) / frame)) * den;
        const far = S.reach[k - 1] * size, d = Math.hypot(x - gx, y - gy, z - gz); if (d > far) { const m = far / d; x = gx + (x - gx) * m; y = gy + (y - gy) * m; z = gz + (z - gz) * m; }
        spot[0] = x; spot[1] = y; spot[2] = z; push(spot, c, k, f); x = spot[0]; y = spot[1]; z = spot[2];
        const px = X[i - 3], py = X[i - 2], pz = X[i - 1], l = Math.hypot(x - px, y - py, z - pz) || 1e-6, m = c.len[k - 1] * c.give[k - 1] * size / l; x = px + (x - px) * m; y = py + (y - py) * m; z = pz + (z - pz) * m;
        V[i] = (x - ox) / h; V[i + 1] = (y - oy) / h; V[i + 2] = (z - oz) / h; X[i] = x; X[i + 1] = y; X[i + 2] = z;
        was[i] = O[i]; was[i + 1] = O[i + 1]; was[i + 2] = O[i + 2]; O[i] = x - gx; O[i + 1] = y - gy; O[i + 2] = z - gz;
      }
    }
  }
  function settle() { for (let i = 0; i < n; i++) { X[i] = last[i] = G[i]; V[i] = O[i] = was[i] = 0; } keep(); bank = 0; started = true; }
  function keep() { since = 0; last.set(G); for (const s of solids) { s.A0.set(s.A); s.B0.set(s.B); } }
  function write(mix) {
    for (const c of chains) {
      worldTurn(pr, c.root.matrixWorld.elements, size); const e = c.bones[0].matrixWorld.elements; let x = e[12], y = e[13], z = e[14];
      for (let k = 0; k < 3; k++) {
        const i = c.at + (k + 1) * 3, r = c.rest[k]; turn(v3, pr, r[0], r[1], r[2]); const l = c.len[k];
        const tx = G[i] + was[i] + (O[i] - was[i]) * mix - x, ty = G[i + 1] + was[i + 1] + (O[i + 1] - was[i + 1]) * mix - y, tz = G[i + 2] + was[i + 2] + (O[i + 2] - was[i + 2]) * mix - z, t = Math.hypot(tx, ty, tz) || 1e-6;
        const ax = v3[0] / l, ay = v3[1] / l, az = v3[2] / l, bx = tx / t, by_ = ty / t, bz = tz / t, w = 1 + ax * bx + ay * by_ + az * bz;
        if (w > 1e-4) { dq[0] = ay * bz - az * by_; dq[1] = az * bx - ax * bz; dq[2] = ax * by_ - ay * bx; dq[3] = w; const m = 1 / Math.hypot(dq[0], dq[1], dq[2], w); dq[0] *= m; dq[1] *= m; dq[2] *= m; dq[3] *= m; } else about(dq, 0, 0, 1, 0);
        mul(nq, dq, pr); mul(cq, conj(cq, pr), nq); store(c.bones[k].quaternion, cq); turn(v3, nq, r[0], r[1], r[2]); const v = c.give[k] * size; x += v3[0] * v; y += v3[1] * v; z += v3[2] * v; pr.set(nq);
        if (c.kind === 'skirt' && k === 2) c.bones[2].scale.y = 1 + (c.give[2] - 1) * sit;   // the fall in front hangs longer while she sits (the last joint, so nothing else stretches)
        if (c.kind === 'skirt' && k < 2) c.bones[k + 1].position.set(r[0] * c.give[k], r[1] * c.give[k], r[2] * c.give[k]);
      }
    }
  }
  function update(dt) {
    hands.step(dt); if (!(dt >= 0)) dt = 0;
    model.updateWorldMatrix(true, false); model.updateMatrixWorld(true); goals();
    if (!started || calm()) { settle(); write(1); return; }
    // Moved somewhere else, or back from a pause: bring everything along as it was, at rest.
    const jump = Math.hypot(G[0] - last[0], G[1] - last[1], G[2] - last[2]);
    since += dt; if (dt > .25 || jump > (.4 + 12 * since) * size) { for (let i = 0; i < n; i++) { X[i] += G[i] - last[i]; V[i] = 0; was[i] = O[i]; } keep(); bank = 0; write(1); return; }
    const before = since - dt, from = bank; bank += dt; let steps = Math.floor(bank / STEP + 1e-9); if (steps > MOST) { bank = STEP * MOST; steps = MOST; }
    // Each step meets her where she was at that moment, not where the frame ended.
    for (let s = 1; s <= steps; s++) step(STEP, Math.min(1, Math.max(0, (before + s * STEP - from) / since)), since);
    if (steps) { bank -= steps * STEP; keep(); }
    write(Math.min(1, bank / STEP));
  }

  // ---- Arms
  const arms = ['L', 'R'].map(s => { const a = info.arms[s], j = Object.fromEntries(Object.entries(a).map(([k, v]) => [k, by[v]])); if (Object.values(j).some(b => !b)) return null;
    const u = j.fore.position, f = j.hand.position, ul = Math.hypot(u.x, u.y, u.z), fl = Math.hypot(f.x, f.y, f.z); return { ...j, side: s === 'L' ? 1 : -1, u: [u.x / ul, u.y / ul, u.z / ul], f: [f.x / fl, f.y / fl, f.z / fl], raw: new Float64Array(4), out: new Float64Array([9, 9, 9, 9]) }; }).filter(Boolean);
  const q0 = new Float64Array(4), q1 = new Float64Array(4), q2 = new Float64Array(4);
  const twist = (q, a) => { let t = 2 * Math.atan2(q[0] * a[0] + q[1] * a[1] + q[2] * a[2], q[3]); if (t > Math.PI) t -= 2 * Math.PI; else if (t < -Math.PI) t += 2 * Math.PI; const m = Math.abs(t); return Math.sign(t) * Math.min(m, 1.9) * (1 - smooth(2.4, 3.14, m)); };
  function poseArms(amount = 1) {
    for (const a of arms) {
      // Read the arm as it was posed. If nobody has posed it since last time, start again from that, not from our own answer.
      load(q0, a.upper.quaternion); if (Math.abs(q0[0] * a.out[0] + q0[1] * a.out[1] + q0[2] * a.out[2] + q0[3] * a.out[3]) > 1 - 1e-9) q0.set(a.raw); else a.raw.set(q0);
      turn(v3, q0, a.u[0], a.u[1], a.u[2]); const up = Math.acos(Math.max(-1, Math.min(1, -v3[1]))) / DEG, lift = smooth(48, 165, up) * 25 * DEG * amount, fwd = Math.max(0, v3[2]) * smooth(35, 90, up) * 9 * DEG * amount;
      about(q1, 0, 0, 1, lift * a.side); about(q2, 0, 1, 0, -fwd * a.side); mul(q1, q1, q2); store(a.clavicle.quaternion, q1);
      const t = twist(q0, a.u); mul(q0, conj(q2, q1), q0); store(a.upper.quaternion, q0); load(a.out, a.upper.quaternion);
      store(a.upperTwist.quaternion, about(q1, a.u[0], a.u[1], a.u[2], -.7 * t)); load(q0, a.hand.quaternion); store(a.foreTwist.quaternion, about(q1, a.f[0], a.f[1], a.f[2], .6 * twist(q0, a.f)));
    }
  }

  // ---- Hands
  const grips = Object.fromEntries(['L', 'R'].map(s => [s, { now: new Float64Array(20), want: new Float64Array(20), used: false, joints: FINGERS.flatMap(f => info.hands[s][f].map(j => ({ b: by[j.joint], bend: unit(j.bend), spread: unit(j.spread), rest: j.rest }))) }]));
  const relaxed = new Float64Array(20); FINGERS.forEach((f, i) => { info.hands.L[f].forEach((j, k) => { relaxed[i * 4 + k] = j.rest; }); relaxed[i * 4 + 3] = info.spread[f]; });
  for (const g of Object.values(grips)) { g.now.set(relaxed); g.want.set(relaxed); }
  const hands = {
    /** A named pose (relaxed, open, fist, point, peace, hold), or part of the way to it. */
    set(side, name, weight = 1) { const g = grips[side], p = HANDS[name]; g.used ||= !!p; for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) { const r = relaxed[i * 4 + k]; g.want[i * 4 + k] = p ? r + (p[FINGERS[i]][k] - r) * weight : r; } },
    /** Go there now, without easing. */
    snap(side) { const g = grips[side]; g.now.set(g.want); lay(g); },
    step(dt, speed = 14) { for (const s in grips) { const g = grips[s]; if (!g.used) continue; const k = 1 - Math.exp(-speed * Math.max(0, dt || 0)); for (let i = 0; i < 20; i++) g.now[i] += (g.want[i] - g.now[i]) * k; lay(g); } },
  };
  function lay(g) {
    for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) {
      const j = g.joints[i * 3 + k]; about(q0, j.bend[0], j.bend[1], j.bend[2], (g.now[i * 4 + k] - relaxed[i * 4 + k]) * DEG);
      if (k === 0) { about(q1, j.spread[0], j.spread[1], j.spread[2], (g.now[i * 4 + 3] - relaxed[i * 4 + 3]) * DEG); mul(q0, q0, q1); } store(j.b.quaternion, q0);
    }
  }
  return { update, arms: poseArms, hands, reset() { started = false; }, chainJoints: info.chains.flatMap(c => c.joints), get offset() { let m = 0; for (let i = 0; i < n; i += 3) m = Math.max(m, Math.hypot(O[i], O[i + 1], O[i + 2])); return m; } };
}
