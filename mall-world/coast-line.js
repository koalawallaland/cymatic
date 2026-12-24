// coast-line.js — the road from Mission Beach up the mountain, and how a car behaves on it. No graphics in here, so it can be tested.
// KT's dream: "a very steep, impossibly twisty mountain road, like a spiral up" (23 Dec). A boulevard, a causeway over the water,
// then four and a quarter turns that tighten as they climb, one stacked over the last, to a flat top.
// Coordinates: metres, y up, the drive sets off towards -z with the ocean on the left.
export const TOP_R = 30, STEP = 2, WHEELBASE = 2.89;
export const PARTS = { boulevard: 420, causeway: 260 };
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const CENTRE = [92, -680], TURNS = 4.25;

export function makeLine() {
  const raw = []; // fine points first, then resampled to even steps
  for (let u = 0; u < PARTS.boulevard; u += 1) raw.push([6 * (1 - Math.cos(TAU * u / PARTS.boulevard)), 0, -u, 6.5]);
  for (let u = 0; u < PARTS.causeway; u += 1) { const k = u / PARTS.causeway; raw.push([15 * (1 - Math.cos(TAU * k)), 7 * smooth(0, .45, k) + 1.5 * Math.sin(k * Math.PI), -PARTS.boulevard - u, 6.5 - 2 * smooth(0, .3, k)]); }
  let y = 7, last = null; const end = TURNS * TAU, y0 = y;
  for (let p = 0; p <= end; p += .004) {
    const base = 92 - 15.5 * p / TAU, env = smooth(.2, 1.4, p) * (1 - smooth(end - 1.2, end - .2, p)), r = base + 5 * (base / 92) ** 2 * Math.sin(7 * p) * env;
    const x = CENTRE[0] - r * Math.cos(p), z = CENTRE[1] - r * Math.sin(p);
    const grade = (.215 + .125 * Math.sin(p * 1.5 - 1.2)) * smooth(0, .9, p) * (1 - smooth(end - 1.5, end - .25, p));   // up to about one in three
    if (last) y += Math.hypot(x - last[0], z - last[1]) * grade; last = [x, z]; raw.push([x, y, z, 4.5]);
  }
  const L = { x: [], y: [], z: [], half: [], tx: [], tz: [], k: [], grade: [], bank: [], n: 0, length: 0, spiralAt: 0, y0 };
  let acc = 0, want = 0; for (let i = 0; i < raw.length; i++) { const a = raw[i], b = raw[i - 1]; const d = b ? Math.hypot(a[0] - b[0], a[2] - b[2]) : 0; while (want <= acc + d) { const t = d ? (want - acc) / d : 0, q = b ?? a; L.x.push(q[0] + (a[0] - q[0]) * t); L.y.push(q[1] + (a[1] - q[1]) * t); L.z.push(q[2] + (a[2] - q[2]) * t); L.half.push(q[3] + (a[3] - q[3]) * t); want += STEP; } acc += d; }
  const n = L.n = L.x.length; L.length = (n - 1) * STEP;
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = L.x[b] - L.x[a], dz = L.z[b] - L.z[a], l = Math.hypot(dx, dz); L.tx.push(dx / l); L.tz.push(dz / l); L.grade.push((L.y[b] - L.y[a]) / l); }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2); L.k.push((L.tx[a] * L.tz[b] - L.tz[a] * L.tx[b]) / ((b - a) * STEP)); }   // + turns right
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - 6); j <= Math.min(n - 1, i + 6); j++) { s += L.k[j]; c++; } L.bank.push(clamp(s / c * 5, -.11, .11)); }
  L.spiralAt = L.z.findIndex(z => z <= CENTRE[1]) * STEP; return L;
}
const mix = (a, i, t) => a[i] + (a[Math.min(a.length - 1, i + 1)] - a[i]) * t;
export function at(L, s) { const f = clamp(s / STEP, 0, L.n - 1.001), i = Math.floor(f), t = f - i; return { s, x: mix(L.x, i, t), y: mix(L.y, i, t), z: mix(L.z, i, t), tx: mix(L.tx, i, t), tz: mix(L.tz, i, t), k: mix(L.k, i, t), grade: mix(L.grade, i, t), half: mix(L.half, i, t), bank: mix(L.bank, i, t) }; }
// Where on the road is this point? Looks only near where the car last was, so a turn stacked above or below never grabs it.
export function locate(L, x, z, near) {
  let s = near; for (let k = 0; k < 4; k++) { const p = at(L, s); const ds = (x - p.x) * p.tx + (z - p.z) * p.tz; s = clamp(s + ds, 0, L.length); if (Math.abs(ds) < .01) break; }
  const p = at(L, s); p.d = (x - p.x) * -p.tz + (z - p.z) * p.tx; return p;   // d: metres right of the middle
}
export const heading = p => Math.atan2(-p.tx, -p.tz);
export function newCar(L, s = 6, d = 2.4) { const p = at(L, s); return { x: p.x - p.tz * d, z: p.z + p.tx * d, y: p.y, h: heading(p), vx: 0, vz: 0, v: 0, slip: 0, steer: 0, yaw: 0, s, d, top: false, hit: 0, ax: 0, ay: 0, pitch: 0, roll: 0 }; }

