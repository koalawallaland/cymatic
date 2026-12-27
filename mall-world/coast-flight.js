// coast-flight.js — the payoff at the top of the Coast Road (KT, 24 Dec 2026: "needs more of a payoff. Perhaps that's what
// leads to the flight sequence"). The scout lifts off the car's roof, drops over the edge and flies the whole mountain in half
// a minute: down past the road she just climbed, out low over the tide, and back up the moon's path to the top.
// It flies itself along a line; you lean it to pass through ten lights. Nothing can be lost: missed lights simply stay where they are.
import * as T from 'three';
import { CENTRE } from './coast-line.js?v=1';
import { glowTex } from './coast-world.js?v=night4';
import { loadScout } from './review-engine/scout-model.js?v=1';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), TAU = Math.PI * 2;
export const GATES = 10, MOON_A = Math.atan2(-2300, 1500);
// [turn round the mountain from the moon's side, distance from its middle, height]. The mountain is 92 m wide at the sea and 37 m at the top.
export const route = top => [[0, 4, top + 5], [0, 44, top + 9], [.12, 100, top - 4], [.62, 150, top - 62], [1.35, 138, top * .60], [2.15, 132, top * .40], [2.95, 140, top * .23], [3.75, 165, 30], [4.5, 215, 9], [5.2, 290, 7], [5.75, 345, 9], [6.2, 330, 34], [6.55, 250, top * .42], [6.75, 170, top * .8], [6.6, 100, top + 34], [6.35, 46, top + 22]]
  .map(([a, r, y]) => new T.Vector3(CENTRE[0] + Math.cos(MOON_A + a) * r, y, CENTRE[1] + Math.sin(MOON_A + a) * r));
