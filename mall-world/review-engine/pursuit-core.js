// pursuit-core.js — how the guards think: where they can walk, what they can see and hear, and what they do about it.
// No three.js and no page, so node tests run it. dream-pursuit.js gives them bodies.
// A guard never knows more than he saw or heard: he goes to the last place he had you, searches around it, and gives up.

export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Does the line a→b cross this box on the floor plan?
export function crosses(ax, az, bx, bz, c, pad = 0) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
  for (const [a, d, lo, hi] of [[ax, dx, c.minX - pad, c.maxX + pad], [az, dz, c.minZ - pad, c.maxZ + pad]]) {
    if (Math.abs(d) < 1e-6) { if (a < lo || a > hi) return false; continue; }
    let p = (lo - a) / d, q = (hi - a) / d; if (p > q) [p, q] = [q, p];
    t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) return false;
  }
  return true;
}
export const TALL = 1.3;   // anything lower than this doesn't hide a standing person
export const tall = c => c.top === undefined || c.top > TALL;
export const clearSight = (walls, ax, az, bx, bz) => !walls.some(c => crosses(ax, az, bx, bz, c));

// A walk grid over one level, made from the same boxes KT bumps into.
export function makeGrid(colliders, { x0, x1, z0, z1 }, cell = .5, r = .36) {
  const w = Math.ceil((x1 - x0) / cell), h = Math.ceil((z1 - z0) / cell), solid = new Uint8Array(w * h);
  for (const c of colliders) {
    if (c.maxX < x0 || c.minX > x1 || c.maxZ < z0 || c.minZ > z1) continue;
    for (let j = Math.max(0, Math.ceil((c.minZ - r - z0) / cell - .5)); j < h && z0 + (j + .5) * cell <= c.maxZ + r; j++)
      for (let i = Math.max(0, Math.ceil((c.minX - r - x0) / cell - .5)); i < w && x0 + (i + .5) * cell <= c.maxX + r; i++) solid[j * w + i] = 1;
  }
  const g = { x0, z0, cell, w, h, solid };
  g.i = x => Math.floor((x - x0) / cell); g.j = z => Math.floor((z - z0) / cell);
  g.free = (x, z) => { const i = g.i(x), j = g.j(z); return i >= 0 && j >= 0 && i < w && j < h && !solid[j * w + i]; };
  g.x = i => x0 + (i + .5) * cell; g.z = j => z0 + (j + .5) * cell;
  g.near = (x, z, max = 5) => {   // the closest free cell, for a target that stands against a wall
    const ci = g.i(x), cj = g.j(z); let best = null, bd = 1e9;
    for (let k = 0; k <= max && !best; k++) for (let dj = -k; dj <= k; dj++) for (let di = -k; di <= k; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== k) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= w || j >= h || solid[j * w + i]) continue;
      const d = Math.hypot(g.x(i) - x, g.z(j) - z); if (d < bd) { bd = d; best = [i, j]; }
    }
    return best;
  };
  g.walkable = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (cell * .45)); for (let k = 0; k <= n; k++) { const t = n ? k / n : 0; if (!g.free(ax + (bx - ax) * t, az + (bz - az) * t)) return false; } return true; };
  return g;
}

// A* over the grid, then pulled tight so he walks straight lines, not staircases. [] when there is no way.
export function findPath(g, ax, az, bx, bz) {
  const a = g.near(ax, az), b = g.near(bx, bz); if (!a || !b) return [];
  const { w, h, solid } = g, start = a[1] * w + a[0], goal = b[1] * w + b[0], cost = new Float32Array(w * h).fill(Infinity), from = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h);
  const heap = [[0, start]]; cost[start] = 0;
  const push = n => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; const l = 2 * i + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) {
    const [, n] = pop(); if (done[n]) continue; done[n] = 1; if (n === goal) break;
    const i = n % w, j = (n - i) / w;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= w || y >= h) continue; const m = y * w + x;
      if (solid[m] || done[m] || di && dj && (solid[j * w + x] || solid[y * w + i])) continue;
      const c = cost[n] + (di && dj ? 1.414 : 1); if (c >= cost[m]) continue; cost[m] = c; from[m] = n; push([c + Math.hypot(b[0] - x, b[1] - y), m]);
    }
  }
  if (from[goal] < 0 && goal !== start) return [];
  const cells = []; for (let n = goal; n >= 0; n = from[n]) cells.push([g.x(n % w), g.z(Math.floor(n / w))]); cells.reverse();
  const out = []; let k = 0; while (k < cells.length - 1) { let m = cells.length - 1; while (m > k + 1 && !g.walkable(...cells[k], ...cells[m])) m--; out.push(cells[m]); k = m; }
  if (g.free(bx, bz) && (out.length === 0 || g.walkable(...(out.at(-2) ?? cells[0]), bx, bz))) out[Math.max(0, out.length - 1)] = [bx, bz];
  return out;
}

