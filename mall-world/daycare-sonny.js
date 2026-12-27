// daycare-sonny.js: Sonny, Coco's character: brown pigtails, big yellow bows, golden eyes, a blue dress with a smiling sun, white
// tennis shoes. Her model is models/sonny.glb (made by tools/sonny/build.py); this moves her.
// createSonny() -> { root, ready, update(t, dt, speed), pose(name), face(name), hold(what) }. She stands on y = 0 and looks along +z.
// hold() puts her hands and feet on real things (a rung, a handlebar): see daycare-play.js. Elbows and knees work themselves out.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { celRamp } from '../studio/rig-lab/kt-model.js?v=night4';
import { celShade, planes } from './review-engine/kt-look.js?v=night4';

const TAU = Math.PI * 2, smooth = T.MathUtils.smoothstep, ORDER = { iris: 1, hl: 2, line: 3, lash: 3, brow: 4 };
// What each face is, as amounts of her face shapes.
const FACES = { open: { smile: .7 }, glad: { joy: 1, grin: .8, browHappy: .5 }, wide: { wide: .9, oh: .7, browUp: .8 }, sad: { sad: .7, browSad: 1 } };

// How the light sees her (celShade in kt-look.js): a round face with a small nose and a soft jaw, a neck tucked under it, a shine across her hair.
const FACE = `
  vec3 o = vec3( p.x, p.y - 1.225, p.z ); float egg = sqrt( max( .06, 1. - o.x * o.x / .0135 - o.y * o.y / .040 ) );
  vec2 s = vec2( o.x / .0135, o.y / mix( .075, .0135, step( 0., o.y ) ) ) * .105 / egg;
  float jaw = p.y - 1.127 - o.x * o.x * 7.5; s.y -= .8 * smoothstep( .020, .003, jaw );
  ${planes([[0, 1.187, .0095, .0052, .0011], [0, 1.225, .011, .055, .005], [.05, 1.24, .032, .020, -.004]])}
  n = vec3( s, 1. ); amt = smoothstep( .0, .03, p.z ) * ( 1. - smoothstep( .098, .108, abs( p.x ) ) ); skin = 1.;`;
const FORM = { face: FACE, skin: `n = normalize( vec3( normalize( vec2( p.x, p.z + .012 ) ), -.6 ).xzy ); amt = smoothstep( 1.055, 1.070, p.y - p.x * p.x * 9. ) * ( 1. - smoothstep( .05, .065, abs( p.x ) ) ); skin = 1.;`,
  hair: `vec3 h = normalize( vec3( p.x, p.y - 1.28, p.z ) ); n = h; amt = .5; hair = 1.; ring = smoothstep( .09, .02, abs( h.y - .60 - .03 * sin( p.x * 60. + .6 ) ) );`, tail: 'hair = 1.;' };
for (const k of ['white', 'mouth', 'line', 'lash', 'brow', 'iris']) FORM[k] = FACE;
const PALE = new Set(['face', 'skin', 'white', 'mouth', 'line', 'lash', 'brow', 'iris']);

function dress(o) {
  const m = o.material, k = m.name.replace('Sonny_', ''), see = m.transparent;
  o.material = k === 'hl' ? new T.MeshBasicMaterial({ name: m.name, map: m.map, transparent: true, depthWrite: false })
    : celShade(new T.MeshToonMaterial({ name: m.name, map: m.map, gradientMap: celRamp(), side: m.side, transparent: see, depthWrite: !see, alphaTest: see ? .02 : m.alphaTest, color: PALE.has(k) ? '#ecdacf' : '#f0eae7', emissive: '#ffffff', emissiveMap: m.map, emissiveIntensity: .24 }), { key: 'sonny-' + (FORM[k] === FACE ? 'face' : FORM[k] ? k : 'plain'), form: FORM[k], self: k === 'dress' || k === 'shoe' ? .6 : undefined, sheen: .35, shade: [.44, .31, .38] });
  if (m.map) m.map.anisotropy = 8;
  o.renderOrder = ORDER[k] || 0; o.castShadow = !see && k !== 'face' && k !== 'white' && k !== 'mouth'; o.receiveShadow = k === 'dress' || k === 'shoe'; o.frustumCulled = false; o.userData.live = true; m.dispose();
}

