// The Backrooms of Mall World: the rules, with no three.js, so node tests can run them.
// You get here by noclipping: push into a wall of a real place long enough and you fall through it. The rooms go on
// forever, built cell by cell from a seed, so the same spot is always the same room. Collect receipts, find an EXIT,
// and keep the Watcher from reaching you.
//
// REAL: "the Backrooms" is a collaborative internet legend (a 2019 image post and the stories people built on it).
// STORY: everything here: the levels, the receipts, the Watcher and the exits are Mall World's own.

export const CELL = 4, CHUNK = 8, SPAN = CELL * CHUNK, H = 2.9;
export const LEVELS = [
  { id: 0, name: 'Level 0 · The Yellow', zh: '第 0 層 · 黃色', wall: .3, pillar: .06, fog: '#bfae62', note: 'Wet carpet, yellow wallpaper, and the hum of fluorescent lights.' },
  { id: 1, name: 'Level 1 · Back of House', zh: '第 1 層 · 後場', wall: .22, pillar: .12, fog: '#5d6066', note: 'Service corridors of a mall nobody built: concrete, pipes, a loading door that never opens.' },
  { id: 2, name: 'Level 2 · After Closing', zh: '第 2 層 · 打烊後', wall: .18, pillar: .04, fog: '#2a1f3a', note: 'A dark concourse with the shutters down. The exit signs are brighter here.' },
  { id: 3, name: 'Level 3 · The Dream Archive', zh: '第 3 層 · 夢的檔案館', wall: .92, pillar: 0, fog: '#b89488', note: 'Vaulted tile halls over a flooded checkerboard floor, hung with gold-framed auras.' },
];
// REAL: Level 3's look (vaulted pink ceilings, glazed tile, a wet checkerboard floor, globe lamps and luminous framed
// works) and its name come from Naomi Katz's "Antiques of 2095" and her reel "The Dream Archive 001" (naomikatzart.com), a Melbourne artist's hand-made light,
// mirror, resin and gold-leaf works shown as artifacts of a future. Her works are not reproduced here: the frames hold
// Mall World's own aura records, drawn from what the player has done. STORY: the archive and its records are ours.
export const ARCHIVE = 3, ARCHIVE_CROSS = 5;
export const RECEIPTS_FOR_COMPASS = 3;

