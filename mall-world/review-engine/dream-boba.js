// dream-boba.js — Boba, KT's Samoyed, for the morning walk (KT, 3 Dec 2026: "needs realistic walking movement too").
// A light, built-in dog: a few dozen simple shapes, so it runs on a phone inside an in-app browser.
// KT's sculpted Tripo model of Boba (about 4.9 million faces) is the reference for his shape. It is far too heavy
// to load here; if a rigged, lighter export ever arrives it can replace `group` and keep this file's interface.
//
// What makes the walk read as a dog and not a sliding toy:
//   · leg timing comes from distance covered, so paws never skate: one stride of ground = one cycle of the legs
//   · a walk is four beats in the order left-hind, left-fore, right-hind, right-fore, each paw on the ground ~62% of the time
//   · faster, it becomes a trot: diagonal pairs together, two beats, half the time in the air
//   · a paw is planted and swept straight back while on the ground, then lifted, folded and carried forward
//   · the body dips twice a stride, rolls toward the planted side, and the head counters the body
//   · standing still he breathes, pants and wags; `lie(true)` settles him onto his bed
// He faces -z, like the dog this replaces, so `rotation.y = Math.atan2(-dx, -dz)` still points him along his path.
// Usage: const boba = makeBoba(T); scene.add(boba.group); each frame: boba.update(dt). Move boba.group however you like.

export const BOBA_GAIT = {
  stride: { walk: .62, trot: .95 },          // metres of ground per full leg cycle
  duty: { walk: .62, trot: .46 },            // share of the cycle each paw spends on the ground
  // where in the cycle each paw lands: [left fore, right fore, left hind, right hind]
  phase: { walk: [.25, .75, 0, .5], trot: [0, .5, .5, 0] },
  trotAt: [1.5, 2.4],                        // m/s: all walk below the first, all trot above the second
  swing: { walk: .46, trot: .6 },            // how far a leg swings each way from straight down, radians
};

const frac = x => x - Math.floor(x), lerp = (a, b, t) => a + (b - a) * t, clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = t => t * t * (3 - 2 * t);
// The shortest way round the cycle from a to b, so a paw's timing never jumps when walk becomes trot.
const lerpPhase = (a, b, t) => frac(a + ((((b - a) % 1) + 1.5) % 1 - .5) * t);

// One leg at one moment. `u` is where this paw is in its own cycle (0 = just landed).
// Returns the hip angle (+ is paw forward), how much the lower leg is folded (0..1) and whether the paw is down.
export function legPose(u, duty, swing) {
  if (u < duty) return { hip: lerp(swing, -swing, u / duty), fold: 0, down: true };         // planted: swept straight back
  const s = (u - duty) / (1 - duty);                                                          // in the air: carried forward
  return { hip: lerp(-swing, swing, smooth(s)), fold: Math.sin(Math.PI * s), down: false };
}

// The whole gait at one moment: four leg poses plus how much it is a trot (0 walk .. 1 trot).
export function gaitAt(cycle, speed) {
  const g = BOBA_GAIT, k = smooth(clamp01((speed - g.trotAt[0]) / (g.trotAt[1] - g.trotAt[0])));
  const duty = lerp(g.duty.walk, g.duty.trot, k), swing = lerp(g.swing.walk, g.swing.trot, k);
  const legs = g.phase.walk.map((w, i) => legPose(frac(cycle - lerpPhase(w, g.phase.trot[i], k)), duty, swing));
  return { legs, trot: k, stride: lerp(g.stride.walk, g.stride.trot, k) };
}

