// Shared driving: the feel of the Model Y, kept in one place so every drivable car handles the same.
// (10 Dec 2026, BUILD-OUT step 1. dream-coast.js still carries its own copy of these numbers, because the coast adds
// flood water to them; fold it in here when the coast is next touched.)
import * as T from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Heading h: 0 faces -z, and forward is (-sin h, -cos h), the same convention as the coast car.
export const forward = h => [-Math.sin(h), -Math.cos(h)];

// Keyboard, touch stick and DualSense (R2 go, L2 reverse, left stick steer, ✕ brake). `pad` remembers △ between frames.
export function readDriveInput(player, pad = {}) {
  const k = player.keys; let brake = k.has('Space'), toggle = false;
  let t = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
  let s = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
  if (player.touchInput) { t = player.touchInput.forward; s = player.touchInput.side; }
  const gp = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
  if (gp) {
    const go = gp.buttons[7]?.value ?? 0, back = gp.buttons[6]?.value ?? 0, ax = gp.axes[0] ?? 0;
    if (go || back) t = go - back; if (Math.abs(ax) > .12) s = ax; if (gp.buttons[0]?.pressed) brake = true;
    const tri = !!gp.buttons[3]?.pressed; if (tri && !pad.held) toggle = true; pad.held = tri;
  }
  return { t: clamp(t, -1, 1), s: clamp(s, -1, 1), brake, toggle };
}

// One step of the car. `state` is { x, z, h, v, steer }. `blocked(axis, delta)` may push the car back out of things.
export function stepCar(state, { t, s, brake }, dt, { maxV = 24, maxReverse = 8, drag = 0, blocked = null } = {}) {
  state.v += t * (t * state.v >= 0 ? 15 : 26) * dt;
  state.v *= Math.exp(-(.55 + drag + (brake ? 4.5 : 0)) * dt);
  state.v = clamp(state.v, -maxReverse, maxV);
  state.steer += (s - state.steer) * (1 - Math.exp(-9 * dt));
  state.h -= state.steer * 1.9 * clamp(state.v / 7, -1, 1) * dt;
  const [fx, fz] = forward(state.h), dx = fx * state.v * dt, dz = fz * state.v * dt;
  state.x += dx; blocked?.('x', dx); state.z += dz; blocked?.('z', dz);
}

// GTA-style chase camera: behind and above, easing toward the car's heading.
export function makeChaseCamera() {
  const pos = new T.Vector3(), aim = new T.Vector3(), wantPos = new T.Vector3(), wantAim = new T.Vector3(); let ready = false;
  return {
    reset() { ready = false; },
    update(camera, state, dt) {
      const [fx, fz] = forward(state.h), pull = 7.2 + Math.abs(state.v) * .09;
      wantPos.set(state.x - fx * pull, 2.9, state.z - fz * pull); wantAim.set(state.x + fx * 2.5, 1.05, state.z + fz * 2.5);
      if (!ready) { pos.copy(wantPos); aim.copy(wantAim); ready = true; }
      pos.lerp(wantPos, 1 - Math.exp(-5 * dt)); aim.lerp(wantAim, 1 - Math.exp(-9 * dt));
      camera.position.copy(pos); camera.lookAt(aim);
    },
  };
}
