// daycare-play.js: how Sonny plays. Where her body is, and what her hands and feet are holding, for the slide, the rocking horse, the
// swing, the hoop and the sandbox. When each thing starts and ends is in daycare-game.js; bending her arms and legs is daycare-sonny.js.
// Hands and feet are [up, forward] in metres from the spot between her feet. Her hips are .744 up when she stands.
import { SLIDE_T as S } from './daycare-game.js?v=7';
const HIP = .744, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, part = (t, a, b) => clamp((t - a) / (b - a));
const RUNG = i => .24 + i * .26, LADDER = y => -4.36 - .1923 * (y - .24), DECK = 1.385, STEPS = 5;   // the ladder and platform in daycare-oldroom.js
export const HORSE = { x: -13.75, z: -.2, ry: -2.5 };

export function createPlay(T, chute) {
  const v = new T.Vector3(), d = new T.Vector3(), q = new T.Quaternion(), q2 = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
  // which rung a hand or foot is on: it holds still, then moves up two while the other one holds
  const rung = (u, off) => { const w = (u + off) / 2, f = Math.floor(w); return 2 * (f + ease((w - f - .5) * 2)) - off; };
  function slide(t, from) {
    if (t < S.top) {   // up the ladder, hand over hand: a foot is always on a rung
      const k = part(t, 0, S.top), y = ease(part(k, .06, 1)) * .25 * DECK + part(k, .06, 1) * .75 * DECK, u = y / DECK * STEPS, z = lerp(from, LADDER(y + .3) + .25, ease(part(t, 0, .3))), near = h => z - LADDER(h);
      const foot = off => { const n = Math.min(4.4, rung(u + 1, off) - 1), h = n < 0 ? (n + 1) * .24 : RUNG(n), g = clamp(n + 1); return [h + .08 - y, lerp(.02, near(h) - .07, g)]; }, hand = off => { const h = Math.min(1.88, RUNG(rung(u, 1 - off) + 3.7)); return [h - y, near(h) - .06]; };
      return { x: -15.74, y, z, ry: Math.PI, pose: { L: { hand: hand(0), foot: foot(0) }, R: { hand: hand(1), foot: foot(1) }, lean: .06, look: -.2, out: .4, legOut: .1 } };
    }
    if (t < S.on) { const k = ease(part(t, S.top, S.on)), up = Math.sin(k * Math.PI); return { x: -15.74, y: DECK, z: lerp(LADDER(DECK + .3) + .25, -4.95, k), ry: Math.PI, pose: { L: { hand: [.95, .26], foot: [.08 + up * .2, .02 + up * .16] }, R: { hand: [.95, .26], foot: [.08, .02] }, lean: .2 * up, out: .36 } }; }
    if (t < S.walk) { const k = part(t, S.on, S.walk); return { x: lerp(-15.74, -14.65, k), y: DECK, z: -4.95, ry: Math.PI / 2, speed: 1.09 / (S.walk - S.on) }; }
    const sit = ease(part(t, S.walk, S.sit)), k = part(t, S.sit, S.end), go = k * k * .55 + k * .45;
    if (t < S.end) {
      chute.getPointAt(clamp(.05 + go * .87), v); chute.getTangentAt(clamp(.05 + go * .87), d); const hipY = v.y + .02 + .105 * d.z, hipZ = v.z - .105 * d.y, y = lerp(DECK, hipY - HIP, sit), z = lerp(-4.95, hipZ, sit), whee = ease(part(t, S.sit, S.sit + .25)) * (1 - ease(part(t, S.end - .2, S.end)) * .6);
const foot = s => [lerp(.08, v.y + d.y * .57 + .085 + s * .012 - y, sit), lerp(.02, v.z + d.z * .57 - z, sit)];
      const up = [lerp(.72, 1.42, whee), lerp(.16, .13, whee)]; return { x: -14.65, y, z, ry: 0, sit, pose: { L: { hand: [up[0], up[1] + Math.sin(t * 17) * .02 * whee], foot: foot(1) }, R: { hand: [up[0] - .03, up[1] - Math.sin(t * 17) * .02 * whee], foot: foot(-1) }, lean: lerp(0, -.2, sit), look: .1 * sit, out: lerp(.25, .5, whee), legOut: .06 * sit, skirt: sit, toe: -.5 * sit } };
    }
    const u = ease(part(t, S.end, S.done)), e = chute.getPointAt(.92); return { x: -14.65, y: lerp(e.y + .125 - HIP, 0, u), z: lerp(e.z, -2.3, u), ry: 0, sit: 1 - u, pose: { L: { hand: [lerp(1.15, .75, u), .2], foot: [lerp(.1 - (e.y + .125 - HIP), .08, u), lerp(.5, .02, u)] }, R: { hand: [lerp(1.12, .75, u), .2], foot: [lerp(.1 - (e.y + .125 - HIP), .08, u), lerp(.46, .02, u)] }, lean: Math.sin(u * Math.PI) * .35 - .2 * (1 - u), out: .4, skirt: 1 - u } };
  }
  // astride the horse, holding the bar, leaning with it. rock is how far it is tipped.
  function ride(r, rock, spot) {
    const on = ease(part(r.t, 0, .5)) * (1 - ease(part(r.t, r.end - .45, r.end))); q.setFromAxisAngle(Y, HORSE.ry).multiply(q2.setFromAxisAngle(Z, rock)); v.set(-.05, .13, 0).applyQuaternion(q); q.multiply(q2.setFromAxisAngle(Y, Math.PI / 2));
    const face = HORSE.ry + Math.PI / 2; q2.setFromAxisAngle(Y, face).slerp(q, on); return { x: lerp(spot[0], HORSE.x + v.x, on), y: v.y * on + Math.sin(on * Math.PI) * .3, z: lerp(spot[1], HORSE.z + v.z, on), quat: q2.clone(), sit: on, pose: { L: { hand: [lerp(.8, .87, on), lerp(.2, .4, on)], foot: [lerp(.08, .3, on), lerp(.02, .1, on)] }, R: { hand: [lerp(.8, .87, on), lerp(.2, .4, on)], foot: [lerp(.08, .3, on), lerp(.02, .1, on)] }, lean: .2 * on + rock * .9, look: -.1 - rock * .5, out: .42, legOut: .42 * on, skirt: on * .7, toe: .2 } };
  }
  // behind the swing: her hands meet it at the back of its arc and follow it away
  function swing(x, z, a) { const back = 6.7 + Math.sin(a) * 1.72 - .25 - z, near = clamp(1 - (back - .34) / .5), hz = clamp(back, .2, .37); return { x, y: 0, z, pose: { L: { hand: [.98, lerp(.24, hz, near)] , foot: [.08, .1] }, R: { hand: [.98, lerp(.24, hz, near)], foot: [.08, -.1] }, lean: .02 + .2 * near * (back > .3 ? 1 : .4), look: -.05, out: .3 } }; }
  // two hands on the ball, a little bend, and up on her toes as it goes
  function hoop(x, z, since) { const wind = since < 0 ? 0 : ease(part(since, 0, .1)) * (1 - ease(part(since, .5, .85))), up = since < 0 ? 0 : Math.sin(clamp(since / .55) * Math.PI) * .12, h = lerp(.92, 1.4, wind), f = lerp(.27, .22, wind); return { x, y: up, z, pose: { L: { hand: [h, f], foot: [.08 - up * .3, .05] }, R: { hand: [h, f], foot: [.08 - up * .3, -.05] }, lean: .06 - .1 * wind, look: -.25, out: .12, toe: up * 4 }, ball: [h + up + .04, f + .1] }; }
  // on her knees in the sand
  function sand(x, z, t, since) { const tap = since < .3 ? Math.sin(since / .3 * Math.PI) : 0, drop = .21 + .37 - HIP, one = s => .5 + .5 * Math.sin(t * 5 + s * 1.5); return { x, y: drop, z, sit: 1, pose: { L: { hand: [.24 - drop + .09 * one(1) + tap * .14, .4], foot: [.27 - drop, -.2] }, R: { hand: [.24 - drop + .09 * one(-1) + tap * .14, .38], foot: [.27 - drop, -.2] }, lean: .5 - tap * .1, look: -.12, out: .2, legOut: .16, skirt: .45, toe: 1.1 } }; }
  return { slide, ride, swing, hoop, sand };
}