export const G = {
  walk: 1.55, creep: 1.0, run: 4.35,            // metres a second. KT runs at 4.7 and sprints faster: you can outrun him, not forever ignore him
  range: 11, dimRange: 7, half: .62, touch: 1.7,   // how far and how wide he sees; touch: this close he feels you there even from behind
  wonder: .4, keep: 1.3, search: 13, giveUp: 45,   // how much he must see to go and look; seconds he tracks you by instinct after losing sight; seconds he searches
  reach: 1.95, wind: .55, swing: .32, rest: 1.0, stumble: 2.3, blind: 8, spot: .75,
};
export const HEAR = { still: 0, walk: 2.6, run: 8, dash: 9, tape: 26, land: 5 };

export function makeGuard({ x, z, route = [], id = 0 }) { return { id, x, z, yaw: 0, speed: 0, mode: 'patrol', t: 0, see: 0, route, wp: 0, path: [], pathAt: -9, last: null, since: 99, blind: 0, wait: 0, spot: null, searchT: 0, hunting: 0, look: 0, clock: id * 1.7 }; }
export const hot = g => g.mode === 'spot' || g.mode === 'chase' || g.mode === 'wind' || g.mode === 'swing' || g.mode === 'rest' || g.mode === 'stumble';

export function canSee(g, you, walls, dim = false) {
  if (g.blind > 0 || you.hidden) return false;
  const dx = you.x - g.x, dz = you.z - g.z, d = Math.hypot(dx, dz), off = Math.abs(wrap(Math.atan2(dx, dz) - g.yaw)); if (d > (dim ? G.dimRange : G.range) * (hot(g) ? 1.35 : 1)) return false;
  if (!(off < (hot(g) ? 1.15 : G.half) || d < G.touch)) return false;
  return clearSight(walls, g.x, g.z, you.x, you.z);
}

