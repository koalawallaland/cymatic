// The small aeroplane: real size, inside its budget, and it cleans up after itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../squish/vendor/three.module.js';
import { makeLittlePlane } from '../mall-world/little-plane.js';
const meshes = p => { const l = []; p.root.traverse(o => { if (o.isMesh) l.push(o); }); return l; };
const named = (p, n) => p.root.getObjectByName(n);

test('it builds at real size, standing on the ground', () => {
  const p = makeLittlePlane(T); p.root.updateMatrixWorld(true); const b = new T.Box3().setFromObject(p.root, true), z = b.getSize(new T.Vector3());
  assert.ok(z.x > 8.8 && z.x < 9.4, `wingspan ${z.x}`); assert.ok(z.z > 6.8 && z.z < 7.3, `length ${z.z}`); assert.ok(z.y > 2 && z.y < 2.6, `height ${z.y}`); assert.ok(Math.abs(b.min.y) < .01, `wheels at ${b.min.y}`); assert.ok(Math.abs(b.min.x + b.max.x) < .05, 'the same on both sides');
  assert.ok(b.max.z > 2 && b.min.z < -4, 'the nose points toward +z');
});
test('under 14 draw calls and 25,000 triangles, everything switched on', () => {
  const p = makeLittlePlane(T, { night: true }), m = meshes(p), tris = m.reduce((n, o) => n + o.geometry.index.count / 3, 0);
  assert.ok(m.length < 14, `${m.length} meshes`); assert.ok(m.every(o => !Array.isArray(o.material))); assert.ok(tris < 25000, `${tris} triangles`); assert.ok(tris > 8000, `${tris} triangles`);
});
test('no broken numbers, and every index points at a real corner', () => {
  for (const o of meshes(makeLittlePlane(T))) { const g = o.geometry, n = g.attributes.position.count; for (const [k, a] of Object.entries(g.attributes)) assert.ok(a.array.every(Number.isFinite), `${o.name} ${k}`); assert.ok(g.index.array.every(i => i < n), o.name);
    if (g.attributes.normal) for (let i = 0; i < n; i++) { const a = g.attributes.normal, l = Math.hypot(a.getX(i), a.getY(i), a.getZ(i)); assert.ok(Math.abs(l - 1) < .02, `${o.name} normal ${i} is ${l}`); } }
});
test('red lamp on the pilot\'s left (+x), green on the right', () => {
  const g = named(makeLittlePlane(T), 'plane-lights').geometry, at = i => [g.attributes.position.getX(i * 4), g.attributes.tint.getX(i * 4), g.attributes.tint.getY(i * 4)];
  const [lx, lr, lg] = at(0), [rx, rr, rg] = at(1); assert.ok(lx > 4 && lr > lg); assert.ok(rx < -4 && rg > rr);
});
test('lights, door and propeller answer', () => {
  const p = makeLittlePlane(T), L = named(p, 'plane-lights'), D = named(p, 'plane-door'), B = named(p, 'plane-blur'), dial = named(p, 'plane-dials').material;
  assert.equal(L.visible, false); assert.equal(dial.emissiveIntensity, 0); p.lights(true); assert.equal(L.visible, true); assert.ok(dial.emissiveIntensity > 0);
  const reach = () => { p.root.updateMatrixWorld(true); return new T.Box3().setFromObject(D, true).min.x; }; p.door(0); const shut = reach(); p.door(1); assert.ok(reach() < shut - .4, 'the door swings outward over the right wing'); p.door(9); assert.ok(D.rotation.y < 1.5);
  for (let i = 0; i < 200; i++) p.update(i / 30, 1 / 30); assert.equal(B.visible, false); p.spin(1); for (let i = 0; i < 200; i++) p.update(i / 30, 1 / 30); assert.equal(B.visible, true); assert.equal(named(p, 'plane-prop').visible, false);
  p.spin(0); for (let i = 0; i < 300; i++) p.update(i / 30, 1 / 30); assert.equal(B.visible, false); assert.equal(named(p, 'plane-prop').visible, true);
});
test('dispose frees every shape and material and leaves the scene', () => {
  const s = new T.Scene(), p = makeLittlePlane(T); s.add(p.root); const all = new Set(meshes(p).flatMap(o => [o.geometry, o.material])); let gone = 0; for (const x of all) x.addEventListener('dispose', () => gone++);
  p.dispose(); assert.equal(gone, all.size); assert.equal(s.children.length, 0); assert.equal(p.root.children.length, 0);
});
test('the yokes turn, push and pull, and stop at their limits', () => {
  const p = makeLittlePlane(T), y = named(p, 'plane-yoke-left'), z = y.position.z; p.controls(1, 1); assert.ok(y.rotation.z > .5); assert.ok(y.position.z < z); const r = y.rotation.z; p.controls(9, 9); assert.equal(y.rotation.z, r); p.controls(0, 0); assert.equal(y.position.z, z);
});
