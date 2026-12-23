// How the mall's guards think: paths, sight, hearing, hiding, losing you, giving up. (KT, 23 Dec: you're being followed.)
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeGrid, findPath, clearSight, canSee, think, tell, makeGuard, hot, tall, G, HEAR } from '../mall-world/review-engine/pursuit-core.js';
const box = (minX, maxX, minZ, maxZ, top) => ({ minX, maxX, minZ, maxZ, top });
const ROOM = [box(-10, 10, -10.2, -10), box(-10, 10, 10, 10.2), box(-10.2, -10, -10, 10), box(10, 10.2, -10, 10)], WALL = box(-.1, .1, -10, 4), TABLE = box(3, 5, -1, 1, .75);
const world = (...more) => { const all = [...ROOM, ...more]; let s = 7; return { grid: makeGrid(all, { x0: -11, x1: 11, z0: -11, z1: 11 }), walls: all.filter(tall), rnd: () => (s = s * 16807 % 2147483647) / 2147483647 }; };
const you = (x, z, o = {}) => ({ x, z, hidden: false, knownHide: false, moving: false, running: false, dashing: false, noise: 0, dim: false, ...o });
const run = (g, y, w, secs, seen = []) => { for (let i = 0; i < secs * 30; i++) { const e = think(g, typeof y === 'function' ? y(i / 30) : y, 1 / 30, w); if (e) seen.push(e); } return seen; };

test('he walks around walls, never through them', () => {
  const w = world(WALL), p = findPath(w.grid, -5, -5, 5, -5); assert.ok(p.length > 1); assert.ok(p.some(q => q[1] > 4), 'goes round the open end');
  let [x, z] = [-5, -5]; for (const q of p) { assert.ok(w.grid.walkable(x, z, ...q)); [x, z] = q; }
  assert.deepEqual(findPath(world(box(-.1, .1, -10, 10)).grid, -5, 0, 5, 0), []);
});
test('walls block his sight; a table does not', () => {
  assert.equal(clearSight(world(WALL).walls, -5, 0, 5, 0), false);
  const g = makeGuard({ x: 0, z: 0 }); g.yaw = Math.PI / 2; assert.equal(canSee(g, you(8, 0), world(TABLE).walls), true); g.yaw = -Math.PI / 2; assert.equal(canSee(g, you(8, 0), world(TABLE).walls), false);
});
test('seen: he wonders, points, chases, and swings', () => {
  const g = makeGuard({ x: 0, z: -6 }), e = run(g, you(0, 2), world(), 8); assert.deepEqual(e.slice(0, 2), ['wonder', 'spot']); assert.ok(e.includes('swing') && e.includes('caught'));
});
test('a dash through the swing is a dodge, and he stumbles', () => {
  const g = makeGuard({ x: 0, z: -6 }); let e = null, y = you(0, 2); for (let i = 0; i < 400 && e !== 'dodge'; i++) { y.dashing = g.mode === 'swing'; e = think(g, y, 1 / 30, world()); assert.notEqual(e, 'caught'); } assert.equal(e, 'dodge'); assert.equal(g.mode, 'stumble');
});
test('break his line of sight and he searches where he lost you, then gives up', () => {
  const w = world(WALL), g = makeGuard({ x: -6, z: 0 }); g.yaw = Math.PI / 2; g.mode = 'chase'; g.last = [-3, 3]; g.since = 5;
  const e = run(g, you(8, -8), w, 40); assert.ok(e.includes('lost')); assert.ok(e.includes('giveup')); assert.equal(g.mode, 'patrol'); assert.ok(!e.includes('caught'));
});
test('hiding works if he did not watch you do it, and fails if he did', () => {
  const at = () => { const g = makeGuard({ x: 0, z: -4 }); g.mode = 'chase'; g.last = [0, 2]; g.since = 2; return g; };
  assert.ok(!run(at(), you(3, 3, { hidden: true }), world(), 25).includes('caught')); assert.ok(run(at(), you(3, 3, { hidden: true, knownHide: true }), world(), 12).includes('caught'));
});
test('running is loud, walking is quiet', () => {
  const back = () => { const g = makeGuard({ x: 0, z: 0 }); g.yaw = Math.PI; return g; };
  assert.deepEqual(run(back(), you(0, 5, { moving: true, noise: HEAR.walk }), world(), 1), []); assert.equal(run(back(), you(0, 5, { moving: true, running: true, noise: HEAR.run }), world(), 1)[0], 'wonder');
});
test('paint on his visor: he cannot see, and he recovers', () => {
  const g = makeGuard({ x: 0, z: 0 }), w = world(); g.blind = G.blind; const e = run(g, you(0, 2), w, 5); assert.equal(g.mode, 'blind'); assert.ok(!e.includes('caught')); run(g, you(9, 9, { hidden: true }), w, 6); assert.notEqual(g.mode, 'blind');
});
test('a call brings him to where you were, not to where you are', () => { const g = makeGuard({ x: -8, z: 8 }), w = world(); assert.ok(tell(g, 5, 5)); assert.equal(hot(g), false); run(g, you(-9, -9, { hidden: true }), w, 12); assert.ok(Math.hypot(g.x - 5, g.z - 5) < 5); });
test('he never ends up inside a wall', () => { const w = world(WALL, TABLE), g = makeGuard({ x: -5, z: -5, route: [[-5, -5], [5, -5], [5, 5]] }); for (let i = 0; i < 4000; i++) { think(g, you(6 * Math.sin(i / 90), 6 * Math.cos(i / 70), { moving: true, running: i % 200 < 60, noise: i % 200 < 60 ? HEAR.run : HEAR.walk }), 1 / 30, w); assert.ok(w.grid.free(g.x, g.z), `step ${i} ${g.mode} ${g.x},${g.z}`); } });