// Heavy, planted, electric: pulls at once, slows when you lift, leans before it turns, and lets go if you ask too much.
export function stepCar(c, { go = 0, steer = 0, hand = false }, dt, L, { assist = .45, wet = 0 } = {}) {
  const fx = -Math.sin(c.h), fz = -Math.cos(c.h), rx = -fz, rz = fx; let vf = c.vx * fx + c.vz * fz, vl = c.vx * rx + c.vz * rz; const was = vf, sp = Math.abs(vf);
  const p = c.top ? null : at(L, c.s), along = p ? fx * p.tx + fz * p.tz : 0, grade = p ? p.grade * along : 0;
  let a = 0; if (go > 0) a = vf < -.3 ? 13 * go : Math.min(8.2, 190 / Math.max(6, sp)) * go; else if (go < 0) a = vf > .3 ? 13 * go : -4 * smooth(-7, -5, vf);
  const reg = go === 0 ? 1.7 : .12; a -= Math.sign(vf) * Math.min(sp * 4, reg + .0021 * sp * sp + wet * 4) + 9.8 * grade / Math.hypot(1, grade) * (sp < .4 && go === 0 ? 0 : 1); vf += a * dt; if (go === 0 && sp < .4) vf *= Math.exp(-8 * dt);
  // steering: less lock the faster you go, and a hand on the wheel that knows the road
  const lock = .6 / (1 + sp * sp / 95) + .035; let want = steer * lock; if (p && sp > 2 && assist) { const dir = along >= 0 ? 1 : -1, e = Math.atan2(p.tx * rx + p.tz * rz, along) , err = dir > 0 ? e : Math.atan2(-(p.tx * rx + p.tz * rz), -along); const look = at(L, c.s + dir * sp * .35); want += assist * (Math.atan(WHEELBASE * look.k) * dir * 1.05 + clamp(err, -.5, .5) * .55 * lock * 2.2) * (1 - .55 * Math.abs(steer)); }
  c.steer += (clamp(want, -.62, .62) - c.steer) * (1 - Math.exp(-7.5 * dt));
  const mu = (hand ? 5.2 : 11.5) * (1 - .35 * wet), wantYaw = clamp(vf * Math.tan(c.steer) / WHEELBASE * (hand ? 1.4 : 1), -2.4, 2.4), spin = hand ? 19 : mu * 1.12, capped = sp > 1 ? clamp(wantYaw, -spin / sp, spin / sp) : wantYaw;   // the handbrake frees the back: it turns faster than it grips
  c.yaw += (capped - c.yaw) * (1 - Math.exp(-8 * dt)); c.h -= c.yaw * dt;
  const vx = fx * vf + rx * vl, vz = fz * vf + rz * vl, gx = -Math.sin(c.h), gz = -Math.cos(c.h), ex = -gz, ez = gx; vf = vx * gx + vz * gz; vl = vx * ex + vz * ez; const pull = clamp(vl * 9, -mu, mu); vl -= pull * dt; if (Math.abs(vl) < .02) vl = 0;
  c.vx = gx * vf + ex * vl; c.vz = gz * vf + ez * vl; c.x += c.vx * dt; c.z += c.vz * dt; c.hit = 0;
  if (c.top) {
    const dx = c.x - CENTRE[0], dz = c.z - CENTRE[1], r = Math.hypot(dx, dz), lim = TOP_R - 2.2, e = at(L, L.length);
    if (Math.hypot(c.x - e.x, c.z - e.z) < 5 && c.vx * e.tx + c.vz * e.tz < -1.5) { c.top = false; c.s = L.length - 1; }
    else if (r > lim) { const nx = dx / r, nz = dz / r, out = c.vx * nx + c.vz * nz; c.x = CENTRE[0] + nx * lim; c.z = CENTRE[1] + nz * lim; if (out > 0) { c.vx -= nx * out * 1.2; c.vz -= nz * out * 1.2; c.hit = out; } }
    c.y = L.y[L.n - 1]; c.grade = 0; c.bank = 0; c.along = 1;
  }
  if (!c.top) {
    const q = locate(L, c.x, c.z, c.s), lim = q.half - 1.05; c.s = q.s; c.d = q.d;
    if (Math.abs(q.d) > lim) { const side = Math.sign(q.d), over = Math.abs(q.d) - lim, nx = -q.tz * side, nz = q.tx * side, out = c.vx * nx + c.vz * nz; c.x -= nx * over; c.z -= nz * over; if (out > 0) { c.vx -= nx * out * 1.15; c.vz -= nz * out * 1.15; const rub = Math.exp(-Math.min(1.4, out * .12)); c.vx *= rub; c.vz *= rub; c.hit = out; } c.d = lim * side; }
    c.y = q.y - c.d * q.bank; const al = -Math.sin(c.h) * q.tx - Math.cos(c.h) * q.tz; c.grade = q.grade * al; c.bank = q.bank * al; c.along = al;
    if (q.s >= L.length - .6 && al > 0) c.top = true; if (q.s <= .01 && c.vx * q.tx + c.vz * q.tz < 0) { c.vx = c.vz = 0; }
  }
  c.v = c.vx * -Math.sin(c.h) + c.vz * -Math.cos(c.h); c.slip = vl; c.ax = (c.v - was) / Math.max(dt, 1e-4); c.ay = c.yaw * c.v; return c;
}

// The tide. It waits while you are on the boulevard, then keeps a little below you: never fair game to stand still, never out of reach of a slow climb.
export function stepTide(t, carY, s, dt, L) {
  if (!t.on) return t; const gap = carY - t.level, chase = clamp((gap - 9) * .16, .38, 7); t.level += (s < L.spiralAt ? Math.min(chase, clamp((s - 260) / 420, .02, 1) * .3) : chase) * dt; t.gap = gap; return t;
}
