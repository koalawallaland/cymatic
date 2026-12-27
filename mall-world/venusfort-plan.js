// VenusFort's plan, in metres. x: east, z: south, y: up. The second floor, with the plazas, is y 0; the third is 5, the first -5.
// REAL, from the sources in venusfort-game.js: 295 m long; the fountain near the middle; the church at the west end, the last thing on
// Broad Avenue; Olive Plaza between them; stairs through all three floors beside the avenue. From photographs: the round fountain hall
// with its red marble columns and coffered dome, the vault before the church, the church front, the pink court with globe lamps.
// RECONSTRUCTED: widths, the third-floor walk, the first floor, where the pink court and the Mouth of Truth were. No floor plan was read.
// The canal, desert and tomb are far to the east so nothing overlaps; you reach them through doors.
export const F3 = 5, F1 = -5, ROT = 16.4, CX = 300, DX = 420, TX = 560;
const A = (id, zone, x0, z0, x1, z1, y = 0, o = {}) => ({ id, zone, x0, z0, x1, z1, y, ...o });
export const AREAS = [
  { id: 'fountain', zone: 'fort', cx: 0, cz: 0, r: ROT, y: 0, x0: -ROT, x1: ROT, z0: -ROT, z1: ROT },
  A('avenueE', 'fort', -44, -6, -15, 6), A('olive', 'fort', -61, -10, -43, 10), A('avenueW', 'fort', -101.5, -6, -60, 6), A('vault', 'fort', -112.5, -4.4, -100, 4.4), A('church', 'fort', -139.4, -17, -112, 17),
  A('lane', 'fort', 15, -5, 49, 5), A('court', 'fort', 48, -13, 78, 13),
  // the central stairs: one flight up, one flight down
  A('hall', 'fort', -36, 5.5, -24, 7.4), A('up', 'fort', -36, 7, -30.4, 17, 0, { axis: 'z', y1: F3 }), A('down', 'fort', -29.6, 7, -24, 17, 0, { axis: 'z', y1: F1 }),
  A('top', 'fort', -41, 16.6, -24, 21, F3), A('link3', 'fort', -41, 9, -36.8, 17, F3), A('walk3E', 'fort', -45, 6.6, -17.5, 10.4, F3), A('walk3O', 'fort', -62, 10.4, -42, 14.2, F3), A('walk3W', 'fort', -99, 6.6, -59, 10.4, F3), A('j1', 'fort', -45, 8, -42, 13, F3), A('j2', 'fort', -62, 8, -59, 13, F3),
  A('foot', 'fort', -29.6, 16.6, -16, 21, F1), A('first', 'fort', -40, 20.6, 14, 28, F1),
  // the canal
  A('landing', 'canal', CX - 2, -9.4, CX + 7, 9.4), A('quayN', 'canal', CX + 6, -9.4, CX + 86, -3.9), A('quayS', 'canal', CX + 6, 3.9, CX + 86, 9.4), A('end', 'canal', CX + 85, -9.4, CX + 97, 9.4),
  A('bridge1', 'canal', CX + 29, -4.4, CX + 32.4, 4.4, 0, { arch: 1.7 }), A('bridge2', 'canal', CX + 60, -4.4, CX + 63.4, 4.4, 0, { arch: 1.7 }),
  A('desert', 'desert', DX, -26, DX + 66, 26), A('porch', 'desert', DX + 65, -2.4, DX + 72, 2.4),
  // the tomb: a sloping passage and four rooms, as in the copy at the Luxor
  A('passage', 'tomb', TX, -1.3, TX + 13, 1.3, 0, { axis: 'x', y1: -2.6 }), A('ante', 'tomb', TX + 12.6, -4, TX + 21, 4, -2.6), A('annexD', 'tomb', TX + 15, 3.5, TX + 16.8, 5.5, -2.6), A('annex', 'tomb', TX + 12.6, 5, TX + 19, 9.4, -2.6),
  A('burialD', 'tomb', TX + 20.5, -1.4, TX + 22.6, 1.4, -2.6), A('burial', 'tomb', TX + 22, -4.4, TX + 32, 4.4, -2.6), A('treasD', 'tomb', TX + 31.5, -1.1, TX + 33.6, 1.1, -2.6), A('treasury', 'tomb', TX + 33, -3.4, TX + 39.4, 3.4, -2.6),
];
const inside = (a, x, z) => a.r ? Math.hypot(x - a.cx, z - a.cz) <= a.r : x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1;
export const heightIn = (a, x, z) => { if (a.arch) { const k = Math.max(0, Math.min(1, (z - a.z0) / (a.z1 - a.z0))); return a.arch * Math.sin(k * Math.PI); } if (!a.axis) return a.y; const k = a.axis === 'z' ? (z - a.z0) / (a.z1 - a.z0) : (x - a.x0) / (a.x1 - a.x0); return a.y + (a.y1 - a.y) * Math.max(0, Math.min(1, k)); };
// Things in the way: boxes [x0, z0, x1, z1, y] and posts [x, z, r, y].
export const OLIVES = [[-59, -8], [-59, 8], [-45, -8], [-45, 8], [-52, -8.6]], TABLES = [[56, -8], [60, -5.4], [64, -8.6], [68, -5.6], [72, -9]], GLOBES = [[53, -3.6], [61, -10.6], [66, -2.8], [73, -4.4], [58, 6], [70, 6]];
export const CARTS = [[-28, -1.6], [-70, .6], [-82, -.8], [-93, .8]], PALMS = [[DX + 20, -7], [DX + 20, 7], [DX + 36, -7], [DX + 36, 7], [DX + 52, -7], [DX + 52, 7]];
export const BOXES = [[-139.5, -9.5, -133.4, 9.5, 0], ...CARTS.map(([x, z]) => [x - 1.7, z - 1, x + 1.7, z + 1, 0]), [-30.4, 7, -29.6, 17.2, 0], [-8, 23.2, -2, 25, F1], [-24, 23.2, -18, 25, F1], [TX + 24.6, -1.5, TX + 29.4, 1.5, -2.6], [TX + 13, 6.6, TX + 15, 9, -2.6], [TX + 35.4, -3.2, TX + 37.4, -1.2, -2.6], [TX + 13.4, -3.8, TX + 16.8, -2.4, -2.6], [DX + 8.6, -19.4, DX + 13.4, -8.6, 0]];
export const POSTS = [[0, 0, 5.3, 0], [-52, 0, 2.1, 0], ...OLIVES.map(([x, z]) => [x, z, .85, 0]), ...TABLES.map(([x, z]) => [x, z, .95, 0]), ...GLOBES.map(([x, z]) => [x, z, .22, 0]), ...PALMS.map(([x, z]) => [x, z, .35, 0]), ...[-12, 12].map(z => [DX + 28, z, 1.15, 0]), ...[6, 14, 24, 40, 48, 58].flatMap(x => [-3.6, 3.6].map(z => [DX + x, z, .34, 0])), ...[[-3.03, -3.25], [3.03, -3.25], [3.03, 3.25]].map(([a, b]) => [TX + 27 + a, b, .3, -2.6])];
const R = .32;
export function areaAt(x, z, y) { let best = null, d = .8; for (const a of AREAS) { if (!inside(a, x, z)) continue; const h = Math.abs(heightIn(a, x, z) - y); if ((a.axis || a.arch) && h < .75) return a; if (h < d) { d = h; best = a; } } return best; }
export function free(x, z, y) {
  for (const [a, b] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]]) if (!areaAt(x + a, z + b, y)) return false;
  for (const b of BOXES) if (Math.abs(b[4] - y) < 1.3 && x > b[0] - R && x < b[2] + R && z > b[1] - R && z < b[3] + R) return false;
  for (const p of POSTS) if (Math.abs(p[3] - y) < 1.3 && Math.hypot(x - p[0], z - p[1]) < p[2] + R) return false; return true;
}
export function step(b, dx, dz) { const go = (x, z) => { if (!free(x, z, b.y)) return false; b.y = heightIn(areaAt(x, z, b.y), x, z); b.x = x; b.z = z; return true; }; if (!go(b.x + dx, b.z + dz)) { go(b.x + dx, b.z); go(b.x, b.z + dz); } return b; }
// Where you arrive in each place: x, z, y, yaw.
export const ARRIVE = { fort: [12, 5.2, 0, 1.16], canal: [CX + 2.4, 1.5, 0, -Math.PI / 2], desert: [DX + 2, 0, 0, -Math.PI / 2], tomb: [TX + 3.4, 0, 0, -Math.PI / 2], church: [-131.6, 0, 0, -Math.PI / 2], court: [75.6, 0, 0, Math.PI / 2], quay: [CX + 90, 3, 0, Math.PI / 2], porch: [DX + 63, 0, 0, Math.PI / 2] };
export const USE = {
  fountain: ['fort', 0, 0, 0, 8.2], mouth: ['fort', 63, 12.8, 0, 2.3], vegas: ['fort', 77.8, 0, 0, 2.4], churchdoor: ['fort', -133, 0, 0, 2.4],
  tokyo: ['canal', CX - 1.8, 0, 0, 2], gondola: ['canal', CX + 7, 0, 0, 3.2], desert: ['canal', CX + 96.6, 0, 0, 2.4],
  canal: ['desert', DX + .2, 0, 0, 1.6], pyramid: ['desert', DX + 71.6, 0, 0, 2.4], light: ['tomb', TX + .1, 0, 0, .75], back: ['tomb', TX + 39.2, 0, -2.6, 1.6], lamp: ['tomb', TX + 23.2, 3.6, -2.6, 1.7],
};
export const COIN_AT = { day: [-49, 4.4, 0], dusk: [-129, 6.4, 0], night: [-52, 12.2, F3], dawn: [8, 24.4, F1] };
// Plaques: x, z, y and the way they face.
export const FIND_AT = { open: [23, 4.92, 0, 'n'], sky: [-20, -5.92, 0, 's'], size: [-34, 27.9, F1, 'n'], closed: [-120, -16.9, 0, 's'], same: [CX + 4, -9.3, 0, 's'], canal: [CX + 46, 9.3, 0, 'n'], luxor: [DX + 64, 4.4, 0, 'w'], tut: [TX + 20.9, 2.8, -2.6, 'w'] };
export const RIDE = { x0: CX + 9, x1: CX + 81, y: -.75, off: [CX + 88, 2, 0] };
