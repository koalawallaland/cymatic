// The mushroom network's rules: the web, the save, and where a port lands. The full path is played in mall-world/tests/spores.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FIRST, KEY, PLACES, ROOTS, TRAIL, byId, portUrl, readPlan, readWeb, rootPlace, savePlan, sceneNews, standAt, wakeWeb } from '../mall-world/spore-web.js';
const mem = (o = {}) => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, o });
const root = new URL('../mall-world/', import.meta.url);

test('every place is joined to the trail by exactly one way through', () => {
  assert.equal(new Set(PLACES.map(p => p.id)).size, PLACES.length); assert.equal(ROOTS.length, PLACES.length - 1);
  const seen = new Set([TRAIL]); for (let n = -1; n !== seen.size;) { n = seen.size; for (const [a, b] of ROOTS) { assert.ok(byId[a] && byId[b], `${a}-${b}`); if (seen.has(a) || seen.has(b)) seen.add(a).add(b); } }
  assert.equal(seen.size, PLACES.length);
});
test('roots join notes a fifth apart and no mushroom is red, which means danger', () => {
  for (const [a, b] of ROOTS) assert.equal(Math.abs(byId[a].k - byId[b].k), 1, `${a}-${b}`);
  for (const p of PLACES) assert.ok(p.hue >= 40 && p.hue <= 300, `${p.id} ${p.hue}`);
});
test('nothing is unlocked, and nothing can be, until the trail wakes the network', () => {
  const s = mem(); assert.equal(readWeb(s).awake, 0); assert.equal(rootPlace('hotel', s), false); assert.equal(standAt({ id: 'hotel', x: 0, z: 0, yaw: 0 }, s), false); assert.deepEqual(readWeb(s).rooted, {});
  wakeWeb(s, 5); assert.deepEqual(Object.keys(readWeb(s).rooted).sort(), [...FIRST].sort());
  assert.equal(rootPlace('hotel', s, 9), true); assert.equal(rootPlace('hotel', s, 10), false); assert.equal(rootPlace('nowhere', s), false); assert.equal(readWeb(s).rooted.hotel, 9);
  wakeWeb(s, 99); assert.equal(readWeb(s).awake, 5, 'waking twice keeps the first night');
});
test('a broken or blocked save reads as asleep instead of failing', () => {
  for (const bad of ['{', '[]', 'null', '7', '{"awake":"yes","rooted":{"hotel":1}}', '{"awake":1,"rooted":[1],"here":{"id":"x"}}']) { const w = readWeb(mem({ [KEY]: bad })); assert.equal(typeof w.rooted, 'object'); assert.equal(w.here, null); }
  const shut = { getItem() { throw Error('no'); }, setItem() { throw Error('no'); } }; assert.equal(readWeb(shut).awake, 0); assert.doesNotThrow(() => wakeWeb(shut));
});
test('ports land on real pages, and world places carry their name', () => {
  const base = 'https://example.org/cymatic/mall-world/';
  for (const p of PLACES) { const u = new URL(portUrl(p.id, base)); assert.ok(u.href.startsWith(base)); if (p.kind === 'world') assert.equal(u.searchParams.get('spore'), p.id); const f = u.pathname.slice('/cymatic/mall-world/'.length); assert.ok(existsSync(new URL(f.endsWith('/') ? f + 'index.html' : f, root)), f); }
  assert.equal(portUrl('nowhere', base), null);
});
test('each scene page carries its mushrooms, and the trail carries the notes', () => {
  for (const [page, id] of [['reaper-chase.html', 'night'], ['reaper-drive.html', 'night'], ['angel-machine.html', 'angel'], ['moon-relay.html', 'relay'], ['lantern-lane-preview.html', 'lantern']]) assert.match(readFileSync(new URL(page, root), 'utf8'), new RegExp(`spore-root\\.js\\?scene=${id}&amp;`), page);
  assert.match(readFileSync(new URL('unreal/mushroom-trail/index.html', root), 'utf8'), /spore-wake\.js/);
});
test('live news follows the other scenes, and floor plans round-trip', () => {
  const s = mem({ 'angel-machine-progress': '{"best":[3,1,0,0,0,0,0,0]}' }); assert.match(sceneNews(s).angel, /^2 of 8/);
  s.setItem('mallworld-progress', '{"reaperChase":"cleared","angelBoss":"defeated"}'); assert.match(sceneNews(s).night, /open/); assert.match(sceneNews(s).angel, /broken/);
  savePlan('hotel', { at: [0, 0], walls: [[0, 0, 1, 1]] }, s); assert.equal(readPlan('hotel', s).walls.length, 1); assert.equal(readPlan('tokyo', s), null);
});
