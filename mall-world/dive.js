// dive.js: the way into Mall World. Walk through the arches into a room of screens, and the whale shark swimming on the
// floor comes up out of it and takes you down: the sea, the magenta rim, then a mall with no bottom floor.
// Everything follows one clock (S.t, in seconds), so a test can jump to any moment with __dive.seek(t).
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SHARK, sharkGeometry, sharkMaterial, swayAt, whaleGeometry, whaleMaterial, makeJellies, makeCrowd } from './dive-creatures.js?v=1';
import { MALL, makeArches, makeRoom, makeStream, makeRim, makeMall, makeWater } from './dive-places.js?v=1';
import { dressKT } from './review-engine/kt-look.js?v=night4';
import { makeSound } from './dive-sound.js?v=2';
import { makeGate } from './dive-gate.js?v=3';
import { makeLook } from './look.js?v=look10';
import { scan } from './look-props.js?v=look8';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, small = Math.min(innerWidth, innerHeight) < 560;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (a, b, c, d, x) => ease(a, b, x) * (1 - ease(c, d, x));
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ---- When things happen, in seconds after "Step inside" ----
export const AT = { stop: 15, rise: 17, seated: 20, gone: 24, jelly: 24, rim: 45, mall: 52, bottom: 77, lids: 82.5, end: 85.5 };
const START_Z = 40, SADDLE = -1.05, BASE_Y = 1.25;

// ---- Set-up ----
let renderer;
try { renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: !touch, powerPreference: 'high-performance' }); }
catch (e) { $('lead').textContent = 'This browser could not start 3D graphics.'; $('go').textContent = 'Go in anyway'; $('go').disabled = false; throw e; }
let ratio = Math.min(devicePixelRatio || 1, touch ? 1.75 : 1.75);
const scene = new T.Scene(), camera = new T.PerspectiveCamera(70, 1, .1, 400);
const shared = { uTime: { value: 0 }, uDist: { value: 0 }, uFog: { value: new T.Color() }, uFogD: { value: .02 }, uKey: { value: new T.Color('#7fd0ff') }, uPx: { value: 800 } };
const water = makeWater(shared), arches = makeArches(shared, { cells: 9 }), room = makeRoom(shared);
arches.group.position.z = 12 + arches.length;
const shark = new T.Mesh(sharkGeometry(), sharkMaterial(shared)); shark.frustumCulled = false;
const sharkAt = new T.Group(); sharkAt.add(shark);
const whale = new T.Mesh(whaleGeometry(), whaleMaterial(shared)); whale.frustumCulled = false;
const few = small ? .55 : 1;
const near = makeJellies(shared, { count: Math.round(620 * few), range: 130, rmin: 8, rmax: 34, rnd });
const bells = makeJellies(shared, { count: 34, range: 230, rmin: 2.2, rmax: 6.2, rich: true, rnd, size: [.75, 1.15] }); bells.material.uniforms.uWarm.value = .5;
const crowd = makeCrowd(shared, { count: Math.round(5200 * few), range: 170, rmin: 14, rmax: 62, rnd });
const snow = makeStream(shared, { count: Math.round(900 * few), range: 60, rmin: 1.5, rmax: 16, rnd, size: .035 }), glitter = makeStream(shared, { count: Math.round(5200 * few), range: 90, rmin: 2.5, rmax: 26, rnd, warm: 1, size: .12 });
const rims = [0, 1, 2].map(i => makeRim(shared, 9 + i * .8)), mall = makeMall(shared);
scene.add(water.mesh, arches.group, room.mesh, sharkAt, whale, near.mesh, bells.mesh, crowd.mesh, snow.mesh, glitter.mesh, mall.group, ...rims.map(r => r.mesh));
scene.fog = new T.FogExp2('#1238e6', .001);
const sky = new T.HemisphereLight('#bfe0ff', '#4a3cff', 2.1), key = new T.DirectionalLight('#dff4ff', 1.7); key.position.set(2, 8, 4); const rim = new T.DirectionalLight('#8fdcff', 1.6); rim.position.set(-2, 3, -9); scene.add(sky, key, rim);   // the rim comes from ahead, so KT keeps an edge against the blue
// The finish (look.js): the hall of arches and the screen room mirror underfoot until the sea takes the floor; then light slants down from the surface.
const finish = makeLook({ renderer, scene, mobile: small, still: calm }), dry = () => S.t < AT.seated - 1.4; finish.hide.push(sharkAt);
const glossy = [[0, 0, 15.8, 23.8, 1.1], [0, 12 + arches.length / 2, 6.9, arches.length, .3]].map(([x, z, w, d, k]) => [finish.floor({ x, z, w, d, strength: 1.1, blur: 1.1, rough: .6, tint: '#dfe6ff', far: .02, when: dry }), k]).filter(q => q[0]);
const shafts = finish.beams([[-13, 17, -15], [-4, 19, -24], [6, 18, -19], [14, 17, -10], [1, 19, -33]], { color: '#8fcfff', opacity: 0, r0: .9, r1: 4.6, length: 30, edge: 1, fall: 1.1, haze: .012, near: [5, 16] }); if (shafts) shafts.rotation.z = .12;
document.fonts?.load?.('700 74px "Noto Serif TC"', '唱片鐘錶香水玩具寫真電玩麵包旅行水族館鞋花眼鏡').then(() => document.fonts.load('34px Michroma')).then(() => mall.redraw(), () => {});

