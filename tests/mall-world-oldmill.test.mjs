import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../mall-world/oldmill-game.js';
import * as P from '../mall-world/oldmill-plan.js';
import { Walls, inPoly } from '../mall-world/hillsdale-world.js';
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const seven = s => { for (const i of G.IMPRESSIONS) if (i.look) G.perceive(s, i.look, 1); for (const q of [0, 1, 2, 3]) G.walkRing(s, q); return s; };

test('seven impressions, in the report’s words, then the one that was wrong', () => {
  assert.equal(G.NEED, 7); const s = G.start(); let last = [];
  for (const i of G.IMPRESSIONS) if (i.look) last = G.perceive(s, i.look, 1);
  assert.equal(s.step, 'mall'); for (const q of [0, 1, 2]) assert.deepEqual(G.walkRing(s, q), []);
  last = G.walkRing(s, 3); assert.deepEqual(last.map(e => e.type), ['impression', 'eighth']); assert.equal(s.step, 'record');
});
test('a glance isn’t enough, and looking away fades it', () => {
  const s = G.start(); assert.deepEqual(G.perceive(s, 'pool', .5), []); assert.ok(G.progress(s, 'pool') > .5); G.perceive(s, null, 1); assert.equal(G.progress(s, 'pool'), 0);
});
test('the record holds for the seven and contradicts only the eighth', () => {
  const s = seven(G.start()); for (const i of G.IMPRESSIONS) assert.equal(G.strike(s, i.id).type, 'held'); assert.equal(s.misses, 7); assert.equal(s.step, 'record');
  const r = G.strike(s, G.WRONG.id); assert.equal(r.type, 'right'); assert.equal(s.done, true); assert.match(r.text, /00788R001300040001-4/);
});
test('nothing can be struck out before all seven are found', () => { const s = G.start(); assert.equal(G.strike(s, G.WRONG.id).type, 'none'); assert.equal(s.done, false); });
test('saves come back, and broken ones start over', () => {
  const m = mem(), s = seven(G.start()); G.save(m, s); assert.equal(G.load(m).step, 'record');
  m.setItem(G.KEY, '{"v":1,"step":"done","got":["pool","nope"]}'); const b = G.load(m); assert.equal(b.step, 'mall'); assert.deepEqual(b.got, ['pool']); assert.equal(b.done, false);
  m.setItem(G.KEY, 'x'); assert.equal(G.load(m).step, 'mall');
});
test('the footprint is the measured one and sits at the real place', () => {
  const xs = P.OUT.map(p => p[0]), zs = P.OUT.map(p => p[1]); assert.equal(Math.max(...xs) - Math.min(...xs), 102); assert.equal(Math.max(...zs) - Math.min(...zs), 49);
  assert.match(G.fmtLL(G.toLatLon(0, 0)), /37\.40557°N 122\.10693°W/);
});
const W = P.walls(Walls), R = .34;
const walk = (b, to, max = 4000) => { let y = 0; for (let i = 0; i < max; i++) { const d = Math.hypot(to[0] - b.u, to[1] - b.v); if (d < .12) return y; const k = Math.min(.08, d) / d; y = P.step(b, b.u + (to[0] - b.u) * k, b.v + (to[1] - b.v) * k, R, W); } return null; };
const at = (u, v, lvl = 0) => ({ u, v, lvl, stair: null });
test('you can walk the whole ring on both floors', () => { for (const l of [0, 1]) { const b = at(33.2, 11.2, l); for (const p of [[-34, 11.2], [-34, -11.2], [33.2, -11.2], [33.2, 11.2]]) assert.notEqual(walk(b, p), null, `floor ${l} to ${p}`); } });
test('both stairs go up and come back down', () => {
  const a = at(-33.6, 6.7); walk(a, [-23.4, 6.7]); assert.equal(a.lvl, 1); assert.equal(walk(a, [-23.2, 11.2]), P.UP); walk(a, [-23.2, 6.7]); walk(a, [-33.6, 6.7]); assert.equal(a.lvl, 0);
  const b = at(33, -6.7); walk(b, [22.6, -6.7]); assert.equal(b.lvl, 1); assert.equal(walk(b, [22.4, -11.2]), P.UP); walk(b, [22.4, -6.7]); walk(b, [33, -6.7]); assert.equal(b.lvl, 0);
});
test('the footbridge crosses the creek and nothing else does', () => {
  const b = at(-17.5, 6); walk(b, [-17.5, -9.2]); assert.ok(b.v < -9, 'over the bridge'); assert.equal(b.lvl, 0);
  for (const u of [-24, -4, 3, 12, 20, 25]) { const c = at(u, 9); walk(c, [u, -9], 600); assert.ok(!inPoly(c.u, c.v, P.creekEdge(0)), `stays dry at ${u}`); }
});
test('no way out of the building, off the gallery or into a shut shop', () => {
  let s = 9; const rn = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const l of [0, 1]) for (let k = 0; k < 60; k++) { const b = at(33.4, 11.3, l); let a = rn() * 6.28; for (let i = 0; i < 900; i++) { if (rn() < .03) a = rn() * 6.28; P.step(b, b.u + Math.cos(a) * .16, b.v + Math.sin(a) * .16, R, W);
    assert.ok(inPoly(b.u, b.v, P.OUT)); if (Math.abs(b.u) < 33.9) assert.ok(Math.abs(b.v) < 13, 'shop');
    if (b.lvl && !b.stair) assert.ok(b.u < -32 || b.u > 32 || Math.abs(b.v) > 9.5 || P.STAIRS.some(t => b.u >= t.land[0] - .1 && b.u <= t.land[2] + .1), `fell at ${b.u.toFixed(1)},${b.v.toFixed(1)}`); } }
});
test('seven file cards, each with a source, a place on the wall and both languages', async () => {
  const F = await import('../mall-world/oldmill-files.js'); assert.equal(F.CARDS.length, 7); assert.equal(P.FILES.u.length, 7); assert.equal(new Set(F.CARDS.map(c => c.id)).size, 7);
  for (const c of F.CARDS) { assert.match(c.url, /^https:\/\//); for (const a of c.also || []) assert.ok(a.length === 3 && /^https:/.test(a[2])); assert.ok(c.ref && c.date && c.title && c.zhTitle && c.body && c.zh, c.id); assert.equal(!!c.list, !!c.zhList); if (c.list) assert.equal(c.list.length, c.zhList.length); }
  const s = G.start(); F.CARDS.forEach((c, i) => assert.equal(F.read(s, c.id), i === 6 ? 'all' : 'new')); assert.equal(F.read(s, 'memo'), null); assert.equal(F.read(s, 'nope'), null);
  const m = mem(); m.setItem(G.KEY, '{"v":1,"step":"mall","got":[],"files":["memo","memo","zzz"]}'); assert.deepEqual(G.load(m).files, ['memo']);
});
test('tables and planters stay clear of the water, the stairs, the bridge and the walk', () => {
  for (const [u, v] of P.TABLES) { assert.ok(!inPoly(u, v, P.creekEdge(1.9)), `table ${u},${v} in the planting`); assert.ok(!P.stairAt(u, v) && !P.onBridge(u, v, 1), `table ${u},${v}`); assert.ok(Math.abs(v) < 9.5 && Math.hypot(u - P.WAGON.u, v - P.WAGON.v) > 2.8, `table ${u},${v} wagon`); }
  for (const [u, v] of P.PLANTERS) assert.ok(inPoly(u, v, P.OUT) && Math.hypot(u - P.DIRECTORY.u, v - P.DIRECTORY.v) > 2, `planter ${u},${v}`);
  for (const u of P.FILES.u) { const b = at(45, 17); walk(b, [u, 13.6]); assert.ok(Math.hypot(b.u - u, b.v - 13.6) < .2, `card at ${u} can be reached`); }
});
