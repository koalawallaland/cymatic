// dream-boba.js — Boba, KT's Samoyed, as a small posable rig. Shape refined from KT's own Tripo turnaround videos
// (3 Dec 2026, used as reference only): a long, deep body under a thick ruff, a fox-like wedge face, small upright
// triangle ears, black nose and dark almond eyes, feathered legs, and a big plume tail curled forward over the back
// and lying to one side. Head is at local -z. Built from simple shapes; no model files.
//
// Poses blend smoothly toward targets that dream-morning sets: sit, lie, sniff (head down), look (head turn, radians),
// ears (0 relaxed, 1 pricked), wag (tail speed), walk (gait strength). Astra (3 Dec 2026): "Boba should be the first
// thing the player trusts." — so the poses are about attention, not tricks.
import * as T from 'three';

export function buildBoba(parent, mat) {
  const fur = mat('#fbfaf6', { roughness: 1 }), shade = mat('#ece7de', { roughness: 1 }), black = mat('#141214', { roughness: .4 }), mouth = mat('#3a2a2c', { roughness: .6 });
  const sphere = (g, r, x, y, z, sx = 1, sy = 1, sz = 1, m = fur, seg = 12) => { const o = new T.Mesh(new T.SphereGeometry(r, seg, Math.max(6, seg - 4)), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  const root = new T.Group(); parent.add(root);
  const body = new T.Group(); body.position.set(0, .5, 0); root.add(body);                                    // pivot near the middle of the back

  sphere(body, .3, 0, .02, .03, 1, .95, 1.65);                                                                 // a long, deep body
  sphere(body, .3, 0, .1, -.32, 1.08, 1.05, .92); sphere(body, .24, 0, -.06, -.42, 1.12, 1.1, .8);            // the ruff: neck and chest, very full
  sphere(body, .25, 0, .02, .38, 1.02, .95, 1);                                                                // rump
  for (let i = 0; i < 28; i++) {                                                                               // loose tufts so the outline reads as fluff
    const a = i * 2.39996, y = -.22 + ((i * 37) % 28) / 28 * .46, z = -.45 + ((i * 53) % 28) / 28 * .9, rr = .28 * Math.sqrt(Math.max(0, 1 - (y / .33) ** 2));
    sphere(body, .045 + (i % 3) * .012, Math.cos(a) * rr * .86, y, z + Math.sin(a) * .04, 1, .8, 1.3, i % 5 ? fur : shade, 7);
  }

  const head = new T.Group(); head.position.set(0, .26, -.5); body.add(head);                                  // pivot at the neck
  sphere(head, .17, 0, .06, -.04, 1.05, .95, 1);                                                               // skull
  const muzzle = new T.Mesh(new T.CylinderGeometry(.055, .1, .22, 12), fur); muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, -.01, -.2); head.add(muzzle);   // the fox-like wedge
  sphere(head, .034, 0, .02, -.31, 1.15, .8, 1, black, 10);                                                    // nose
  const smile = new T.Mesh(new T.TorusGeometry(.05, .007, 6, 16, Math.PI * .8), mouth); smile.position.set(0, -.04, -.26); smile.rotation.set(-.2, 0, Math.PI * 1.1); head.add(smile);
  const ears = [];
  for (const sx of [-1, 1]) {
    const eye = sphere(head, .022, sx * .066, .1, -.18, 1.3, .8, .6, black, 8); eye.rotation.z = sx * .35;
    const ear = new T.Group(); ear.position.set(sx * .095, .2, -.03); head.add(ear); ears.push(ear);
    const cone = new T.Mesh(new T.ConeGeometry(.065, .16, 4), fur); cone.position.y = .07; cone.rotation.y = Math.PI / 4; ear.add(cone);
    sphere(head, .07, sx * .14, -.02, -.02, .8, 1, 1);                                                         // cheek fluff
  }

  const legs = [];
  for (const [x, z, front] of [[-.13, -.32, true], [.13, -.32, true], [-.13, .32, false], [.13, .32, false]]) {
    const leg = new T.Group(); leg.position.set(x, -.16, z); body.add(leg); legs.push({ leg, front, side: x < 0 ? -1 : 1 });   // pivot at the shoulder or hip
    const shin = new T.Mesh(new T.CylinderGeometry(.055, .05, .34, 10), fur); shin.position.y = -.17; leg.add(shin);
    sphere(leg, .075, 0, -.05, .03, 1, 1.25, 1);                                                               // feathering at the back of the leg
    sphere(leg, .06, 0, -.33, -.03, 1, .6, 1.3);                                                               // paw
  }

  const tail = new T.Group(); tail.position.set(0, .2, .46); body.add(tail);                                   // the plume, curled forward over the back
  for (let i = 0; i < 8; i++) { const t = i / 7, a = t * Math.PI * .95, o = new T.Mesh(new T.SphereGeometry(.12 - t * .035, 10, 8), i % 2 ? fur : shade); o.position.set(.05 + t * .11, Math.sin(a) * .22, -Math.sin(a * .9) * .3 + .04); o.scale.set(1.15, .9, 1); tail.add(o); }

  root.scale.setScalar(.92);
  const pose = { sit: 0, lie: 0, sniff: 0, look: 0, ears: 0, wag: .3, walk: 0 }, target = { ...pose };
  let phase = 0;
  return {
    root, target, pose,
    set(t) { Object.assign(target, t); return this; },
    update(dt, time) {
      const k = 1 - Math.exp(-6 * dt);
      for (const key of Object.keys(pose)) pose[key] += (target[key] - pose[key]) * k;
      const { sit, lie, sniff, look, ears: e, wag, walk } = pose;
      phase += dt * (6 + 6 * walk);
      root.position.y = -.1 * sit - .2 * lie + Math.abs(Math.sin(phase)) * .02 * walk;
      body.rotation.x = .38 * sit * (1 - lie);                                                                  // sitting: front up, rear down
      head.rotation.x = -.55 * sniff - .3 * sit * (1 - lie) + .1 * lie;                                         // keep the face level when sitting
      head.rotation.y = look; head.rotation.z = Math.sin(time * .9) * .03 * (1 - walk);
      for (const { leg, front, side } of legs) {
        const swing = Math.sin(phase + (front ? 0 : Math.PI) + (side < 0 ? Math.PI : 0)) * .5 * walk;            // diagonal pairs
        leg.rotation.x = swing + (front ? -1.35 * lie : 1.35 * lie) + (front ? 0 : -1.25 * sit * (1 - lie)) + (front ? -.38 * sit * (1 - lie) : 0);
      }
      for (const [i, ear] of ears.entries()) { ear.rotation.x = -.35 + .45 * e; ear.rotation.z = (i ? -1 : 1) * (.25 - .12 * e); ear.scale.y = 1 + .15 * e; }
      tail.rotation.z = Math.sin(time * (3 + 9 * wag)) * (.05 + .14 * wag);
    }
  };
}