// ---- KT, and what falls with her ----
const kt = new T.Group(); scene.add(kt); let faceKT = null, mixer = null, clips = {}, playing = null, legs = [], arms = [], chest = null;
const loader = new GLTFLoader(), MODELS = document.body.dataset.models || 'models/';
const fit = (g, height) => { const b = new T.Box3().setFromObject(g), s = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), k = height / s.y, h = new T.Group(); g.scale.setScalar(k); g.position.set(-c.x * k, -b.min.y * k, -c.z * k); h.add(g); return h; };
const ktReady = new Promise(done => loader.load(MODELS + 'kt.glb?v=rig4', m => {
  const ktFace = dressKT(m.scene, { patch: true }); kt.add(fit(m.scene, 1.66)); faceKT = dt => ktFace.update({ browL: .12, browR: .12 }, dt); const bone = n => m.scene.getObjectByName(n);
  legs = [['HipL', 'KneeL'], ['HipR', 'KneeR']].map(([h, k]) => ({ hip: bone(h), knee: bone(k) })).filter(l => l.hip && l.knee).map(l => ({ ...l, h0: l.hip.quaternion.clone(), k0: l.knee.quaternion.clone() }));
  arms = [['ShoulderL', 1], ['ShoulderR', -1]].map(([n, m]) => ({ b: bone(n), m })).filter(a => a.b).map(a => ({ ...a, q0: a.b.quaternion.clone() })); chest = bone('Chest');
  m.scene.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  mixer = new T.AnimationMixer(m.scene); for (const a of m.animations) clips[a.name.toLowerCase()] = mixer.clipAction(a); done(true);
}, undefined, () => done(false)));
const play = n => { const c = clips[n]; if (!c || c === playing) return; c.reset().fadeIn(.35).play(); playing?.fadeOut(.35); playing = c; };
const falling = [];
function loadFalling() {
  if (falling.length) return;
  // [file, height, distance from the middle, angle, speed against hers, where it starts]
  for (const [f, h, r, a, v, z] of [['payphone', 2.3, 6.4, .5, -3.2, -60], ['vending', 2.2, 7.2, 2.5, -4.4, -95], ['cart', 1.4, 5.6, 3.9, -2.6, -45], ['cart', 1.4, 7.6, 5.4, -5, -120]]) {
    const o = { g: new T.Group(), r, a, v, z, sx: rnd() - .5, sy: rnd() - .5 }; o.g.visible = false; falling.push(o); scene.add(o.g);
    loader.load(`${MODELS}props/${f}.glb`, m => { const s = fit(m.scene, h); s.position.y = -h / 2; o.g.add(s); }, undefined, () => {});
  }
}

