import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../mall-world/venusfort-game.js';
import * as P from '../mall-world/venusfort-plan.js';
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const all = s => { while (G.coin(s)) G.take(s, G.coin(s).id); return s; };
test('each coin shows at its own hour and turns the sky', () => { const s = G.start(); for (const [i, c] of G.COINS.entries()) { assert.equal(s.hour, i); assert.equal(G.HOURS[i].id, c.id); assert.equal(G.take(s, 'nope'), null); assert.equal(G.take(s, c.id), i === 3 ? 'all' : 'one'); } assert.equal(s.hour, 0); });
test('the way to Las Vegas opens at the Mouth of Truth, with four coins', () => { const s = G.start(); assert.equal(G.mouth(s), 'more'); assert.equal(G.go(s, 'canal'), false); assert.equal(G.toss(s), false); all(s); assert.equal(G.mouth(s), 'open'); assert.equal(G.mouth(s), 'again'); for (const z of ['canal', 'desert', 'tomb']) assert.ok(G.go(s, z)); assert.equal(s.home, false); assert.ok(G.go(s, 'fort')); assert.equal(s.home, true); assert.ok(G.toss(s)); });
test('every step has something to do next, in both languages', () => { const s = G.start(), seen = new Set(); const look = () => { const g = G.goal(s); assert.ok(g.en && g.zh); seen.add(g.en); }; for (let i = 0; i < 4; i++) { look(); G.take(s, G.coin(s).id); } look(); G.mouth(s); look(); for (const z of ['canal', 'desert', 'tomb', 'fort']) { G.go(s, z); look(); } assert.equal(seen.size, 10); });
test('saves come back and broken ones are mended', () => { const m = mem(), s = all(G.start()); G.mouth(s); G.go(s, 'tomb'); G.find(s, 'tut'); G.save(m, s); assert.deepEqual(G.load(m), s); m.setItem(G.KEY, '{"v":1,"coins":2,"open":true,"zone":"tomb","hour":9,"finds":["x","sky","sky"]}'); const b = G.load(m); assert.equal(b.zone, 'fort'); assert.equal(b.open, false); assert.equal(b.hour, 2); assert.deepEqual(b.finds, ['sky']); m.setItem(G.KEY, '['); assert.equal(G.load(m).coins, 0); });
test('eight plaques, sourced, in both languages', () => { const s = G.start(); G.FINDS.forEach((f, i) => { assert.match(f.url, /^https:\/\//); assert.ok(f.en && f.zh && f.date && P.FIND_AT[f.id] && G.ZONES.includes(f.zone)); assert.equal(G.find(s, f.id), i === 7 ? 'all' : 'new'); }); });
const flood = ([x, z, y]) => { const g = .25, key = b => `${Math.round(b.x / g)},${Math.round(b.z / g)},${Math.round(b.y)}`, q = [{ x, z, y }], seen = new Map([[key(q[0]), q[0]]]); while (q.length) { const b = q.pop(); for (const [dx, dz] of [[g, 0], [-g, 0], [0, g], [0, -g]]) { const c = P.step({ ...b }, dx, dz), k = key(c); if (!seen.has(k)) { seen.set(k, c); q.push(c); } } } return [...seen.values()]; };
const near = (pts, x, z, y, r) => pts.some(b => Math.abs(b.y - y) < 1 && Math.hypot(b.x - x, b.z - z) < r);
test('everything can be reached on foot, on all three floors and in Las Vegas', () => {
  const pts = Object.fromEntries(G.ZONES.map(z => [z, flood(P.ARRIVE[z])])); for (const [k, [z, x, zz, y, r]] of Object.entries(P.USE)) assert.ok(near(pts[z], x, zz, y, r), `use ${k}`);
  for (const [k, [x, z, y]] of Object.entries(P.COIN_AT)) assert.ok(near(pts.fort, x, z, y, 1.2), `coin ${k}`); for (const f of G.FINDS) { const [x, z, y] = P.FIND_AT[f.id]; assert.ok(near(pts[f.zone], x, z, y, 1.6), `plaque ${f.id}`); }
  for (const [k, [x, z, y]] of Object.entries(P.ARRIVE)) assert.ok(P.free(x, z, y), `arrive ${k}`); assert.ok(P.free(...[P.RIDE.off[0], P.RIDE.off[1], P.RIDE.off[2]]));
  for (const y of [P.F1, 0, P.F3]) assert.ok(pts.fort.some(b => Math.abs(b.y - y) < .01)); for (const z of G.ZONES) for (const b of pts[z]) assert.equal(P.areaAt(b.x, b.z, b.y)?.zone, z);
});
