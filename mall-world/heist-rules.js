// Gate 0: the rules of the small heist, with no three.js and no DOM, so node tests can play it start to finish.
// One building, a heightfield floor plan in metres (x east, z south; you start on the south mezzanine), guards who see,
// hear and remember, cameras and a drone you can blind with paint, and one thing to carry out.
//
// Guards are people, so nothing in here can hurt one: a shot that would touch a guard passes them by.
// The light you see on the floor is the light the guards see you by: heist.js draws lightMap() straight onto the world.

export const W = 48, D = 36, CELL = .5, NX = W / CELL, NZ = D / CELL, MEZZ = 4;
export const PLAYER = { r: .3, stand: 1.68, crouch: 1.02, walk: 2.5, run: 5, sneak: 1.35, dash: 11, dashT: .2, dashCool: .9 };
export const SHOTS = 7, SPEED = 85, DROP = 4.5;
export const START = { x: 7, z: 33.4, yaw: Math.PI };
export const PRIZE = { x: 18.6, z: 2.6, y: 1.05 }, EXIT = { x: 44, z: .9 };
export const PAINTS = ['#ff1493', '#a6e000', '#a77bd6'];

const inR = (x, z, r) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];
export const ESC = [22, 20, 26, 28], STAIR = [1, 20, 4, 28], CAROUSEL = [34, 22, 46, 27], BELT = [37, 7.4, 39, 22], TUNNEL = [37, 8.4, 39, 21];
// One floor height for every spot. Nothing is walkable under the mezzanine, so a single number is enough.
export function heightAt(x, z) {
  if (z >= 28) return MEZZ;
  if (inR(x, z, ESC) || inR(x, z, STAIR)) return (z - 20) / 8 * MEZZ;
  if (inR(x, z, CAROUSEL) || inR(x, z, BELT)) return .5;
  return 0;
}

// ---- solids: [x0, z0, x1, z1, y0, y1, kind] ----
const S = (x0, z0, x1, z1, y0, y1, k = 'wall') => ({ x0, z0, x1, z1, y0, y1, k });
const T = .1, wallX = (x, z0, z1, y1, k, y0 = 0) => S(x - T, z0, x + T, z1, y0, y1, k), wallZ = (z, x0, x1, y1, k, y0 = 0) => S(x0, z - T, x1, z + T, y0, y1, k);
export const SOLIDS = [
  wallX(0, 0, D, 9), S(W - T, 0, W + T, D, 0, 9, 'window'), wallZ(0, 0, 43, 9), wallZ(0, 45, W, 9), wallZ(0, 43, 45, 9, 'wall', 2.4), wallZ(D, 0, W, 9),
  // mezzanine parapet, with the escalator, the staff stair and the baggage gap left open
  wallZ(28, 4.2, 22, 5.1, 'rail', 4), wallZ(28, 26, 40.5, 5.1, 'rail', 4), wallZ(28, 43.5, W, 5.1, 'rail', 4),
  // the staff side: corridor, stair and rooms
  wallX(4.2, 0, 5, 3.6), wallX(4.2, 6.4, 20, 3.6), wallX(4.2, 5, 6.4, 3.6, 'wall', 2.3), wallX(4.2, 20, 28, 5.2),
  wallZ(20, 0, 1.9, 3.6), wallZ(20, 3.1, 4.2, 3.6), wallZ(20, 1.9, 3.1, 3.6, 'wall', 2.2),
  S(0, 20, 1, 28, 0, 5.2, 'wall'),
  wallZ(10, 4.2, 11, 3.6), wallZ(10, 12.2, 17, 3.6), wallZ(10, 11, 12.2, 3.6, 'wall', 2.2),
  wallZ(10, 17, 22.5, 3.1, 'glass'), wallZ(10, 24.5, 29, 3.1, 'glass'), wallZ(10, 17, 29, 3.6, 'wall', 3.1), wallZ(10, 22.5, 24.5, 3.1, 'glass', 2.3), wallZ(10, 29, 30, 3.6),
  wallZ(10, 30, 36.8, 3.6, 'shutter'), wallZ(10, 39.2, 40, 3.6), wallZ(10, 36.8, 39.2, 3.6, 'wall', 1.85),
  wallX(16, 0, 3, 3.6), wallX(16, 4.2, 10, 3.6), wallX(16, 3, 4.2, 3.6, 'wall', 2.2),
  wallX(30, 0, 5, 3.6), wallX(30, 6.2, 10, 3.6), wallX(30, 5, 6.2, 3.6, 'wall', 2.2),
  wallX(40, 0, 6, 3.6), wallX(40, 7.3, 10, 3.6), wallX(40, 6, 7.3, 3.6, 'wall', 2.2),
  S(0, 0, 40.1, 10.1, 3.6, 3.9, 'roof'), S(0, 10.1, 4.3, 20, 3.6, 3.9, 'roof'),
  // the baggage tunnel: a crawl that nobody looks into
  S(36.8, 8.4, 37, 21, 0, 1.85, 'tunnel'), S(39, 8.4, 39.2, 21, 0, 1.85, 'tunnel'), S(36.8, 8.4, 39.2, 21, 1.7, 1.85, 'tunnel'),
  // escalator sides, stepped up with the ramp
  ...[22, 26].flatMap(x => Array.from({ length: 8 }, (_, i) => S(x - .08, 20 + i, x + .08, 21 + i, 0, i * .5 + 1.45, 'balustrade'))),
  // columns
  ...[[10, 15], [18, 15.4], [30, 15.4], [10, 24.6], [18, 24.6], [30.5, 25], [44, 15.6]].map(([x, z]) => S(x - .45, z - .45, x + .45, z + .45, 0, 9, 'column')),
  // seats: chest-high when you crouch
  ...[[6.4, 18, 11.6], [6.4, 21.2, 11.6], [12.8, 18, 17.4], [12.8, 21.2, 17.4], [27.6, 18, 33], [27.6, 21.6, 33], [41, 12, 45.8], [41, 8.4, 45.8]].map(([x0, z, x1]) => S(x0, z, x1, z + 1, 0, 1.06, 'seats')),
  S(13.4, 12.2, 20.4, 13, 0, 1.12, 'desk'), S(26.2, 12.8, 26.8, 13.4, 0, 1.55, 'kiosk'), S(28, 12.8, 28.6, 13.4, 0, 1.55, 'kiosk'),
  S(20.2, 17.4, 21.4, 18.6, 0, .8, 'planter'), S(34.6, 14.6, 35.8, 15.8, 0, .8, 'planter'), S(33, 28.9, 34.2, 30.1, 4, 4.8, 'planter'), S(14, 28.9, 15.2, 30.1, 4, 4.8, 'planter'),
  S(5, 11, 5.9, 11.9, 0, 1.95, 'vending'), S(6.1, 11, 7, 11.9, 0, 1.95, 'vending'),
  S(33.2, 11.4, 34.6, 13.6, 0, 1.25, 'scanner'),
  // office: shelves and file cabinets to work around
  S(19.6, 4.2, 25.6, 4.9, 0, 1.3, 'cabinet'), S(20.6, 7, 23, 7.6, 0, 1.3, 'cabinet'), S(27.2, 1.2, 29.6, 2.1, 0, 1.0, 'table'), S(18, 2.1, 19.2, 3.1, 0, .95, 'plinth'), S(26, 6.6, 28.4, 7.5, 0, .78, 'table'),
  S(20.4, .1, 26.4, .6, 0, 2.1, 'shelf'),
  // staff room
  S(7, 4, 10.4, 5.2, 0, .78, 'table'), S(5, .2, 13, .75, 0, 1.95, 'locker'),
  // baggage room
  S(31, 1, 33.6, 2.6, 0, 1.6, 'bags'), S(33, 5.6, 35.4, 7, 0, 1.25, 'bags'), S(34.6, 1.4, 36, 2.6, 0, 1.2, 'bags'),
  // hung signs stop paint and sight, but throw no shadow
  S(20.6, 11.9, 27.4, 12.1, 5.15, 8.05, 'sign'), S(42.2, 9.4, 46, 9.5, 3.5, 4.3, 'sign'), S(36.7, 17.5, 39.7, 17.59, 5.12, 5.68, 'sign'),
  // mezzanine: closed shopfront, benches, plant room
  S(9.6, 34.9, 21.4, 35.9, 4, 7.4, 'shopfront'), S(27, 34.9, 38.8, 35.9, 4, 7.4, 'shopfront'), S(16.6, 31, 19.4, 31.8, 4, 4.95, 'seats'), S(29, 31.6, 31.8, 32.4, 4, 4.95, 'seats'), S(43.6, 31, 46.6, 34.4, 4, 5.3, 'bags'),
];
export const DOORS = [
  { id: 'stair', x: 2.5, z: 20, w: 1.2, axis: 'x', h: 2.2, name: 'Staff only' },
  { id: 'staff', x: 11.6, z: 10, w: 1.2, axis: 'x', h: 2.2, name: 'Staff only' },
  { id: 'front', x: 23.5, z: 10, w: 2, axis: 'x', h: 2.3, name: 'Lost & Found', glass: true, sensor: true },
  { id: 'west', x: 16, z: 3.6, w: 1.2, axis: 'z', h: 2.2, name: 'Lost & Found' },
  { id: 'east', x: 30, z: 5.6, w: 1.2, axis: 'z', h: 2.2, name: 'Lost & Found' },
  { id: 'bagout', x: 40, z: 6.65, w: 1.3, axis: 'z', h: 2.2, name: 'Gate 0' },
];
const doorBox = d => d.axis === 'x' ? S(d.x - d.w / 2, d.z - .06, d.x + d.w / 2, d.z + .06, 0, d.h, d.glass ? 'glass' : 'door') : S(d.x - .06, d.z - d.w / 2, d.x + .06, d.z + d.w / 2, 0, d.h, 'door');

