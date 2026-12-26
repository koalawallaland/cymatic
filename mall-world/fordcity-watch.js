// fordcity-watch.js: the men in the Connection (KT, 25 Dec 2026: MILAB agents, so you have to sneak and not just find your way out),
// and the GATE files they came for. Rules only, no drawing. The guards are people: you can hide, slip past or send them
// after a noise, and nothing can hurt them. They can't hurt you either. If one reaches you he runs a wand over you and walks you
// back up the escalator. STORY, all of it: MILAB is something people report, not a fact, and no real unit is named.
import * as P from './fordcity-plan.js?v=2';
import { add } from './cure.js?v=1';
const D = P.DOWN, CELL = .5, TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), turn = (a, b) => { const d = (b - a) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };
export const SIGHT = 13, HALF_FOV = .62, NEAR = 1.5, CATCH = 1.05, COINS = 3, THROW = 9;
// Where each one walks: [x, z, seconds to stop there]. look: which clothes (heist-guard.js).
export const GUARDS = [
  { id: 'north', look: 'black', path: [[0, 9, 2], [0, 31, 1.5], [1.8, 37.5, 2.5], [0, 31, 0]] },
  { id: 'middle', look: 'camo', path: [[0, 45, 1], [6.6, 46.5, 2.5], [0, 47, 0], [0, 64, 2], [-3, 60, 2]] },
  { id: 'south', look: 'grey', path: [[0, 73, 1.5], [-6, 74, 2.5], [0, 78, 0], [2.4, 100, 2], [0, 118, 2]] },
  { id: 'pipes', look: 'black', path: [[16, 24, 2], [16, 58, 1], [16, 88, 2.5]] },
  { id: 'court', look: 'crew', path: [[5.5, P.SOUTH_Z + 5.6, 3], [5, P.SOUTH_Z - 4, 2], [-5, P.SOUTH_Z - 4, 2], [-5.5, P.SOUTH_Z + 5.4, 3]] },
];
// The GATE files. Placeholder words for Astra [ph]. Each one adds the line of the same name in cure.js.
export const INTEL = [
  { id: 'tone', at: [-11.2, 25.9], tag: 'HEARING TEST · ROOM B', zhTag: '聽力測驗 · B 室', en: 'We play five tones. Most of the children count five. A few count the one in between. Send those few downstairs.', zh: '我們播放五個音。大多數孩子數到五。少數幾個還數到中間那一個。把那幾個送到樓下。' },
  { id: 'drawing', at: [-13.4, 69.6], tag: 'DRAWINGS · GRADE 3', zhTag: '圖畫 · 三年級', en: 'Eleven children in nine cities drew the same mall. By June, ten of them had forgotten it. The eleventh had kept her drawing.', zh: '九座城市的十一個孩子畫出同一座商場。到了六月，有十個已經忘了。第十一個留著她的畫。' },
  { id: 'mill', at: [19.4, 65], tag: 'SEE ALSO · THE MILL', zhTag: '另見 · 磨坊', en: 'July 1977. Someone under the sea was asked to describe a place he couldn’t see: a stone floor, a small pool, big doors. It was a mall with a creek inside it. We only wrote down half. The rest is still at the mill.', zh: '一九七七年七月。海底的一個人被要求描述一個他看不見的地方：石板地、小水池、大門。那是一座裡面有小溪的商場。我們只記下一半，其餘的還在磨坊。' },
  { id: 'hum', at: [7.7, P.SOUTH_Z - 4.7], tag: 'INCIDENT · THE HUMMING', zhTag: '事件 · 哼唱', en: 'One girl stopped forgetting. She hums a tune, and the others start to remember when they hear it. Do not let them find each other.', zh: '有個女孩不再遺忘了。她哼著一段曲調，其他孩子一聽見就開始想起來。別讓他們找到彼此。' },
];
export function take(s, id, store) { if (!INTEL.some(i => i.id === id) || s.intel.includes(id)) return null; s.intel.push(id); add(store, id); return s.intel.length === INTEL.length ? 'all' : 'new'; }
export const clean = v => Array.isArray(v) ? [...new Set(v.filter(i => INTEL.some(f => f.id === i)))] : [];

