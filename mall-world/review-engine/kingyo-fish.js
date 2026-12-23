// kingyo-fish.js — the goldfish of Kingyo Hall [ph]: one swimming body, five varieties by colour and shape,
// schooling inside each tank's own shape, and the food and bubbles that make them come to you.
// Everything is instanced: one draw per room for the fish, one for the pellets, one for the bubbles.
// Pure three.js (no addons) so the tests can load it in Node.
import * as T from 'three';

// 0 red (wakin, comet) · 1 red and white (sarasa) · 2 calico · 3 black (demekin) · 4 fancy round (ryukin, oranda)
export const VARIETIES = ['red', 'sarasa', 'calico', 'black', 'fancy'];

// ---- the body: forward +x, up +y, 1 unit long ----
const bodyR = t => .19 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, t * .97))), .6) * (1 - .4 * t);
export function fishGeometry(q = 1) {
  const R = q > .5 ? 10 : 7, S = q > .5 ? 8 : 6;
  const P = [], part = [], side = [], I = [];
  const v = (x, y, z, p = 0, s = 0) => { P.push(x, y, z); part.push(p); side.push(s); return P.length / 3 - 1; };
  const rows = [];
  for (let i = 0; i <= R; i++) {
    const t = i / R, x = .5 - t * .95, r = bodyR(t), row = [];
    for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2, c = Math.cos(a); row.push(v(x, c * r * 1.12 - (c < 0 ? r * .1 : 0), Math.sin(a) * r * .78)); }
    rows.push(row);
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][(j + 1) % S], d = rows[i][(j + 1) % S]; I.push(a, b, d, b, c, d); }
  const cap = v(-.45, 0, 0); for (let j = 0; j < S; j++) I.push(rows[R][j], cap, rows[R][(j + 1) % S]);
  // the tail: two fans from one hinge, a forked outline; the shader spreads them for the fancy ones
  for (const s of [-1, 1]) {
    const h = v(-.45, 0, 0, 1, s), K = 9, ring = [];
    for (let k = 0; k <= K; k++) { const th = -1.15 + 2.3 * k / K, rho = .22 + .22 * Math.pow(Math.abs(th) / 1.15, .8); ring.push(v(-.45 - Math.cos(th) * rho, Math.sin(th) * rho, s * .012, 1, s)); }
    for (let k = 0; k < K; k++) I.push(h, ring[k], ring[k + 1]);
  }
  const top = x => bodyR((.5 - x) / .95) * 1.12;
  // dorsal and anal fins
  { const a = v(.12, top(.12) * .95, 0, 2), b = v(-.3, top(-.3) * .9, 0, 2), c = v(-.1, top(-.1) + .13, 0, 2), d = v(.04, top(.04) + .1, 0, 2); I.push(a, d, c, a, c, b); }
  { const a = v(-.18, -top(-.18) * .95, 0, 2), b = v(-.38, -top(-.38) * .9, 0, 2), c = v(-.33, -top(-.33) - .07, 0, 2); I.push(a, c, b); }
  // pectoral and pelvic fins, a pair each
  for (const s of [-1, 1]) {
    const r = bodyR(.3);
    { const a = v(.24, -r * .55, s * r * .7, 3, s), b = v(.13, -r * .6, s * r * .72, 3, s), c = v(.08, -r * .95, s * (r * .72 + .08), 3, s); I.push(a, b, c); }
    { const r2 = bodyR(.55); const a = v(-.02, -r2 * 1.0, s * r2 * .4, 3, s), b = v(-.12, -r2 * 1.0, s * r2 * .4, 3, s), c = v(-.16, -r2 * 1.0 - .07, s * (r2 * .4 + .04), 3, s); I.push(a, b, c); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('aPart', new T.Float32BufferAttribute(part, 1));
  g.setAttribute('aSide', new T.Float32BufferAttribute(side, 1));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

// ---- the skin: pattern from the fish's own (unbent) body, so the patches don't slide as it swims ----
export function fishMaterial(env) {
  const m = new T.MeshStandardMaterial({ roughness: .32, metalness: .06, side: T.DoubleSide, envMap: env ?? null, envMapIntensity: .6 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aPart; attribute float aSide; attribute vec4 aVar; attribute vec2 aSwim; attribute vec3 aGlow;
varying vec3 vLocal; varying vec4 vVar; varying float vPart; varying vec3 vGlow;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;
float rnd = aVar.z, tl = aVar.w;
if (aPart < 0.5) {
  transformed.y *= 1.0 + rnd * 0.6; transformed.z *= 1.0 + rnd * 0.22; transformed.x *= 1.0 - rnd * 0.2;
  if (aVar.x > 2.5 && aVar.x < 3.5) { float e = smoothstep(0.07, 0.0, length(position.xy - vec2(0.33, 0.03))); transformed.z += sign(position.z) * e * 0.06; }
  if (aVar.x > 3.5 && fract(aVar.y * 7.3) > 0.5) { float w = smoothstep(0.13, 0.0, length(position.xy - vec2(0.34, 0.09))); transformed.y += w * 0.04; }
}
if (aPart > 0.5 && aPart < 1.5) {
  vec3 d = position - vec3(-0.45, 0.0, 0.0); d.xy *= tl; d.z += aSide * abs(d.x) * (0.12 + rnd * 0.9);
  transformed = vec3(-0.45 * (1.0 - rnd * 0.2), 0.0, 0.0) + d;
  transformed.y += sin(aSwim.x * 0.5 + position.y * 4.0) * 0.015 * tl;
}
if (aPart > 1.5) { transformed.y *= 1.0 + rnd * 0.5; if (aPart > 2.5) transformed.z += aSide * sin(aSwim.x * 1.6 + aSide) * 0.025; }
float sw = clamp((0.42 - transformed.x) / 1.2, 0.0, 1.6);
transformed.z += sin(aSwim.x - transformed.x * 5.5) * aSwim.y * sw * sw * 0.22;
vLocal = position; vVar = aVar; vPart = aPart; vGlow = aGlow;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLocal; varying vec4 vVar; varying float vPart; varying vec3 vGlow;
float kHash(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float kNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(kHash(i), kHash(i + vec3(1,0,0)), f.x), mix(kHash(i + vec3(0,1,0)), kHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(kHash(i + vec3(0,0,1)), kHash(i + vec3(1,0,1)), f.x), mix(kHash(i + vec3(0,1,1)), kHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 kingyo() {
  vec3 RED = vec3(0.80, 0.09, 0.03), ORA = vec3(1.0, 0.36, 0.05), WHI = vec3(0.96, 0.93, 0.88), BLK = vec3(0.018, 0.016, 0.02), BLU = vec3(0.34, 0.43, 0.56), GLD = vec3(1.0, 0.66, 0.22);
  float v = vVar.x, sd = vVar.y;
  vec3 P = vLocal * vec3(5.5, 7.0, 7.0) + vec3(sd * 17.0, sd * 5.3, sd * 3.1);
  float n = kNoise(P) * 0.62 + kNoise(P * 2.7) * 0.38, belly = smoothstep(0.0, -0.12, vLocal.y);
  vec3 c;
  if (v < 0.5) { c = mix(RED, ORA, 0.3 + 0.45 * n); c = mix(c, GLD, belly * 0.5); }
  else if (v < 1.5) c = mix(WHI, RED, smoothstep(0.47, 0.53, n + (fract(sd * 3.7) - 0.5) * 0.25));
  else if (v < 2.5) { c = mix(WHI, BLU, smoothstep(0.35, 0.7, kNoise(P * 1.9 + 7.0))); c = mix(c, ORA, smoothstep(0.58, 0.64, n)); c = mix(c, BLK, smoothstep(0.72, 0.76, kNoise(P * 3.6 + 3.0))); }
  else if (v < 3.5) c = mix(BLK, vec3(0.16, 0.10, 0.05), smoothstep(0.55, 0.85, n) * 0.7);
  else { float k = fract(sd * 5.1), cap = smoothstep(0.11, 0.04, length(vLocal.xy - vec2(0.36, 0.07)));
    c = k < 0.4 ? mix(WHI, RED, smoothstep(0.45, 0.52, n)) : k < 0.7 ? mix(ORA, RED, n) : mix(WHI, RED, cap); }
  if (vPart > 0.5) c = mix(c, WHI, 0.3);
  float er = length(vLocal.xy - vec2(0.345, 0.03));
  if (vPart < 0.5 && er < 0.04 && abs(vLocal.z) > 0.03) c = mix(BLK, GLD * 0.7, smoothstep(0.022, 0.036, er));
  return c;
}`)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( kingyo(), opacity );')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (vGlow + (vPart > 0.5 ? vec3(0.1) : vec3(0.0)));');
  };
  m.customProgramCacheKey = () => 'kingyo-fish-1';
  return m;
}

// ---- tank shapes: a measure that is 1 on the glass and scales with distance from the middle ----
const MEASURE = {
  sphere: (x, y, z, e) => Math.sqrt((x / e.x) ** 2 + (y / e.y) ** 2 + (z / e.z) ** 2),
  box: (x, y, z, e) => Math.max(Math.abs(x) / e.x, Math.abs(y) / e.y, Math.abs(z) / e.z),
  cyl: (x, y, z, e) => Math.max(Math.hypot(x / e.x, z / e.z), Math.abs(y) / e.y),
  diamond: (x, y, z, e) => (Math.abs(x) + Math.abs(z)) / e.x + Math.abs(y) / e.y,   // an octahedron
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// One tank's school, simulated in the tank's own frame (metres), boids-style.
export class School {
  // matrix: tank frame -> hall frame. ext: half extents of the swimmable volume. top: highest y fish may reach (tank frame).
  constructor({ id, kind = 'sphere', matrix, ext, top = Infinity, count, pick, size = [.08, .13], speed = 1, glow = '#000000', reach = 1, rng = Math.random }) {
    Object.assign(this, { id, kind, ext: ext.clone(), top, n: count, speed, reach, rng });
    this.measure = MEASURE[kind];
    this.matrix = matrix.clone(); this.inv = matrix.clone().invert(); this.lin = new T.Matrix3().setFromMatrix4(matrix);
    this.center = new T.Vector3().setFromMatrixPosition(matrix);
    this.radius = Math.max(ext.x, ext.y, ext.z);
    this.glow = new T.Color(glow);
    const f = n => new Float32Array(n);
    this.px = f(count); this.py = f(count); this.pz = f(count); this.vx = f(count); this.vy = f(count); this.vz = f(count);
    this.phase = f(count); this.amp = f(count); this.scale = f(count); this.vari = f(count); this.seed = f(count); this.round = f(count); this.tail = f(count); this.pref = f(count);
    for (let i = 0; i < count; i++) {
      const v = pick(rng()), fancy = v === 4 || v === 3;
      this.vari[i] = v; this.seed[i] = rng(); this.round[i] = v === 4 ? .7 + rng() * .3 : v === 3 ? .5 + rng() * .2 : rng() * .12;
      this.tail[i] = fancy ? 1.25 + rng() * .45 : v === 0 && rng() < .4 ? 1.35 : .9 + rng() * .2;
      this.scale[i] = (size[0] + rng() * (size[1] - size[0])) * (fancy ? 1.08 : 1);
      this.pref[i] = (fancy ? .6 : 1) * (.8 + rng() * .4);
      this.phase[i] = rng() * 50;
      let x, y, z, k = 0; do { x = (rng() * 2 - 1) * ext.x; y = (rng() * 2 - 1) * ext.y; z = (rng() * 2 - 1) * ext.z; k++; } while ((this.measure(x, y, z, ext) > .8 || y > top - .05) && k < 40);
      if (k >= 40) { x = 0; y = Math.min(0, top - .1); z = 0; }
      this.px[i] = x; this.py[i] = y; this.pz[i] = z;
      const a = rng() * 6.283; this.vx[i] = Math.cos(a) * .1; this.vz[i] = Math.sin(a) * .1; this.vy[i] = 0;
    }
    this.target = null; this.targetW = 0;   // gather point (tank frame) and its pull
    this.fright = 0; this.fleeFrom = new T.Vector3();
    this.hungry = 0; this.rush = new T.Vector3(); this.excite = 0; this.excitePoint = new T.Vector3();
    this.feedCooldown = 0; this.gather = 0;
  }
  // tank frame <-> hall frame
  toLocal(p, out = new T.Vector3()) { return out.copy(p).applyMatrix4(this.inv); }
  toHall(x, y, z, out = new T.Vector3()) { return out.set(x, y, z).applyMatrix4(this.matrix); }
  inside(x, y, z, m = .92) { return this.measure(x, y, z, this.ext) <= m && y <= this.top; }
  // Clamp a tank-frame point into the swimmable volume.
  clampIn(p, m = .85) { const d = this.measure(p.x, p.y, p.z, this.ext); if (d > m) p.multiplyScalar(m / d); if (p.y > this.top - .03) p.y = this.top - .03; return p; }
  meanDistanceTo(p) { let s = 0; for (let i = 0; i < this.n; i++) s += Math.hypot(this.px[i] - p.x, this.py[i] - p.y, this.pz[i] - p.z); return s / Math.max(1, this.n); }

  step(dt, t, food, quiet) {
    const { n, px, py, pz, vx, vy, vz, ext } = this, slow = quiet ? .5 : 1;
    this.fright = Math.max(0, this.fright - dt); this.hungry = Math.max(0, this.hungry - dt); this.excite = Math.max(0, this.excite - dt); this.feedCooldown = Math.max(0, this.feedCooldown - dt);
    const boost = this.fright > 0 ? 2.6 : this.hungry > 0 ? 2.0 : this.excite > 0 ? 1.4 : 1;
    const maxV = .3 * this.speed * slow * boost, minV = .045 * slow;
    const R2 = .3 * .3, S2 = .09 * .09;
    for (let i = 0; i < n; i++) {
      const x = px[i], y = py[i], z = pz[i];
      let ax = 0, ay = 0, az = 0, cx = 0, cy = 0, cz = 0, ux = 0, uy = 0, uz = 0, cnt = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const dx = px[j] - x, dy = py[j] - y, dz = pz[j] - z, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > R2) continue;
        cnt++; cx += dx; cy += dy; cz += dz; ux += vx[j]; uy += vy[j]; uz += vz[j];
        if (d2 < S2) { const k = 1 / Math.max(d2, 1e-4) * .006; ax -= dx * k; ay -= dy * k; az -= dz * k; }
      }
      if (cnt) { ax += cx / cnt * .1 + (ux / cnt - vx[i]) * .7; ay += cy / cnt * .06 + (uy / cnt - vy[i]) * .5; az += cz / cnt * .1 + (uz / cnt - vz[i]) * .7; }   // loose shoals, not a ball
      // a slow private wander so a still tank still moves
      const sd = this.seed[i] * 40;
      ax += Math.sin(t * .37 + sd) * .13; az += Math.cos(t * .31 + sd * 1.3) * .13; ay += Math.sin(t * .23 + sd * .7) * .045;
      // food first, then whatever the visitor is doing
      let fed = false;
      if (food) {
        let best = -1, bd = 1e9; for (let k = 0; k < food.length; k += 3) { const d = (food[k] - x) ** 2 + (food[k + 1] - y) ** 2 + (food[k + 2] - z) ** 2; if (d < bd) { bd = d; best = k; } }
        if (best >= 0 && bd < 1.4) { const d = Math.sqrt(bd) + 1e-4, w = 1.6; ax += (food[best] - x) / d * w; ay += (food[best + 1] - y) / d * w; az += (food[best + 2] - z) / d * w; fed = true; }
      }
      if (!fed && this.hungry > 0) { const dx = this.rush.x - x, dy = this.rush.y - y, dz = this.rush.z - z, d = Math.hypot(dx, dy, dz) + 1e-4; ax += dx / d * 1.1; ay += dy / d * 1.1; az += dz / d * 1.1; }
      else if (!fed && this.excite > 0) { const p = this.excitePoint, dx = p.x - x, dy = p.y - y, dz = p.z - z, d = Math.hypot(dx, dy, dz) + 1e-4; ax += dx / d * .8; ay += dy / d * .5; az += dz / d * .8; }
      else if (!fed && this.target && this.targetW > 0) { const p = this.target, dx = p.x - x, dy = p.y - y, dz = p.z - z, d = Math.hypot(dx, dy, dz) + 1e-4, w = this.targetW * .7 * smooth(.05, .4, d); ax += dx / d * w; ay += dy / d * w * .6; az += dz / d * w; }
      if (this.fright > 0) { const dx = x - this.fleeFrom.x, dy = y - this.fleeFrom.y, dz = z - this.fleeFrom.z, d = Math.hypot(dx, dy, dz) + 1e-4, w = 2.6 * Math.min(1, this.fright); ax += dx / d * w; ay += dy / d * w * .4; az += dz / d * w; }
      // the glass
      const m = this.measure(x, y, z, ext);
      if (m > .72) { const k = (m - .72) * 7; ax -= x / (ext.x * ext.x) * k * .3; ay -= y / (ext.y * ext.y) * k * .3; az -= z / (ext.z * ext.z) * k * .3; }
      if (y > this.top - .08) ay -= (y - this.top + .08) * 12;
      let nx = vx[i] + ax * dt, ny = vy[i] + ay * dt, nz = vz[i] + az * dt;
      const pref = maxV * this.pref[i], sp = Math.hypot(nx, ny, nz) + 1e-6;
      const lim = clamp(sp, minV, pref) / sp; nx *= lim; ny *= lim; nz *= lim;
      const h = Math.hypot(nx, nz); if (Math.abs(ny) > h * .5) ny = Math.sign(ny) * h * .5;   // goldfish rarely swim straight up or down
      vx[i] = nx; vy[i] = ny; vz[i] = nz;
      let qx = x + nx * dt, qy = y + ny * dt, qz = z + nz * dt;
      const q = this.measure(qx, qy, qz, ext); if (q > .93) { const k = .93 / q; qx *= k; qy *= k; qz *= k; vx[i] *= .6; vz[i] *= .6; }
      if (qy > this.top - .02) { qy = this.top - .02; vy[i] = Math.min(0, vy[i]); }
      px[i] = qx; py[i] = qy; pz[i] = qz;
      const s = Math.hypot(nx, ny, nz);
      this.amp[i] += (clamp(.35 + s * 2.4, 0, 1) * (quiet ? .6 : 1) - this.amp[i]) * Math.min(1, dt * 4);
      this.phase[i] += dt * (4.5 + s * 26) * (quiet ? .6 : 1);
    }
  }
}

// ---- the whole hall's fish, food and bubbles ----
export class FishField {
  constructor({ group, env, q = 1, rooms = 1 }) {
    this.group = group; this.q = q; this.schools = []; this.meshes = []; this.rooms = rooms;
    this.geo = fishGeometry(q); this.mat = fishMaterial(env);
    this.pelletMax = q > .5 ? 160 : 80; this.bubbleMax = q > .5 ? 260 : 90;
    this.pellets = []; this.bubbles = [];
    const pm = new T.MeshStandardMaterial({ color: '#b5602a', roughness: .7, emissive: '#3a1405' });
    this.pelletMesh = new T.InstancedMesh(new T.IcosahedronGeometry(.009, 0), pm, this.pelletMax); this.pelletMesh.count = 0; this.pelletMesh.frustumCulled = false; this.pelletMesh.name = 'kingyo-pellets';
    const bm = new T.MeshStandardMaterial({ color: '#dff4ff', roughness: .05, metalness: 0, transparent: true, opacity: .55, emissive: '#6aa0b0', emissiveIntensity: .4, depthWrite: false, envMap: env ?? null });
    this.bubbleMesh = new T.InstancedMesh(new T.IcosahedronGeometry(.008, 1), bm, this.bubbleMax); this.bubbleMesh.count = 0; this.bubbleMesh.frustumCulled = false; this.bubbleMesh.name = 'kingyo-bubbles';
    group.add(this.pelletMesh, this.bubbleMesh);
    this.m = new T.Matrix4(); this.p = new T.Vector3(); this.qt = new T.Quaternion(); this.e = new T.Euler(0, 0, 0, 'YZX'); this.s = new T.Vector3(); this.w = new T.Vector3(); this.tmp = new T.Vector3();
    this.onPop = null; this.eaten = 0;
  }
  add(school, room) { school.room = room; this.schools.push(school); return school; }
  // Build one instanced mesh per room once every school is added.
  finish() {
    for (let r = 0; r < this.rooms; r++) {
      const list = this.schools.filter(s => s.room === r); const n = list.reduce((a, s) => a + s.n, 0); if (!n) { this.meshes.push(null); continue; }
      const mesh = new T.InstancedMesh(this.geo, this.mat, n); mesh.name = 'kingyo-fish-' + r; mesh.userData.room = r;
      const aVar = new Float32Array(n * 4), aSwim = new Float32Array(n * 2), aGlow = new Float32Array(n * 3);
      let k = 0; const box = new T.Box3();
      for (const s of list) { s.offset = k; s.mesh = mesh; for (let i = 0; i < s.n; i++, k++) { aVar.set([s.vari[i], s.seed[i], s.round[i], s.tail[i]], k * 4); aGlow.set([s.glow.r, s.glow.g, s.glow.b], k * 3); }
        box.expandByPoint(s.center.clone().addScalar(s.radius + .3)); box.expandByPoint(s.center.clone().addScalar(-s.radius - .3)); }
      mesh.geometry = this.geo.clone();   // per-room attributes ride on the geometry
      mesh.geometry.setAttribute('aVar', new T.InstancedBufferAttribute(aVar, 4));
      mesh.geometry.setAttribute('aSwim', new T.InstancedBufferAttribute(aSwim, 2).setUsage(T.DynamicDrawUsage));
      mesh.geometry.setAttribute('aGlow', new T.InstancedBufferAttribute(aGlow, 3));
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.boundingSphere = box.getBoundingSphere(new T.Sphere());
      this.group.add(mesh); this.meshes.push(mesh);
      for (const s of list) this.place(s);
    }
  }
  get count() { return this.schools.reduce((a, s) => a + s.n, 0); }
  setGlow(school, color, k = 1) {
    school.glow.copy(color).multiplyScalar(k); const a = school.mesh.geometry.attributes.aGlow;
    for (let i = 0; i < school.n; i++) a.setXYZ(school.offset + i, school.glow.r, school.glow.g, school.glow.b); a.needsUpdate = true;
  }
  place(s) {
    const { m, p, qt, e, w } = this, mesh = s.mesh, sw = mesh.geometry.attributes.aSwim;
    for (let i = 0; i < s.n; i++) {
      s.toHall(s.px[i], s.py[i], s.pz[i], p);
      w.set(s.vx[i], s.vy[i], s.vz[i]).applyMatrix3(s.lin);
      const h = Math.hypot(w.x, w.z), yaw = Math.atan2(-w.z, w.x), pitch = clamp(Math.atan2(w.y, h), -.6, .6);
      qt.setFromEuler(e.set(0, yaw, pitch, 'YZX'));
      const sc = s.scale[i]; m.compose(p, qt, this.s.set(sc, sc, sc)); mesh.setMatrixAt(s.offset + i, m);
      sw.setXY(s.offset + i, s.phase[i], s.amp[i]);
    }
    mesh.instanceMatrix.needsUpdate = true; sw.needsUpdate = true;
  }
  // Food: pellets fall in at the surface over the point, sink slowly, and the school comes up for them.
  feed(s, local, n = 8) {
    if (s.feedCooldown > 0) return false;
    s.feedCooldown = .9; s.hungry = 6;
    const at = s.clampIn(local.clone()); s.rush.set(at.x, s.top - .06, at.z); s.clampIn(s.rush, .8);
    for (let k = 0; k < n && this.pellets.length < this.pelletMax; k++) {
      const p = new T.Vector3(at.x + (Math.random() - .5) * .22, s.top - .015, at.z + (Math.random() - .5) * .22); s.clampIn(p, .86); p.y = Math.min(p.y, s.top - .015);
      this.pellets.push({ s, p, vy: -(.025 + Math.random() * .02), age: 0, wob: Math.random() * 6 });
    }
    return true;
  }
  bubble(hallPos, topY, size = 1) { if (this.bubbles.length < this.bubbleMax) this.bubbles.push({ p: hallPos.clone(), vy: (.12 + Math.random() * .1) * (size > 1 ? 1.6 : 1), top: topY, age: 0, wob: Math.random() * 6, size }); }
  update(dt, t, live, quiet) {
    const food = new Map();
    for (const f of this.pellets) { let a = food.get(f.s); if (!a) food.set(f.s, a = []); a.push(f.p.x, f.p.y, f.p.z); }
    for (const s of this.schools) { if (!live(s)) continue; s.step(dt, t, food.get(s), quiet); this.place(s); }
    // pellets: sink, wobble, get eaten
    const { m, p, tmp } = this; let k = 0;
    for (let i = this.pellets.length - 1; i >= 0; i--) {
      const f = this.pellets[i], s = f.s; f.age += dt;
      if (f.p.y > -s.ext.y * .9 && s.measure(f.p.x, f.p.y + f.vy * dt, f.p.z, s.ext) < .95) { f.p.y += f.vy * dt; f.p.x += Math.sin(t * 2 + f.wob) * .004 * dt; }
      let gone = f.age > 24;
      if (!gone && live(s)) for (let j = 0; j < s.n; j++) { const d2 = (s.px[j] - f.p.x) ** 2 + (s.py[j] - f.p.y) ** 2 + (s.pz[j] - f.p.z) ** 2; if (d2 < .0022) { gone = true; this.eaten++; s.toHall(f.p.x, f.p.y, f.p.z, tmp); this.bubble(tmp, s.toHall(0, s.top, 0, p).y); this.onPop?.(s); break; } }
      if (gone) { this.pellets.splice(i, 1); continue; }
    }
    for (const f of this.pellets) { f.s.toHall(f.p.x, f.p.y, f.p.z, p); m.makeTranslation(p.x, p.y, p.z); this.pelletMesh.setMatrixAt(k++, m); }
    this.pelletMesh.count = k; this.pelletMesh.instanceMatrix.needsUpdate = true;
    k = 0;
    for (let i = this.bubbles.length - 1; i >= 0; i--) { const b = this.bubbles[i]; b.age += dt; b.p.y += b.vy * dt; b.p.x += Math.sin(t * 7 + b.wob) * .02 * dt; if (b.p.y > b.top || b.age > 20) this.bubbles.splice(i, 1); }
    for (const b of this.bubbles) { const sc = (.7 + Math.min(1, b.age) * .5) * b.size; m.makeScale(sc, sc, sc).setPosition(b.p); this.bubbleMesh.setMatrixAt(k++, m); }
    this.bubbleMesh.count = k; this.bubbleMesh.instanceMatrix.needsUpdate = true;
  }
}
