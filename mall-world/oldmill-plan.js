// The Old Mill's plan, in metres in the building's own frame: u along the long axis (+u south-east), v across it (+v
// south-west). MEASURED: the outline and the north-east wing, traced from the 1980 aerial and checked against
// OpenStreetMap (about 3% in scale). PHOTOGRAPHED: creek, wheel, tower, pier, footbridge, slatted rails, skylights.
// REMEMBERED by visitors: which businesses were there. RECONSTRUCTED: where each one stood, the atrium's size, the creek's
// route and the heights. No floor plan was found. Shop names here are plain stand-ins, not the real businesses.
export const OUT = [[-51, -14], [-40, -24.5], [41, -24.5], [51, -13], [51, 13], [41, 24.5], [-40, 24.5], [-51, 14]];
export const VOID = [-32, -9.5, 32, 9.5];
export const UP = 4.2, EAVE = 8.4, ROOF = 10.2;
export const CREEK = [[-30, -6, 3], [-23, -7, 3.4], [-17, -3.5, 4], [-11, 1.4, 5], [-4, 2.8, 6], [4, 1.5, 5], [12, 4.2, 5], [20, 3.4, 6], [26.5, .4, 7]];
export const POOL_U = 15;                                     // east of this the creek has widened into the pool
export const WHEEL = { u: -11, v: 1.4, y: 2.35, d: 4.88, w: 1.1 };
export const TOWER = { u: -11.6, v: -2, w: 3.2, h: 9.2 };
export const PIER = { u: -11, v: 2.75, w: 1.4, d: 1.1, h: 3.2 };
export const BRIDGE = { u: -17.5, v0: -8.7, v1: 2.3, w: 1.9, y: .62 };
// bottom edge u, top edge u, and the landing that joins the stair to the gallery
export const STAIRS = [
  { id: 'A', u0: -31.4, u1: -24.4, v0: 5.7, v1: 7.7, land: [-24.4, 5.7, -22, 9.5] },
  { id: 'B', u0: 30.6, u1: 23.6, v0: -7.7, v1: -5.7, land: [21.2, -9.5, 23.6, -5.7] },
];
export const WAGON = { u: 9, v: -6.2 };
export const DIRECTORY = { u: 34.2, v: 0 };
// The brick wall by the doors you arrive at: where each file card hangs, and how close you stand to read it.
export const FILES = { v: 12.3, u: [37.9, 39.3, 41.9, 43.3, 44.7, 47.3, 48.7], reach: 2.4 };
// Café tables under striped umbrellas (photographed; which spots is a reconstruction), and the big potted monsteras.
export const TABLES = [[-9.5, -8], [-3.5, -7.4], [2.5, -7.6], [14.5, -7.3], [-8, 8.3], [6.5, 8.1], [1.5, 8.2]];
export const PLANTERS = [[36.6, 12.85, 1.25], [40.6, 12.8, .9], [46, 12.8, .95], [50, 13.0, 1.25], [35.2, 10.9, .9], [35.2, -10.9, 1], [-35.2, 10.9, 1], [-35.2, -10.9, .9], [34.7, 16.5, 1], [34.7, 20, .8], [-42, 12.9, 1], [-46, 12.9, .9], [-42, -12.9, 1], [42, -12.9, 1], [46, -12.9, .85]];
const R = (id, name, lvl, u0, u1, s, o = {}) => ({ id, name, lvl, u0, u1, s, ...o });
export const SHOPS = [                                       // s: +1 the south-west side, -1 the north-east side
  R('crepe', 'CREPES', 0, -34, -19, 1), R('ice', 'ICE CREAM', 0, -19, -9, 1, { lit: 1 }), R('candy', 'CANDY', 0, -9, 0, 1, { lit: 1 }), R('games', 'GAMES BY THE HOUR', 0, 0, 8, 1), R('cantina', 'CANTINA', 0, 8, 26, 1, { lit: 1 }), R('arcade', 'ARCADE', 0, 26, 34, 1, { lit: 1 }),
  R('cards', 'BASEBALL CARDS', 0, -34, -25, -1), R('spare1', '', 0, -25, -17, -1), R('paper', 'STATIONERY', 0, -17, -6, -1, { lit: 1 }), R('cinema', 'SIX SCREENS', 0, -6, 13, -1, { lit: 1 }), R('books', 'BOOKS & COFFEE', 0, 13, 22, -1), R('grocer', 'GROCER', 0, 22, 34, -1),
  R('tees', 'IRON-ON T-SHIRTS', 1, -34, -20, 1), R('radio', 'ON AIR', 1, -20, -8, 1, { lit: 1 }), R('rest', 'RESTROOMS', 1, -8, 8, 1), R('cantina2', 'CANTINA UPSTAIRS', 1, 8, 26, 1), R('spare2', '', 1, 26, 34, 1),
  R('spare3', '', 1, -34, -12, -1), R('market', 'PUBLIC MARKET', 1, -12, 12, -1, { lit: 1 }), R('spare4', '', 1, 12, 34, -1),
];
export const ENDS = [{ id: 'club', name: 'NIGHT CLUB', s: -1 }, { id: 'pizza', name: 'PIZZA & A STAGE', s: 1 }]; // the two end blocks, both floors
export const FRONT = 13, END = 36, END_V = 12;
// A point on the creek's centre line and its width, t from 0 to 1.
export function creekAt(t) {
  const f = Math.max(0, Math.min(1, t)) * (CREEK.length - 1), i = Math.min(CREEK.length - 2, Math.floor(f)), k = f - i;
  const p = j => CREEK[Math.max(0, Math.min(CREEK.length - 1, j))], c = a => { const [p0, p1, p2, p3] = [p(i - 1)[a], p(i)[a], p(i + 1)[a], p(i + 2)[a]]; return .5 * (2 * p1 + (p2 - p0) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k + (3 * p1 - p0 - 3 * p2 + p3) * k * k * k); };
  return [c(0), c(1), c(2)];
}
// The bank line: `out` metres outside the water, closed, with a rounded head and pool end.
export function creekEdge(out = 0, n = 64) {
  const L = [], Rr = []; let a0, a1;
  for (let i = 0; i <= n; i++) { const t = i / n, [x, y, w] = creekAt(t), [ax, ay] = creekAt(t - .01), [bx, by] = creekAt(t + .01), l = Math.hypot(bx - ax, by - ay) || 1, tx = (bx - ax) / l, ty = (by - ay) / l, h = w / 2 + out; if (!i) a0 = [x, y, tx, ty, h]; a1 = [x, y, tx, ty, h]; L.push([x - ty * h, y + tx * h]); Rr.unshift([x + ty * h, y - tx * h]); }
  const cap = ([x, y, tx, ty, h], s) => Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (i + 1) / 8; return [x + s * (-ty * Math.cos(a) + tx * Math.sin(a)) * h, y + s * (tx * Math.cos(a) + ty * Math.sin(a)) * h]; });
  return [...L, ...cap(a1, 1), ...Rr, ...cap(a0, -1)];
}
// Height of the footbridge deck at v: short ramps at both ends.
export const bridgeY = v => { const { v0, v1, y } = BRIDGE, k = Math.min(1, Math.max(0, Math.min(v - v0, v1 - v) / 1.3)); return y * k * k * (3 - 2 * k); };
export const onBridge = (u, v, pad = 0) => Math.abs(u - BRIDGE.u) < BRIDGE.w / 2 + pad && v > BRIDGE.v0 && v < BRIDGE.v1;
export const stairAt = (u, v) => STAIRS.find(s => v > s.v0 && v < s.v1 && u > Math.min(s.u0, s.u1) && u < Math.max(s.u0, s.u1)) || null;
export const stairT = (s, u) => Math.max(0, Math.min(1, (u - s.u0) / (s.u1 - s.u0)));
// Walls for each floor. `W` is hillsdale-world.js's Walls class.
export function walls(Walls) {
  const g = new Walls(4), up = new Walls(4), [u0, v0, u1, v1] = VOID;
  for (const w of [g, up]) { w.poly(OUT, 'outer');
    for (const s of [-1, 1]) { w.add(-34, s * FRONT, 34, s * FRONT, 'front'); for (const e of [-34, 34]) w.add(e, s * FRONT, e, s * 24.5, 'front'); w.add(s * END, -END_V, s * END, END_V, 'front'); for (const e of [-1, 1]) w.add(s * END, e * END_V, s * 51, e * END_V, 'front'); } }
  const ring = (w, x, z, r, tag, n = 8) => w.poly(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, z + Math.sin(i / n * 6.2832) * r]), tag);
  for (let u = u0; u <= u1 + .1; u += 8) for (const v of [v0, v1]) { ring(g, u, v, .2, 'post', 6); ring(up, u, v, .2, 'post', 6); }
  g.poly(creekEdge(.25, 40), 'creek'); g.rect(TOWER.u - TOWER.w / 2, TOWER.v - TOWER.w / 2, TOWER.u + TOWER.w / 2, TOWER.v + TOWER.w / 2, 'tower');
  for (const e of [-1, 1]) g.add(BRIDGE.u + e * BRIDGE.w / 2, BRIDGE.v0, BRIDGE.u + e * BRIDGE.w / 2, BRIDGE.v1, 'bridge');
  g.rect(WAGON.u - 1.6, WAGON.v - 1, WAGON.u + 1.6, WAGON.v + 1, 'wagon'); g.rect(DIRECTORY.u - .3, -.9, DIRECTORY.u + .3, .9, 'directory');
  for (const [u, v] of TABLES) ring(g, u, v, .6, 'table'); for (const [u, v, s] of PLANTERS) ring(g, u, v, .3 * s, 'planter', 6);
  for (const s of STAIRS) {
    g.add(s.u0, s.v0, s.u1, s.v0, 'stair'); g.add(s.u0, s.v1, s.u1, s.v1, 'stair'); g.add(s.u1, s.v0, s.u1, s.v1, 'stairtop');
    const [a, b, c, d] = s.land, far = s.id === 'A' ? c : a, near = s.id === 'A' ? a : c, edge = s.id === 'A' ? v1 : v0, inner = s.id === 'A' ? b : d;
    up.add(far, b, far, d, 'rail'); up.add(a, inner, c, inner, 'rail');
    up.add(near, s.id === 'A' ? s.v1 : v0, near, s.id === 'A' ? v1 : s.v0, 'rail'); // beside the stair's top step
    up.add(u0, edge, a, edge, 'rail'); up.add(c, edge, u1, edge, 'rail');
  }
  up.add(u0, v0, u0, v1, 'rail'); up.add(u1, v0, u1, v1, 'rail');
  return [g, up];
}
// Move a walker one step. b: {u, v, lvl, stair}. Returns the floor height under them.
export function step(b, u, v, r, W) {
  const p = { x: u, z: v };
  if (b.stair) {
    const s = b.stair, dir = Math.sign(s.u1 - s.u0); p.z = Math.max(s.v0 + r, Math.min(s.v1 - r, p.z));
    const t = (p.x - s.u0) / (s.u1 - s.u0);
    if (t <= 0) { b.stair = null; b.lvl = 0; } else if (t >= 1) { b.stair = null; b.lvl = 1; p.x = Math.max(Math.min(p.x, s.u1 + .6), s.u1 - .6); if (dir * (p.x - s.u1) < .02) p.x = s.u1 + dir * .02; }
    b.u = p.x; b.v = p.z; return b.stair ? Math.max(0, Math.min(1, t)) * UP : b.lvl * UP;
  }
  const bridge = b.lvl === 0 && onBridge(b.u, b.v);
  W[b.lvl].resolve(p, r, s => (bridge && s[4] === 'creek') || (!bridge && s[4] === 'bridge' && Math.abs(p.x - BRIDGE.u) < BRIDGE.w / 2));
  const s = stairAt(p.x, p.z); if (s) { b.stair = s; p.z = Math.max(s.v0 + r, Math.min(s.v1 - r, p.z)); }
  b.u = p.x; b.v = p.z;
  return b.stair ? stairT(b.stair, b.u) * UP : b.lvl ? UP : onBridge(b.u, b.v) ? bridgeY(b.v) : 0;
}