// ---- what blocks the eye ----
const inside = (x, z) => P.AREAS.some(a => !a.out && !a.axis && a.y === D && x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1) || (x >= P.STAIR.x0 + 5 && x <= P.STAIR.x1 + .2 && z >= P.STAIR.z0 && z <= P.STAIR.z1);
const boxes = P.BOXES.filter(b => b[4] === D && !b.low), posts = [...P.POSTS.filter(p => p[3] === D).map(p => [p[0], p[1], p[2]]), ...P.PLANTS.filter(p => p[2] === D).map(p => [p[0], p[1], .4])];
function cross(x0, z0, x1, z1) {   // how far along the line something stands in the way, 0 to 1, or 1
  let t = 1; const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1e-9;
  for (const [a, b, c, d] of boxes) { let lo = 0, hi = 1; for (const [o, v, p, q] of [[x0, dx, a, c], [z0, dz, b, d]]) { if (Math.abs(v) < 1e-9) { if (o < p || o > q) { hi = -1; } } else { const k = (p - o) / v, m = (q - o) / v; lo = Math.max(lo, Math.min(k, m)); hi = Math.min(hi, Math.max(k, m)); } } if (hi >= lo && lo > .001 && lo < t) t = lo; }
  for (const [px, pz, r] of posts) { const k = ((px - x0) * dx + (pz - z0) * dz) / l2; if (k <= 0 || k > 1) continue; const e = Math.hypot(x0 + dx * k - px, z0 + dz * k - pz); if (e < r) t = Math.min(t, k); }
  const n = Math.ceil(Math.sqrt(l2) / .25); for (let i = 1; i < n && i / n < t; i++) if (!inside(x0 + dx * i / n, z0 + dz * i / n)) { t = i / n; break; }
  return t;
}
export const clear = (x0, z0, x1, z1) => cross(x0, z0, x1, z1) >= 1;
export const reach = (x, z, a, far = SIGHT) => far * cross(x, z, x + Math.sin(a) * far, z + Math.cos(a) * far);   // for drawing what he can see

// ---- finding a way on foot ----
const X0 = -15, Z0 = -2, NX = Math.ceil(40 / CELL), NZ = Math.ceil((P.SOUTH_Z + 11) / CELL), at = (i, j) => [X0 + (i + .5) * CELL, Z0 + (j + .5) * CELL]; let open = null;
const grid = () => open ||= Uint8Array.from({ length: NX * NZ }, (_, k) => { const [x, z] = at(k % NX, k / NX | 0); return +P.free(x, z, D, false); });
const cell = (x, z) => { const g = grid(), i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); let best = -1, d = 9; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= NX || q >= NZ || !g[q * NX + p]) continue; const e = Math.hypot(a, b); if (e < d) { d = e; best = q * NX + p; } } return best; };
export function way(x0, z0, x1, z1) {
  const g = grid(), a = cell(x0, z0), b = cell(x1, z1); if (a < 0 || b < 0) return null; if (a === b) return [[x1, z1]]; const from = new Int32Array(NX * NZ).fill(-1), q = [a]; from[a] = a;
  for (let h = 0; h < q.length && from[b] < 0; h++) { const c = q[h], i = c % NX, j = c / NX | 0; for (const [p, r] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + p, v = j + r; if (u < 0 || v < 0 || u >= NX || v >= NZ) continue; const n = v * NX + u; if (from[n] >= 0 || !g[n] || (p && r && (!g[j * NX + u] || !g[v * NX + i]))) continue; from[n] = c; q.push(n); } }
  if (from[b] < 0) return null; const out = []; for (let c = b; c !== a; c = from[c]) out.unshift(at(c % NX, c / NX | 0)); const slim = [out[0]]; for (let i = 1; i < out.length - 1; i++) { const [p, c, n] = [out[i - 1], out[i], out[i + 1]]; if (Math.abs((c[0] - p[0]) - (n[0] - c[0])) > .01 || Math.abs((c[1] - p[1]) - (n[1] - c[1])) > .01) slim.push(c); } slim.push([x1, z1]); return slim;
}

