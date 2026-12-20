// dream-physics.js — real rigid-body physics from Rapier (https://github.com/dimforge/rapier,
// @dimforge/rapier3d-compat from jsDelivr through the import map). Loaded only the first time
// something needs it (it is ~4 MB), then stepped once per animation frame, so it follows the
// filming clock too. First use: the hood of a blinded W4TCHERS camera clatters to the sidewalk.
import * as T from 'three';
let ready = null;
export function physics() {
  return ready ??= import('@dimforge/rapier3d-compat').then(async (mod) => {
    const R = mod.default ?? mod; await R.init();
    const world = new R.World({ x: 0, y: -9.81, z: 0 });
    const live = [];
    const grounds = new Set();
    let last = performance.now(), acc = 0;
    const tick = (now) => {
      requestAnimationFrame(tick);
      acc += Math.min(0.25, Math.max(0, (now - last) / 1000)); last = now;
      if (!live.length) { acc = 0; return; }
      world.timestep = 1 / 60;
      while (acc >= 1 / 60) { world.step(); acc -= 1 / 60; }   // fixed steps, so a slow device still falls in real time
      for (let i = live.length - 1; i >= 0; i--) {
        const { body, mesh, until } = live[i];
        const p = body.translation(), q = body.rotation();
        mesh.position.set(p.x, p.y, p.z); mesh.quaternion.set(q.x, q.y, q.z, q.w);
        if (now > until || body.isSleeping()) { world.removeRigidBody(body); live.splice(i, 1); }   // it stays where it landed
      }
    };
    requestAnimationFrame(tick);
    return {
      R, world,
      // A flat floor at height y (shared per height).
      // A flat floor at height y around (x, z): 60 m square tiles, made once each (the world spans ±1000 m, so one huge slab would miss places like the street at x≈870).
      ground(y = 0, x = 0, z = 0) { const gx = Math.round(x / 60) * 60, gz = Math.round(z / 60) * 60, k = [y.toFixed(2), gx, gz].join(); if (grounds.has(k)) return; grounds.add(k); world.createCollider(R.ColliderDesc.cuboid(40, 0.5, 40).setTranslation(gx, y - 0.5, gz)); },
      // Let a mesh fall from where it is: re-parent it to the scene (keeping its place) and drop a box body under it.
      drop(mesh, scene, { y = 0, push = [0, 0, 0], spin = [0, 0, 0], seconds = 20 } = {}) {
        mesh.updateWorldMatrix(true, false); scene.attach(mesh);
        this.ground(y, mesh.position.x, mesh.position.z);
        const box = new T.Box3().setFromObject(mesh), size = box.getSize(new T.Vector3());
        const q = mesh.quaternion;
        const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(mesh.position.x, mesh.position.y, mesh.position.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setLinvel(push[0], push[1], push[2]).setAngvel({ x: spin[0], y: spin[1], z: spin[2] }));
        world.createCollider(R.ColliderDesc.cuboid(Math.max(.01, size.x / 2), Math.max(.01, size.y / 2), Math.max(.01, size.z / 2)).setRestitution(0.35).setFriction(0.8), body);
        live.push({ body, mesh, until: performance.now() + seconds * 1000 });
      },
    };
  }).catch((e) => { console.warn('physics unavailable', e); ready = null; return null; });
}
