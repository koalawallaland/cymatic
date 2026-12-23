import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../mall-world/heist-rules.js';
const seeded = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const far = w => { w.guards.length = 0; w.cams.forEach(c => c.blind = true); w.drone.down = w.drone.landed = true; return w; };
// walk a list of points; returns every event seen
function go(w, pts, opt = {}) { const out = []; for (const [x, z] of pts) { let n = 0; while (Math.hypot(w.p.x - x, w.p.z - z) > .25 && w.state === 'play' && n++ < 1500) { const dx = x - w.p.x, dz = z - w.p.z, d = Math.hypot(dx, dz); out.push(...w.step(1 / 30, { x: dx / d, z: dz / d, ...opt })); } assert.ok(n < 1500 || w.state !== 'play', `stuck on the way to ${x},${z} at ${w.p.x.toFixed(1)},${w.p.z.toFixed(1)}`); } return out; }
const aim = (o, t) => { const d = [t.x - o[0], t.y - o[1], t.z - o[2]], L = Math.hypot(...d), T = L / H.SPEED; d[1] += .5 * H.DROP * T * T; const M = Math.hypot(...d); return d.map(v => v / M); };
const settle = (w, n = 40) => { const e = []; for (let i = 0; i < n; i++) e.push(...w.step(1 / 60)); return e; };