export function createSonny() {
  const root = new T.Group(), B = {}, rest = {}, faces = [];
  let ok = false, phase = 0, go = 0, run = 0, want = 'open', pose = '', carry = 0, push = 0, lean = 0;
  const ARM = [.187, .2], LEG = [.297, .333], want2 = { w: 0, on: null, v: {} };   // upper and lower arm, thigh and shin, in metres
  // two bones and a target: the angle of each, forward from hanging straight down
  const bend = (up, fwd, [a, b], fold) => { const D = Math.min(a + b - .004, Math.max(Math.abs(a - b) + .02, Math.hypot(up, fwd))), g = Math.atan2(fwd, -up), k = Math.acos((a * a + D * D - b * b) / (2 * a * D)) * fold, m = g + k; return [m, Math.atan2(Math.sin(g) * D - Math.sin(m) * a, Math.cos(g) * D - Math.cos(m) * a)]; };
  const lag = { L: 0, R: 0 }, side = { L: 0, R: 0 };
  const ready = new GLTFLoader().loadAsync(new URL('./models/sonny.glb?v=1', import.meta.url).href).then(g => {
    const meshes = []; g.scene.traverse(o => { if (o.isMesh) meshes.push(o); else { B[o.name] = o; rest[o.name] = o.position.clone(); } });
    for (const o of meshes) { dress(o); if (o.morphTargetDictionary) faces.push(o); }
    root.add(g.scene); ok = true; api.update(0, .016, 0);
  });
  const turn = (n, x = 0, y = 0, z = 0) => B[n]?.rotation.set(x, y, z);
  const api = {
    root, ready, height: 1.4, pose(p) { pose = p || ''; }, hold(p) { want2.on = p || null; }, face(f) { want = f; }, mood() { },
    update(t, dt, speed = 0) {
      if (!ok) return;
      const k = 1 - Math.exp(-10 * dt); go += ((speed > .08 ? 1 : 0) - go) * k; run += (smooth(speed, 1.9, 3.1) - run) * k; phase = (phase + speed * dt / (.78 + .55 * run)) % 1;
      carry += ((pose === 'carry' ? 1 : 0) - carry) * k; push += ((pose === 'work' ? 1 : 0) - push) * k; lean += ((.04 + .12 * run) * go - lean) * k;
      const p = phase * TAU, idle = 1 - go, br = Math.sin(t * 2.1), free = 1 - Math.max(carry, push);
      // hips and back
      const P = B.Pelvis, r = rest.Pelvis; P.position.set(r.x + Math.sin(p) * -.008 * go, r.y - .008 * go + Math.abs(Math.sin(p + .5)) * (.014 + .026 * run) * go + br * .0014 * idle, r.z);
      turn('Pelvis', lean * .3, Math.sin(p) * .08 * go, Math.sin(p) * .02 * go); turn('Spine', lean * .4, -Math.sin(p) * .06 * go, -Math.sin(p) * .015 * go); turn('Spine1', lean * .3 + br * .006, -Math.sin(p) * .06 * go, 0); turn('Chest', br * .008, -Math.sin(p) * .05 * go, Math.sin(t * .8) * .01 * idle);
      turn('Neck', -lean * .4, 0, 0); turn('Head', -lean * .5 + Math.sin(t * .9) * .02 * idle + carry * .1, Math.sin(t * .47) * .14 * idle, Math.sin(t * .63) * .04 * idle);
      for (const [S, s, off] of [['L', 1, 0], ['R', -1, Math.PI]]) {
        const q = p + off, sw = Math.sin(q), leg = -sw * (.46 + .3 * run) * go - .08 * run * go, knee = Math.max(0, Math.sin(q - 1.15)) * (.8 + .8 * run) * go + .03;
        turn('Hip' + S, leg, 0, -s * .015); turn('Knee' + S, knee); turn('Ankle' + S, (Math.max(0, sw) * -.18 + Math.max(0, -Math.sin(q - .4)) * .4) * go - .02);
        // arms hang from a straight-out rest: down first (z), then forward and back (x); the elbow folds about y
        const a = Math.sin(q + Math.PI), fwd = -(a * (.42 + .4 * run) * go) * free - carry * .55 - push * (.85 + Math.sin(t * 5 + s) * .16), down = 1.27 - .06 * run * go - br * .008 - carry * .02;
        turn('Shoulder' + S, fwd, -s * carry * .28, -s * down); turn('Elbow' + S, 0, -s * ((.16 + (.22 + .95 * run) * go * (.75 + .25 * a)) * free + carry * 1.25 + push * .55), 0); turn('Wrist' + S, 0, 0, -s * .06);
        // the skirt gives way to whichever leg is coming forward or going back
        turn(`J_Sec_${S}_SkirtFront0`, Math.min(0, leg) * .36); turn(`J_Sec_${S}_SkirtBack0`, Math.max(0, leg) * .3); turn(`J_Sec_${S}_SkirtSide0`, leg * .2, 0, s * .04 * go);
        // pigtails trail behind her and swing
        lag[S] += (go * (.16 + .42 * run) + Math.sin(p * 2 + off) * .07 * go - lag[S]) * (1 - Math.exp(-5 * dt)); side[S] += (Math.sin(p + off * .3) * .10 * go - side[S]) * (1 - Math.exp(-6 * dt));
        const w = Math.sin(t * 1.3 + off) * .02; turn('Tail' + S + 0, lag[S] * .5 + w, 0, s * .05 * run * go + side[S] * .6 + Math.sin(t * 1.1 + off) * .012); turn('Tail' + S + 1, lag[S] * .45 + w, 0, side[S] * .7); turn('Tail' + S + 2, lag[S] * .3 + w * 1.4, 0, side[S] * .8);
      }
      // hands and feet on something: work the joints out, and ease in and out of the walk above
      { const h = want2.on, v = want2.v; want2.w += ((h ? 1 : 0) - want2.w) * (1 - Math.exp(-14 * dt)); if (!h && want2.w < .01) want2.v = {};
        else { const g = (n, to) => { if (h) v[n] = v[n] === undefined || want2.w < .2 ? to : v[n] + (to - v[n]) * (1 - Math.exp(-30 * dt)); return v[n] || 0; }, w = want2.w, mix = (n, x, y = 0, z = 0) => { const r = B[n]?.rotation; if (r) r.set(r.x + (x - r.x) * w, r.y + (y - r.y) * w, r.z + (z - r.z) * w); };
          const F = g('lean', h?.lean || 0), out = g('out', h?.out || 0), wide = g('wide', h?.legOut || 0), sk = g('skirt', h?.skirt || 0), toe = g('toe', h?.toe || 0), look = g('look', h?.look || 0), sy = .744 + Math.cos(F) * .317, sz = .007 + Math.sin(F) * .317;
          mix('Pelvis', 0); mix('Spine', F * .4); mix('Spine1', F * .35); mix('Chest', F * .25); mix('Neck', -F * .4 + look * .4); mix('Head', -F * .4 + look * .6);
          for (const [S, s] of [['L', 1], ['R', -1]]) { const ho = Math.cos(out), lo = Math.cos(wide), a = bend(g(S + 0, h?.[S].hand[0] || 0) - sy, g(S + 1, h?.[S].hand[1] || 0) - sz, ARM, -1).map((q, i, o) => i ? Math.atan2(Math.sin(q - o[0]), Math.cos(q - o[0])) : q), l = bend((g(S + 2, h?.[S].foot[0] || 0) - .71) / lo, g(S + 3, h?.[S].foot[1] || 0), LEG, 1);
            mix('Shoulder' + S, -a[0] - F, 0, -s * (Math.PI / 2 - out)); mix('Elbow' + S, 0, -s * a[1], 0); mix('Hip' + S, -l[0], 0, s * wide); mix('Knee' + S, l[0] - l[1]); mix('Ankle' + S, l[1] + toe);
            mix(`J_Sec_${S}_SkirtFront0`, -l[0] * .55 * Math.max(sk, .35)); mix(`J_Sec_${S}_SkirtBack0`, sk * .95); mix(`J_Sec_${S}_SkirtSide0`, -l[0] * .2 * sk, 0, s * (.22 * sk + wide * .3)); } } }
      // face: ease toward the one she wants, and blink now and then
      const f = FACES[want] || FACES.open, b = (t * .8 + 1) % 3.4, blink = want === 'open' ? Math.max(0, 1 - Math.abs(b - .06) / .06) : 0, e = 1 - Math.exp(-14 * dt);
      for (const o of faces) for (const n in o.morphTargetDictionary) { const i = o.morphTargetDictionary[n]; if (n === 'blink') o.morphTargetInfluences[i] = blink; else { const c = o.morphTargetInfluences[i]; o.morphTargetInfluences[i] = c + ((f[n] || 0) - c) * e; } }
    } };
  return api;
}
