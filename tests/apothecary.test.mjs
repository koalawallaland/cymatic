import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GROUPS, PLANTS, STONES, HITS, inGroup, nearest } from '../apothecary/remedies.js';
import { jar } from '../apothecary/art.js';
const html = fs.readFileSync(new URL('../apothecary/index.html', import.meta.url), 'utf8');
test('every jar and stone is complete in both languages and draws', () => {
  for (const p of [...PLANTS, ...STONES]) { for (const k of ['en', 'zh', 'say', 'sayZh', 'la']) assert.ok(p[k], `${p.id} ${k}`); assert.match(p.sayZh, /[一-鿿]/); }
  for (const p of PLANTS) { const s = jar(p); assert.ok(!/NaN|undefined/.test(s), p.id); assert.equal(!!p.now, !!p.nowZh); }
  assert.equal(new Set([...PLANTS, ...STONES].map(p => p.id)).size, PLANTS.length + STONES.length);
});
test('poisons carry a warning and sit in the Never touch drawer', () => {
  const bad = PLANTS.filter(p => p.poison); assert.equal(bad.length, 5);
  for (const p of bad) assert.ok(p.now && p.g.includes('poison'), p.id);
  assert.deepEqual(inGroup('poison').map(p => p.id), bad.map(p => p.id));
});
test('anything risky says why, with a source',()=>{for(const p of PLANTS)if(p.warn)assert.ok(p.now&&p.u,p.id);assert.deepEqual(PLANTS.filter(p=>p.warn).map(p=>p.id),['rue','wormwood','mugwort','poppy']);});
test('filters all hold something and only known groups are used', () => {
  const ids = GROUPS.map(g => g[0]); for (const g of ids) assert.ok(inGroup(g).length, g);
  for (const p of PLANTS) for (const g of p.g) assert.ok(ids.includes(g));
});
test('the sun finds each stone at its own hour', () => { for (const s of STONES) if (s.h !== undefined) assert.equal(nearest(s.h).id, s.id); });
test('the counts on the page match the cabinet', () => {
  assert.equal(PLANTS.length, 27); assert.equal(STONES.length, 12);
  assert.match(html, /27 plants and 12 stones/); assert.match(html, /27 種植物和 12 顆寶石/);
  assert.equal(HITS.claims - HITS.matched, 182);
});
