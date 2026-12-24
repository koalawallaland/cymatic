// The real-map districts and the Receiving Level's scanned assets: every listed place has its data, the data decodes,
// progress saves, and every prop and surface the level asks for is in the repo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat, readdir } from 'node:fs/promises';
import * as D from '../mall-world/district-data.js';

const MW = new URL('../mall-world/', import.meta.url);
const read = async p => JSON.parse(await readFile(new URL(p, MW), 'utf8'));

test('every listed place has a page or a district file, a name and a note', async () => {
  const ids = D.allIds(); assert.ok(ids.length >= 24);
  assert.equal(new Set(ids).size, ids.length, 'a place is listed twice');
  for (const id of ids) {
    assert.ok(D.NAMES[id], `${id} has no short name`); assert.ok(D.NOTES[id], `${id} has no note`); assert.ok(D.regionOf(id), `${id} has no region`);
    if (D.PAGE[id]) { await stat(new URL(D.PAGE[id], MW)); continue; }
    assert.equal(D.urlFor(id), `district.html?a=${id}`);
    await stat(new URL(`districts/${id}.json`, MW));
  }
});

test('district files decode into metres inside their own bounds, with real art', async () => {
  let art = 0;
  for (const id of D.allIds().filter(i => !D.PAGE[i])) {
    const raw = await read(`districts/${id}.json`), m = D.decode(raw);
    assert.equal(m.id, id); assert.match(m.attribution, /OpenStreetMap/);
    assert.ok(m.buildings.length > 50 || m.roads.length > 50, `${id} is nearly empty`);
    const [w, h] = m.size;
    for (const b of m.buildings.slice(0, 300)) { assert.ok(b.pts.length >= 3 && b.h > 0 && b.h < 700, `${id} building`); const [x, z] = b.pts[0]; assert.ok(Math.abs(x) < w / 2 + 400 && Math.abs(z) < h / 2 + 400, `${id} building out of bounds`); }
    for (const a of m.art) { assert.ok(a.name && /^https:\/\//.test(a.link), `${id} art without a name or link`); assert.ok(Math.abs(a.x) < w / 2 + 60 && Math.abs(a.z) < h / 2 + 60, `${id} art outside`); }
    if (m.aerial) { await stat(new URL(m.aerial.img, MW)); assert.match(m.aerial.source, /USGS/); assert.ok(m.aerial.bounds[0] < m.aerial.bounds[2]); }
    art += m.art.length;
  }
  assert.ok(art > 300, `only ${art} artworks across the districts`);
});

test('the projection round-trips and progress is kept per place', () => {
  const o = [35.659, 139.7], ll = D.toLatLon(o, 0, 0); assert.equal(ll.lat, 35.659); assert.equal(ll.lon, 139.7);
  const n = D.toLatLon(o, 0, -110.574); assert.ok(Math.abs(n.lat - 35.66) < 1e-6, 'north is -z');
  const mem = new Map(), store = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  let st = D.load(store); D.visit(st, 'shibuya'); D.visit(st, 'shibuya');
  assert.equal(D.see(st, 'shibuya', 3), true); assert.equal(D.see(st, 'shibuya', 3), false); D.see(st, 'osaka-umeda', 0); D.save(store, st);
  st = D.load(store); assert.deepEqual(st.visited, ['shibuya']); assert.equal(D.found(st, 'shibuya'), 1); assert.equal(D.found(st, 'osaka-umeda'), 1); assert.equal(D.found(st, 'jiufen'), 0);
  assert.deepEqual(D.load({ getItem: () => '{bad' }), { seen: {}, visited: [] });
});

test('the Receiving Level ships every scanned prop and surface it loads, small enough for a phone', async () => {
  const src = await readFile(new URL('hillsdale-props.js', MW), 'utf8'), names = [...src.matchAll(/'([a-z_0-9]+_\d\d)'/g)].map(m => m[1]);
  assert.ok(names.length >= 15);
  for (const n of new Set(names)) { const s = await stat(new URL(`assets/polyhaven/props/${n}.glb`, MW)); assert.ok(s.size < 1.6e6, `${n}.glb is ${s.size} bytes`); }
  const tex = await readFile(new URL('hillsdale-tex.js', MW), 'utf8') + await readFile(new URL('hillsdale-world.js', MW), 'utf8') + await readFile(new URL('hillsdale-extra.js', MW), 'utf8');
  for (const n of new Set([...tex.matchAll(/(?:photo|named)\('([a-z_0-9]+)'/g)].map(m => m[1]))) for (const k of ['diff', 'nor', 'rough']) await stat(new URL(`assets/polyhaven/tex/${n}/${k}.jpg`, MW));
  const credit = await readFile(new URL('assets/polyhaven/README.md', MW), 'utf8'); assert.match(credit, /CC0/);
  assert.ok((await readdir(new URL('assets/aerial/', MW))).includes('hillsdale.jpg'));
});

test('the Backrooms are the same rooms for the same seed, never sealed at the spawn, and leave by real exits', async () => {
  const B = await import('../mall-world/backrooms-rules.js');
  assert.deepEqual(B.wallsOf(7, 0, 3, -2), B.wallsOf(7, 0, 3, -2));
  assert.notDeepEqual(B.wallsOf(7, 0, 3, -2), B.wallsOf(8, 0, 3, -2));
  for (const lv of [0, 1, 2, 3]) { const w = B.wallsOf(1, lv, 0, 0); assert.ok(!w.some(([x0, z0, x1, z1]) => Math.max(x0, x1) <= 8 && Math.min(x0, x1) >= -4 && Math.max(z0, z1) <= 8 && Math.min(z0, z1) >= -4 && (x0 > 0 || z0 > 0)), 'a wall by the spawn'); }
  // things: unique cells per chunk, no exits right at the spawn, exits within reach somewhere
  let exits = 0; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const it = B.itemsOf(0x5eed, 0, i, j); const cells = new Set(it.map(o => `${o.x},${o.z}`)); assert.equal(cells.size, it.length); for (const o of it) if (o.kind === 'exit') { exits++; assert.ok(Math.max(Math.abs(i), Math.abs(j)) >= 2); } }
  assert.ok(exits > 0); assert.ok(B.nearestExit(0x5eed, 0, 2, 2));
  const r = B.receiptText(0x5eed, '0:3:4'); assert.match(r.time, /:\d\d:6\d$/); assert.equal(r.items.length, 2);
  // the Watcher: slow while watched, faster unwatched, slower near a light, and it reaches you
  const me = { x: 0, z: 0, yaw: 0 }, a = { on: true, x: 20, z: 0, t: 0 }, b = { on: true, x: 20, z: 0, t: 0 };
  B.watcherStep(a, me, 1, { looking: true, lit: false, level: 0 }); B.watcherStep(b, me, 1, { looking: false, lit: false, level: 0 }); assert.ok(b.x < a.x);
  const c = { on: true, x: 3, z: 0, t: 0 }; let got = false; for (let k = 0; k < 10 && !got; k++) got = B.watcherStep(c, me, .5, { looking: false, lit: false, level: 0 }).caught; assert.ok(got);
  // in the dark (the lights blink while it's near) it closes in faster than anything else
  const dk = { on: true, x: 20, z: 0, t: 0 }; B.watcherStep(dk, me, 1, { looking: true, lit: true, level: 0, dark: true }); assert.ok(dk.x < b.x, 'it moves in the dark even while watched');
  // the rooms aren't empty: notes and things left behind, never at the spawn, on an item or a pillar
  let notes = 0, props = 0; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (const lv of [0, 1, 2]) {
    const it = B.itemsOf(0x5eed, lv, i, j), ps = B.propsOf(0x5eed, lv, i, j), busy = new Set([...it.map(o => `${o.x},${o.z}`), ...B.pillarsOf(0x5eed, lv, i, j).map(([x, z]) => `${x},${z}`)]);
    notes += it.filter(o => o.kind === 'note').length; props += ps.length; assert.ok(it.filter(o => o.kind === 'note').every(o => o.id.startsWith('n') && B.NOTES.includes(B.noteText(0x5eed, o.id))));
    for (const p of ps) { assert.ok(B.PROPS.includes(p.kind)); assert.ok(!busy.has(`${p.x},${p.z}`)); assert.ok(Math.abs(Math.floor(p.x / B.CELL)) + Math.abs(Math.floor(p.z / B.CELL)) > 2); busy.add(`${p.x},${p.z}`); } }
  assert.ok(notes > 20 && props > 300, `${notes} notes, ${props} props`); assert.deepEqual(B.propsOf(0x5eed, 3, 1, 1), []);
  // saves
  const mem = new Map(), store = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }; const s = B.fresh(); B.take(s, '0:1:1'); assert.equal(B.take(s, '0:1:1'), false); B.descend(s); B.save(store, s);
  const t = B.load(store); assert.equal(t.level, 1); assert.equal(t.deepest, 1); assert.equal(B.receiptsHere(t, 0), 1); assert.equal(B.load({ getItem: () => '{' }).level, 0);
  // Level 3, the Dream Archive: long halls along z with a cross hall every 5 cells, frames on hall walls, an EXIT in reach,
  // records lit only by what was done, and water that rises with Seen
  assert.equal(B.LEVELS[B.ARCHIVE].id, 3);
  const aw = B.wallsOf(0x5eed, B.ARCHIVE, 2, 2); assert.ok(aw.filter(([x0, , x1]) => x0 === x1).length > aw.length * .8, 'halls run along z');
  assert.ok(!aw.some(([x0, z0, x1]) => x0 === x1 && Math.round(z0 / B.CELL) % B.ARCHIVE_CROSS === 0), 'cross halls stay open');
  const { frames, lamps } = B.archiveOf(0x5eed, 2, 2); assert.ok(frames.length > 5 && lamps.length > 5);
  for (const f of frames) assert.ok(aw.some(([x0, z0, x1, z1]) => x0 === x1 && Math.abs(f.x - x0) < .2 && f.z > z0 && f.z < z1), 'a frame hangs on a wall');
  assert.ok(B.nearestExit(0x5eed, B.ARCHIVE, 2, 2, 5));
  const zero = { seen: { value: 0, tier: 'Unobserved' }, receiving: { impressions: 0, of: 7 }, reaper: 'Not yet', places: { visited: 0, art: 0 }, backrooms: { receipts: 1, exits: 0 }, chapter: { stop: 0, name: 'Wilshire', of: 9, ended: false } };
  const recs = B.recordsOf(zero); assert.deepEqual(recs.filter(r => r.lit).map(r => r.key), ['seen', 'receipts']); assert.match(recs.find(r => r.key === 'receipts').detail, /^1 receipt$/);
  assert.ok(B.waterDepth(0) < .05 && B.waterDepth(100) > .4 && B.waterDepth(200) === B.waterDepth(100));
  // dark frames: one line on the first, the other only deeper in, each once
  const v = {}; assert.equal(B.darkLine(v, 0, 0), B.DARK[0]); assert.equal(B.darkLine(v, 3, 0), ''); assert.equal(B.darkLine(v, 0, B.DEEPER + 1), B.DARK[1]); assert.equal(B.darkLine(v, 0, 90), '');
  const places = D.allIds().filter(i => i !== 'backrooms'); assert.equal(B.exitTo(places, 'x0:3:3'), B.exitTo(places, 'x0:3:3')); assert.ok(places.includes(B.exitTo(places, 'x1:-2:5')));
});
