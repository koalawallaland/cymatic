// The mushroom network as a pilot: it only steers what it has grown into, and then it really does level the plane.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../squish/vendor/three.module.js';
import { makeLittlePlane } from '../mall-world/little-plane.js';
import { makeAutopilot, makeMyceliumPilot } from '../mall-world/mycelium-pilot.js';
const fly = (reach, secs, kick = 1) => { const a = makeAutopilot(); a.gust(kick, 1); let worst = 0; for (let i = 0; i < secs * 30; i++) { a.step(1 / 30, reach); worst = Math.max(worst, Math.abs(a.roll)); } return { ...a, worst }; };
test('a gust tips the plane, and the grown network levels it again', () => {
  const on = fly([1, 1, 1], 7), off = fly([0, 0, 0], 7); assert.ok(on.worst > .12, `it has to be knocked first: ${on.worst}`); assert.ok(Math.abs(on.roll) < .04, `levelled: ${on.roll}`); assert.ok(Math.abs(off.roll) > .15, `alone it stays tipped: ${off.roll}`);
});
test('it never winds itself up: no growing wobble, either side, over two minutes of gusts', () => {
  for (const side of [1, -1]) { const a = makeAutopilot(); let late = 0; for (let i = 0; i < 3600; i++) { if (i % 150 === 0 && i < 2700) a.gust(i % 300 ? side : 0, 1); a.step(1 / 30, [1, 1, 1]); assert.ok(Math.abs(a.roll) < .9); if (i > 3300) late = Math.max(late, Math.abs(a.roll), Math.abs(a.pitch)); } assert.ok(late < .03, `settles to ${late}`); }
});
test('what it feels takes time to arrive: the edge moves after the gust, not with it', () => { const a = makeAutopilot(); a.gust(1, 1); a.step(1 / 30, [1, 1, 1]); assert.equal(a.aileron, 0); for (let i = 0; i < 40; i++) a.step(1 / 30, [1, 1, 1]); assert.ok(a.aileron < 0); });
test('it grows, moves the yoke, stays in budget and cleans up', () => {
  const p = makeLittlePlane(T), before = p.root.children.length, m = makeMyceliumPilot(T, p); assert.ok(m.tris < 185000, `${m.tris} triangles`); assert.ok(m.caps > 60 && m.caps < 260, `${m.caps} mushrooms`);
  p.root.traverse(o => { if (o.isMesh) for (const [k, a] of Object.entries(o.geometry.attributes)) assert.ok(a.array.every(Number.isFinite), `${o.name} ${k}`); });
  m.auto.gust(1); for (let i = 0; i < 30; i++) m.update(1 / 30); assert.ok(Math.abs(p.yokes[0].rotation.z) < 1e-9, 'nothing has grown, so nothing moves'); m.grow(m.full); m.auto.gust(1); for (let i = 0; i < 30; i++) m.update(1 / 30); assert.ok(Math.abs(p.yokes[0].rotation.z) > .02);
  m.dispose(); assert.equal(p.root.children.length, before); assert.equal(p.yokes[0].children.length, 1);
});