// One step of one guard. `world`: { grid, walls, rnd }. `you`: { x, z, hidden, knownHide, moving, running, dashing, noise, dim }.
// Returns what happened: 'wonder' | 'spot' | 'dodge' | 'caught' | 'lost' | 'giveup' | 'swing' | null.
export function think(g, you, dt, world) {
  g.t += dt; g.clock += dt; g.blind = Math.max(0, g.blind - dt); let event = null;
  const dx = you.x - g.x, dz = you.z - g.z, d = Math.hypot(dx, dz), sees = canSee(g, you, world.walls, you.dim), set = (m, keep) => { g.mode = m; g.t = 0; if (!keep) { g.path = []; g.pathAt = -9; } };
  if (sees) { g.since = 0; g.last = [you.x, you.z]; } else g.since += dt;
  const rate = sees ? clamp(1.75 - d * .11, .35, 1.7) * (you.running ? 1.35 : you.moving ? 1 : .7) : -.4;
  g.see = clamp(g.see + rate * dt, 0, 1);
  const heard = you.noise > 0 && !you.hidden && d < you.noise && g.blind <= 0;
  const go = (x, z, speed, turn = 5) => {   // follow a path; a new one at most twice a second
    const end = g.path.at(-1), moved = !end || Math.hypot(end[0] - x, end[1] - z) > .6;
    if (moved && g.clock - g.pathAt > .45) { g.path = findPath(world.grid, g.x, g.z, x, z); g.pathAt = g.clock; }
    while (g.path.length > 1 && Math.hypot(g.path[0][0] - g.x, g.path[0][1] - g.z) < .45) g.path.shift();
    const to = g.path[0]; if (!to) { stop(); return 0; }
    const px = to[0] - g.x, pz = to[1] - g.z, pd = Math.hypot(px, pz), final = g.path.length === 1;
    if (final && pd < .3) { stop(); return 0; }
    const want = Math.atan2(px, pz), miss = Math.abs(wrap(want - g.yaw)); g.yaw += clamp(wrap(want - g.yaw) * turn, speed > 2 ? -6.5 : -2.6, speed > 2 ? 6.5 : 2.6) * dt;   // a person turning, not a weathervane
    g.speed += (speed * (miss > 1.2 ? .25 : 1) - g.speed) * Math.min(1, dt * 5);
    const s = Math.min(g.speed * dt, final ? pd : 9), nx = g.x + px / pd * s, nz = g.z + pz / pd * s;
    if (world.grid.free(nx, nz) || !world.grid.free(g.x, g.z)) { g.x = nx; g.z = nz; } else if (world.grid.free(nx, g.z)) g.x = nx; else if (world.grid.free(g.x, nz)) g.z = nz;
    return final ? pd : 99;
  };
  const stop = () => { g.speed += (0 - g.speed) * Math.min(1, dt * 7); if (g.speed < .03) g.speed = 0; };
  const face = (yaw, k) => { g.yaw += wrap(yaw - g.yaw) * Math.min(1, dt * k); };
  const spot = () => { set('spot'); g.see = 1; event = 'spot'; };

  if (g.blind > 0 && g.mode !== 'blind') set('blind');
  switch (g.mode) {
    case 'patrol': {
      if (g.wait > 0) { g.wait -= dt; stop(); g.yaw += Math.sin(g.clock * .9 + g.id) * dt * .5; }
      else if (g.route.length) { const [x, z] = g.route[g.wp]; if (go(x, z, G.walk, 3.5) < .4) { g.wp = (g.wp + 1) % g.route.length; g.wait = 1.2 + world.rnd() * 1.6; } }
      if (g.see >= 1) spot(); else if (g.see > G.wonder || heard) { g.spot = [you.x, you.z]; set('wonder'); event = 'wonder'; }
      break; }
    case 'wonder': {   // stop, turn, then go and look
      if (sees) g.spot = [you.x, you.z]; else if (heard) g.spot = [you.x, you.z];
      if (g.t < .8) { stop(); face(Math.atan2(g.spot[0] - g.x, g.spot[1] - g.z), 4); } else if (go(g.spot[0], g.spot[1], G.creep * 1.25, 4) < .6 || g.t > 14) { g.searchT = G.search * .45; g.last = g.spot; set('search'); g.look = 1.4; }
      if (g.see >= 1) spot();
      break; }
    case 'spot': stop(); face(Math.atan2(dx, dz), 9); if (g.t > G.spot) { set('chase'); g.hunting = 0; } break;
    case 'chase': {
      g.hunting += dt;
      if (you.hidden && you.knownHide && d < 1.5) { event = 'caught'; set('rest'); break; }
      const live = sees || g.since < G.keep && !you.hidden, to = live || you.hidden && you.knownHide ? [you.x, you.z] : g.last ?? [g.x, g.z];
      const left = go(to[0], to[1], G.run, 7);
      if (sees && d < G.reach) set('wind', true);
      else if (!live && !(you.hidden && you.knownHide) && (left < .7 || g.since > 7)) { set('search'); g.searchT = G.search; g.look = 1.2; g.see = 0; event = 'lost'; }
      break; }
    case 'wind': stop(); if (g.t < G.wind * .6) face(Math.atan2(dx, dz), 7); if (g.t > G.wind) { set('swing', true); g.hit = false; event = 'swing'; } break;
    case 'swing': {
      g.speed = 0; const off = Math.abs(wrap(Math.atan2(dx, dz) - g.yaw));
      if (!g.hit && g.t < .2) { if (you.dashing && d < 4) { g.hit = true; event = 'dodge'; set('stumble'); break; } if (d < G.reach + .2 && off < 1) { g.hit = true; event = 'caught'; set('rest'); break; } }
      if (g.t > G.swing) set('rest'); break; }
    case 'rest': stop(); if (g.t > G.rest) set('chase'); break;
    case 'stumble': stop(); if (g.t > G.stumble) { if (sees) set('chase'); else { set('search'); g.searchT = G.search; g.look = .6; g.see = 0; event = 'lost'; } } break;
    case 'search': {   // creep about the last place he had you, stopping to look
      g.searchT -= dt; if (g.look > 0) { g.look -= dt; stop(); g.yaw += Math.sin(g.clock * 1.7) * dt * 1.5; }
      else { g.goal ??= pick(g, world); if (go(g.goal[0], g.goal[1], G.creep, 4) < .5) { g.goal = null; g.look = .9 + world.rnd(); } }
      if (heard && !sees) { g.last = [you.x, you.z]; g.goal = g.last; }
      if (g.see >= .75) spot(); else if (g.searchT <= 0) { g.goal = null; set('patrol'); g.see = 0; event = 'giveup'; }
      break; }
    case 'blind': {
      stop(); g.speed = .5; const nx = g.x - Math.sin(g.yaw) * .45 * dt, nz = g.z - Math.cos(g.yaw) * .45 * dt; g.yaw += Math.sin(g.clock * 2.3) * dt * 1.6; if (world.grid.free(nx, nz)) { g.x = nx; g.z = nz; }
      if (g.blind <= 0) { g.see = 0; g.last = [g.x, g.z]; g.searchT = G.search * .6; g.look = 1; set('search'); }
      break; }
  }
  return event;
}
function pick(g, world) {
  const [x, z] = g.last ?? [g.x, g.z];
  for (let k = 0; k < 14; k++) { const a = world.rnd() * 6.283, r = 1.5 + world.rnd() * 6, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (world.grid.free(px, pz) && findPath(world.grid, g.x, g.z, px, pz).length) return [px, pz]; }
  return [g.x, g.z];
}
// Someone else tells him where you are (a W4TCHER, another guard, a tape pulled out of its deck).
export function tell(g, x, z, sure = false) { if (hot(g) || g.blind > 0) return false; g.spot = [x, z]; g.last = [x, z]; g.goal = null; g.path = []; g.pathAt = -9; g.t = sure ? .8 : 0; g.mode = 'wonder'; return true; }
