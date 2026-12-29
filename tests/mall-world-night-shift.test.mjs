// Night Shift's rules, driven the way a player drives: a little autopilot holds the same stick and buttons.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../mall-world/night-shift-game.js';
const H = 1 / 30, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const run = (g, secs, c) => { for (let t = 0; t < secs; t += H) g.step(H, typeof c === 'function' ? c() : c); };
const face = (g, yaw, n = 200) => { while (n-- > 0 && Math.abs(wrap(yaw - g.s.yaw)) > .02) g.step(H, { turn: Math.max(-1, Math.min(1, wrap(yaw - g.s.yaw) * 4)) }); };
const to = (g, x, z, near = .15, n = 1500) => { while (n-- > 0 && Math.hypot(x - g.s.x, z - g.s.z) > near) { const a = wrap(Math.atan2(x - g.s.x, z - g.s.z) - g.s.yaw); g.step(H, { turn: Math.max(-1, Math.min(1, a * 4)), go: Math.abs(a) < .3 ? Math.min(1, Math.hypot(x - g.s.x, z - g.s.z)) : 0 }); } return n > 0; };
const lift = (g, h, n = 400) => { while (n-- > 0 && Math.abs(g.s.lift - h) > .03) g.step(H, { fork: Math.sign(h - g.s.lift) }); };
const back = (g, s = 1.6) => run(g, s, { go: -1 });
function deliver(g, j) {
  assert.ok(to(g, j.from[0], 2.6), 'reaches the line-up spot'); face(g, 0); run(g, 3, { go: .5 }); lift(g, .5); assert.equal(g.s.load, j.id, 'picked up ' + j.id); back(g, 2);
  if (!j.to.y) { assert.ok(to(g, 3.2, -5.6), 'crosses the floor'); face(g, Math.PI / 2); run(g, 4, () => ({ go: G.forks(g.s)[0] < j.to.x - .1 ? .5 : 0 })); lift(g, G.LOW); }
  else { assert.ok(to(g, j.to.x, -3.6), 'faces the rack'); face(g, Math.PI); lift(g, j.to.y + .3); run(g, 4, () => ({ go: G.forks(g.s)[1] > j.to.z + .05 ? .5 : 0 })); run(g, 2, { fork: -1 }); }
  assert.equal(g.s.load, null, 'set down ' + j.id); assert.ok(g.s.pallets.find(p => p.id === j.id).done, j.id + ' is where it goes'); back(g, 2.2); lift(g, G.LOW);
}
test('the whole shift can be driven, and it ends in the alarm', () => { const g = G.createShift(); for (const j of G.JOBS) deliver(g, j); assert.equal(g.s.phase, 'alarm'); assert.ok(g.take().some(e => e.type === 'alarm')); });
test('forks held high hit the boxes instead of going under them', () => { const g = G.createShift(); to(g, 0, 2.4); face(g, 0); lift(g, .7); run(g, 3, { go: .6 }); assert.ok(g.take().some(e => e.type === 'bump' && e.what === 'high')); assert.equal(g.s.load, null); });
test('a load meets the shelf edge if it is too low', () => { const g = G.createShift(), j = G.JOBS[1]; to(g, 0, 2.6); face(g, 0); run(g, 3, { go: .5 }); lift(g, .5); back(g, 2); to(g, j.to.x, -3.6); face(g, Math.PI); run(g, 3, { go: .8 }); assert.ok(g.take().some(e => e.what === 'shelf')); assert.ok(G.forks(g.s)[1] > G.RACK.z1); });
const chase = (g, max = 60) => { for (let t = 0; t < max && g.s.phase === 'hunt'; t += H) { const q = g.s.glitch, a = wrap(Math.atan2(q.x - g.s.x, q.z - g.s.z) - g.s.yaw); g.step(H, { turn: Math.max(-1, Math.min(1, a * 4)), go: Math.abs(a) < .35 ? (q.dazed > 0 || q.seen > .1 ? 1 : .6) : 0, fork: g.s.lift > .1 ? -1 : 0 }); } return g.s.phase; };
test('headlights stop it, the forks pick it up, and it goes out with the truck', () => {
  const g = G.createShift(); g.skipTo('hunt'); assert.equal(chase(g), 'held'); assert.ok(g.take().some(e => e.type === 'dazed')); lift(g, 1.3); assert.equal(g.s.phase, 'held');
  assert.ok(to(g, 6.5, 1), 'back to the bay'); face(g, Math.PI / 2); run(g, 6, () => ({ go: g.s.x < 12 ? .8 : 0 })); run(g, 2, { fork: -1 }); assert.equal(g.s.phase, 'leave'); run(g, 5, () => ({ go: -1 })); assert.equal(g.s.phase, 'done');
});
test('carried low it works itself loose', () => { const g = G.createShift(); g.skipTo('hunt'); chase(g); run(g, G.GLITCH.loose + .3, {}); assert.equal(g.s.phase, 'hunt'); assert.ok(g.take().some(e => e.type === 'loose')); });
test('left alone it only ever reaches the office door, never the office, and then the fight starts again', () => {
  const g = G.createShift(), O = G.OFFICE; g.skipTo('hunt'); g.s.x = 0; g.s.z = -5; let door = false; for (let t = 0; t < 60 && g.s.phase === 'hunt'; t += H) { g.step(H, {}); const q = g.s.glitch; assert.ok(!(q.x < O.x1 && q.z > O.z0 && q.z < O.z1), 'inside the office'); assert.ok(Math.hypot(q.x - O.sonny[0], q.z - O.sonny[1]) > 1.2, 'too close to Sonny'); door ||= q.door > 0; }
  assert.ok(door); assert.equal(g.s.phase, 'again'); run(g, 3, {}); assert.equal(g.s.phase, 'hunt'); assert.equal(g.s.tries, 1);
});
test('nothing drives through a wall', () => { const g = G.createShift(); let k = 1; for (let i = 0; i < 6000; i++) { k = k * 16807 % 2147483647; g.step(H, { go: k % 5 > 1 ? 1 : -1, turn: Math.sin(i / 37), fork: Math.sin(i / 90) }); const [fx, fz] = G.forks(g.s); assert.ok(g.s.x > G.ROOM.x0 && g.s.x < G.ROOM.x1 && fz > G.ROOM.z0 - .1 && fz < G.ROOM.z1 && fx > G.ROOM.x0, `${g.s.x} ${g.s.z}`); } });
test('the save keeps the best of each', () => { const m = new Map(), st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; G.save(st, { time: 200, stars: 3 }); G.save(st, { time: 260, stars: 1 }); assert.deepEqual(G.load(st), { won: true, best: 200, stars: 3 }); });
const drop = (id, slot, y, off, yaw) => { const g = G.createShift(); g.s.load = id; g.s.yaw = Math.PI + yaw; g.s.lift = y + .4; g.s.x = slot + off - Math.sin(g.s.yaw) * G.REACH; g.s.z = -8.05 - Math.cos(g.s.yaw) * G.REACH; run(g, 1.5, { fork: -1 }); return g; };
const moves = g => { const a = [g.s.x, g.s.z, g.s.yaw]; run(g, 1.2, { go: -1 }); return Math.hypot(g.s.x - a[0], g.s.z - a[1]) + Math.abs(wrap(g.s.yaw - a[2])); };
test('however a pallet is set on a shelf, she can back away from it', () => { for (const id of ['toys', 'caps', 'squish']) for (const slot of [-1.6, 1.6]) for (const y of G.RACK.levels) for (const off of [-.7, -.4, 0, .4, .7]) for (const yaw of [-.6, -.42, -.2, 0, .2, .42, .6]) { const g = drop(id, slot, y, off, yaw); assert.ok(moves(g) > .5, `${id} ${slot} ${y} ${off} ${yaw} load ${g.s.load}`); } });
test('a slot holds one pallet', () => { const g = drop('caps', -1.6, 1.25, 0, 0); assert.equal(g.s.load, null); Object.assign(g.s, { left: null, load: 'squish', x: -.9, yaw: Math.PI, z: -8.05 + G.REACH, lift: 1.7, v: 0, quiet: 0 }); g.take(); run(g, 1.5, { fork: -1 }); assert.equal(g.s.load, 'squish'); assert.ok(g.take().some(e => e.what === 'full')); assert.ok(moves(g) > .5); });
test('a pallet is never let down through the edge of a shelf', () => { for (let z = -7.45; z < -6.85; z += .1) { const g = G.createShift(); Object.assign(g.s, { load: 'toys', yaw: Math.PI, x: 0, z: z + G.REACH, lift: 1.7 }); run(g, 2, { fork: -1 }); assert.equal(g.s.load, 'toys', 'at ' + z); assert.ok(moves(g) > .5); } });
test('nothing gets picked up in the fight but the W4TCHER', () => { const g = G.createShift(); g.skipTo('hunt'); const p = g.s.pallets[0]; Object.assign(g.s, { x: p.x, z: p.z - G.REACH, yaw: 0, lift: G.LOW }); run(g, .4, { fork: 1 }); assert.equal(g.s.load, null); });
test('hours of careless driving never leave her stuck', () => { for (let seed = 1; seed < 40; seed++) { const g = G.createShift(); let k = seed * 7919, c = {}; const r = () => (k = k * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 4000 && g.s.phase === 'shift'; i++) { if (i % 20 === 0) c = { go: r() * 2.4 - 1.1, turn: r() < .5 ? 0 : r() * 2 - 1, fork: r() < .5 ? 0 : r() < .5 ? 1 : -1 }; g.step(H, c);
  if (i % 400 === 399) { const snap = JSON.stringify(g.s); let best = 0; for (const go of [1, -1]) for (const turn of [0, 1, -1]) for (const fork of [0, 1, -1]) { Object.assign(g.s, JSON.parse(snap)); const a = [g.s.x, g.s.z, g.s.yaw]; run(g, 1.5, { fork }); run(g, 1.5, { go, turn }); best = Math.max(best, Math.hypot(g.s.x - a[0], g.s.z - a[1]) + Math.abs(wrap(g.s.yaw - a[2]))); } Object.assign(g.s, JSON.parse(snap)); assert.ok(best > .3, `seed ${seed} step ${i} ${snap}`); } } } });
test('skipping to the truck is marked, so it never counts as a shift', () => { const g = G.createShift(); assert.equal(g.s.skipped, false); g.skipTo('alarm'); assert.equal(g.s.skipped, true); });