// ---- Glow. Turns itself off where the device can't keep up. ----
let composer = null, bloom = null, gatePost = null, gateSlow = 0;
async function loadGlow() {
  if (q.get('fx') === '0') return;
  try { const P = await import('postprocessing'); const c = new P.EffectComposer(renderer, { frameBufferType: T.HalfFloatType, multisampling: 0 }); c.addPass(new P.RenderPass(scene, camera));
    bloom = new P.BloomEffect({ intensity: 1.05, luminanceThreshold: .42, luminanceSmoothing: .35, mipmapBlur: true, radius: .72 }); c.addPass(new P.EffectPass(camera, bloom, new P.VignetteEffect({ darkness: .42, offset: .3 }), finish.grade(P, 'dream', { amount: .6 }))); composer = c; loadGlow.P = P; size(); } catch (e) { composer = null; }
}
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer?.setSize(w, h, false); gatePost?.setSize(w, h, false); camera.aspect = w / h; shared.uPx.value = h * ratio * .9; crowd.material.uniforms.uPx.value = h * ratio * .9; }
addEventListener('resize', size);

// ---- Steering: drag anywhere, or arrows and WASD, or a stick ----
const steer = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, used: false }, keys = new Set(); let drag = null;
$('view').addEventListener('pointerdown', e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: steer.tx, ty: steer.ty }; try { $('view').setPointerCapture(e.pointerId); } catch {} });
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const k = 9 / Math.min(innerWidth, innerHeight); steer.tx = clamp(drag.tx + (e.clientX - drag.x) * k, -4.4, 4.4); steer.ty = clamp(drag.ty - (e.clientY - drag.y) * k, -3, 3); if (S.t > AT.gone) steer.used = true; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (drag?.id === e.pointerId) drag = null; });
const DIR = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] };
addEventListener('keydown', e => { if (DIR[e.code] && S.on) { keys.add(e.code); e.preventDefault(); if (S.t > AT.gone) steer.used = true; } }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function readSteer(dt) {
  let x = 0, y = 0; for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; }
  const p = navigator.getGamepads?.()?.[0]; if (p) { if (Math.abs(p.axes[0]) > .18) x += p.axes[0]; if (Math.abs(p.axes[1]) > .18) y -= p.axes[1]; }
  steer.tx = clamp(steer.tx + x * 7 * dt, -4.4, 4.4); steer.ty = clamp(steer.ty + y * 6 * dt, -3, 3); if ((x || y) && S.t > AT.gone) steer.used = true;
  const free = ease(AT.gone, AT.gone + 2, S.t) * (1 - ease(AT.bottom, AT.bottom + 3, S.t)); if (S.t < AT.gone) steer.tx = steer.ty = 0;
  const k = 5.5, c = 4.2; for (const a of ['x', 'y']) { const v = 'v' + a; steer[v] += ((steer['t' + a] * free - steer[a]) * k - steer[v] * c) * dt; steer[a] += steer[v] * dt; }
}

// ---- The run ----
const S = { on: false, t: 0, idle: 0, dist: 0, fall: 0, done: false, arch: 0, rang: 0, rimAt: [], rimHit: 0 }, sound = makeSound(), V = (x, y, z) => new T.Vector3(x, y, z);
const speed = t => (calm ? .5 : 1) * (12 * ease(AT.seated - .5, AT.gone + 2, t) + 9 * ease(AT.rim - 2, AT.rim + 5, t) - 9 * ease(AT.mall, AT.mall + 4, t)), drop = t => (calm ? .45 : 1) * (7 * ease(AT.mall - 3, AT.mall + 1, t) + 17 * ease(AT.mall + 3, AT.bottom, t));
{ let d = 0; const want = [AT.rim + .5, AT.rim + 3, AT.rim + 5.5]; for (let t = 0; t < AT.mall + 3; t += 1 / 60) { d += speed(t) / 60; if (S.rimAt.length < 3 && t >= want[S.rimAt.length]) S.rimAt.push(d); } }
const C = { a: new T.Color(), b: new T.Color() }, mixc = (out, stops, t) => { let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++; out.copy(C.a.set(stops[i][1])).lerp(C.b.set(stops[i + 1][1]), clamp((t - stops[i][0]) / (stops[i + 1][0] - stops[i][0]))); };
const CORE = [[0, '#1238e6'], [AT.rim, '#1b3df0'], [AT.rim + 5, '#6a24dc'], [AT.mall + 4, '#2414a0'], [AT.bottom - 3, '#4a2cc0'], [AT.bottom + 4, '#efe3ff'], [AT.end, '#fff4fb']], EDGE = [[0, '#050d6b'], [AT.rim, '#060b66'], [AT.mall, '#0a0650'], [AT.bottom - 2, '#0b0748'], [AT.bottom + 5, '#e3d2ff'], [AT.end, '#fff0fa']];
const camP = V(0, 2, START_Z + 5), camL = V(0, 1.4, START_Z - 5), a = V(), b = V(); let roll = 0;