export function makeFlight({ scene, camera, top, A, reduced = false, onGate = () => {} }) {
  const curve = new T.CatmullRomCurve3(route(top), false, 'centripetal'), LEN = curve.getLength(), F = { on: false, u: 0, v: 0, x: 0, y: 0, vx: 0, vy: 0, got: 0, passed: 0, roll: 0, t: 0, len: LEN, fov: 62 };
  curve.arcLengthDivisions = 600; curve.updateArcLengths();
  const g = new T.Group(); g.visible = false; scene.add(g); const ship = new T.Group(); g.add(ship);
  loadScout(T, 1.5).then(m => ship.add(m)).catch(e => console.warn('scout model', e));
  const lamp = (c, s, x, y, z) => { const p = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); p.scale.setScalar(s); p.position.set(x, y, z); ship.add(p); return p; };
  const tail = [lamp(new T.Color(2.4, .5, 1.5), .5, -.55, .16, .5), lamp(new T.Color(.6, 1.9, 2.2), .5, .55, .16, .5)], light = new T.PointLight('#ffc6ec', 0, 60, 1.6); light.position.y = 3; ship.add(light);
  const frame = u => { const p = curve.getPointAt(clamp(u, 0, 1)), t = curve.getTangentAt(clamp(u, 0, 1)), r = new T.Vector3(-t.z, 0, t.x).normalize(), up = r.clone().cross(t).normalize(); return { p, t, r, up }; };
  const ringG = new T.TorusGeometry(5.2, .13, 10, 72), gates = [];
  for (let i = 0; i < GATES; i++) { const u = .085 + i * .0915, f = frame(u), ox = Math.sin(i * 2.1 + .5) * 6.5, oy = Math.cos(i * 1.7) * 3.4, p = f.p.clone().addScaledVector(f.r, ox).addScaledVector(f.up, oy); if (p.y < 7) p.y = 7;
    const m = new T.MeshBasicMaterial({ color: new T.Color(2.6, 1.25, 2.1), transparent: true, opacity: .95, toneMapped: true, fog: false }), ring = new T.Mesh(ringG, m), halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: new T.Color(1.1, .4, .85), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5, fog: false })); halo.scale.setScalar(19);
    ring.position.copy(p); ring.lookAt(p.clone().add(f.t)); halo.position.copy(p); g.add(ring, halo); const q = p.clone().sub(f.p); gates.push({ u, ox: q.dot(f.r), oy: q.dot(f.up), ring, halo, m, p, hit: 0, done: false, home: p.clone() }); }
  // the trail she leaves over the water: two thin ribbons of light
  const N = 70, geo = new T.BufferGeometry(), pos = new Float32Array(N * 6), col = new Float32Array(N * 6); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3)); const idx = []; for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(idx); const trail = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); trail.frustumCulled = false; g.add(trail); const hist = [];
  const SCALE = [220, 277.2, 329.6, 415.3, 440, 554.4, 659.3, 830.6, 880, 1108.7];
  const chime = (i, vol = .07) => { if (!A.c || !A.on) return; const t = A.c.currentTime; for (const [k, v, d] of [[1, 1, 1.9], [2.76, .22, .5], [1.5, .35, 1.4]]) { const o = A.c.createOscillator(), e = A.c.createGain(); o.frequency.value = SCALE[i % SCALE.length] * k; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol * v, t + .012); e.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(e).connect(A.m); o.start(t); o.stop(t + d + .05); } };
  let hum = null; const engine = on => { if (!A.c) return; if (on && !hum) { hum = [0, 7].map(d => { const o = A.c.createOscillator(), e = A.c.createGain(), f = A.c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 150; o.detune.value = d; f.type = 'lowpass'; f.frequency.value = 620; e.gain.value = 0; o.connect(f).connect(e).connect(A.m); o.start(); return { o, e }; }); } if (!on && hum) { for (const h of hum) { h.e.gain.setTargetAtTime(0, A.c.currentTime, .3); h.o.stop(A.c.currentTime + 1.6); } hum = null; } };
  const cam = new T.Vector3(), look = new T.Vector3(), q = new T.Quaternion(), mtx = new T.Matrix4(), want = new T.Vector3(), zero = new T.Vector3();
  const seat = f => { ship.position.copy(f.p).addScaledVector(f.r, F.x).addScaledVector(f.up, F.y); if (ship.position.y < 4) ship.position.y = 4; };
  const face = (f, dt) => { mtx.lookAt(zero, f.t, f.up); q.setFromRotationMatrix(mtx); ship.quaternion.slerp(q, 1 - Math.exp(-9 * dt)); ship.rotateZ(0); };
  return Object.assign(F, { gates, ship, group: g, frame,
    // before take-off: sitting on the roof of the car, then rising. k runs 0..1
    lift(car, k) { g.visible = true; for (const x of gates) x.ring.visible = x.halo.visible = k > .55; ship.position.set(car.x, car.y + 1.62 + 3.4 * k * k * (3 - 2 * k), car.z); ship.rotation.set(0, car.h + k * 1.2, 0); light.intensity = 14 * k; trail.visible = false; },
    start() { Object.assign(F, { on: true, u: 0, v: 12, x: 0, y: 0, vx: 0, vy: 0, got: 0, passed: 0, roll: 0, t: 0 }); g.visible = trail.visible = true; hist.length = 0; for (const x of gates) { x.done = false; x.hit = 0; x.ring.visible = x.halo.visible = true; x.m.color.setRGB(2.6, 1.25, 2.1); x.ring.scale.setScalar(1); x.m.opacity = .95; } const f = frame(0); seat(f); cam.copy(camera.position); look.copy(ship.position); engine(true); },
    stop() { F.on = false; engine(false); trail.visible = false; },
    hide() { g.visible = false; },
    park(root) { g.visible = true; trail.visible = false; light.intensity = 0; for (const x of gates) x.ring.visible = x.halo.visible = false; ship.position.set(0, 1.62, 0).applyQuaternion(root.quaternion).add(root.position); ship.quaternion.copy(root.quaternion); tail.forEach(s => s.material.opacity = .35); },
    // in: x and y, -1..1. Returns true when the flight is over.
    step(dt, inp) { F.t += dt; const f = frame(F.u), drop = -f.t.y, fast = 62 + 46 * Math.max(0, drop) - 14 * Math.max(0, -drop);
      F.v = damp(F.v, F.u > .955 ? 20 : fast, F.t < 2 ? .9 : 1.3, dt); F.u = Math.min(1, F.u + F.v * dt / LEN);
      const next = gates.find(x => !x.done), pull = next && next.u - F.u < .055 ? .55 : 0;   // a light nearby draws the scout a little toward it
      F.vx = damp(F.vx, inp.x * 17 + (next ? (next.ox - F.x) * pull : -F.x * .3), 4.5, dt); F.vy = damp(F.vy, inp.y * 12 + (next ? (next.oy - F.y) * pull : -F.y * .3), 4.5, dt); F.x = clamp(F.x + F.vx * dt, -15, 15); F.y = clamp(F.y + F.vy * dt, -8, 9);
      const n = frame(F.u); seat(n); face(n, dt); F.roll = damp(F.roll, reduced ? 0 : clamp(-F.vx * .045, -.7, .7), 5, dt); ship.rotateZ(F.roll); ship.rotateX(-F.vy * .012);
      for (const x of gates) { if (!x.done && F.u >= x.u) { x.done = true; F.passed++; const near = Math.hypot(F.x - x.ox, F.y - x.oy) < 5.6; if (near) { x.hit = .001; F.got++; F.v += 9; chime(F.got - 1); x.m.color.setRGB(1.1, 2.4, 2.3); } else x.m.opacity = .3; onGate(F.got, near); }
        if (x.hit) { x.hit += dt; const k = Math.min(1, x.hit / .9); x.ring.scale.setScalar(1 + 1.4 * k * (2 - k)); x.halo.material.opacity = .5 + .5 * (1 - k); x.m.opacity = .95 - .55 * k; } else x.halo.material.opacity = .42 + .14 * Math.sin(F.t * 3 + x.u * 40); }
      light.intensity = 14; const bl = .6 + .4 * Math.sin(F.t * 7); tail.forEach(s => s.material.opacity = bl);
      if (hum) for (const h of hum) { h.o.frequency.setTargetAtTime(110 + F.v * 1.9 + Math.abs(F.vx) * 3, A.c.currentTime, .1); h.e.gain.setTargetAtTime(.012 + F.v * .00012, A.c.currentTime, .1); }
      hist.unshift(ship.position.clone()); if (hist.length > N) hist.pop(); for (let i = 0; i < N; i++) { const h = hist[Math.min(i, hist.length - 1)], k = Math.max(0, 1 - i / Math.max(2, hist.length - 1)), w = .05 + .06 * (1 - k); pos.set([h.x + n.r.x * w, h.y + n.r.y * w + .1, h.z + n.r.z * w, h.x - n.r.x * w, h.y - n.r.y * w + .1, h.z - n.r.z * w], i * 6); const c = k * k * .8 * clamp((h.distanceTo(camera.position) - 5) / 14, 0, 1); col.set([c * 1.2, c * .5, c, c * .5, c * 1.1, c * 1.2], i * 6); } geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
      const tall = camera.aspect < .8, back = tall ? 9.5 : 7.2; want.copy(ship.position).addScaledVector(n.t, -back - F.v * .02).addScaledVector(n.up, 2.1); want.y = Math.max(want.y, 5); const a = 1 - Math.exp(-(F.t < 1.5 ? 2.2 : 7) * dt); cam.lerp(want, a); cam.addScaledVector(n.t, F.v * dt * (1 - a) * (F.t < 1.5 ? .3 : .85)); look.lerp(want.copy(ship.position).addScaledVector(n.t, 16).addScaledVector(n.r, F.vx * .12), 1 - Math.exp(-9 * dt));
      camera.position.copy(cam); camera.up.set(0, 1, 0); camera.lookAt(look); if (!reduced) camera.rotateZ(F.roll * .35); F.fov = (reduced ? 62 : 58 + F.v * .16) * (tall ? 1.18 : 1); return F.u >= 1; },
    // the last picture: every light you gathered climbs and rings the moon
    finale(k, moonDir) { const e = k * k * (3 - 2 * k), base = new T.Vector3(CENTRE[0], top, CENTRE[1]).addScaledVector(moonDir, 420), r = new T.Vector3(-moonDir.z, 0, moonDir.x).normalize(), up = r.clone().cross(moonDir).negate(); if (up.y < 0) up.negate(); let i = 0; for (const x of gates) { if (!x.hit) { x.ring.visible = x.halo.visible = k < .25; continue; } const a = i++ / Math.max(1, F.got) * TAU - Math.PI / 2, p = base.clone().addScaledVector(r, Math.cos(a) * 92).addScaledVector(up, Math.sin(a) * 92); x.ring.position.lerpVectors(x.home, p, e); x.halo.position.copy(x.ring.position); x.ring.lookAt(camera.position); x.ring.scale.setScalar(2.2); x.m.opacity = .9; x.halo.scale.setScalar(19 + 26 * e); x.halo.material.opacity = .9; } },
    reset() { for (const x of gates) { x.hit = 0; x.done = false; x.ring.scale.setScalar(1); x.m.color.setRGB(2.6, 1.25, 2.1); x.m.opacity = .95; x.halo.material.opacity = .5; x.ring.position.copy(x.home); x.halo.position.copy(x.home); x.halo.scale.setScalar(19); x.ring.lookAt(x.home.clone().add(frame(x.u).t)); } }
  });
}