// deterministic hash → [0, 1)
export function rand(seed, a, b, c = 0) {
  let h = (seed | 0) ^ Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Walls of one chunk as axis-aligned segments in metres: [x0, z0, x1, z1]. Every cell owns its north and west edges.
// Cells near the spawn are kept open, and every cell keeps at least two open edges so nothing is sealed.
export function wallsOf(seed, level, cx, cz) {
  const L = LEVELS[level] || LEVELS[0], out = [], open = (gx, gz) => Math.abs(gx) <= 1 && Math.abs(gz) <= 1;
  for (let i = 0; i < CHUNK; i++) for (let j = 0; j < CHUNK; j++) {
    const gx = cx * CHUNK + i, gz = cz * CHUNK + j, x = gx * CELL, z = gz * CELL;
    let p = L.wall;
    if (level === 1) p = gx % 3 === 0 ? .78 : .1;                  // long service corridors running north–south
    if (level === 2 && gz % 4 === 0) p = .05;                        // wide concourse aisles
    if (level === ARCHIVE) {                                          // long vaulted halls along z, crossed every 5 cells
      const w = !open(gx, gz) && !open(gx - 1, gz) && gz % ARCHIVE_CROSS !== 0 && rand(seed, gx, gz, 23) < p;
      if (w) out.push([x, z, x, z + CELL]);
      if (!open(gx, gz) && gz % ARCHIVE_CROSS !== 0 && (gz + 1) % ARCHIVE_CROSS !== 0 && rand(seed, gx, gz, 24) < .015) out.push([x, z, x + CELL, z]);
      continue;
    }
    const n = !open(gx, gz) && !open(gx, gz - 1) && rand(seed, gx, gz, level * 7 + 1) < (level === 1 ? .1 : p);
    const w = !open(gx, gz) && !open(gx - 1, gz) && rand(seed, gx, gz, level * 7 + 2) < p;
    if (n && w && rand(seed, gx, gz, level * 7 + 3) < .5) { out.push([x, z, x + CELL, z]); }   // keep a gap
    else { if (n) out.push([x, z, x + CELL, z]); if (w) out.push([x, z, x, z + CELL]); }
  }
  return out;
}
export function pillarsOf(seed, level, cx, cz) {
  const L = LEVELS[level] || LEVELS[0], out = [];
  for (let i = 0; i < CHUNK; i++) for (let j = 0; j < CHUNK; j++) { const gx = cx * CHUNK + i, gz = cz * CHUNK + j; if (Math.abs(gx) + Math.abs(gz) > 2 && rand(seed, gx, gz, 40 + level) < L.pillar) out.push([gx * CELL + CELL / 2, gz * CELL + CELL / 2]); }
  return out;
}

// Things in a chunk: receipts, EXIT doors (never right by the spawn), stairs down to the next level.
export function itemsOf(seed, level, cx, cz) {
  const out = [], far = Math.max(Math.abs(cx), Math.abs(cz)), used = new Set();
  const at = k => { let i = Math.floor(rand(seed, cx, cz, 90 + k * 5 + level * 13) * CHUNK), j = Math.floor(rand(seed, cz, cx, 93 + k * 5 + level * 13) * CHUNK);
    while (used.has(i * CHUNK + j)) { i = (i + 3) % CHUNK; j = (j + 5) % CHUNK; } used.add(i * CHUNK + j); return [(cx * CHUNK + i) * CELL + CELL / 2, (cz * CHUNK + j) * CELL + CELL / 2]; };
  if (rand(seed, cx, cz, 100 + level) < .45) { const [x, z] = at(0); out.push({ kind: 'receipt', id: `${level}:${cx}:${cz}`, x, z }); }
  if (far >= 2 && rand(seed, cx, cz, 200 + level) < (level === 2 ? .2 : .1)) { const [x, z] = at(1); out.push({ kind: 'exit', id: `x${level}:${cx}:${cz}`, x, z }); }
  if (level < LEVELS.length - 1 && far >= 1 && rand(seed, cx, cz, 300 + level) < .09) { const [x, z] = at(2); out.push({ kind: 'stairs', id: `s${level}:${cx}:${cz}`, x, z }); }
  if (level !== ARCHIVE && far >= 1 && rand(seed, cx, cz, 500 + level) < .3) { const [x, z] = at(3); out.push({ kind: 'note', id: `n${level}:${cx}:${cz}`, x, z }); }
  return out;
}
// Notes on little sign stands: what people who got here before you left behind. Mall World's own lines.
export const NOTES = [
  'If the lights hum in C, keep walking. If they hum lower, stop and listen.',
  'LOST: one left shoe, size 6. If found, do not bring it back.',
  'Day 3. The food court is always two rooms away.',
  'Do not count the doors. It counts them back.',
  'It does not move while you watch it. The lights know that. They blink.',
  'The mall closes at nine. It has been 8:59 for a long time.',
  'Someone keeps leaving me receipts. The times are all wrong.',
  'STAFF ONLY. Staff never left.',
  'I sat in the chair for one minute. When I got up the room was different.',
  'If a phone rings in here, let it ring.',
];
export function noteText(seed, id) { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return NOTES[Math.abs(h ^ seed) % NOTES.length]; }
// Things left behind, so a room is never only wallpaper: a chair still turning, a wet-floor sign, a cart, shopping
// bags, a vending machine that glows, a phone on the carpet. Never in the cells around the spawn, an item's cell or a pillar's.
export const PROPS = ['chair', 'sign', 'cart', 'bags', 'vending', 'phone'];
export function propsOf(seed, level, cx, cz) {
  if (level === ARCHIVE) return [];
  const taken = new Set([...itemsOf(seed, level, cx, cz).map(o => `${o.x},${o.z}`), ...pillarsOf(seed, level, cx, cz).map(([x, z]) => `${x},${z}`)]), out = [];
  const n = 2 + Math.floor(rand(seed, cx, cz, 400 + level) * 3);
  for (let k = 0; k < n + 3 && out.length < n; k++) {
    const gx = cx * CHUNK + Math.floor(rand(seed, cx, cz, 410 + k * 3 + level) * CHUNK), gz = cz * CHUNK + Math.floor(rand(seed, cz, cx, 411 + k * 3 + level) * CHUNK);
    const x = gx * CELL + CELL / 2, z = gz * CELL + CELL / 2;
    if (Math.abs(gx) + Math.abs(gz) <= 2 || taken.has(`${x},${z}`)) continue; taken.add(`${x},${z}`);
    out.push({ kind: PROPS[Math.floor(rand(seed, gx, gz, 420 + level) * PROPS.length)], x, z, yaw: rand(seed, gx, gz, 421) * 6.283 });
  }
  return out;
}
// Level 3: frames hang on the hall walls, globe lamps between them. A frame is { x, z, face (+1 faces +x), n }, where n
// picks which record it shows; a lamp is { x, y, z, flicker }.
export function archiveOf(seed, cx, cz) {
  const frames = [], lamps = [];
  for (const [x0, z0, x1, z1] of wallsOf(seed, ARCHIVE, cx, cz)) {
    if (x0 !== x1) continue;
    const gx = Math.round(x0 / CELL), gz = Math.round(z0 / CELL), zc = (z0 + z1) / 2;
    for (const face of [1, -1]) {
      const r = rand(seed, gx * 2 + (face > 0 ? 1 : 0), gz, 70);
      if (r < .34) frames.push({ x: x0 + face * .13, z: zc, face, n: Math.floor(rand(seed, gx, gz * 2 + face, 71) * 997) });
      if (gz % 2 === 0) lamps.push({ x: x0 + face * .3, y: 2.35, z: z0, face, flicker: rand(seed, gx, gz, 72 + face) > .9 });
    }
  }
  return { frames, lamps };
}
// The records the frames hold, from the shared progress (mw-state.js progress()). A record is lit once you've done the
// thing; until then its frame stays dark. Hues are degrees. Words are Claude's placeholders for Astra (issue #5).
export function recordsOf(p) {
  const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  return [
    { key: 'seen', title: 'Seen', detail: `${p.seen.tier} · ${p.seen.value} / 100`, hue: 150 - p.seen.value * 1.4, lit: true, glow: .5 + p.seen.value / 100 },
    { key: 'receiving', title: 'The Receiving Level', detail: `${p.receiving.impressions} of ${p.receiving.of} impressions`, hue: 190, lit: p.receiving.impressions > 0, glow: p.receiving.impressions / p.receiving.of },
    { key: 'reaper', title: 'The Night Run', detail: p.reaper, hue: 275, lit: p.reaper !== 'Not yet', glow: p.reaper === 'With you' ? 1 : .5 },
    { key: 'places', title: 'Real places', detail: `${p.places.visited} visited · ${n(p.places.art, 'artwork')} read`, hue: 38, lit: p.places.visited > 0, glow: Math.min(1, p.places.visited / 8) },
    { key: 'receipts', title: 'Receipts', detail: n(p.backrooms.receipts, 'receipt'), hue: 58, lit: p.backrooms.receipts > 0, glow: Math.min(1, p.backrooms.receipts / 9) },
    { key: 'exits', title: 'EXITs found', detail: n(p.backrooms.exits, 'door'), hue: 128, lit: p.backrooms.exits > 0, glow: Math.min(1, p.backrooms.exits / 3) },
    { key: 'chapter', title: 'Chapter I', detail: p.chapter.ended ? 'Ending reached' : `${String(p.chapter.stop + 1).padStart(2, '0')} · ${p.chapter.name}`, hue: 325, lit: p.chapter.stop > 0 || p.chapter.ended, glow: p.chapter.ended ? 1 : (p.chapter.stop + 1) / p.chapter.of },
  ];
}
// Two lines by Astra for frames that are still dark: one on the first dark frame you read, the other on a later one at
// least DEEPER metres further in. Each shows once per visit; after that a dark frame only says it isn't archived yet.
export const DARK = ['The frames were empty before you came.', 'Not every memory belongs to the person who carries it.'];
export const DEEPER = 18;
export function darkLine(v, x, z) {
  if (!v.first) { v.first = { x, z }; return DARK[0]; }
  if (!v.second && Math.hypot(x - v.first.x, z - v.first.z) >= DEEPER) { v.second = true; return DARK[1]; }
  return '';
}
// How deep the standing water is on Level 3, in metres: a skin at Seen 0, knee-deep at 100.
export const waterDepth = seen => .015 + Math.max(0, Math.min(100, seen)) / 100 * .42;

// the nearest EXIT within a few chunks of (x, z), for the compass
export function nearestExit(seed, level, x, z, reach = 4) {
  const ccx = Math.floor(x / SPAN), ccz = Math.floor(z / SPAN); let best = null, bd = Infinity;
  for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) for (const it of itemsOf(seed, level, ccx + i, ccz + j)) if (it.kind === 'exit') { const d = Math.hypot(it.x - x, it.z - z); if (d < bd) { bd = d; best = it; } }
  return best;
}