// Camera marks. Each gives a place, something to look at, and a lens; they blend by time.
function shot(t, z, tall) {
  const back = tall ? 1.28 : 1, marks = [
    [0, () => [V(0, 2.25, z + 4.9 * back), V(0, tall ? .55 : .5, z - 4), 70]],
    [2.5, () => [V(0, 2.0, z + 4.2 * back), V(0, 1.75, z - 7), 74]],
    [12.5, () => [V(0, 2.4, z + 4.8 * back), V(0, 1.5, z - 6), 76]],
    [16.3, () => [V(0, 7.9, 6.4 * back), V(0, 0, -.6), 76]],
    [18.2, () => [V(-4.5, 5.6, 7.6 * back), V(0, .8, 0), 72]],
    [21.4, () => [V(-9.4 * back, 2.7, -3.6 * back), V(0, .9, .4), 62]],
    [24, () => [V(-7.0 * back, 3.4, -8.8 * back), V(0, .7, -.4), 62]],
    [26, () => [V(-7.6 * back, 4.2, 1.6 * back), V(0, 1.2, -1.6), 64]],
    [28.6, () => [V(-3.4, 4.0, 5.4 * back), V(0, 1.5, -3.2), 68]],
    [32, () => [V(0, 3.75, 4.5 * back), V(0, 1.55, -6), 74]],
    [AT.rim, () => [V(0, 3.7, 4.5 * back), V(0, 1.7, -8), 78]],
    [AT.mall + 2, () => [V(1.2, 4.2, 5.0 * back), V(0, .9, -9), 82]],
    [AT.mall + 12, () => [V(-1.6, 4.4, 4.9 * back), V(0, .7, -9), 86]],
    [AT.bottom, () => [V(0, 4.0, 4.7 * back), V(0, 1.0, -11), 92]],
    [AT.end, () => [V(0, 3.4, 5.4 * back), V(0, 1.2, -14), 80]]];
  let i = 0; while (i < marks.length - 2 && t > marks[i + 1][0]) i++;
  const A = marks[i][1](), B = marks[i + 1][1](), k = ease(marks[i][0], marks[i + 1][0], t); A[0].lerp(B[0], k); A[1].lerp(B[1], k); A[2] = lerp(A[2], B[2], k); return A;
}

const FLOORS = ['3F', '2F', '1F']; const floorName = n => n < 3 ? FLOORS[n] : n < 15 ? 'B' + (n - 2) : n < 26 ? 'B' + [13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597][n - 15] : '∞';
let floorShown = '';

