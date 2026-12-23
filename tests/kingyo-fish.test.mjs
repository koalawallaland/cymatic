// Kingyo Hall's goldfish (mall-world/review-engine/kingyo-fish.js): every school stays inside its own glass, whatever
// the tank's shape; food brings the fish to it and gets eaten; the swimming body has no broken normals (a NaN there
// would black out the whole screen through bloom).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../squish/vendor/three.module.js';
const root = new URL('../', import.meta.url);
const src = readFileSync(new URL('mall-world/review-engine/kingyo-fish.js', root), 'utf8').replace(/from 'three'/g, 'from ' + JSON.stringify(new URL('squish/vendor/three.module.js', root).href));
const { School, FishField, fishGeometry } = await import('data:text/javascript,' + encodeURIComponent(src));
const seeded = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

const SHAPES = [
  ['sphere', new T.Vector3(.4, .27, .4), .25], ['box', new T.Vector3(.9, .8, .9), .82], ['cyl', new T.Vector3(.46, .38, .46), .36],
  ['diamond', new T.Vector3(.5, .66, .5), .5], ['box', new T.Vector3(.72, .13, .48), .1],
];
for (const [kind, ext, top] of SHAPES) test(`a ${kind} school stays inside its glass`, () => {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(.3, .6, -.2)).setPosition(3, 1, -40);
  const s = new School({ id: kind, kind, matrix: m, ext, top, count: 40, pick: () => 0, rng: seeded() });
  let t = 0;
  for (let f = 0; f < 900; f++) {
    t += 1 / 60;
    if (f === 300) { s.fright = 1.3; s.fleeFrom.set(ext.x, 0, 0); }
    if (f === 500) { s.target = new T.Vector3(-ext.x * .8, 0, 0); s.targetW = 1; }
    s.step(1 / 60, t, null, f > 700);
    for (let i = 0; i < s.n; i++) {
      assert.ok([s.px[i], s.py[i], s.pz[i], s.vx[i], s.vy[i], s.vz[i]].every(Number.isFinite), 'finite');
      assert.ok(s.measure(s.px[i], s.py[i], s.pz[i], ext) <= .931 && s.py[i] <= top, `fish ${i} left the ${kind} at frame ${f}`);
    }
  }
});

test('feeding drops pellets, brings the school to them, and they get eaten', () => {
  const field = new FishField({ group: new T.Group(), q: 1, rooms: 1 });
  const s = field.add(new School({ id: 'tank', kind: 'box', matrix: new T.Matrix4(), ext: new T.Vector3(.9, .5, .9), top: .45, count: 30, pick: () => 1, rng: seeded() }), 0);
  field.finish();
  const before = s.meanDistanceTo(new T.Vector3(.6, .4, .6));
  assert.ok(field.feed(s, new T.Vector3(.6, .4, .6)));
  assert.ok(field.pellets.length >= 8);
  assert.equal(field.feed(s, new T.Vector3()), false, 'a second tap straight away is ignored');
  for (let f = 0; f < 240; f++) field.update(1 / 60, f / 60, () => true, false);
  assert.ok(s.meanDistanceTo(new T.Vector3(.6, .4, .6)) < before, 'the school came to the food');
  assert.ok(field.eaten > 0, 'some food was eaten');
});

test('the goldfish body has clean normals at both detail levels', () => {
  for (const q of [1, .4]) {
    const g = fishGeometry(q), n = g.attributes.normal.array;
    assert.ok(n.every(Number.isFinite));
    for (let i = 0; i < n.length; i += 3) assert.ok(Math.hypot(n[i], n[i + 1], n[i + 2]) > .5, 'no zero-length normal');
    assert.ok(g.index.count / 3 < 260, 'triangles per fish stay small: ' + g.index.count / 3);
  }
});