export function makeBoba(T) {
  const group = new T.Group(), body = new T.Group(); group.add(body);
  const fur = new T.MeshStandardMaterial({ color: '#fbfaf6', roughness: 1 }), shade = new T.MeshStandardMaterial({ color: '#ece6f1', roughness: 1 });
  const dark = new T.MeshStandardMaterial({ color: '#17131a', roughness: .6 }), pink = new T.MeshStandardMaterial({ color: '#e58fa6', roughness: .8 });
  const ball = (r, m, x, y, z, parent, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(new T.SphereGeometry(r, 14, 10), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); parent.add(o); return o; };
  const HIP = .34, UPPER = .17, LOWER = .17;                                                  // hip height above the paws = the two leg bones

  // Trunk: a deep chest, a lighter rear, and the ruff that makes a Samoyed look twice its size.
  const trunk = new T.Group(); trunk.position.y = HIP + .1; body.add(trunk);
  ball(.21, fur, 0, 0, 0, trunk, 1, .98, 1.55); ball(.2, fur, 0, 0, .2, trunk, 1.02, 1, 1); ball(.22, fur, 0, .01, -.17, trunk, 1.04, 1.06, 1.05);
  ball(.21, fur, 0, .06, -.3, trunk, 1.12, 1.2, .85); ball(.15, shade, 0, -.08, -.36, trunk, 1.1, 1.1, .7);                                           // ruff
  ball(.13, shade, 0, -.12, -.02, trunk, 1.1, .6, 2.2);                                       // belly feathering

  // Neck and head. The head hangs off its own group so it can nod against the body.
  const neck = new T.Group(); neck.position.set(0, .13, -.4); trunk.add(neck);
  ball(.15, fur, 0, .03, 0, neck, 1.1, 1.05, 1);
  const head = new T.Group(); head.position.set(0, .13, -.12); neck.add(head);
  ball(.135, fur, 0, 0, 0, head, 1.08, 1, 1); ball(.1, fur, 0, -.03, -.03, head, 1.5, .8, .9);    // skull and cheek fluff
  const muzzle = new T.Mesh(new T.CylinderGeometry(.045, .07, .13, 10), fur); muzzle.rotation.x = -Math.PI / 2; muzzle.position.set(0, -.035, -.15); head.add(muzzle);
  ball(.026, dark, 0, -.02, -.218, head, 1.2, .9, .8);                                         // nose
  const mouth = new T.Mesh(new T.TorusGeometry(.036, .006, 5, 10, Math.PI), dark); mouth.position.set(0, -.052, -.185); mouth.rotation.set(Math.PI * .56, 0, Math.PI); head.add(mouth);   // the Samoyed smile
  const tongue = ball(.022, pink, 0, -.075, -.185, head, 1, .5, 1.5);
  for (const s of [-1, 1]) {
    ball(.017, dark, s * .058, .03, -.112, head, 1, 1.15, .7);                                 // eyes
    const ear = new T.Mesh(new T.ConeGeometry(.052, .12, 4), fur); ear.position.set(s * .085, .14, .01); ear.rotation.set(-.12, Math.PI / 4, -s * .2); head.add(ear);
    const inner = new T.Mesh(new T.ConeGeometry(.03, .08, 4), pink); inner.position.set(s * .083, .132, -.012); inner.rotation.copy(ear.rotation); head.add(inner);
  }

  // Tail: a plume carried curled over the back, built from a chain so the wag travels along it.
  const tail = []; let link = new T.Group(); link.position.set(0, .1, .34); link.rotation.x = .45; trunk.add(link);
  for (let i = 0; i < 5; i++) {
    ball(.085 - i * .008, i % 2 ? shade : fur, 0, .05, 0, link, 1.1, 1, 1.1); tail.push(link);
    const next = new T.Group(); next.position.y = .085; next.rotation.x = -.62; link.add(next); link = next;
  }

  // Legs: hip (or shoulder) joint, upper bone, lower bone, paw. The hind legs stand bent, as a dog's do.
  const legs = [[-.1, -.2, 0], [.1, -.2, 0], [-.105, .2, 1], [.105, .2, 1]].map(([x, z, hind]) => {
    const hip = new T.Group(); hip.position.set(x, HIP, z); body.add(hip);
    const up = new T.Mesh(new T.CylinderGeometry(hind ? .085 : .07, .055, UPPER, 8), fur); up.position.y = -UPPER / 2; hip.add(up);
    if (hind) ball(.085, shade, 0, -.04, .03, hip, .9, 1.2, 1.1);                              // the "trousers"
    const knee = new T.Group(); knee.position.y = -UPPER; hip.add(knee);
    const low = new T.Mesh(new T.CylinderGeometry(.052, .046, LOWER, 8), fur); low.position.y = -LOWER / 2; knee.add(low);
    ball(.06, fur, 0, -LOWER + .03, -.02, knee, 1, .6, 1.3);                                // paw
    return { hip, knee, hind, rest: hind ? .2 : 0, bend: hind ? .42 : .06 };
  });

  let cycle = 0, speed = 0, moving = 0, lying = 0, wantLie = false, clock = 0, seeded = false; const last = new T.Vector3();
  function update(dt, forceSpeed) {
    dt = Math.min(dt || 0, .1); clock += dt;
    // How fast is he actually going? Measured from how far the group moved, so the caller only has to move him.
    const moved = seeded ? Math.hypot(group.position.x - last.x, group.position.z - last.z) : 0; last.copy(group.position); seeded = true;
    const now = forceSpeed ?? (dt > 0 && moved < 3 ? moved / dt : 0);                          // a jump of metres is a teleport, not a sprint
    speed += (now - speed) * Math.min(1, dt * 10); moving += ((speed > .12 ? 1 : 0) - moving) * Math.min(1, dt * 8);
    lying += ((wantLie && moving < .05 ? 1 : 0) - lying) * Math.min(1, dt * 3);
    const g = gaitAt(cycle, speed); cycle = frac(cycle + (forceSpeed == null ? moved : speed * dt) / g.stride);
    const two = Math.sin(cycle * Math.PI * 4), one = Math.sin(cycle * Math.PI * 2), up = 1 - lying;

    legs.forEach((L, i) => {
      const p = g.legs[i];
      const hipWalk = L.rest + p.hip, kneeWalk = -(L.bend + p.fold * (L.hind ? .75 : 1.05));  // lower leg folds back and up while carried
      const hipLie = L.hind ? 1.15 : 1.35, kneeLie = L.hind ? -2.0 : -.25;                     // tucked under behind, stretched out in front
      L.hip.rotation.x = lerp(lerp(L.rest, hipWalk, moving), hipLie, lying);
      L.knee.rotation.x = lerp(lerp(-L.bend, kneeWalk, moving), kneeLie, lying);
    });
    // Body: two dips a stride, a roll toward the side carrying weight, a little pitch; breathing when still.
    const breath = Math.sin(clock * (moving > .5 ? 7 : 2.6));
    body.position.y = lerp(moving * (-.012 - .012 * g.trot) * (1 + two) + (1 - moving) * breath * .004, -HIP + .1, lying);
    body.rotation.z = up * moving * one * (.045 - .02 * g.trot); body.rotation.x = up * moving * two * .018 + lying * .04;
    trunk.scale.setScalar(1 + (1 - moving) * breath * .012);
    neck.rotation.x = lerp(moving * (-.06 - two * .05), .45, lying); head.rotation.x = lerp(moving * two * .04 + (1 - moving) * Math.sin(clock * .7) * .05, -.35, lying);
    head.rotation.z = (1 - moving) * up * Math.sin(clock * .43) * .07; head.rotation.y = up * moving * one * -.05;
    const pant = up * (moving * .5 + .5) * (.5 + .5 * Math.sin(clock * 9)); tongue.scale.set(1, .5, .9 + pant * .9); tongue.position.y = -.075 - pant * .012;
    // Tail: wags from the root, each link a little later than the one before. Happier when he is out walking.
    const wag = up * (.16 + moving * .2); tail.forEach((t, i) => { t.rotation.z = Math.sin(clock * (5 + moving * 3) - i * .7) * wag * (.5 + i * .25); });
    tail[0].rotation.x = lerp(.45, 1.0, lying);
  }
  update(0);
  return {
    group, update, lie(on = true) { wantLie = !!on; },
    get speed() { return speed; }, get cycle() { return cycle; }, get moving() { return moving; }, get lying() { return lying; },
    get legs() { return legs.map(L => ({ hip: L.hip.rotation.x, knee: L.knee.rotation.x })); },
  };
}
