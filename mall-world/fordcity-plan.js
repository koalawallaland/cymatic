// The Connection's plan, in metres. x: east, z: south along the tunnel, y: up; the mall floor and the parking lot are y 0.
// MEASURED (GPS in two dated photographs, so give or take several metres): about 71 m north to south from the parking-lot
// entrance to the mall's own entrance. PHOTOGRAPHED: the north lobby (doors, neon arc, checkered floor, escalator with
// banded posts, potted plant), the white parking-lot entrance with its blue roof, the arched north front.
// RECONSTRUCTED, because no floor plan was found: the 60 m from the north lobby to the parking-lot stairs, the tunnel's
// width and height, where shops stood, the pipe tunnel. Shop names are stand-ins.
export const DOWN = -4.6, LOT_Z = 60, SOUTH_Z = LOT_Z + 71, HALF = 4.5, CEIL = 3.3;
export const ESC = { x0: 3.4, x1: 5.4, z0: -9, z1: -1 };            // the escalator, on your left as you face the doors: top at z0, foot at z1
export const STAIR = { x0: -13, x1: -4.5, z0: 57.5, z1: 62.5 };       // the parking-lot stairs: up toward -x
export const KIOSK = { x0: -21, x1: -13, z0: 56, z1: 64 };
export const LOT = { x0: -58, x1: -13, z0: 26, z1: 94 };
const A = (id, x0, z0, x1, z1, y = DOWN, o = {}) => ({ id, x0, z0, x1, z1, y, ...o });
export const AREAS = [
  A('lobby', -8, -17, 8, 0, 0), A('esc', ESC.x0, ESC.z0, ESC.x1, ESC.z1, 0, { axis: 'z', y1: DOWN }),
  A('foot', -4.5, -1.4, 6.6, 3, DOWN), A('tunnel', -HALF, 2, HALF, SOUTH_Z, DOWN), A('court', -9, SOUTH_Z - 6, 9, SOUTH_Z + 8, DOWN),
  A('booth', -12, 17, -HALF + .2, 27, DOWN), A('sports', -14.5, 68, -HALF + .2, 84, DOWN), A('pizza', HALF - .2, 40, 12.4, 54, DOWN),
  A('hallA', HALF - .2, 20.6, 15, 23.4, DOWN), A('pipes', 14, 20.6, 18, 102.4, DOWN), A('hallB', HALF - .2, 99.6, 15, 102.4, DOWN), A('nook', 17.8, 58, 24, 66, DOWN),
  A('stair', STAIR.x0, STAIR.z0, STAIR.x1 + .2, STAIR.z1, 0, { axis: 'x', y1: DOWN }), A('kiosk', KIOSK.x0, KIOSK.z0, KIOSK.x1 + .3, KIOSK.z1, 0), A('door', KIOSK.x0 - 1.4, 59.2, KIOSK.x0 + .4, 60.8, 0, { out: 1 }), A('lot', LOT.x0, LOT.z0, KIOSK.x0 - .7, LOT.z1, 0, { out: 1 }),
];
export const heightIn = (a, x, z) => { if (!a.axis) return a.y; const k = a.axis === 'z' ? (z - a.z0) / (a.z1 - a.z0) : (x - a.x0) / (a.x1 - a.x0); return a.y + (a.y1 - a.y) * Math.max(0, Math.min(1, k)); };
// Things you can't walk through: boxes [x0, z0, x1, z1, y] and posts [x, z, r, y].
export const PLANTS = [[2.45, -.55, 0, 1.25], [-7.1, -1.4, 0], [6.6, SOUTH_Z + 5.4, DOWN], [-7.6, SOUTH_Z + 6.6, DOWN]];
export const BOXES = [
  [ESC.x1, ESC.z0 + .2, ESC.x1 + .35, .1, 0], [ESC.x0 - .45, ESC.z0 - .1, ESC.x0, .1, 0], [ESC.x0, -1.2, ESC.x1, .1, 0], // rails round the well
  [ESC.x1, -1.4, 6.7, 2, DOWN], [-10.6, 20.8, -8.6, 23.4, DOWN], [-11, 70.6, -9.6, 81.4, DOWN], [-8, 72, -6.8, 80, DOWN], [9.6, 42, 12.4, 52, DOWN], [-1.3, 92, 1.3, 95.4, DOWN], [-1.5, SOUTH_Z + 1.5, 1.5, SOUTH_Z + 4.5, DOWN], [2.6, 33, 3.3, 34.8, DOWN],
];
// Photo booths to hide in: [x, z, and where you stand to get in: x, z]. The booth is a box against the wall with its curtain facing the tunnel.
export const HIDES = [[-3.95, 13.4, -2.9, 13.4], [3.95, 28.6, 2.9, 28.6], [-3.95, 51, -2.9, 51], [3.95, 82, 2.9, 82], [-3.95, 114, -2.9, 114], [17.55, 74, 16.5, 74]];
for (const [x, z] of HIDES) BOXES.push([x - .5, z - .85, x + .5, z + .85, DOWN]);
export const POSTS = []; for (let z = 8; z < SOUTH_Z - 4; z += 12) if (Math.abs(z - LOT_Z) > 5) for (const x of [-3.6, 3.6]) if (!(x < 0 && ((z > 17 && z < 27) || (z > 68 && z < 84))) && !(x > 0 && z > 40 && z < 54)) POSTS.push([x, z, .3, DOWN]);
const R = .32;
export function areaAt(x, z, y, out) { let best = null, d = .75; for (const a of AREAS) { if (a.out && !out) continue; if (x < a.x0 || x > a.x1 || z < a.z0 || z > a.z1) continue; const h = Math.abs(heightIn(a, x, z) - y); if (a.axis && h < .75) return a; if (h < d) { d = h; best = a; } } return best; }
export function free(x, z, y, out) {
  for (const [a, b] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]]) if (!areaAt(x + a, z + b, y, out)) return false;
  for (const b of BOXES) if (Math.abs(b[4] - y) < 1.2 && x > b[0] - R && x < b[2] + R && z > b[1] - R && z < b[3] + R) return false;
  for (const p of POSTS) if (Math.abs(p[3] - y) < 1.2 && Math.hypot(x - p[0], z - p[1]) < p[2] + R) return false;
  for (const p of PLANTS) if (Math.abs(p[2] - y) < 1.2 && Math.hypot(x - p[0], z - p[1]) < .42 + R) return false;
  return true;
}
// One step of walking. b: {x, z, y}. Slides along whatever it meets.
export function step(b, dx, dz, out) {
  const go = (x, z) => { if (!free(x, z, b.y, out)) return false; const a = areaAt(x, z, b.y, out); b.x = x; b.z = z; b.y = heightIn(a, x, z); return true; };
  if (!go(b.x + dx, b.z + dz)) { go(b.x + dx, b.z); go(b.x, b.z + dz); } return b;
}
// Where you stand to use things.
export const USE = {
  phone: [4, 36.5, DOWN, 1.9], headphones: [-8, 22.1, DOWN, 2.7], directory: [2.4, 33.9, DOWN, 1.8], doors: [-2.5, -.8, 0, 2.2], coin: [0, SOUTH_Z + 3, DOWN, 3.1],
  sports: [-13.8, 76, DOWN, 1.7], service: [23.2, 62, DOWN, 1.9], plant: [6.6, SOUTH_Z + 5.4, DOWN, 1.9], stairs: [-20.2, 60, 0, 2],
};
export const FIND_AT = { plant: [15.9, 40, DOWN, 'e'], tucker: [15.9, 84, DOWN, 'w'], open: [-7.8, -10, 0, 'w'], alley: [-4.35, 34, DOWN, 'w'], name: [4.35, 72, DOWN, 'e'], blast: [4.35, 90, DOWN, 'e'], closed: [-4.35, 104, DOWN, 'w'], end: [-8.8, SOUTH_Z + 2, DOWN, 'w'] };
FIND_AT.plant[0] = 17.85; FIND_AT.tucker[0] = 14.15;
// Shopfronts along the tunnel: side -1 west, 1 east; names by decade [1988, 1970].
export const SHOPS = [
  [-1, 4, 17, 'GIFTS', 'CANDLES'], [-1, 27, 33, 'NAILS', 'INCENSE'], [-1, 35, 45, 'JEWELRY', 'LEATHER'], [-1, 45, 56, 'COMICS', 'RECORDS'], [-1, 86, 98, 'FORMALWEAR', 'BELL BOTTOMS'], [-1, 98, 103, 'KEYS CUT', 'POSTERS'], [-1, 105, 124, '99¢ & UP', 'KARATE'],
  [1, 5, 20, 'SHOES', 'HEALTH FOOD'], [1, 24, 32, 'VIDEO', 'MAGIC'], [1, 55, 71, 'TOYS', 'TRICKS & TOYS'], [1, 73, 89, 'LUGGAGE', 'FURNITURE'], [1, 91, 99, 'TAPES', 'HI-FI'], [1, 103, 124, 'BRIDAL', 'BEAUTY SCHOOL'],
];

for (const [x, z] of [[-28, 44], [-28, 76], [-50, 44], [-50, 76]]) POSTS.push([x, z, .3, 0]);