test('all patrol stops, posts and the exit can be walked to', () => {
  for (const g of H.GUARDS) g.path.forEach(([x, z], i) => { assert.ok(H.walkable(x, z), `${g.id} stop ${i} is inside something`); const n = g.path[(i + 1) % g.path.length]; assert.ok(H.findPath(x, z, n[0], n[1]).length, `${g.id} cannot get from stop ${i}`); });
  assert.ok(H.findPath(8, 13.6, 7, 33).length, 'a guard can climb to the mezzanine');
  assert.ok(H.findPath(8, 13.6, H.EXIT.x, H.EXIT.z).length);
});
for (const [name, pts] of Object.entries({
  stair: [[7, 30], [2.5, 30], [2.5, 21], ['use'], [2.5, 5.7], [6, 6.4], [14.6, 6.4], [14.8, 3.6], ['use'], [17, 3.6], [18.6, 3.6]],
  belt: [[7, 32.6], [22, 32.6], [28, 33.4], [38, 33.4], [42, 30], [42, 25], ['crouch'], [38, 24], [38, 7], [36.4, 5], [31, 5.6], ['use'], [29, 5.6], [26.4, 5.8], [18.9, 5.8], [18.8, 3.5]],
})) test(`you can get in by ${name} and out at the gate`, () => {
  const w = far(H.createHeist({ rand: seeded() })); let crouch = false;
  for (const p of pts) { if (p[0] === 'use') { assert.ok(w.near(), 'nothing to use'); w.use(); settle(w); } else if (p[0] === 'crouch') crouch = true; else go(w, [p], { crouch }); }
  assert.equal(w.way, name); assert.equal(w.near().kind, 'prize'); w.use(); assert.ok(w.prize && w.shutter);
  go(w, [[18.8, 5.8], [29, 5.6]]); if (w.doors[4].open < .8) { w.use(); settle(w); } go(w, [[31, 5.6], [32, 4], [38.4, 4], [39, 6.6]]); w.use(); settle(w); go(w, [[41.4, 6.6], [44, 4], [44, 1.6]]); assert.equal(w.near().kind, 'exit'); w.use(); assert.equal(w.state, 'won');
});
test('the front door opens only when its sensor is painted', () => {
  const w = far(H.createHeist({ rand: seeded() })); go(w, [[8, 30], [13, 30.6], [24, 30], [24, 17], [23.5, 11]]); assert.equal(w.near().kind, 'locked'); w.use(); settle(w); assert.ok(w.doors[2].open < .1);
  go(w, [[23.5, 15]]); const o = [w.p.x, 1.6, w.p.z]; assert.ok(w.fire(o, aim(o, H.SENSOR))); settle(w); assert.ok(w.sensor && w.doors[2].open > .9); go(w, [[23.5, 8.6]]);
});
test('from the mezzanine, paint blinds both hall cameras and puts out a lamp', () => {
  const w = far(H.createHeist({ rand: seeded() })); w.cams.forEach(c => c.blind = false); go(w, [[7, 30], [13.2, 29]]); const eye = () => [w.p.x, w.p.y + 1.58, w.p.z];
  for (const i of [0, 1]) { const c = w.cams[i]; w.fire(eye(), aim(eye(), c)); settle(w); assert.ok(c.blind, `camera ${i}`); }
  const b = w.lightAt(8, 15.6); w.fire(eye(), aim(eye(), H.LAMPS[0])); settle(w); assert.ok(w.lightAt(8, 15.6) < b - .5); assert.equal(w.shots, H.SHOTS - 3);
});
test('a shot at a person is refused, and no shot can touch one', () => {
  const w = H.createHeist({ rand: seeded() }), g = w.guards[0]; w.p.x = 8; w.p.z = 29; const o = [8, 5.58, 29], d = aim(o, { x: g.x, y: g.y + 1.2, z: g.z }); const n = w.shots; assert.equal(w.fire(o, d), false); assert.equal(w.shots, n); assert.ok(!('hp' in g));
});
test('light, not distance alone, is what gives you away', () => {
  const at = (x, z, crouch) => { const w = H.createHeist({ rand: seeded() }); const g = w.guards[0]; w.guards = w.guards.filter(q => q === g); w.cams.forEach(c => c.blind = true); w.drone.down = w.drone.landed = true; Object.assign(g, { x: 8, z: 12.6, yaw: 0, wait: 99, path: [[8, 12.6, 99, 0]] }); Object.assign(w.p, { x, z, y: 0 }); for (let i = 0; i < 60; i++) w.step(1 / 60, { crouch }); return g.sus; };
  assert.ok(at(8, 17.2) > .5, 'under the lamp'); const w = H.createHeist(); w.lampsOff.add(0); assert.ok(w.lightAt(8, 17.2) < .25);
  assert.ok(at(12.2, 25.8, true) < .05, 'crouched in the dark behind the seats');
});
test('a guard hears a racket, goes to look, and gives up', () => {
  const w = H.createHeist({ rand: seeded() }); w.cams.forEach(c => c.blind = true); w.drone.down = w.drone.landed = true; const g = w.guards[0]; w.makeNoise(15.2, 12.8, 14, 'loud'); assert.equal(g.st, 'look'); let near = 99; for (let i = 0; i < 60 * 45; i++) { w.step(1 / 60); near = Math.min(near, Math.hypot(g.x - 15.2, g.z - 12.8)); } assert.ok(near < 2.2, near); assert.ok(['patrol', 'return'].includes(g.st), g.st);
});
test('being caught returns the pass, keeps your paint, and wakes you upstairs', () => {
  const w = H.createHeist({ rand: seeded() }); const g = w.guards[0]; w.cams[0].blind = true; w.prize = true; Object.assign(w.p, { x: g.x, z: g.z + 1.2, y: 0 }); g.sus = 1; for (let i = 0; i < 200 && w.state === 'play'; i++) w.step(1 / 60); assert.equal(w.state, 'caught'); w.wake(); assert.equal(w.state, 'play'); assert.equal(w.p.y, H.MEZZ); assert.ok(!w.prize && w.cams[0].blind);
});
test('standing still upstairs at the start is safe for three minutes', () => { const w = H.createHeist({ rand: seeded() }); for (let i = 0; i < 60 * 180; i++) w.step(1 / 60, {}); assert.equal(w.spotted + w.alarms, 0); assert.equal(w.state, 'play'); });
test('they post a guard on the way in you repeat', () => {
  assert.equal(H.predict({ stair: 1 }), null); assert.equal(H.predict({ stair: 2 }), 'stair'); assert.equal(H.predict({ stair: 1 }, 60), 'stair'); assert.equal(H.predict({ stair: 2, belt: 2 }), null);
  const w = H.createHeist({ ways: { belt: 3 } }); assert.equal(w.post, 'belt'); assert.equal(w.guards.length, 5); for (const q of ['stair', 'escalator', 'belt']) { const g = H.createHeist({ ways: { [q]: 3 } }).guards[4]; assert.ok(H.walkable(g.x, g.z), q); }
});
test('the save survives nonsense', () => { for (const v of ['null', '[]', '{"v":1,"ways":7,"wins":"x"}', 'oops']) { const s = H.load({ getItem: () => v }); assert.equal(s.wins, 0); assert.equal(s.ways.belt, 0); } });
test('no safe spot in the open: a guard reaches you on the carousel', () => {
  const w = H.createHeist({ rand: seeded() }); Object.assign(w.p, { x: 41.5, z: 24.6, y: .5 }); const g = w.guards[1]; Object.assign(g, { x: 41, z: 19.6, yaw: 0, sus: .99 }); for (let i = 0; i < 60 * 20 && w.state === 'play'; i++) w.step(1 / 60); assert.equal(w.state, 'caught');
});
test('guards go round the barrier, and forget a hiding place once they give up', () => {
  assert.ok(H.findPath(24, 16, 24, 30, true).length); assert.ok(H.findPath(24, 16, 24, 30, true).some(([x]) => x < 5), 'round by the staff stairs'); const w = H.createHeist({ rand: seeded() }); w.guards[0].knows = true; Object.assign(w.p, { x: H.LOCKERS[1].x, z: H.LOCKERS[1].z, y: 0 }); w.use(); w.use(); assert.equal(w.guards[0].knows, false);
});
test('no stand-off at the barrier or in the tunnel', () => {
  for (const [x, z, shut] of [[24, 20.35, true], [38, 9, false]]) { const w = H.createHeist({ rand: seeded() }); w.shutter = shut; Object.assign(w.p, { x, z, y: H.heightAt(x, z), crouch: true }); w.guards.forEach((g, i) => { g.x = x > 30 ? 36 - i * .7 : 24 + i * .6 - 1; g.z = x > 30 ? 5 : 17; g.sus = 1; }); let chase = 0; for (let i = 0; i < 60 * 60 && w.state === 'play'; i++) { w.step(1 / 60, { crouch: true }); if (w.guards.some(g => g.st === 'chase')) chase++; } assert.ok(w.state === 'caught' || chase < 60 * 40, `${x},${z}: chased for ${chase / 60} s`); }
});
