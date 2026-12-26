import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../mall-world/fordcity-game.js';
import * as P from '../mall-world/fordcity-plan.js';
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const pass = s => { while (!s.tested) assert.notEqual(G.hear(s, s.ears[s.beep]), 'again'); return s; };
test('the hearing test always points at the one real exit', () => {
  for (let k = 1; k < 300; k++) { const s = pass(G.start(k)); const hit = G.EXITS.filter(e => s.lights[e.id] === G.clue(s)); assert.equal(hit.length, 1); assert.equal(hit[0].id, s.answer); assert.ok(s.ears.includes('L') && s.ears.includes('R')); assert.equal(G.leave(s, s.answer).type, 'out'); }
});
test('a wrong ear only repeats the beep', () => { const s = G.start(4), w = s.ears[0] === 'L' ? 'R' : 'L'; assert.equal(G.hear(s, w), 'again'); assert.equal(s.beep, 0); });
test('wrong exits slip through every decade and deal again; no way to lose', () => {
  const s = G.start(7), eras = []; for (let i = 0; i < 8; i++) { pass(s); const w = G.EXITS.find(e => e.id !== s.answer).id, r = G.leave(s, w); assert.equal(r.type, 'back'); assert.equal(s.tested, false); eras.push(r.era.id); }
  assert.deepEqual(eras.slice(0, 4), ['1988', '1970', '1943', '2023']); assert.equal(s.tries, 8); assert.equal(s.step, 'in');
});
test('decades open up only after you get out', () => { const s = G.start(2); assert.equal(G.visit(s, 3), false); G.leave(s, s.answer); assert.equal(G.visit(s, 3), true); assert.equal(s.era, 3); assert.equal(G.visit(s, 9), false); assert.deepEqual(G.leave(s, 'plant'), { type: 'out', again: true }); });
test('every answer turns up', () => { const seen = new Set(); for (let k = 0; k < 60; k++) seen.add(G.start(k * 991).answer); assert.equal(seen.size, 4); });
test('saves come back and broken ones are mended', () => {
  const m = mem(), s = G.start(5); G.find(s, 'blast'); G.save(m, s); assert.deepEqual(G.load(m), s);
  m.setItem(G.KEY, 'x'); assert.equal(G.load(m).step, 'in'); m.setItem(G.KEY, '{"v":1,"seed":3,"step":"in","era":44,"finds":["open","open","no"],"lights":{"plant":2}}'); const b = G.load(m); assert.equal(b.era, 0); assert.deepEqual(b.finds, ['open']); assert.equal(new Set(Object.values(b.lights)).size, 4);
});
test('eight plaques, each sourced and in both languages', () => { assert.equal(G.FINDS.length, 8); const s = G.start(1); G.FINDS.forEach((f, i) => { assert.match(f.url, /^https?:\/\//); assert.ok(f.en && f.zh && f.date && P.FIND_AT[f.id]); assert.equal(G.find(s, f.id), i === 7 ? 'all' : 'new'); }); });
// flood the walkable plan from the start and see what can be reached on foot
const flood = out => { const g = .25, key = b => `${Math.round(b.x / g)},${Math.round(b.z / g)},${Math.round(b.y)}`, q = [{ x: 1, z: -13, y: 0 }], seen = new Map([[key(q[0]), q[0]]]); while (q.length) { const b = q.pop(); for (const [dx, dz] of [[g, 0], [-g, 0], [0, g], [0, -g]]) { const c = P.step({ ...b }, dx, dz, out), k = key(c); if (!seen.has(k)) { seen.set(k, c); q.push(c); } } } return [...seen.values()]; };
const near = (pts, [x, z, y], r) => pts.some(b => Math.abs(b.y - y) < 1 && Math.hypot(b.x - x, b.z - z) < r);
test('everything can be reached on foot, and the lot only once you’re out', () => {
  const inside = flood(false); for (const [k, u] of Object.entries(P.USE)) assert.ok(near(inside, u, u[3]), `use ${k}`); for (const [k, f] of Object.entries(P.FIND_AT)) assert.ok(near(inside, f, 1.7), `plaque ${k}`);
  assert.ok(!inside.some(b => b.x < P.KIOSK.x0)); assert.ok(flood(true).some(b => b.x < -50));
  for (const b of inside) assert.ok(P.areaAt(b.x, b.z, b.y, false), 'left the building');
});
test('the tunnel is the measured length south of the stairs', () => assert.equal(P.SOUTH_Z - P.LOT_Z, 71));
