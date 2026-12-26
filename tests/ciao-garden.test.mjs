import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as G from '../mall-world/garden-game.js';
const read = f => readFile(new URL(`../${f}`, import.meta.url), 'utf8'), links = s => [...s.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m => m[1]);
const garden = await read('mall-world/ciao-garden.html'), js = await read('mall-world/garden.js'), table = await read('mall-world/garden-table.html'), words = await read('mall-world/garden-table.js');
const hatchAll = s => { const got = []; while (s.eggs.length) got.push(G.warm(s, s.eggs[0].id, G.WARM + .1)); return got; };
test('an egg hatches when it is held, and only then', () => {
  const s = G.start(); assert.ok(s.eggs.length >= 1); const id = s.eggs[0].id; assert.equal(G.warm(s, id, G.WARM / 2), null); G.cool(s, id, .5); assert.ok(s.eggs[0].warm >= 0);
  const p = G.warm(s, id, G.WARM); assert.ok(G.KINDS.includes(p.kind)); assert.ok(p.name); assert.ok(!s.eggs.some(e => e.id === id)); assert.ok(s.pals.includes(p));
});
test('which creature hatches is a surprise, and all four turn up', () => {
  const seen = new Set(); for (let i = 0; i < 80; i++) for (const p of hatchAll(G.start())) seen.add(p.kind); assert.deepEqual([...seen].sort(), [...G.KINDS].sort());
});
test('fruit is used up when it is eaten, and only ever adds', () => {
  const s = G.start(), [p] = hatchAll(s);
  for (const [k, f] of Object.entries(G.FRUIT)) { s.fruit[k] = 1; const was = { ...p }; assert.ok(G.feed(s, p.id, k)); assert.equal(s.fruit[k], 0); assert.ok(p[f.trait] > was[f.trait], k); for (const t of G.TRAITS) assert.ok(p[t] >= was[t] && p[t] <= 1); assert.ok(!G.feed(s, p.id, k), 'none left'); assert.equal(s.fruit[k], 0); }
});
test('caring brings more eggs, up to a full garden, and nobody ever leaves', () => {
  const s = G.start(); let most = 0; for (let i = 0; i < 900; i++) { hatchAll(s); assert.ok(s.pals.length >= most); most = s.pals.length; G.pet(s, s.pals[i % s.pals.length].id); } assert.equal(most, G.MAX); assert.equal(new Set(s.pals.map(p => p.id)).size, G.MAX);
});
test('changing a name goes round, so a name she liked comes back', () => {
  const s = G.start(), [p] = hatchAll(s), first = p.name; let n = 0; do { G.rename(s, p.id); n++; } while (p.name !== first && n < 60); assert.equal(p.name, first); assert.ok(n > 10 && n < 60);
});
test('a saved garden comes back, and a damaged save starts a new one', () => {
  const m = new Map(), store = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; const s = G.start(); hatchAll(s); G.save(s, store); assert.deepEqual(G.load(store).pals, JSON.parse(JSON.stringify(s.pals))); m.set(G.KEY, '{oops'); assert.ok(G.load(store).eggs.length);
});
test('walking stays on the island and out of the pond', () => {
  let p = { x: 0, z: 5 }; for (const [x, z] of [[40, 0], [-40, 3], [0, 40], [G.POND.x, G.POND.z], [G.TABLE.x, G.TABLE.z]]) { let q = { ...p }; for (let i = 0; i < 400; i++) { const d = Math.hypot(x - q.x, z - q.z) || 1, r = G.walk(q.x, q.z, (x - q.x) / d * .1, (z - q.z) / d * .1); q = Array.isArray(r) ? { x: r[0], z: r[1] } : r; assert.ok(!G.blocked(q.x, q.z), `${q.x} ${q.z}`); } }
});
test('the garden only leads back where you came from, to its table, and to the desk', () => {
  for (const l of links(garden)) assert.ok(['../furby-hub/', '../home.html'].includes(l), l); for (const l of links(table)) assert.ok(['ciao-garden.html', '../home.html'].includes(l), l);
  assert.deepEqual([...js.matchAll(/location\.href = '([^']+)'/g)].map(m => m[1]), ['garden-table.html']); assert.ok(!table.includes('research-session'));
});
test('the words suit a child, and no real child is named', () => {
  const seen = [garden, table, js, words].map(s => s.replace(/<!--[\s\S]*?-->/g, '').split('\n').filter(l => !l.trim().startsWith('//')).join('\n')).join('\n').toLowerCase();
  for (const w of ['spirit', 'séance', 'cia ', 'intelligence', 'w4tchers', 'remote view', 'coco', 'your mom', 'chao', 'chou']) assert.ok(!seen.includes(w), w);
});
test('every line the letter table says has a version here', async () => {
  const { SAY, line } = await import('../mall-world/garden-table.js'), room = await read('mall-world/edelweiss.js');
  for (const k of Object.keys(SAY)) assert.ok(room.includes(k), `the room no longer says: ${k}`); for (const m of room.matchAll(/\b(?:say|shout)\('([^']+)'/g)) assert.ok(SAY[m[1]], `no version for: ${m[1]}`);
  assert.equal(line('It spelled LISTEN. Now the notebook.'), 'You got LISTEN! Now let’s draw.'); assert.match(words, /'mw-edelweiss': SAVE, 'mw-edelweiss-views': SAVE_VIEWS/);
});
test('there are three ways in', async () => {
  assert.ok((await read('furby-hub/index.html')).includes('ciao-garden.html?from=hub')); assert.ok((await read('mall-world/spore-web.js')).includes('ciao-garden.html?from=map')); assert.ok((await read('mall-world/daycare.html')).includes('ciao-garden.html?from=daycare'));
});