// A receipt from a mall that is not there. Times are off by a little; the items are not things you can buy.
const ITEMS = ['ROOM TONE', 'ONE (1) HUM', 'LOST MINUTE', 'WET CARPET SAMPLE', 'EXIT SIGN BULB', 'ECHO, SMALL', 'FLUORESCENT FLICKER', 'DOOR (NO HANDLE)', 'MOP WATER', 'ELEVATOR MUSIC, USED', 'YOUR NAME, MISSPELLED', 'WALL (YELLOW)'];
const STORES = ['HILLSDALE', 'GALLERIA', 'CENTER GAI', 'XIMENDING', 'BEVERLY CENTER', 'NAMBA CITY', 'LANDMARK PLAZA', 'MISSION VALLEY'];
export function receiptText(seed, id) {
  const [l, a, b] = id.split(':').map(Number), r = k => rand(seed, a * 31 + l, b * 17 - l, k);
  const hh = String(Math.floor(r(1) * 4) + 2).padStart(2, '0'), mm = String(Math.floor(r(2) * 60)).padStart(2, '0'), ss = String(61 + Math.floor(r(3) * 9));
  const items = [0, 1].map(k => ITEMS[Math.floor(r(4 + k) * ITEMS.length)]);
  return { store: STORES[Math.floor(r(6) * STORES.length)], time: `${hh}:${mm}:${ss}`, items, total: (r(7) * 9.99).toFixed(2), note: 'Seconds past 59. Keep this.' };
}

