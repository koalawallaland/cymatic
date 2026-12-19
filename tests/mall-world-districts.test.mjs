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
