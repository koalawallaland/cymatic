// Jump, sit and chores with steps (KT, 3 Dec 2026). Browser behaviour is in mall-world/tests/playthrough.py and preview.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// player.js imports three and the engine's world; load it with small stand-ins so the movement code itself is what runs.
const src = read('mall-world/review-engine/player.js').replace(/^import .*$/gm, '').replace('export class', 'class');
globalThis.dispatchEvent ??= () => {}; globalThis.CustomEvent ??= class {};
const Player = new Function('THREE', 'EYE', 'CELL', src + '; return Player;')({ Vector3: class { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); } set(x, y, z) { Object.assign(this, { x, y, z }); } } }, 1.6, 4);
const camera = { rotation: { order: '', set() {} }, position: { set() {} }, fov: 70, updateProjectionMatrix() {} };
const box = (x, z, w, d) => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
// KT's place: four walls, the desk along the south wall, the bed.
const room = () => ({ colliders: [box(0, -5.1, 14.4, .2), box(0, 5.1, 14.4, .2), box(7.1, 0, .2, 10.4), box(-7.1, 0, .2, 10.4), box(4.25, 4.35, 6, 1.3), box(5.2, -3.4, 2.2, 3)] });
const make = () => { const p = new Player(camera, {}, room()); p.locked = true; p.pos.set(0, 1.6, 0); return p; };

test('you cannot leave the room through a wall, however you rub along the furniture', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let run = 0; run < 60; run++) {
    const p = make(); p.pos.set(rnd() * 12 - 6, 1.6, rnd() * 6 - 3);
    for (let i = 0; i < 1500; i++) {
      if (i % 37 === 0) { p.yaw = rnd() * 6.28; p.keys = new Set(['KeyW', rnd() < .5 ? 'ShiftLeft' : 'KeyD']); }
      p.update(rnd() < .05 ? .05 : .016);
      assert.ok(Math.abs(p.pos.x) <= 6.6 + 1e-3 && Math.abs(p.pos.z) <= 4.6 + 1e-3, `left the room at ${p.pos.x.toFixed(2)}, ${p.pos.z.toFixed(2)}`);
    }
  }
});

test('walking along the front of the desk does not throw you anywhere', () => {
  const p = make(); p.pos.set(2, 1.6, 3.2); p.yaw = Math.PI + .5; p.keys = new Set(['KeyW']);   // into the desk at an angle, sliding east
  let last = p.pos.x; for (let i = 0; i < 300; i++) { p.update(.016); assert.ok(Math.abs(p.pos.x - last) < .2, 'no jump in position'); last = p.pos.x; }
  assert.ok(p.pos.z <= 3.7 - .4 + 1e-3 && p.pos.x < 6.61);
});

test('jump goes up about three quarters of a metre and comes back down', () => {
  const p = make(); assert.ok(p.jump()); assert.ok(!p.jump(), 'no double jump');
  let top = 0, frames = 0; while (p.airborne && frames++ < 400) { p.update(.016); top = Math.max(top, p.lift); }
  assert.ok(top > .6 && top < .9, 'height ' + top); assert.equal(p.lift, 0); assert.ok(frames * .016 < 1);
});

test('sit keeps you in the seat with a lower eye line; pushing the stick or jumping stands you up at the exit', () => {
  const p = make(), seat = { id: 's', x: 2, z: 1, yaw: 1, height: .5, exit: [2, 0] };
  assert.ok(p.sit(seat)); for (let i = 0; i < 80; i++) p.update(.016);
  assert.ok(p.eye > 1.05 && p.eye < 1.2, 'eye ' + p.eye); assert.deepEqual([p.pos.x, p.pos.z, p.yaw], [2, 1, 1]);
  p.keys.add('KeyW'); p.update(.016); assert.equal(p.seat, null); assert.equal(p.pos.z <= 0, true);
  p.keys.clear(); p.sit(seat); assert.ok(p.jump()); assert.equal(p.seat, null); assert.equal(p.lift, 0, 'getting up is not a hop');
});

test('chores have steps, and every seat says where you sit and where you get up', async () => {
  const living = read('mall-world/review-engine/dream-living.js');
  const { STEPS, SEATS } = await import('data:text/javascript,' + encodeURIComponent(living.replace(/^import .*$/m, '').split('export function mountLiving')[0]));
  assert.ok(STEPS.kettle.length >= 5 && STEPS.kettle.some(s => s.wait > 0)); assert.ok(STEPS.stove.length >= 3);
  for (const s of SEATS) assert.ok(s.label && Number.isFinite(s.x + s.z + s.yaw + s.height) && s.exit.length === 2, s.id);
  assert.equal(SEATS.filter(s => s.desk).length, 1);
});

test('coffee stance overlap can be walked out of on a high-refresh desktop', () => {
  const p = new Player(camera, {}, {colliders:[box(866.6, -4.55, 6.6, .9)]});
  p.locked=true; p.pos.set(868.65,1.6,-3.74); p.keys.add('KeyS');
  for(let i=0;i<120;i++) p.update(1/120,{walk:1.43});
  assert.ok(p.pos.z > -3.2, 'back away from the old pour pose: '+p.pos.z);
});

test('moving deeper into furniture remains blocked even if a scripted pose overlaps it', () => {
  const p = new Player(camera, {}, {colliders:[box(866.6, -4.55, 6.6, .9)]});
  p.locked=true; p.pos.set(868.65,1.6,-3.74); p.keys.add('KeyW');
  for(let i=0;i<120;i++) p.update(1/120,{walk:1.43});
  assert.ok(p.pos.z >= -3.74 - .0001, 'cannot walk deeper into the counter');
  p.keys = new Set(['KeyD']); for(let i=0;i<120;i++) p.update(1/120,{walk:1.43});
  assert.ok(p.pos.x > 869.3, 'can slide alongside the counter');
});

test('touch joystick escapes an overlapping coffee stance and sip key is not movement', () => {
  const p = new Player(camera, {}, {colliders:[box(866.6, -4.55, 6.6, .9)]});
  p.locked=true; p.pos.set(868.65,1.6,-3.74); p.keys.add('KeyU');
  assert.equal(p.hasMovementInput, false);
  p.touchInput = {forward:-1,side:0};
  assert.equal(p.hasMovementInput, true);
  for(let i=0;i<120;i++) p.update(1/120,{walk:1.43});
  assert.ok(p.pos.z > -3.2);
  p.touchInput = {forward:0,side:0};
  assert.equal(p.hasMovementInput,false);
});