// The Watcher: something tall at the end of a corridor. It passes through walls. It closes in slowly while you watch
// it, and fast while you don't; standing near a working light keeps it further off. It reaches you at 1.4 m.
// It barely moves while you watch it, and closes in fast while you don't, or while the lights are out (dark).
export function watcherStep(w, me, dt, { looking, lit, level, delay, dark }) {
  if (!w.on) { w.t += dt; if (w.t > (delay ?? (level === 2 ? 25 : 45))) { w.on = true; const a = w.spawnAngle ?? me.yaw + Math.PI; w.x = me.x + Math.sin(a) * 34; w.z = me.z + Math.cos(a) * 34; } return { d: Infinity, caught: false }; }
  const dx = me.x - w.x, dz = me.z - w.z, d = Math.hypot(dx, dz) || 1e-6;
  let v = dark ? 6.5 : looking ? .45 : 2.6; if (lit && !dark) v *= .55; v *= 1 + level * .2;
  if (d > 60) { w.x = me.x - dx / d * 40; w.z = me.z - dz / d * 40; }        // never drifts too far behind
  const step = Math.min(d, v * dt); w.x += dx / d * step; w.z += dz / d * step;
  const nd = Math.hypot(me.x - w.x, me.z - w.z);
  return { d: nd, caught: nd < 1.4 };
}

// Saves: what you have found, how deep you've been, and where you came in.
const KEY = 'mw-backrooms';
export function fresh(seed = 0x5eed) { return { v: 1, seed, level: 0, receipts: [], deepest: 0, exits: 0, caught: 0, best: 0 }; }
export function load(store) {
  try { const s = JSON.parse(store?.getItem(KEY) || 'null'); if (!s || s.v !== 1) return fresh();
    return { ...fresh(s.seed), ...s, receipts: Array.isArray(s.receipts) ? [...new Set(s.receipts.filter(x => typeof x === 'string'))] : [], level: Math.max(0, Math.min(LEVELS.length - 1, s.level | 0)) };
  } catch { return fresh(); }
}
export function save(store, s) { try { store?.setItem(KEY, JSON.stringify(s)); } catch {} }
export function take(s, id) { if (s.receipts.includes(id)) return false; s.receipts.push(id); return true; }
export function receiptsHere(s, level) { return s.receipts.filter(r => r.startsWith(level + ':')).length; }
export function descend(s) { s.level = Math.min(LEVELS.length - 1, s.level + 1); s.deepest = Math.max(s.deepest, s.level); return s.level; }
// Where an EXIT drops you: one of the real places, chosen from the exit's id so the same door always goes to the same place.
export function exitTo(places, id) { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return places[Math.abs(h) % places.length]; }