export function createWatch({ seed = 1 } = {}) {
  let s = seed; const rnd = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  const w = { on: true, t: 0, hide: -1, back: null, coins: COINS, level: 0, seen: 0, caught: null, noise: null, guards: [] }, out = [], emit = (type, o = {}) => out.push({ type, ...o });
  const reset = () => { w.guards = GUARDS.map((g, i) => ({ id: g.id, look: g.look, path: g.path, i: 0, x: g.path[0][0], z: g.path[0][1], y: D, yaw: 0, look0: 0, st: 'patrol', sus: 0, wait: i * .8, route: null, goal: null, t: 0, lost: 0, spd: 0, seeing: false, last: [g.path[0][0], g.path[0][1]] })); w.hide = -1; w.caught = null; w.level = 0; w.noise = null; }; reset();
  // How plainly he sees her: 0 not at all, up to 1 close in front of him.
  function sees(g, p) { if (w.hide >= 0 || Math.abs(p.y - g.y) > 1.6) return 0; const dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz), far = g.st === 'chase' || g.st === 'search' ? SIGHT + 3 : SIGHT; if (d > far) return 0; const off = Math.abs(turn(g.yaw + g.look0, Math.atan2(dx, dz))); if (d > NEAR ? off > HALF_FOV : off > 1.9) return 0; if (!clear(g.x, g.z, p.x, p.z)) return 0; return clamp(1.15 - d / far, .16, 1); }
  function walk(g, x, z, v, dt) { if (!g.goal || Math.hypot(g.goal[0] - x, g.goal[1] - z) > .9 || !g.route) { g.goal = [x, z]; g.route = way(g.x, g.z, x, z) || []; } let left = v * dt; g.spd = v; while (g.route.length && left > 0) { const [a, b] = g.route[0], d = Math.hypot(a - g.x, b - g.z); if (d > .02) g.yaw += clamp(turn(g.yaw, Math.atan2(a - g.x, b - g.z)), -dt * 5, dt * 5); if (d <= left) { g.x = a; g.z = b; left -= d; g.route.shift(); } else { g.x += (a - g.x) / d * left; g.z += (b - g.z) / d * left; left = 0; } } const done = !g.route.length; if (done) { g.route = null; g.spd = 0; } return done; }
  const go = (g, st) => { g.st = st; g.t = 0; g.route = null; g.goal = null; g.lost = 0; };
  function guard(g, p, dt, loud) {
    const v = sees(g, p), d = Math.hypot(p.x - g.x, p.z - g.z); g.seeing = v > 0; g.t += dt; g.sus = clamp(g.sus + (v ? v * 1.3 : g.st === 'patrol' ? -.3 : -.12) * dt); if (v) g.last = [p.x, p.z];
    if (loud && !v && g.st !== 'chase' && d < 10 && Math.abs(p.y - g.y) < 1.6) { g.last = [p.x, p.z]; if (g.st === 'patrol') { go(g, 'look'); g.wait = .7; emit('heard', { g: g.id }); } }
    if (g.st === 'chase') {
      if (v) { g.lost = 0; if (d < CATCH) { g.yaw = Math.atan2(p.x - g.x, p.z - g.z); g.st = 'grab'; g.spd = 0; w.caught = { g: g.id, t: 0 }; emit('caught', { g: g.id }); return; } } else g.lost += dt;
      if (walk(g, ...(v || g.lost < .7 ? [p.x, p.z] : g.last), 3.7, dt) && !v || g.lost > 4) { go(g, 'search'); emit('lost', { g: g.id }); } return;
    }
    if (g.sus >= 1) { go(g, 'chase'); w.seen++; emit('spotted', { g: g.id }); return; }
    if (g.sus > .4 && v && g.st === 'patrol') { go(g, 'look'); g.wait = .9; emit('glimpse', { g: g.id }); }
    if (g.st === 'look') { g.look0 *= .9; if (g.wait > 0) { g.wait -= dt; g.spd = 0; g.yaw += clamp(turn(g.yaw, Math.atan2(g.last[0] - g.x, g.last[1] - g.z)), -dt * 3.2, dt * 3.2); return; } if (walk(g, ...g.last, 1.7, dt)) go(g, 'search'); return; }
    if (g.st === 'search') { g.spd = 0; g.look0 = Math.sin(g.t * 1.6) * .9; g.yaw += dt * .35; if (g.t > 5.5) { go(g, 'patrol'); g.look0 = 0; g.sus = 0; emit('gaveup', { g: g.id }); } return; }
    g.look0 = g.wait > 0 ? Math.sin(w.t * .9 + g.i) * .5 : Math.sin(w.t * .8) * .16; const q = g.path[g.i]; if (g.wait > 0) { g.wait -= dt; g.spd = 0; return; } if (walk(g, q[0], q[1], 1.25, dt)) { g.wait = q[2]; g.i = (g.i + 1) % g.path.length; }
  }
  return { w, reset, sees,
    // Into a photo booth, or out of it. A man who watched you go in just opens the curtain.
    hide(i, p) { if (w.hide >= 0) { w.hide = -1; return true; } const g = w.guards.find(q => q.st === 'chase' && q.seeing); w.hide = i; for (const q of w.guards) if (q.st === 'chase') q.lost = Math.max(q.lost, .8); if (g && w.on) g.knows = i; emit('hide'); return true; },
    // A coin lands up to nine metres ahead, short of any wall, and anyone near enough goes to look.
    toss(p, yaw) { if (w.coins < 1 || w.hide >= 0 || p.y > D + 1.6) return null; w.coins--; const a = yaw + Math.PI, L = Math.max(.6, reach(p.x, p.z, a, THROW) - .5), q = [p.x + Math.sin(a) * L, p.z + Math.cos(a) * L]; w.noise = { at: q, t: 0 }; emit('coin', { at: q }); if (w.on) for (const g of w.guards) if (g.st !== 'chase' && g.st !== 'grab' && Math.hypot(g.x - q[0], g.z - q[1]) < 15) { go(g, 'look'); g.last = q; g.wait = .5; g.sus = Math.min(g.sus, .3); } return q; },
    refill() { w.coins = COINS; },
    step(dt, p, { loud = false } = {}) { w.t += dt; if (w.noise && (w.noise.t += dt) > 3) w.noise = null; if (!w.on) { w.level = 0; return; } if (w.caught) { w.caught.t += dt; return; }
      for (const g of w.guards) { guard(g, p, dt, loud && w.hide < 0); if (g.knows !== undefined) { if (w.hide !== g.knows) delete g.knows; else if (Math.hypot(P.HIDES[g.knows][0] - g.x, P.HIDES[g.knows][1] - g.z) < 1.9) { delete g.knows; g.st = 'grab'; g.spd = 0; w.caught = { g: g.id, t: 0 }; emit('caught', { g: g.id, booth: true }); } else walk(g, P.HIDES[g.knows][2], P.HIDES[g.knows][3], 3.4, dt); } if (w.caught) return; }
      w.level = Math.max(0, ...w.guards.map(g => g.st === 'chase' ? 1 : g.sus)); },
    take() { return out.splice(0); } };
}