function step(dt) {
  S.idle += dt; shared.uTime.value += dt;
  if (S.on && !S.done) S.t += dt;
  const t = S.t, tall = innerHeight > innerWidth * 1.1; readSteer(dt);
  S.dist += speed(t) * dt; S.fall += drop(t) * dt; shared.uDist.value = S.dist;

  // KT walks in and stops in the middle of the room
  const walk = clamp(t / AT.stop), z = START_Z * (1 - (walk + (walk > .9 ? 0 : 0))), sit = ease(AT.rise + .9, AT.seated - .2, t), up = ease(AT.rise, AT.seated, t);
  const s2 = ease(AT.rise - .2, AT.seated - .6, t);
  // The shark: light on the floor, circling, then under her feet, then real
  const circ = ease(9.5, 11, t), home = ease(13.2, AT.rise - .3, t), ang = (t - 9.5) * .95, cx = Math.cos(ang) * 4.6, cz = -1 + Math.sin(ang) * 6.2, head = Math.atan2(Math.sin(ang) * 4.6, -Math.cos(ang) * 6.2);
  sharkAt.visible = t > 9.4;
  const hx = lerp(cx, 0, home) + steer.x, hz = lerp(cz, -SADDLE, home); let turn = Math.atan2(-Math.sin(-head), Math.cos(head)); turn = Math.atan2(Math.sin(head), Math.cos(head)); const yaw0 = turn * (1 - home);
  sharkAt.position.set(hx, lerp(.03, BASE_Y, up) + steer.y + (up > .99 ? Math.sin(S.idle * .7) * .12 : 0), hz);
  sharkAt.scale.set(1, lerp(.008, 1, s2), 1);
  const ride = ease(AT.seated, AT.gone, t), tip = calm ? 0 : bump(AT.mall - 3, AT.mall - .6, AT.mall + .2, AT.mall + 3.2, t);   // tip: over the edge, nose down
  sharkAt.rotation.set((-.3 * tip + steer.vy * .06 + Math.sin(S.idle * .5) * .03 * ride) , yaw0 - steer.vx * .07, -steer.vx * .1 * ride, 'YXZ');
  const u = shark.material.uniforms; u.uLight.value = 1 - ease(AT.rise + .2, AT.seated - .4, t); u.uGlow.value = 1 + .5 * bump(AT.rise, AT.rise + 1.5, AT.seated, AT.gone, t); u.uGain.value = lerp(1, .8, ride);

  if (up < 1) { kt.position.set(0, lerp(.02, 0, up), z); kt.rotation.set(0, Math.PI, 0); }
  if (up > 0) { // On her back, moving with the swim
    const sway = swayAt(SADDLE, shared.uTime.value, u.uGain.value); a.set(sway, .74, SADDLE).multiply(sharkAt.scale).applyEuler(sharkAt.rotation).add(sharkAt.position);
    const y = a.y - sit * .56; kt.position.set(a.x * up, Math.max(up < 1 ? .02 : -99, y), lerp(z, a.z, up)); kt.rotation.set(sharkAt.rotation.x, Math.PI + sharkAt.rotation.y, -sharkAt.rotation.z * .8, 'YXZ');
  }
  if (mixer) {
    for (const l of legs) { l.hip.quaternion.copy(l.h0); l.knee.quaternion.copy(l.k0); }
    for (const m of arms) m.b.quaternion.copy(m.q0);
    if (!S.on || t > AT.stop - .1) play('idle'); else play('walk'); if (playing === clips.walk) playing.timeScale = START_Z / AT.stop * playing.getClip().duration / 1.29 * .62;
    mixer.update(dt); faceKT?.(Math.max(dt, 1e-3));
    if (sit > 0) for (const l of legs) { l.hip.rotateX(-1.42 * sit); l.knee.rotateX(1.12 * sit); }
    // Arms float up when the fall takes hold
    const fl = .55 * ride + .5 * ease(AT.mall, AT.mall + 6, t); for (const m of arms) m.b.rotateZ(m.m * fl * (.8 + .2 * Math.sin(S.idle * 1.3 + m.m)));
  }

  // Places
  arches.material.uniforms.uShift.value = -.31 + .03 * Math.sin(S.idle * .4) * (1 - ease(0, 3, t)) - t * .04; arches.material.uniforms.uDim.value = 1 - ease(14.5, 17, t) * .75; arches.group.visible = t < AT.seated + .6;
  room.material.uniforms.uOn.value = .25 + .75 * ease(5, 10, t); room.material.uniforms.uGone.value = ease(AT.seated - 1.4, AT.gone - .4, t); room.mesh.visible = t < AT.gone;
  if (S.on && t < AT.stop) { const n = Math.floor((START_Z - z + 3) / 5); if (n > S.arch && n <= 6) { S.arch = n; sound.arch(n - 1); } }
  if (t > AT.rise && !S.rang) { S.rang = 1; sound.rise(); }

  const inSea = ease(AT.seated - 1.5, AT.gone, t), sea = inSea * (1 - ease(AT.rim + 1, AT.mall, t)), inMall = ease(AT.mall - 2.5, AT.mall + 2.5, t), light = ease(AT.bottom - 1, AT.bottom + 5, t);
  near.material.uniforms.uAmt.value = sea; crowd.material.uniforms.uAmt.value = sea; near.mesh.visible = crowd.mesh.visible = sea > .01;
  bells.material.uniforms.uAmt.value = inSea * (1 - light); snow.material.uniforms.uAmt.value = .5 * inSea * (1 - light); glitter.material.uniforms.uAmt.value = bump(AT.rim, AT.rim + 3, AT.mall + 1, AT.mall + 7, t) * 1.9 + .22 * inMall * (1 - light); glitter.mesh.visible = t > AT.rim - 1; bells.mesh.visible = snow.mesh.visible = inSea > .01;
  whale.visible = t > AT.gone && t < AT.rim + 4; whale.position.set(4.5 - (t - 24) * .32, -6.4 + Math.sin(S.idle * .4) * .5, -16 + (t - 24) * .25); whale.rotation.y = .45; whale.scale.setScalar(.62); whale.material.uniforms.uAmt.value = bump(AT.gone, AT.gone + 3, AT.rim, AT.rim + 4, t);
  rims.forEach((r, i) => { const rz = S.dist - S.rimAt[i]; r.mesh.visible = rz > -95 && rz < 10 && t > AT.gone; r.mesh.position.set(0, 1, rz); r.mesh.rotation.z = S.idle * .12 * (i % 2 ? -1 : 1) + i; r.material.uniforms.uAmt.value = ease(-95, -45, rz) * 1.05; if (rz > 0 && S.rimHit <= i && t > AT.gone) { S.rimHit = i + 1; sound.rim(i); } });
  mall.group.visible = inMall > .001 && light < .999; mall.uniforms.uAmt.value = inMall; mall.uniforms.uFall.value = S.fall; mall.uniforms.uTwist.value = ease(AT.mall + 8, AT.bottom, t) * (calm ? 0 : 1);
  for (const o of falling) { o.g.visible = inMall > .4 && light < .9; if (!o.g.visible) continue; const w = ((o.z + (t - AT.mall) * -o.v * 1.6) % 90 + 90) % 90 - 74; o.g.position.set(Math.cos(o.a + t * .03) * o.r, Math.sin(o.a + t * .03) * o.r * .8, w); o.g.rotation.set(t * o.sx * .9 + o.a, t * o.sy + o.r, t * o.sx * .5); }

  // Water, fog and light
  const w = water.material.uniforms; mixc(w.uCore.value, CORE, t); mixc(w.uEdge.value, EDGE, t); w.uTop.value.set('#4fa8ff').multiplyScalar(.7 * (1 - inMall)); w.uTight.value = lerp(1.5, .6, light); shared.uFog.value.copy(w.uCore.value).lerp(w.uEdge.value, .35 * (1 - light));
  scene.fog.color.copy(shared.uFog.value); scene.fog.density = lerp(.012, .42, Math.pow(light, 3));
  shared.uFogD.value = lerp(lerp(.012, .017, inMall), .5, Math.pow(light, 3)); shared.uKey.value.set('#7fd0ff').lerp(C.a.set('#ff9be6'), .55 * bump(AT.rim, AT.rim + 4, AT.mall + 4, AT.mall + 12, t) + .25 * inMall).lerp(C.b.set('#ffffff'), light);
  sky.intensity = 2.1 + light * 2.5; sky.color.set('#bfe0ff'); key.intensity = 1.5 + light * 2;

  // Jellyfish near her ring and light up
  for (let i = 0; i < bells.count; i++) { const jz = bells.z(i, S.dist), o = i * 3; let h = bells.hit[i]; if (inSea > .8 && light < .3 && h < .02 && Math.abs(jz + .5) < 3.2 && Math.hypot(bells.at[o] - sharkAt.position.x, bells.at[o + 1] - sharkAt.position.y) < 2.7) { h = 1; sound.bell(i); S.bells = (S.bells || 0) + 1; } else h = Math.max(0, h - dt * .55); bells.hit[i] = h; } bells.iHit.needsUpdate = true;
  sound.update(dt, { arch: 1 - ease(AT.stop, AT.seated, t), sea: sea, fall: Math.max(ease(AT.rim + 3, AT.mall + 6, t), 0), mall: inMall, hush: ease(AT.bottom + 2, AT.lids - 1, t) });

  for (const [f, k] of glossy) f.strength = k * (1 - ease(AT.rise - .4, AT.seated - 1.4, t)); if (shafts) { const on = inSea * (1 - inMall); shafts.visible = on > .01; shafts.material.uniforms.uOp.value = .2 * on; }

  // Camera
  const [p, l, fov] = shot(t, z, tall), f = ease(AT.gone, 32, t) * .62; p.x += sharkAt.position.x * f; p.y += steer.y * f; l.x += sharkAt.position.x * f * 1.25; l.y += steer.y * f * 1.2;
  if (!S.on) { p.x += Math.sin(S.idle * .3) * .25; p.y += Math.sin(S.idle * .23) * .1; }
  const shake = calm ? 0 : .05 * ease(AT.mall + 8, AT.bottom, t) * (1 - light) + .05 * bump(AT.rise, AT.rise + .4, AT.rise + 1, AT.seated, t); p.x += Math.sin(S.idle * 31) * shake; p.y += Math.sin(S.idle * 37 + 1) * shake;
  p.y += 1.7 * tip; p.z += 1.6 * tip; camera.position.copy(p); camera.lookAt(l); camera.rotateX(.17 * bump(AT.mall - 3, AT.mall - 1.4, AT.mall - 1, AT.mall + 1.6, t) * (calm ? 0 : 1) - .2 * bump(AT.mall - .5, AT.mall + 1.6, AT.mall + 2, AT.mall + 4.5, t) * (calm ? 0 : 1)); roll = calm ? 0 : -steer.vx * .018 * f + .22 * Math.sin((t - AT.mall) * .22) * ease(AT.mall + 2, AT.mall + 10, t) * (1 - light); camera.rotateZ(roll);
  const vf = tall ? Math.min(100, fov * 1.13) : fov; if (Math.abs(camera.fov - vf) > .01 || camera.userData.asp !== camera.aspect) { camera.fov = vf; camera.userData.asp = camera.aspect; camera.updateProjectionMatrix(); }
  if (bloom) bloom.intensity = 1.0 + .5 * bump(AT.rim, AT.rim + 4, AT.mall, AT.mall + 6, t) - .75 * light;

  // Words on the screen
  $('hint').classList.toggle('show', t > 29 && t < AT.rim && !steer.used); const fn = inMall > .5 && light < .6 ? floorName(Math.floor(S.fall / MALL.gap)) : ''; if (fn !== floorShown) { floorShown = fn; $('floor').textContent = fn; $('floor').classList.toggle('show', !!fn); }
  const lid = ease(AT.lids, AT.end - .6, t); document.documentElement.style.setProperty('--lid', lid.toFixed(3));
  if (t >= AT.end && !S.done) { S.done = true; leave(); }
}
const draw = (dt = 1 / 60) => { finish.draw(camera, dt); if (composer) composer.render(); else renderer.render(scene, camera); };