// ---- lamps: every one can be shot out, except the two emergency ones that wake with an alarm ----
export const LAMPS = [
  { x: 8, z: 15.6, y: 4.6, r: 6.4, i: 1, c: '#ffc27a' }, { x: 15, z: 19.8, y: 4.6, r: 6, i: .95, c: '#ffc27a' }, { x: 24, z: 14.6, y: 4.6, r: 6.6, i: 1.05, c: '#ffd9a8' },
  { x: 31, z: 19.9, y: 4.6, r: 6, i: .95, c: '#ffc27a' }, { x: 41, z: 18.6, y: 4.6, r: 6, i: .9, c: '#ffc27a' }, { x: 24, z: 31, y: 7.4, r: 5.6, i: .9, c: '#ffb0d8' },
  { x: 23.4, z: 5.9, y: 3.3, r: 7.4, i: .95, c: '#dff2ff' }, { x: 9.4, z: 6.2, y: 3.3, r: 5.6, i: .8, c: '#e9f7e0' }, { x: 34.4, z: 4.2, y: 3.3, r: 5, i: .7, c: '#ffd08a' },
  { x: 2.5, z: 13, y: 3.3, r: 4.4, i: .75, c: '#e9f7e0' }, { x: 44, z: 5, y: 4.2, r: 5.6, i: .85, c: '#9fd8ff' },
  { x: 13, z: 12.6, y: 5.4, r: 6.5, i: .8, c: '#ff4b6e', em: true }, { x: 35.5, z: 17.6, y: 5.4, r: 7, i: .8, c: '#ff4b6e', em: true },
];
export const AMBIENT = .1;

// ---- machines ----
export const CAMERAS = [
  { x: 4.5, z: 10.4, y: 3.3, yaw: .72, sweep: .62, rate: .34, range: 13 },
  { x: 29.6, z: 10.4, y: 3.3, yaw: -.35, sweep: .75, rate: .3, range: 13 },
  { x: 29.7, z: .4, y: 3.1, yaw: -1.0, sweep: .42, rate: .38, range: 12.5 },
];
export const SENSOR = { x: 23.5, y: 2.75, z: 10.2 };
// things that make a racket when paint hits them
export const NOISY = [
  { id: 'vend', x: 5.95, y: 1.3, z: 11.95, r: .8, noise: 15, name: 'vending machine' },
  { id: 'bell', x: 15.2, y: 1.2, z: 12.6, r: .3, noise: 14, name: 'desk bell' },
  { id: 'cart', x: 31.2, y: .8, z: 24, r: .6, noise: 13, name: 'baggage cart' },
];
export const LOCKERS = [{ x: 13.9, z: .75, hx: 13.9, hz: .45 }, { x: 20.9, z: 26.6, hx: 20.9, hz: 27.2 }];
SOLIDS.push(S(13.4, .15, 14.4, .85, 0, 1.95, 'hide'), S(20.4, 26.9, 21.4, 27.85, 0, 2.1, 'hide'));

