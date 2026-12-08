import test from 'node:test';
import assert from 'node:assert/strict';
import {findPath,clearLine} from '../mall-world/review-engine/auto-walk-path.js';

const wall = {minX:2,maxX:2.2,minZ:-3,maxZ:3};
const desk = {minX:4,maxX:6,minZ:-1,maxZ:1};
const room = [
  {minX:-2,maxX:2,minZ:1.5,maxZ:2},{minX:-2,maxX:2,minZ:-2,maxZ:-1.5},
  {minX:-2,maxX:-1.5,minZ:-2,maxZ:2},{minX:1.5,maxX:2,minZ:-2,maxZ:2},
];

test('open floor gives one waypoint at the goal and a clear line', () => {
  assert.deepEqual(findPath([], [0,0], [5,0]), [[5,0]]);
  assert.equal(clearLine([], [0,0], [5,0]), true);
});

test('wall: path goes around its end and every segment keeps clearance', () => {
  const colliders = [wall];
  const path = findPath(colliders, [0,0], [5,0]);
  assert.ok(Array.isArray(path));
  assert.equal(clearLine(colliders, [0,0], [5,0]), false);
  const pts = [[0,0], ...path];
  for (let i = 0; i < pts.length - 1; i++) assert.equal(clearLine(colliders, pts[i], pts[i+1], 0.4), true, `segment ${i}`);
  assert.ok(path.some(p => Math.abs(p[1]) > 3), 'expected a waypoint beyond the wall end');
  assert.deepEqual(path.at(-1), [5,0]);
});

test('goal enclosed by a closed room is unreachable', () => {
  assert.equal(findPath(room, [-5,0], [0,0]), null);
});

test('goal inside a desk ends on a free point near the desk edge', () => {
  const path = findPath([desk], [0,0], [5,0]);
  assert.ok(Array.isArray(path));
  const [x,z] = path.at(-1);
  const d = Math.hypot(Math.max(desk.minX-x,0,x-desk.maxX), Math.max(desk.minZ-z,0,z-desk.maxZ));
  assert.ok(d >= 0.44, `end point too close to desk: ${d}`);
  assert.ok(d <= 1.2, `end point too far from desk: ${d}`);
});

test('start brushing a wall still returns a path', () => {
  const path = findPath([wall], [1.65,0], [5,0]);
  assert.ok(Array.isArray(path) && path.length > 0);
});

test('huge span is rejected quickly by maxCells', () => {
  const t0 = Date.now();
  assert.equal(findPath([], [0,0], [500,500]), null);
  assert.ok(Date.now() - t0 < 250);
});