// ---- Out the other side ----
function leave() {
  S.done = true; sound.sleep(true); window.leaveDive();
}

// ---- Page ----
const go = $('go');
// First the testing room, once; then the walk in. If it can't be built, the walk starts straight away.
let gate = null;
function enter() { try { sound.start(); gate = makeGate({ renderer, sound, calm, onDone: () => { begin(); document.body.classList.remove('gating'); } }); dressGate(); document.body.classList.add('going', 'gating'); $('title').inert = true; $('skip').hidden = false; $('skip').textContent = 'Skip the test'; $('view').setAttribute('aria-label', gate.about); $('view').focus?.(); gate.begin().catch(e => { console.warn('testing room', e); gate.stop(); begin(); }); } catch (e) { console.warn('testing room', e); gate = null; begin(); } }
// The testing room gets the same finish: painted block walls with a real surface, light falling from the tube, a little haze, glow and grade.
function dressGate() {
  const { scene: room2, camera: cam2 } = gate, P = loadGlow.P, dress = makeLook({ renderer, scene: room2, mobile: small, still: calm }); room2.fog = new T.Fog('#4a3f7c', 1.8, 9);
  room2.traverse(o => { if (o.material?.isMeshStandardMaterial && o.geometry?.parameters?.height > .3 && o.material.map && !o.material.normalMap) scan(o.material, 'white_plaster_02', { repeat: [2, 1.4], relief: .35, rough: false }); });
  gate.air = dress.beams([-.4, 0, .4].map(x => [x, 2.6, -.3]), { color: '#fff0fb', opacity: .07, r0: .08, r1: .75, length: 1.8, haze: .05, near: [.7, 1.8] });
  if (P && composer) { const c = new P.EffectComposer(renderer, { frameBufferType: T.HalfFloatType, multisampling: small ? 0 : 4 }); c.addPass(new P.RenderPass(room2, cam2)); c.addPass(new P.EffectPass(cam2, new P.BloomEffect({ intensity: .55, luminanceThreshold: .78, luminanceSmoothing: .2, mipmapBlur: true, radius: .65 }), new P.VignetteEffect({ darkness: .4, offset: .3 }), dress.grade(P, 'dream', { amount: .55 }))); gatePost = c; c.setSize(innerWidth, innerHeight, false); }
  const plain = gate.draw; gate.draw = () => { if (gate.air) gate.air.material.uniforms.uOp.value = .07 * Math.max(0, 1 - (gate.G.at === 'last' || gate.G.at === 'line' || gate.G.at === 'through' ? 1 : 0)); gatePost && (gate.G.on || gate.G.t) ? gatePost.render() : plain(); };
}
const gating = () => !!gate && !gate.G.done && !S.on;
const VIEW = $('view').getAttribute('aria-label');
function begin() { sound.start(); $('view').setAttribute('aria-label', VIEW); $('skip').textContent = 'Skip'; loadFalling(); S.on = true; document.body.classList.add('going'); $('title').inert = true; $('skip').hidden = false; $('view').focus?.(); }
go.onclick = enter; $('skip').onclick = () => { if (gating()) { gate.stop(); begin(); } else leave(); }; $('skip0').onclick = leave;
$('mute').onclick = () => { sound.mute(!sound.muted); $('mute').setAttribute('aria-pressed', sound.muted); $('mute').textContent = sound.muted ? 'Sound off' : 'Sound on'; };
document.addEventListener('visibilitychange', () => sound.sleep(document.hidden));
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); if (S.on || gating()) leave(); });
size();
let last = 0, slow = 0, run = true, count = 0;
function frame(n) { if (!run) return; requestAnimationFrame(frame); const raw = (n - last) / 1000; last = n; if (raw > 2) return; if (gating()) { for (let left = Math.min(.4, raw); left > .001; left -= .05) gate.step(Math.min(.05, left)); if (gating()) gate.draw(); gateSlow = raw > 1 / 27 ? gateSlow + raw : Math.max(0, gateSlow - raw * .5); if (gateSlow > 2 && gatePost) { gatePost.dispose(); gatePost = null; renderer.setRenderTarget(null); } return; } for (let left = Math.min(.4, raw); left > .001; left -= .05) step(Math.min(.05, left)); draw();
  // Too slow for two seconds: first fewer pixels, then no glow.
  count++; slow = raw > 1 / 27 ? slow + raw : Math.max(0, slow - raw * .5); if (slow > 2 && count > 90) { slow = 0; if (ratio > 1) { ratio = Math.max(1, ratio * .72); size(); } else if (composer) { composer.dispose(); composer = null; bloom = null; renderer.setRenderTarget(null); size(); } }
}
Promise.all([Promise.race([ktReady, new Promise(r => setTimeout(r, 9000))]), Promise.race([loadGlow(), new Promise(r => setTimeout(r, 6000))])]).then(() => { go.disabled = false; go.textContent = 'Step inside'; $('lead').textContent = 'Better with headphones.'; document.body.classList.add('ready'); });
step(0); if (!q.has('hold')) requestAnimationFrame(frame);
window.__dive = { S, enter, get gate() { return gate; }, AT, steer, camera, renderer, begin, step, draw, ready: ktReady, stop: () => { run = false; }, falling,
  seek(t, h = 1 / 30) { run = false; if (!S.on) begin(); while (S.t < t && !S.done) step(h); draw(); return S.t; } };
