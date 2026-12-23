// The dash (KT, 22 Dec 2026: Zenless Zone Zero's movement feel). Browser behaviour is filmed by mall-world/tools/film_playthrough.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// player.js with small stand-ins for three and the world, as in mall-world-living.test.mjs.
const src = read('mall-world/review-engine/player.js').replace(/^import .*$/gm, '').replace('export class', 'class');
globalThis.dispatchEvent ??= () => {}; globalThis.CustomEvent ??= class {};
const Player = new Function('THREE', 'EYE', 'CELL', src + '; return Player;')({ Vector3: class { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); } set(x, y, z) { Object.assign(this, { x, y, z }); } } }, 1.6, 4);
const camera = { rotation: { order: '', set() {} }, position: { set() {} }, fov: 70, updateProjectionMatrix() {} };
const box = (x, z, w, d) => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
const hall = () => ({ colliders: [box(0, -30.1, 20, .2), box(0, 30.1, 20, .2), box(10.1, 0, .2, 60), box(-10.1, 0, .2, 60)] });
const make = () => { const p = new Player(camera, {}, hall()); p.locked = true; p.pos.set(0, 1.6, 0); p.lastX = 0; p.lastZ = 0; return p; };
const run = (p, secs, dt = 1 / 60) => { for (let t = 0; t < secs - 1e-9; t += dt) p.update(dt); };

test('a dash bursts a couple of metres the way you push, quicker than running there', () => {
  const p = make(); p.keys.add('KeyW'); run(p, .5); const z0 = p.pos.z;
  assert.equal(p.dash(), true); run(p, .2);
  const dashed = z0 - p.pos.z; assert.ok(dashed > 2 && dashed < 3.2, `dash covered ${dashed.toFixed(2)} m`);
  assert.ok(dashed > .2 * 8 * 1.2, 'faster than a run over the same time');
});

test('with no direction, a dash is a short hop back toward the camera', () => {
  const p = make(); p.dash(); run(p, .4);
  assert.ok(p.pos.z > 1 && p.pos.z < 2, `hopped back ${p.pos.z.toFixed(2)} m`); assert.ok(Math.abs(p.pos.x) < 1e-6);
});

test('holding after a dash sprints; letting go drops back to a walk', () => {
  const p = make(); p.keys.add('KeyW'); p.keys.add('ShiftLeft'); p.dash(); run(p, 1.2);
  assert.ok(p.sprinting, 'sprinting'); assert.ok(Math.abs(Math.hypot(p.vel.x, p.vel.z) - 8 * 1.22) < .05, 'sprint speed');
  p.keys.delete('ShiftLeft'); run(p, .6); assert.ok(!p.sprinting); assert.ok(Math.hypot(p.vel.x, p.vel.z) < 3.2);
});

test('three dashes chain, then she needs a breath before the next', () => {
  const p = make(); p.keys.add('KeyD'); let n = 0;
  for (let i = 0; i < 4; i++) { p.dash(); run(p, .22); if (p.dashAt > p.t - .25) n = p.dashN; }
  assert.equal(n, 3); assert.equal(p.dashN, 3);
  run(p, .6); p.dash(); run(p, .02); assert.equal(p.dashN, 1, 'after a rest the chain starts again');
});

test('no dash from a seat, mid-air, or while a sequence holds you', () => {
  const p = make(); p.sit({ x: 0, z: 0, height: .5 }); assert.equal(p.dash(), false);
  const q = make(); q.jump(); run(q, .1); q.dash(); run(q, .1); assert.equal(q.dashN, 0);
  const r = make(); r.frozen = true; assert.equal(r.dash(), false);
});

test('a dash never carries you through a wall', () => {
  const p = make(); p.pos.set(9, 1.6, 0); p.lastX = 9; p.keys.add('KeyD');
  for (let i = 0; i < 3; i++) { p.dash(); run(p, .25); }
  assert.ok(p.pos.x <= 10 - .4 + 1e-6, `stopped at ${p.pos.x.toFixed(3)}`);
});

test('travel (the game moving you far) cancels a dash in progress', () => {
  const p = make(); p.keys.add('KeyW'); p.dash(); run(p, .05); p.pos.set(5, 1.6, 20); p.vel.set(0, 0, 0); p.keys.clear(); run(p, .3);
  assert.ok(Math.hypot(p.pos.x - 5, p.pos.z - 20) < .05, 'stays where travel put her');
});
