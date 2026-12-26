import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../mall-world/fordcity-plan.js';
import * as M from '../mall-world/fordcity-watch.js';
import * as C from '../mall-world/cure.js';
const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; }, D = P.DOWN, run = (x, s, p, o) => { for (let i = 0; i < s * 30; i++) x.step(1 / 30, p, o); };
const only = (id, o) => { const x = M.createWatch({ seed: 3 }); x.w.guards = x.w.guards.filter(g => g.id === id); Object.assign(x.w.guards[0], { wait: 0, ...o }); return x; };
test('every patrol, booth and file can be reached on foot', () => {
  for (const g of M.GUARDS) g.path.forEach((q, i) => { const n = g.path[(i + 1) % g.path.length]; assert.ok(P.free(q[0], q[1], D, false), g.id + i); assert.ok(M.way(q[0], q[1], n[0], n[1]), g.id + i); });
  for (const h of P.HIDES) assert.ok(M.way(0, 5, h[2], h[3]) && P.free(h[2], h[3], D, false)); for (const f of M.INTEL) assert.ok(M.way(0, 5, ...f.at)); for (const k of ['sports', 'service', 'plant']) assert.ok(M.way(0, 5, P.USE[k][0], P.USE[k][1]), k);
});
test('nobody sees through a wall, a post or a photo booth, or from behind', () => {
  assert.equal(M.clear(0, 30, 0, 38), true); assert.equal(M.clear(16, 40, 0, 40), false); assert.equal(M.clear(-3.6, 30, -3.6, 34), false); assert.equal(M.clear(3.95, 26, 3.95, 32), false);
  const x = only('north', { x: 0, z: 20, yaw: 0, wait: 1e6 }), g = x.w.guards[0]; assert.ok(x.sees(g, { x: 0, z: 26, y: D }) > .3); assert.equal(x.sees(g, { x: 0, z: 14, y: D }), 0); assert.equal(x.sees(g, { x: 0, z: 26, y: 0 }), 0); assert.equal(x.sees(g, { x: 0, z: 40, y: D }), 0);
});
test('standing in his light gets you scanned; hiding in time does not', () => {
  const me = { x: 0, z: 27, y: D }, a = only('north', { x: 0, z: 20, yaw: 0, wait: 1e6 }); run(a, 9, me); assert.ok(a.w.caught); assert.ok(a.take().some(e => e.type === 'spotted'));
  const b = only('north', { x: 0, z: 14, yaw: 0 }), h = P.HIDES[1]; b.hide(1, me); run(b, 40, { x: h[2], z: h[3], y: D }); assert.equal(b.w.caught, null); assert.equal(b.w.seen, 0);
  const c = only('north', { x: 1, z: 25, yaw: 0, st: 'chase', seeing: true }); c.hide(1, me); run(c, 6, { x: h[2], z: h[3], y: D }); assert.ok(c.w.caught, 'he watched you go in');
});
test('a coin pulls him over, he gives up, and you only have three', () => {
  const x = only('north', { x: 0, z: 34, yaw: 0, wait: 1e6 }), me = { x: -1, z: 21, y: D }; assert.ok(x.toss(me, Math.PI)); const q = x.w.noise.at, g = x.w.guards[0]; run(x, 7, { ...me, y: 0 }); assert.ok(Math.hypot(g.x - q[0], g.z - q[1]) < 1.5); run(x, 9, { ...me, y: 0 }); assert.equal(g.st, 'patrol'); x.toss(me, 0); x.toss(me, 0); assert.equal(x.toss(me, 0), null); x.refill(); assert.ok(x.toss(me, 0));
});
test('running is heard, walking is not, and nobody is there once you are out', () => { const me = { x: 0, z: 15, y: D }, a = only('north', { x: 0, z: 22, yaw: 0, wait: 1e6 }), b = only('north', { x: 0, z: 22, yaw: 0, wait: 1e6 }); run(a, 1, me); run(b, 1, me, { loud: true }); assert.equal(a.w.guards[0].st, 'patrol'); assert.notEqual(b.w.guards[0].st, 'patrol'); a.w.on = false; run(a, 5, { x: 0, z: 24, y: D }); assert.equal(a.w.level, 0); });
test('it can be done: there is always a moment to slip past each man', () => { for (const g of M.GUARDS) { const x = only(g.id, {}), q = g.path[0]; let away = 0; for (let i = 0; i < 60 * 30; i++) { x.step(1 / 30, { x: 0, z: -12, y: 0 }); const k = x.w.guards[0]; if (!x.sees(k, { x: q[0], z: q[1], y: D })) away++; } assert.ok(away > 60 * 30 * .4, g.id); } });
test('four files here and one line at the mill make the whole cure, kept across levels', () => {
  const m = mem(), s = { intel: [] }; assert.equal(M.INTEL.length, 4); M.INTEL.forEach((f, i) => { assert.ok(f.en && f.zh && f.tag && f.zhTag); assert.equal(M.take(s, f.id, m), i === 3 ? 'all' : 'new'); }); assert.equal(M.take(s, 'tone', m), null); assert.match(M.INTEL.find(f => f.id === 'mill').en, /mill/); assert.equal(C.found(m).length, 4); assert.ok(C.add(m, 'creek')); assert.equal(C.add(m, 'creek'), false); assert.equal(C.found(m).length, C.LINES.length); m.setItem(C.KEY, '{bad'); assert.deepEqual(C.found(m), []); assert.deepEqual(M.clean(['tone', 'tone', 'x']), ['tone']);
});