export const ROUTES = { stair: 'the staff stairs', escalator: 'the escalator', belt: 'the baggage belt' };
export function routeAt(x, z) { if (inR(x, z, STAIR)) return 'stair'; if (inR(x, z, ESC)) return 'escalator'; if (inR(x, z, CAROUSEL)) return 'belt'; return null; }
// The file: they post an extra guard on the way in you have used most. Two uses, or one if you are well Seen.
export function predict(ways = {}, seen = 0) {
  const best = Object.keys(ROUTES).map(k => [k, ways[k] | 0]).sort((a, b) => b[1] - a[1]);
  return best[0][1] >= (seen >= 40 ? 1 : 2) && best[0][1] > best[1][1] ? best[0][0] : null;
}

const POST = { stair: { x: 2.4, z: 17.6, yaw: 0 }, escalator: { x: 24, z: 18.2, yaw: 0 }, belt: { x: 40, z: 20.6, yaw: 0 } };
export const GUARDS = [
  { id: 'west', look: 'black', path: [[8, 13.6, 2.5, 0], [12, 16.6], [12, 20.2, 1.5, 0], [20, 22.6], [20.6, 19.4, 2, 1.2], [21, 14.4]] },
  { id: 'east', look: 'camo', path: [[27, 16.6, 1.5, 0], [34, 17.4], [42.4, 20.6, 2.5, .3], [46.6, 14], [44, 6.6, 3, 3.1], [40.6, 11], [32, 16]] },
  { id: 'staff', look: 'grey', path: [[2.6, 16.4, 2.5, 0], [2.6, 5.7], [6, 6.6], [11.6, 8.6], [11.6, 11.5, 7, 0], [11.6, 8.6], [6, 6.6], [2.6, 5.7]] },
  { id: 'crew', look: 'crew', path: [[27.6, 5.4, 5, 1.57], [24, 6], [19.6, 5.8, 2, 3.3], [19.6, 8.6, 5, 0], [24, 8.6, 6, 0], [24, 6]] },
];
export const DRONE = { path: [[41.5, 21], [33, 24], [28, 17], [36, 13.2], [45, 11]], y: 3, speed: 1.7, range: 8 };

// ---- geometry helpers ----
// The first t in [0,1] where a segment enters a box, or null.
export function hitBox(ax, ay, az, bx, by, bz, b) {
  let t0 = 0, t1 = 1;
  for (const [a, d, lo, hi] of [[ax, bx - ax, b.x0, b.x1], [ay, by - ay, b.y0, b.y1], [az, bz - az, b.z0, b.z1]]) {
    if (Math.abs(d) < 1e-9) { if (a < lo || a > hi) return null; continue; }
    let u = (lo - a) / d, v = (hi - a) / d; if (u > v) [u, v] = [v, u];
    if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return null;
  }
  return t0;
}
export function sightline(ax, ay, az, bx, by, bz, solids, { glass = false, floor = true } = {}) {
  for (const b of solids) { if (!glass && b.k === 'glass') continue; if (hitBox(ax, ay, az, bx, by, bz, b) !== null) return false; }
  if (floor) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .7); for (let i = 1; i < n; i++) { const t = i / n; if (ay + (by - ay) * t < heightAt(ax + (bx - ax) * t, az + (bz - az) * t) - .02) return false; } }
  return true;
}
const turn = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Every lamp's own light, once, on the CELL grid (walls throw shadows). lightMap adds up the ones still burning.
const LSOLID = SOLIDS.filter(b => !['glass', 'balustrade', 'seats', 'rail', 'sign'].includes(b.k));
let lampGrids = null;
export function lampLight(l, x, z) {
  const h = heightAt(x, z) + .5, d = Math.hypot(x - l.x, z - l.z); if (d >= l.r || l.y < h) return 0;
  if (!sightline(l.x, l.y - .15, l.z, x, h, z, LSOLID)) return 0;
  const f = 1 - (d / l.r) ** 2; return l.i * f * f;
}
export function grids() {
  return lampGrids ??= LAMPS.map(l => { const g = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) g[j * NX + i] = lampLight(l, (i + .5) * CELL, (j + .5) * CELL); return g; });
}

// ---- walking grid for the guards ----
let nav = null;
function navGrid() {
  if (nav) return nav; nav = new Uint8Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = (i + .5) * CELL, z = (j + .5) * CELL, h = heightAt(x, z);
    if (inR(x, z, TUNNEL)) continue;
    if (SOLIDS.some(b => b.y0 < h + 1.7 && b.y1 > h + .2 && x > b.x0 - .27 && x < b.x1 + .27 && z > b.z0 - .27 && z < b.z1 + .27)) continue;
    nav[j * NX + i] = 1;
  }
  return nav;
}
export const walkable = (x, z) => navGrid()[Math.floor(z / CELL) * NX + Math.floor(x / CELL)] === 1;
export function nearestWalk(x, z) {
  const g = navGrid(), ci = clamp(Math.floor(x / CELL), 0, NX - 1), cj = clamp(Math.floor(z / CELL), 0, NZ - 1); let best = null, bd = 1e9;
  for (let r = 0; r < 14; r++) { for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (i < 0 || j < 0 || i >= NX || j >= NZ || Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !g[j * NX + i]) continue; const d = Math.hypot((i + .5) * CELL - x, (j + .5) * CELL - z); if (d < bd) { bd = d; best = [i, j]; } } if (best) return best; }
  return [ci, cj];
}
export function findPath(ax, az, bx, bz, shut = false) {
  const g = navGrid(), [si, sj] = nearestWalk(ax, az), [ei, ej] = nearestWalk(bx, bz), N = NX * NZ, s = sj * NX + si, e = ej * NX + ei;
  const cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), heap = [[0, s]]; cost[s] = 0;
  const up = i => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
  while (heap.length) {
    const [f, c] = pop(); if (c === e) break; const ci = c % NX, cj = (c / NX) | 0; if (f > cost[c] + Math.hypot(ci - ei, cj - ej) + .01) continue;
    const h = heightAt((ci + .5) * CELL, (cj + .5) * CELL);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const n = j * NX + i;
      if (!g[n] || (shut && (j + .5) * CELL > SHUTTER.z0 - .3 && (j + .5) * CELL < SHUTTER.z1 && (i + .5) * CELL > SHUTTER.x0 && (i + .5) * CELL < SHUTTER.x1) || (di && dj && (!g[cj * NX + i] || !g[j * NX + ci])) || Math.abs(heightAt((i + .5) * CELL, (j + .5) * CELL) - h) > .55) continue;
      const nc = cost[c] + (di && dj ? 1.414 : 1); if (nc < cost[n] - 1e-4) { cost[n] = nc; from[n] = c; heap.push([nc + Math.hypot(i - ei, j - ej), n]); up(heap.length - 1); }
    }
  }
  if (cost[e] > 1e8) return []; const out = []; for (let c = e; c !== -1 && c !== s; c = from[c]) out.push([(c % NX + .5) * CELL, (((c / NX) | 0) + .5) * CELL]); out.reverse();
  const slim = []; for (let i = 0; i < out.length; i++) { const a = out[i - 1], b = out[i], n = out[i + 1]; if (a && n && Math.abs((b[0] - a[0]) * (n[1] - b[1]) - (b[1] - a[1]) * (n[0] - b[0])) < 1e-6) continue; slim.push(b); } return slim;
}

