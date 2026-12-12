// KT's own Model Y, parked outside her door, can be driven along her street (BUILD-OUT step 1, 10 Dec 2026).
//
// KT's rule (11 Dec): the car drives before the Event and after it. After the Event the car is what powers her place,
// so driving it off pulls the cable: the power is cut until she parks back by her door and wires it again.
//
// - Getting in is an ordinary action ("Drive") on the game's one action button, so it works by tap, E and gamepad.
//   It only takes the button when nothing else wants it: the chapter's own actions near the car (the street elevator,
//   wiring the car, the driver's door) come first.
// - While driving the button reads "Get out".
// - The car stays on the roadway of her one block: its ends are walled (for walkers too), so that is as far as it goes
//   until the next blocks are built (BUILD-OUT step 2). Parked cars and lamp posts are solid.
// - Not driven during the Event itself. The car's place is not saved: a reload puts it back at the kerb.
import { forward, makeChaseCamera, readDriveInput, stepCar } from './dream-drive.js?v=1';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const EYE = 1.7, RADIUS = 1.25, REACH = 3.4, CABLE = 2.5, HOME = 3;

export function mountStreetDrive({ car, solid, spot, player, camera, world, morning, street, road }) {
  if (!car || !solid) return { driving: false, home: true, at: () => spot, exit() {}, update() {} };
  const state = { x: car.position.x, z: car.position.z, h: car.rotation.y, v: 0, steer: 0 };
  const cam = makeChaseCamera(), pad = {};
  const wheels = [], steerers = [];
  car.traverse(o => { if (o.name === 'wheel-spin') wheels.push(o); if (o.name === 'wheel-steer') steerers.push(o); });
  let driving = false;
  const park = () => {                       // the parked car is solid again, as a box along whichever way it points
    const along = Math.abs(Math.sin(state.h)) > Math.abs(Math.cos(state.h)), hx = along ? 2.4 : 1.05, hz = along ? 1.05 : 2.4;
    solid.minX = state.x - hx; solid.maxX = state.x + hx; solid.minZ = state.z - hz; solid.maxZ = state.z + hz;
  };
  const blocked = (axis, delta) => {
    for (const b of world.colliders) {
      const nx = clamp(state.x, b.minX, b.maxX), nz = clamp(state.z, b.minZ, b.maxZ);
      if ((state.x - nx) ** 2 + (state.z - nz) ** 2 < RADIUS * RADIUS) {
        if (axis === 'x') state.x = delta > 0 ? b.minX - RADIUS : b.maxX + RADIUS; else state.z = delta > 0 ? b.minZ - RADIUS : b.maxZ + RADIUS;
        state.v *= .35;
      }
    }
  };
  const limits = () => road;
  const allowed = () => (morning.phase === 'day' || morning.phase === 'limbo') && !morning.alertOpen && !document.querySelector('dialog[open]');
  const near = () => Math.hypot(player.pos.x - state.x, player.pos.z - state.z) < REACH;
  function enter() {
    if (driving || !allowed()) return;
    driving = true; state.v = 0; cam.reset(); player.vel.set(0, 0, 0);
    solid.minX = solid.maxX = solid.minZ = solid.maxZ = 1e9;       // the car stops blocking itself
  }
  function exit() {
    if (!driving) return;
    driving = false; state.v = 0; park();
    const [fx, fz] = forward(state.h), b = limits();
    let px = state.x + fz * 2.1, pz = state.z - fx * 2.1;          // step out on the driver's side...
    if (pz < b.minZ - 3 || pz > b.maxZ + 3) { px = state.x - fz * 2.1; pz = state.z + fx * 2.1; }   // ...unless that is a wall
    player.pos.set(px, EYE, pz); player.vel.set(0, 0, 0); player.yaw = state.h; player.pitch = 0;
  }
  morning.hooks.push(({ active }) => (active && !driving && allowed() && near()) ? { label: 'Drive', run: enter, low: true } : null);   // low: anything the chapter wants here (the elevator, wiring, the door) keeps the button

  return {
    get driving() { return driving; }, get state() { return { ...state }; }, exit, enter,
    at: () => [state.x, state.z],
    get home() { return !driving && Math.hypot(state.x - spot[0], state.z - spot[1]) < HOME; },   // close enough for the cable
    place(x, z, h = state.h) { state.x = x; state.z = z; state.h = h; state.v = 0; if (!driving) park(); },   // tests
    update(dt, active) {
      if (driving && (!allowed() || morning.phase === 'event')) exit();
      if (driving) {
        const input = active ? readDriveInput(player, pad) : { t: 0, s: 0, brake: true };
        if (input.toggle) { exit(); }
        else {
          if (active) stepCar(state, input, dt, { maxV: 14, maxReverse: 5, blocked });
          const b = limits();
          if (state.x < b.minX || state.x > b.maxX) { state.x = clamp(state.x, b.minX, b.maxX); state.v *= .2; }
          if (state.z < b.minZ || state.z > b.maxZ) { state.z = clamp(state.z, b.minZ, b.maxZ); state.v *= .5; }
          player.pos.x = state.x; player.pos.z = state.z; player.vel.set(0, 0, 0);
          cam.update(camera, state, dt);
          // The cable only reaches so far: driving off cuts the power to her place until it is wired again.
          if (Math.hypot(state.x - spot[0], state.z - spot[1]) > CABLE) morning.unwire?.();
        }
      }
      car.position.x = state.x; car.position.z = state.z; car.rotation.y = state.h;
      for (const w of wheels) w.rotation.x -= state.v * dt / .37;
      for (const w of steerers) w.rotation.y = -state.steer * .42;
    },
  };
}