// ---- the simulation ----
export function createHeist({ ways = {}, seen = 0, rand = Math.random } = {}) {
  const post = predict(ways, seen), ev = [];
  const w = {
    t: 0, state: 'play', post, shots: SHOTS, fired: 0, prize: false, alarm: 0, alarms: 0, caught: 0, spotted: 0, used: {}, light: 0, noise: 0, level: 0, shutter: false,
    lampsOff: new Set(LAMPS.map((l, i) => l.em ? i : -1).filter(i => i >= 0)), lampRev: 0, splats: [], balls: [], sensor: false,
    p: { x: START.x, z: START.z, y: MEZZ, vy: 0, yaw: START.yaw, crouch: false, moving: 0, run: false, dash: 0, dashCool: 0, dx: 0, dz: 0, step: 0, hide: -1, air: false },
    doors: DOORS.map(d => ({ ...d, open: 0, want: 0, timer: 0, locked: !!d.sensor, box: doorBox(d) })),
    cams: CAMERAS.map((c, i) => ({ ...c, i, a: c.yaw, t: i * 2.1, blind: false, see: 0 })),
    drone: { x: DRONE.path[0][0], z: DRONE.path[0][1], y: DRONE.y, yaw: 0, i: 1, down: false, see: 0, vy: 0, stop: 0 },
    noisy: NOISY.map(n => ({ ...n, used: 0 })), guards: [],
  };
  const addGuard = (g, i) => w.guards.push({ id: g.id, look: g.look, path: g.path, i: 0, x: g.path[0][0], z: g.path[0][1], y: heightAt(...g.path[0]), yaw: g.path[0][3] ?? 0, look0: 0, st: 'patrol', sus: 0, wait: 1 + i * .7, route: [], goal: null, last: null, t: 0, marked: false, lost: 0, spd: 0, saw: new Set(), step: 0, seeing: false, sweep: 0, bark: 0, post: !!g.post });
  GUARDS.forEach(addGuard);
  if (post) { const q = POST[post]; addGuard({ id: 'post', look: 'camo', post: true, path: [[q.x, q.z, 1e9, q.yaw]] }, 4); }
  const closed = d => d.open < .75, solids = () => { const s = SOLIDS.slice(); for (const d of w.doors) if (closed(d)) s.push(d.box); if (w.shutter) s.push(SHUTTER); return s; };
  let walls = solids(), wallKey = ''; const refresh = () => { const k = w.doors.map(d => +closed(d)).join('') + +w.shutter; if (k !== wallKey) { wallKey = k; walls = solids(); } };
  const emit = (type, o = {}) => ev.push({ type, ...o });

  w.lightAt = (x, z) => { const g = grids(), i = clamp(Math.floor(x / CELL), 0, NX - 1) + clamp(Math.floor(z / CELL), 0, NZ - 1) * NX; let v = AMBIENT; for (let k = 0; k < g.length; k++) if (!w.lampsOff.has(k)) v += g[k][i]; return clamp(v); };
  w.walls = () => walls;
  w.height = () => w.p.hide >= 0 ? .5 : w.p.crouch ? PLAYER.crouch : PLAYER.stand;
  const blocked = (x, z, y, h, r) => walls.some(b => b.y0 < y + h && b.y1 > y + .3 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
  w.blocked = blocked;

  function noise(x, z, r, why) {
    emit('noise', { x, z, r, why }); if (r > w.noise) w.noise = r;
    for (const g of w.guards) { const d = Math.hypot(g.x - x, g.z - z); if (d > r) continue; const clear = sightline(g.x, g.y + 1.6, g.z, x, heightAt(x, z) + .8, z, walls); if (!clear && d > r * .6) continue; hear(g, x, z, why); }
  }
  w.makeNoise = noise;
  function hear(g, x, z, why) {
    if (g.st === 'chase' || g.st === 'grab') return;
    if (g.post && why !== 'loud' && Math.hypot(g.x - x, g.z - z) > 7) return;     // the posted one is hard to pull away
    if (g.st === 'patrol' || g.st === 'return') { say(g, 'hear'); g.wait = .9; }
    g.st = g.st === 'search' ? 'search' : 'look'; g.goal = [x, z]; g.route = []; g.t = 0; g.sus = Math.max(g.sus, .3);
  }
  function say(g, k) { if (w.t < g.bark) return; g.bark = w.t + 2.4; emit('say', { g: g.id, k }); }
  function alarm(x, z) {
    if (!w.alarm) { w.alarms++; emit('alarm'); LAMPS.forEach((l, i) => l.em && w.lampsOff.delete(i)); w.lampRev++; }
    w.alarm = 26; w.guards.forEach((g, i) => { if (g.st === 'chase' || g.st === 'grab' || (g.post && Math.hypot(g.x - x, g.z - z) > 14)) return; g.st = 'search'; g.t = 0; g.goal = [x + (i % 2 ? 1.6 : -1.6), z + (i > 1 ? 1.2 : -1.2)]; g.route = []; });
  }

  // How well something at (gx,gy,gz) facing yaw can make you out: 0 is not at all.
  function eyes(gx, gy, gz, yaw, range, half, wide) {
    const p = w.p; if (p.hide >= 0) return 0; const dx = p.x - gx, dz = p.z - gz, d = Math.hypot(dx, dz); if (d > range) return 0;
    const off = Math.abs(turn(yaw, Math.atan2(dx, dz))); if (off > wide && d > 1.1) return 0;
    const top = p.y + w.height() - .12, mid = p.y + w.height() * .55, a = sightline(gx, gy, gz, p.x, top, p.z, walls), b = sightline(gx, gy, gz, p.x, mid, p.z, walls);
    if (!a && !b) return 0;
    let v = clamp(w.light * 1.05) * (p.crouch ? .72 : 1) * (p.run || p.dash > 0 ? 1.35 : p.moving ? 1 : .8) * (a && b ? 1 : .6);
    if (d < 2.2) v = Math.max(v, .75); else if (d < 4.5) v = Math.max(v, .3 * (1 - (d - 2.2) / 2.3) + .1); else if (w.light < .2) return 0;
    return v * Math.pow(1 - d / (range + 2), 1.2) * (off > half ? .4 : 1);
  }

  function walk(g, x, z, speed, dt) {                        // toward a spot by the grid; true when there
    if (Math.hypot(g.x - x, g.z - z) < .35) { g.spd = 0; return true; }
    if (!g.route.length || g.rx !== x || g.rz !== z) { g.route = findPath(g.x, g.z, x, z, w.shutter); g.rx = x; g.rz = z; if (!g.route.length) { g.spd = 0; return true; } }
    let [tx, tz] = g.route[0], dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
    while (d < .22 && g.route.length > 1) { g.route.shift(); [tx, tz] = g.route[0]; dx = tx - g.x; dz = tz - g.z; d = Math.hypot(dx, dz); }
    if (d < .22) { g.route = []; g.spd = 0; return true; }
    const door = w.doors.find(q => closed(q) && Math.hypot(q.x - g.x, q.z - g.z) < 1.25 && Math.hypot(q.x - tx, q.z - tz) < Math.hypot(q.x - g.x, q.z - g.z) + d);
    const want = Math.atan2(dx, dz), t = turn(g.yaw, want); g.yaw += clamp(t, -dt * 5, dt * 5);
    if (door) { if (!door.want) emit('door', { id: door.id, by: 'guard' }); door.want = 1; door.timer = 2.4; if (door.open < .7) { g.spd = 0; return false; } }
    const s = Math.min(d, speed * dt * (Math.abs(t) > 1.2 ? .25 : 1)); g.x += dx / d * s; g.z += dz / d * s; g.y = heightAt(g.x, g.z); g.spd = s / dt; g.step += s;
    if (g.step > .78) { g.step = 0; emit('step', { g: g.id, x: g.x, y: g.y, z: g.z }); }
    return false;
  }

  function guard(g, dt) {
    const p = w.p, v = eyes(g.x, g.y + 1.62, g.z, g.yaw + g.look0, w.alarm ? 19 : 16, .85, 1.45), d = Math.hypot(p.x - g.x, p.z - g.z); g.seeing = v > .02; g.t += dt;
    if (g.st === 'grab') return;
    g.sus = clamp(g.sus + (v > .02 ? v * 2.3 * dt * (w.alarm || g.st === 'search' ? 1.5 : 1) : -.22 * dt));
    if (v > .02) g.last = [p.x, p.z];
    if (g.st === 'chase') {
      if (v > .02) { g.lost = 0; g.goal = [p.x, p.z]; } else g.lost += dt;
      if (g.lost < .8) g.goal = [p.x, p.z];                   // a moment of guessing right
      if (v > .02 && d < 1.25 && Math.abs(p.y - g.y) < 1.3) { g.st = 'grab'; g.yaw = Math.atan2(p.x - g.x, p.z - g.z); w.state = 'caught'; w.caught++; emit('caught', { g: g.id }); return; }
      const near = walk(g, g.goal[0], g.goal[1], 3.9, dt); if (near && v > .02) g.yaw += clamp(turn(g.yaw, Math.atan2(p.x - g.x, p.z - g.z)), -dt * 6, dt * 6);
      g.stuck = v > .02 && g.spd < .1 && d > 1.3 ? (g.stuck || 0) + dt : 0;                 // can see you, can't get to you
      if (g.stuck > 3.5 && d < 5 && inR(p.x, p.z, TUNNEL)) { g.st = 'grab'; w.state = 'caught'; w.caught++; emit('caught', { g: g.id }); p.z = p.z > 15 ? 22.4 : 7.6; g.x = p.x; g.z = p.z + (p.z > 15 ? 1.2 : -1.2); g.y = heightAt(g.x, g.z); g.yaw = Math.atan2(p.x - g.x, p.z - g.z); return; }   // they wait at the mouth and pull you out
      if (g.stuck > 6) { g.stuck = 0; g.sus = .3; g.lost = 9; }
      if (g.lost > 2.6 || (near && g.lost > .8)) { g.st = 'search'; g.t = 0; g.route = []; say(g, 'lost'); }
      return;
    }
    if (g.sus >= 1) { g.st = 'chase'; g.lost = 0; g.route = []; w.spotted++; say(g, 'spot'); emit('spotted', { g: g.id }); alarm(p.x, p.z); return; }
    if (g.sus > .42 && v > .02 && (g.st === 'patrol' || g.st === 'return')) { g.st = 'look'; g.goal = [p.x, p.z]; g.t = 0; g.wait = .8; g.route = []; say(g, 'glimpse'); }
    if (g.st === 'look') {
      if (v > .02) g.goal = [p.x, p.z];
      if (g.wait > 0) { g.wait -= dt; g.spd = 0; g.yaw += clamp(turn(g.yaw, Math.atan2(g.goal[0] - g.x, g.goal[1] - g.z)), -dt * 3.4, dt * 3.4); return; }
      if (walk(g, g.goal[0], g.goal[1], 1.7, dt)) { g.st = 'search'; g.t = 6; g.sweep = 0; g.route = []; }
      return;
    }
    if (g.st === 'search') {
      g.look0 = Math.sin(w.t * 1.7 + g.x) * .6 * (g.spd < .1 ? 1 : .3);
      if (g.goal && walk(g, g.goal[0], g.goal[1], g.t < 6 ? 3 : 1.9, dt)) { g.goal = null; g.wait = 1.5 + rand(); }
      if (!g.goal) { g.wait -= dt; g.spd = 0; g.yaw += dt * .5; if (g.wait <= 0) { const c = g.last || [g.x, g.z], a = rand() * 6.28, r = 2 + rand() * 4, q = nearestWalk(clamp(c[0] + Math.sin(a) * r, 1, W - 1), clamp(c[1] + Math.cos(a) * r, 1, D - 1)); g.goal = [(q[0] + .5) * CELL, (q[1] + .5) * CELL]; g.route = []; } }
      if (g.t > 17 && !w.alarm) { g.st = 'return'; g.look0 = 0; g.goal = null; g.route = []; g.last = null; g.knows = false; say(g, 'giveup'); }
      return;
    }
    // patrol: pause at stops, glance about, and notice what has changed
    g.look0 = g.spd < .1 ? Math.sin(w.t * .8 + g.x) * .55 : Math.sin(w.t * .9) * .22;
    const q = g.path[g.i];
    if (g.wait > 0) { g.wait -= dt; g.spd = 0; if (q[3] !== undefined && Math.hypot(g.x - q[0], g.z - q[1]) < .6) g.yaw += clamp(turn(g.yaw, q[3]), -dt * 2, dt * 2); }
    else if (walk(g, q[0], q[1], 1.35, dt)) { g.st = 'patrol'; g.wait = q[2] ?? 0; if (g.path.length > 1 && !g.wait) g.i = (g.i + 1) % g.path.length; else if (g.path.length > 1) { g.next = true; } }
    if (g.next && g.wait <= 0) { g.next = false; g.i = (g.i + 1) % g.path.length; }
    for (const s of evidence()) { if (g.saw.has(s.id)) continue; const e = Math.hypot(s.x - g.x, s.z - g.z); if (e > s.r || Math.abs(turn(g.yaw + g.look0, Math.atan2(s.x - g.x, s.z - g.z))) > 1.1 || !sightline(g.x, g.y + 1.62, g.z, s.x, s.y, s.z, walls)) continue;
      for (const o of w.guards) if (o === g || Math.hypot(o.x - g.x, o.z - g.z) < 6) o.saw.add(s.id); say(g, s.k); g.st = 'look'; g.goal = [s.x, s.z]; g.wait = 1; g.route = []; g.sus = Math.max(g.sus, .25); break; }
  }
  // What a guard could notice: wet paint, a painted lens, a drone on the floor, and a pass that isn't there.
  let evid = [], evidN = -1;
  function evidence() {
    const n = w.splats.length * 4 + w.cams.filter(c => c.blind).length * 97 + +w.drone.down * 1009 + +w.prize * 5003 + +w.drone.landed * 20011; if (n === evidN) return evid; evidN = n;
    evid = w.splats.map(s => ({ id: 's' + s.id, x: s.x + s.nx * .25, y: s.y + s.ny * .1, z: s.z + s.nz * .25, r: 6.5, k: 'paint' })).filter(s => s.y - heightAt(s.x, s.z) < 3);
    for (const c of w.cams) if (c.blind) evid.push({ id: 'c' + c.i, x: c.x + Math.sin(c.yaw) * .4, y: c.y, z: c.z + Math.cos(c.yaw) * .4, r: 5.5, k: 'cam' });
    if (w.drone.landed) evid.push({ id: 'd', x: w.drone.x, y: w.drone.y + .3, z: w.drone.z, r: 8, k: 'drone' });
    if (w.prize) evid.push({ id: 'p', x: PRIZE.x, y: 1.3, z: PRIZE.z + .9, r: 6, k: 'gone' }); return evid;
  }

  function machine(m, x, y, z, yaw, range, half, dt) {
    const s = eyes(x, y, z, yaw, range, half, half); m.see = clamp(m.see + (s > .02 ? Math.max(.35, s) * 1.5 * dt : -.5 * dt));
    if (m.see >= 1) { m.see = .2; emit('machine', { x, y, z }); alarm(w.p.x, w.p.z); }
  }

  // ---- your moves ----
  w.near = () => {
    const p = w.p; if (p.hide >= 0) return { kind: 'unhide', label: 'Step out' };
    if (!w.prize && Math.hypot(p.x - PRIZE.x, p.z - PRIZE.z) < 1.5) return { kind: 'prize', label: 'Take the pass' };
    if (w.prize && Math.hypot(p.x - EXIT.x, p.z - EXIT.z) < 1.5) return { kind: 'exit', label: 'Board at Gate 0' };
    const h = LOCKERS.findIndex(l => Math.hypot(p.x - l.x, p.z - l.z) < 1.15); if (h >= 0 && p.y < 1) return { kind: 'hide', i: h, label: 'Hide' };
    const d = w.doors.filter(q => Math.hypot(p.x - q.x, p.z - q.z) < 1.5 && p.y < 1.2).sort((a, b) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(p.x - b.x, p.z - b.z))[0];
    if (d) return d.locked && d.open < .3 ? { kind: 'locked', d, label: 'Locked · hit the red sensor' } : { kind: 'door', d, label: d.want ? 'Close' : 'Open' };
    return null;
  };
  w.use = () => {
    if (w.state !== 'play') return null; const n = w.near(), p = w.p; if (!n) return null;
    if (n.kind === 'door' && n.d.want && Math.abs(n.d.axis === 'x' ? p.z - n.d.z : p.x - n.d.x) < PLAYER.r + .1) return null;   // not on yourself
    if (n.kind === 'door') { n.d.want = n.d.want ? 0 : 1; n.d.timer = 0; emit('door', { id: n.d.id }); noise(n.d.x, n.d.z, 2.4, 'door'); }
    if (n.kind === 'hide') { p.hide = n.i; p.back = [p.x, p.z]; const l = LOCKERS[n.i]; p.x = l.hx; p.z = l.hz; p.moving = 0; emit('hide'); const s = w.guards.find(g => g.st === 'chase' && g.seeing); if (s) s.knows = true; }
    if (n.kind === 'unhide') { p.hide = -1; [p.x, p.z] = p.back; for (const g of w.guards) g.knows = false; emit('unhide'); }
    if (n.kind === 'prize') { w.prize = true; w.shutter = true; emit('prize'); for (const q of w.guards) q.route = []; const g = w.guards.find(q => q.id === 'east'); if (g) { g.path = [[44, 4, 3, 0], [41.2, 6.4, 1.2], [44, 10.6, 3, 3.1], [46.6, 6, 1]]; g.i = 0; g.route = []; } }
    if (n.kind === 'exit') { w.state = 'won'; emit('won'); }
    return n;
  };
  // Fire from an eye point along a direction. Returns false when the shot is refused.
  w.fire = (o, d) => {
    if (w.state !== 'play' || w.shots <= 0 || w.p.hide >= 0) { emit('dry'); return false; }
    if (w.aimsAtPerson(o, d)) { emit('people'); return false; }
    w.shots--; w.fired++; w.balls.push({ x: o[0], y: o[1], z: o[2], vx: d[0] * SPEED, vy: d[1] * SPEED, vz: d[2] * SPEED, t: 0, c: w.fired % PAINTS.length, prev: [...o] }); emit('shot'); noise(w.p.x, w.p.z, 5, 'shot'); return true;
  };
  w.aimsAtPerson = (o, d) => w.guards.some(g => { const k = Math.hypot(d[0], d[2]) || 1e-6, dx = g.x - o[0], dz = g.z - o[2], along = (dx * d[0] + dz * d[2]) / k; if (along < .3) return false; const side = Math.abs(dx * d[2] - dz * d[0]) / k; if (side > .42) return false;
    const y = o[1] + d[1] / k * along - .5 * DROP * (along / k / SPEED) ** 2; return y > g.y - .1 && y < g.y + 2 && sightline(o[0], o[1], o[2], g.x, Math.min(g.y + 1.6, Math.max(g.y + .3, y)), g.z, walls); });

  function targets() {
    const out = []; w.cams.forEach((c, i) => !c.blind && out.push({ x: c.x + Math.sin(c.a) * .2, y: c.y, z: c.z + Math.cos(c.a) * .2, r: .34, hit: () => { c.blind = true; emit('cam', { i }); } }));
    if (!w.drone.down) out.push({ x: w.drone.x, y: w.drone.y, z: w.drone.z, r: .46, hit: () => { w.drone.down = true; w.drone.vy = .6; emit('drone'); } });
    LAMPS.forEach((l, i) => !l.em && !w.lampsOff.has(i) && out.push({ x: l.x, y: l.y, z: l.z, r: .42, hit: () => { w.lampsOff.add(i); w.lampRev++; emit('lamp', { i }); noise(l.x, l.z, 6.5, 'lamp'); } }));
    if (!w.sensor) out.push({ ...SENSOR, r: .26, hit: () => { w.sensor = true; const f = w.doors.find(d => d.sensor); f.locked = false; f.want = 1; f.hold = true; emit('sensor'); noise(f.x, f.z, 5, 'door'); } });
    w.noisy.forEach(n => out.push({ ...n, hit: () => { n.used = w.t; emit('racket', { id: n.id, x: n.x, y: n.y, z: n.z }); noise(n.x, n.z, n.noise, 'loud'); } })); return out;
  }
  function ball(b, dt) {
    b.prev = [b.x, b.y, b.z]; const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt - .5 * DROP * dt * dt, nz = b.z + b.vz * dt; b.vy -= DROP * dt; b.t += dt; let best = 2, hit = null, wall = null;
    for (const q of targets()) { const dx = nx - b.x, dy = ny - b.y, dz = nz - b.z, L = dx * dx + dy * dy + dz * dz, t = clamp(((q.x - b.x) * dx + (q.y - b.y) * dy + (q.z - b.z) * dz) / L), e = Math.hypot(b.x + dx * t - q.x, b.y + dy * t - q.y, b.z + dz * t - q.z); if (e < q.r && t < best) { best = t; hit = q; } }
    for (const s of walls) { const t = hitBox(b.x, b.y, b.z, nx, ny, nz, s); if (t !== null && t < best - (hit ? .012 : 0)) { best = t; hit = null; wall = s; } }
    for (let i = 1; i <= 6 && !(best < i / 6 - .17); i++) { const t = i / 6, x = b.x + (nx - b.x) * t, z = b.z + (nz - b.z) * t; if (b.y + (ny - b.y) * t < heightAt(x, z) && t < best) { best = t; hit = null; wall = 'floor'; } }
    if (best > 1) { b.x = nx; b.y = ny; b.z = nz; return b.t < 3; }
    const x = b.x + (nx - b.x) * best, y = b.y + (ny - b.y) * best, z = b.z + (nz - b.z) * best; b.end = [x, y, z];
    if (hit) { emit('hit', { x, y, z, c: b.c }); hit.hit(); return false; }
    let n = [0, 1, 0]; if (wall !== 'floor') { const e = [[Math.abs(x - wall.x0), [-1, 0, 0]], [Math.abs(x - wall.x1), [1, 0, 0]], [Math.abs(z - wall.z0), [0, 0, -1]], [Math.abs(z - wall.z1), [0, 0, 1]], [Math.abs(y - wall.y1), [0, 1, 0]], [Math.abs(y - wall.y0), [0, -1, 0]]].sort((p, q) => p[0] - q[0]); n = e[0][1]; }
    const s = { id: w.fired + '-' + w.splats.length, x, y: wall === 'floor' ? heightAt(x, z) : y, z, nx: n[0], ny: n[1], nz: n[2], c: b.c }; w.splats.push(s); emit('splat', s); noise(x + n[0] * .3, z + n[2] * .3, 7, 'splat'); return false;
  }

  function player(dt, inp) {
    const p = w.p; p.dashCool = Math.max(0, p.dashCool - dt); if (p.hide >= 0) { p.moving = 0; return; }
    const want = !!inp.crouch; if (want) p.crouch = true; else if (p.crouch && !blocked(p.x, p.z, p.y, PLAYER.stand, PLAYER.r - .02)) p.crouch = false;
    let mx = inp.x || 0, mz = inp.z || 0; const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; } p.run = !!inp.run && m > .3 && !p.crouch && !inp.aim;
    if (inp.dash && p.dashCool <= 0 && !p.crouch && !p.air) { p.dash = PLAYER.dashT; p.dashCool = PLAYER.dashCool; p.dx = m > .2 ? mx / Math.min(1, m) : -Math.sin(p.yaw); p.dz = m > .2 ? mz / Math.min(1, m) : -Math.cos(p.yaw); emit('dash'); noise(p.x, p.z, 5.5, 'step'); }
    const sp = p.crouch ? PLAYER.sneak : inp.aim ? 1.5 : p.run ? PLAYER.run : PLAYER.walk; let vx = mx * sp, vz = mz * sp; if (p.dash > 0) { p.dash -= dt; vx = p.dx * PLAYER.dash; vz = p.dz * PLAYER.dash; }
    const h = w.height(), can = (x, z) => !blocked(x, z, p.y, h, PLAYER.r) && heightAt(x, z) <= p.y + .56 && x > .3 && z > .3 && x < W - .3 && z < D - .3, ox = p.x, oz = p.z, n = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / .15));
    for (let i = 0; i < n; i++) { if (can(p.x + vx * dt / n, p.z)) p.x += vx * dt / n; if (can(p.x, p.z + vz * dt / n)) p.z += vz * dt / n; }
    const g = heightAt(p.x, p.z), moved = Math.hypot(p.x - ox, p.z - oz); p.moving = moved / dt;
    if (p.y > g + .3 || p.air) { if (!p.air) { p.air = true; p.vy = 0; p.from = p.y; } p.vy -= 14 * dt; p.y += p.vy * dt; if (p.y <= g) { p.y = g; p.air = false; const f = p.from - g; if (f > .8) { emit('land', { f }); noise(p.x, p.z, inR(p.x, p.z, CAROUSEL) ? 3.5 : 3 + f * 1.8, 'step'); } } } else p.y = g;
    p.step += moved; if (p.step > (p.run ? 1.15 : .8) && !p.air) { p.step = 0; const r = p.crouch ? .7 : p.run ? 7.5 : 2.6; emit('foot', { r, run: p.run, crouch: p.crouch }); if (r > 1) noise(p.x, p.z, r, 'step'); }
    const way = p.y > .3 && p.y < 3.6 ? routeAt(p.x, p.z) : null; if (way && !w.way) { w.way = way; emit('way', { way }); }
  }

  w.step = (dt, inp = {}) => {
    if (w.state !== 'play') return ev.splice(0); w.t += dt; w.noise = Math.max(0, w.noise - dt * 12);
    player(dt, inp); const p = w.p; w.light = w.lightAt(p.x, p.z);
    for (const d of w.doors) { if (d.timer > 0 && (d.timer -= dt) <= 0 && !d.hold && Math.hypot(p.x - d.x, p.z - d.z) > .9 && !w.guards.some(g => Math.hypot(g.x - d.x, g.z - d.z) < .9)) { d.want = 0; } else if (d.timer < 0) d.timer = .3; d.open += clamp(d.want - d.open, -dt * 2.6, dt * 2.6); } refresh();
    w.cams.forEach(c => { if (c.blind) return; c.t += dt; c.a = c.yaw + Math.sin(c.t * c.rate) * c.sweep; machine(c, c.x, c.y, c.z, c.a, c.range, .36, dt); });
    const r = w.drone; if (!r.down) { const [tx, tz] = DRONE.path[r.i], dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz); if (r.see > .15) r.yaw += clamp(turn(r.yaw, Math.atan2(p.x - r.x, p.z - r.z)), -dt * 1.2, dt * 1.2); else if (r.stop > 0) { r.stop -= dt; r.yaw += dt * .5; } else { r.yaw += clamp(turn(r.yaw, Math.atan2(dx, dz)), -dt * 1.6, dt * 1.6); const s = Math.min(d, DRONE.speed * dt); r.x += dx / (d || 1) * s; r.z += dz / (d || 1) * s; if (d < .3) { r.i = (r.i + 1) % DRONE.path.length; r.stop = 1.4; } } machine(r, r.x, r.y, r.z, r.yaw, DRONE.range, .5, dt); }
    else if (!r.landed) { r.vy -= 9 * dt; r.y += r.vy * dt; r.yaw += dt * 9; if (r.y <= heightAt(r.x, r.z) + .16) { r.y = heightAt(r.x, r.z) + .16; r.landed = true; emit('crash', { x: r.x, z: r.z }); noise(r.x, r.z, 10, 'loud'); } }
    for (const g of w.guards) { guard(g, dt); if (g.knows && p.hide >= 0 && Math.hypot(g.x - LOCKERS[p.hide].x, g.z - LOCKERS[p.hide].z) < 1.3) { g.knows = false; g.st = 'grab'; w.state = 'caught'; w.caught++; emit('caught', { g: g.id }); } if (w.state !== 'play') break; }
    if (w.alarm > 0 && !w.guards.some(g => g.st === 'chase')) { w.alarm -= dt; if (w.alarm <= 0) { w.alarm = 0; emit('calm'); LAMPS.forEach((l, i) => l.em && w.lampsOff.add(i)); w.lampRev++; } }
    w.balls = w.balls.filter(b => ball(b, dt)); w.level = Math.max(0, ...w.guards.map(g => g.st === 'chase' ? 1 : g.sus), ...w.cams.map(c => c.blind ? 0 : c.see), r.down ? 0 : r.see);
    return ev.splice(0);
  };
  // After a catch: you wake upstairs. What you painted stays painted; what you carried goes back.
  w.wake = () => {
    Object.assign(w.p, { x: START.x, z: START.z, y: MEZZ, vy: 0, yaw: START.yaw, crouch: false, hide: -1, air: false, dash: 0, moving: 0 }); w.prize = false; w.shutter = false; w.way = null; w.alarm = 0; w.shots = Math.max(w.shots, 4); w.state = 'play'; w.balls = [];
    LAMPS.forEach((l, i) => l.em && w.lampsOff.add(i)); w.lampRev++; w.guards.length = 0; GUARDS.forEach(addGuard); if (post) { const q = POST[post]; addGuard({ id: 'post', look: 'camo', post: true, path: [[q.x, q.z, 1e9, q.yaw]] }, 4); }
    const all = evidence(); for (const g of w.guards) all.forEach(e => g.saw.add(e.id)); w.cams.forEach(c => c.see = 0); w.drone.see = 0; refresh();
  };
  refresh(); w.light = w.lightAt(w.p.x, w.p.z); return w;
}
export const SHUTTER = S(22, 19.8, 26, 20, 0, 2.3, 'barrier');

// ---- the save ----
export const KEY = 'mw-heist';
export function load(store) { let s; try { s = JSON.parse(store?.getItem(KEY) || 'null'); } catch { s = null; } const o = s && s.v === 1 ? s : {}, n = v => Math.max(0, v | 0), y = o.ways && typeof o.ways === 'object' ? o.ways : {}; return { v: 1, wins: n(o.wins), caught: n(o.caught), best: Number.isFinite(o.best) && o.best > 0 ? o.best : 0, ghost: o.ghost === true, mute: o.mute === true, ways: { stair: n(y.stair), escalator: n(y.escalator), belt: n(y.belt) } }; }
export function save(store, s) { try { store?.setItem(KEY, JSON.stringify(s)); } catch {} return s; }
export function grade(w) { if (!w.caught && !w.spotted && !w.alarms) return w.fired <= 1 ? 'Never there' : 'Unseen'; if (!w.caught) return 'Out clean'; return 'Out'; }
