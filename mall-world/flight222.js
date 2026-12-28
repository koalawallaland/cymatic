// flight222.js: Flight 222, start to finish. Dusk above the clouds, the mushrooms learn to fly, a night bay, and Kudos on the terrace.
// The sky: flight222-sky.js. The bay: flight222-bay.js. KT, Sonny and Kudos's hands: flight222-cast.js. The gusts: flight222-game.js.
// Once the plane is down everything is seen through Kudos's eyes. He is never shown, not even in the wet floor.
import * as T from 'three';
import { BloomEffect, Effect, EffectAttribute, EffectComposer, EffectPass, RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import { makeLook } from './look.js?v=look10';
import { shaftGeometry, shaftMaterial } from './drive-finish.js?v=night4';
import { makeLittlePlane } from './little-plane.js?v=look8';
import { makeMyceliumPilot } from './mycelium-pilot.js?v=look8';
import { makeSky } from './flight222-sky.js?v=look9';
import { FRONT, makeBay } from './flight222-bay.js?v=look8';
import { makeHands, makeKT, makeSonny } from './flight222-cast.js?v=look8';
import { GUSTS, makeCatch } from './flight222-game.js?v=look8';
import { makeSound } from './flight222-sound.js?v=look8';
import { isOpen, reunite } from './flight222-gate.js?v=look8';
const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), TEST = q.has('test'), small = Math.min(innerWidth, innerHeight) < 600, calm = matchMedia('(prefers-reduced-motion:reduce)');
const V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, PI = Math.PI;

/* ---------- words. Every line is a placeholder for Astra. [ph] ---------- */
const DESK = matchMedia('(pointer:fine)').matches && !('ontouchstart' in window);   // a keyboard is the likely way to play: name its keys
const SAY = {
  nobody: ['Sonny: “Mama, nobody’s driving.”', 'Sonny：「媽媽，沒有人在開飛機。」'], look: ['KT: “Somebody is. Look.”', 'KT：「有喔，你看。」'],
  left: [DESK ? 'A gust under the left wing. Hold A or the left arrow.' : 'A gust under the left wing. Hold the left side.', DESK ? '左翼下面有陣風。按住 A 或左方向鍵。' : '左翼下面有陣風。按住左邊。'], right: [DESK ? 'Now the right wing. Hold D or the right arrow.' : 'Now the right wing. Hold the right side.', DESK ? '換右翼。按住 D 或右方向鍵。' : '換右翼。按住右邊。'], less: ['It’s learning. This one needs less of you.', '它在學了。這次不用按那麼久。'], alone: ['Watch. It has this one.', '看，這次它自己來。'],
  flying: ['Sonny: “It’s flying!”', 'Sonny：「它會飛了！」'], lights: ['Sonny: “I can see lights!”', 'Sonny：「我看到燈光了！」'], here: ['Sonny: “Kudos!”', 'Sonny：「Kudos！」'], hi: ['KT: “Hi. We got a ride.”', 'KT：「嗨。有人載我們來。」'] };
let sayFor = 0; const say = (k, s = 3.6) => { $('say').textContent = SAY[k][0]; $('zh').textContent = SAY[k][1]; $('words').classList.add('on'); sayFor = s; }, hush = () => { sayFor = 0; $('words').classList.remove('on'); };

/* ---------- picture ---------- */
const R = new T.WebGLRenderer({ canvas: $('stage'), powerPreference: 'high-performance', preserveDrawingBuffer: TEST }); let dpr = TEST ? 1 : Math.min(devicePixelRatio, small ? 1.5 : 1.6); R.setPixelRatio(dpr); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const cam = new T.PerspectiveCamera(46, 1, .03, 2600), sky = makeSky({ R, small }), night = new T.Scene(), look = makeLook({ renderer: R, scene: night, mobile: small, still: calm.matches }), bay = makeBay({ R, scene: night, look, small }); night.add(cam); if (small) sky.key.shadow.mapSize.set(1024, 1024);
look.floor({ x: 0, z: (9 + FRONT) / 2, w: 34, d: 9 - FRONT, y: 0, strength: .62, rough: .75, blur: 1.6, far: .010 });
const comp = new EffectComposer(R, { frameBufferType: T.HalfFloatType, multisampling: small ? 0 : 4 }), pass = new RenderPass(sky.scene, cam), PP = { Effect, EffectAttribute }; comp.addPass(pass); comp.addPass(new EffectPass(cam, ...(small ? [new SMAAEffect()] : []), new BloomEffect({ mipmapBlur: true, luminanceThreshold: .66, luminanceSmoothing: .3, intensity: .95, radius: .7, resolutionScale: small ? .4 : .5 }), new VignetteEffect({ darkness: .5, offset: .28 }), new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }), look.grade(PP, 'night', { amount: .75 })));
const fit = () => { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.updateProjectionMatrix(); R.setSize(w, h); comp.setSize(w, h); bay.size.value = h * dpr; }; addEventListener('resize', fit); fit();

/* ---------- the plane, the pilot, and who is aboard ---------- */
const plane = makeLittlePlane(T, { night: true }), pilot = makeMyceliumPilot(T, plane, { rich: small ? .7 : 1 }), ship = new T.Group(), body = new T.Group(), A = pilot.auto; plane.root.position.y = -1.2; body.add(plane.root); ship.add(body); plane.spin(1); for (let i = 0; i < 90; i++) plane.update(i / 30, 1 / 30);
const beamOn = { value: 0 }, beams = new T.Mesh(shaftGeometry([[.62, -.80, -1.0], [-.62, -.80, -1.0]], { r0: .05, r1: 1.7, length: 17, dir: 'ahead', around: 18 }), shaftMaterial({ color: new T.Color('#fff0d2'), opacity: 0, edge: .9, fall: 1.5, haze: .004, near: [1, 5], time: look.time, cheap: small })); beams.rotation.y = PI; beams.position.y = 1.55; beams.rotation.x = 0; beams.renderOrder = 5; plane.root.add(beams); look.hide.push(beams);
const lampTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.16, '#ffffffd0'); r.addColorStop(.4, '#ffffff38'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })(), landing = [.62, -.62].map(x => { const s = new T.Sprite(new T.SpriteMaterial({ map: lampTex, color: new T.Color(3.4, 3, 2.3), fog: false, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); s.position.set(x, .75, 1.03); plane.root.add(s); return s; }), halo = new T.Sprite(new T.SpriteMaterial({ map: lampTex, color: new T.Color(1, .62, .60), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false })); halo.position.set(0, .8, 1.2); plane.root.add(halo);   // the haze lights up round the lamps while they're far off
const under = new T.Mesh(new T.PlaneGeometry(9, 8), new T.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(4,2,12,.85)'); r.addColorStop(1, 'rgba(4,2,12,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); under.rotation.x = -PI / 2; under.position.y = .012; under.visible = false; night.add(under);
const panes = []; plane.root.traverse(o => { if (/lass$/.test(o.name)) panes.push(o); });
let riding = true; const kt = makeKT({ phone: small, calm: () => calm.matches || riding }), sonny = makeSonny(), hands = makeHands({ phone: small }); hands.group.visible = false; cam.add(hands.group); look.hide.push(hands.group);
const SEATS = { kt: [-.26, .145, -.13], sonny: [-.02, .44, -.82] }, BUCKLED = { lean: .30, legOut: .16, out: .34, skirt: .2, look: 0, L: { hand: [.90, .42], foot: [.45, .44] }, R: { hand: [.90, .42], foot: [.45, .44] } };
function aboard() { riding = true; plane.root.add(kt.root, sonny.root); kt.root.position.set(...SEATS.kt); sonny.root.position.set(...SEATS.sonny); kt.root.rotation.y = sonny.root.rotation.y = 0; Object.assign(kt.state, { speed: 0, sit: 1, yaw: 0, tip: 0, smile: .12 }); Object.assign(sonny.state, { speed: 0, yaw: 0, tip: 0, face: 'open', hold: BUCKLED }); sonny.blob.visible = false; }
function ashore() { riding = false; night.add(kt.root, sonny.root); sonny.state.hold = null; kt.state.sit = 0; sonny.blob.visible = true; }

/* ---------- gust streaks: thin lines of air pushing up under one wing ---------- */
const NS = small ? 22 : 36, streakG = new T.InstancedBufferGeometry(), streakU = { uT: { value: 0 }, uK: { value: 0 }, uS: { value: 1 } }; { const b = new T.PlaneGeometry(1, 1, 1, 6); streakG.index = b.index; streakG.setAttribute('position', b.attributes.position); streakG.setAttribute('uv', b.attributes.uv); streakG.instanceCount = NS; streakG.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: NS * 3 }, (_, i) => (Math.sin(i * 91.7) * 43758.5453) % 1).map(Math.abs)), 3)); }
const streaks = new T.Mesh(streakG, new T.ShaderMaterial({ uniforms: streakU, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: 'attribute vec3 seed;uniform float uT,uS;varying vec2 u;varying float f;void main(){u=uv;float k=fract(seed.x+uT*(.55+seed.y*.5));f=sin(k*3.1416);float y=position.y*1.5;vec3 p=vec3(uS*(1.1+seed.z*4.0)+sin(k*5.+seed.x*9.+y)*.16,-3.2+k*5.2+y,(seed.y-.5)*3.4-k*1.4);vec4 v=viewMatrix*modelMatrix*vec4(p,1.);v.x+=position.x*.035;gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform float uK;varying vec2 u;varying float f;void main(){float a=smoothstep(0.,.5,u.y)*smoothstep(1.,.5,u.y)*(1.-abs(u.x-.5)*2.);gl_FragColor=vec4(vec3(.75,.85,1.1)*a*f*uK,1.);}' })); streaks.frustumCulled = false; streaks.renderOrder = 7; sky.scene.add(streaks);

/* ---------- state ---------- */
const S = { at: 'title', t: 0, all: 0, net: 0, grow: 0, want: 0, sway: 0, blink: 0, onBlink: null, white: 0, reach: 0, z: -900, y: 100, pz: 0, speed: 0, pitch: 0, feet: 0, held: false }; let game = makeCatch(), holds = { l: false, r: false, go: false }, sound = makeSound();
const eye = V(0, 1.7, 0), aim = V(0, 1.7, -10), wantEye = V(0, 1.7, 0), wantAim = V(0, 1.7, -10);
const inSky = () => ['title', 'grow', 'gusts', 'cloud'].includes(S.at), place = where => { pass.mainScene = where; where.add(ship); };
function to(name) { S.at = name; S.t = 0; S.said = new Set(); ENTER[name]?.(); }
const once = (k, at, f) => { if (S.t >= at && !S.said.has(k)) { S.said.add(k); f(); } };
const blink = f => { if (S.blink > 0) return; S.blink = .0001; S.onBlink = f; };

// Where the plane is over the bay: a straight glide, a soft touch on the pier, and a stop on the terrace.
const DOWN = -168, STOP = -19.5, FAST = 52, BRAKE = FAST * FAST / (2 * (STOP - DOWN)); function glide(z0, t) { const t1 = (DOWN - z0) / FAST; if (t < t1) { const z = z0 + FAST * t, d = DOWN - z; S.z = z; S.y = d * .125 * smooth(-10, 70, d); S.speed = FAST; S.pitch = mix(.05, -.05, smooth(20, 160, d)); } else { const u = Math.min(t - t1, FAST / BRAKE); S.z = DOWN + FAST * u - BRAKE * u * u / 2; S.y = 0; S.speed = FAST - BRAKE * u; S.pitch = .04 * (1 - smooth(0, 1.2, u)); } return t - t1; }
const NEAR = -3.1, HUG = () => tall() ? -1.18 : -.78;   // where Sonny waits if you haven't reached out yet, and where she ends up
const ENTER = {
  grow() { place(sky.scene); aboard(); ship.position.set(0, 0, 0); under.visible = false; beamOn.value = 0; pilot.grow(S.grow = S.want = 0); S.net = 0; hands.group.visible = false; },
  gusts() { game = makeCatch(); S.want = Math.max(S.want, STAGES[0]); },
  cloud() { say('flying', 3); sound.cloud(); },
  cockpit() { place(night); bay.cabin(true); under.visible = false; beamOn.value = 1; S.want = S.grow = pilot.full; pilot.grow(pilot.full); S.net = 1; },
  chase() { bay.cabin(false); },
  terrace() { place(night); bay.cabin(false); S.want = S.grow = pilot.full; pilot.grow(pilot.full); S.net = 1; beamOn.value = 1; plane.spin(1); hands.group.visible = false; eye.set(0, 1.7, 0); aim.set(-2, 1.2, -30); sound.mix({ engine: .1, air: .05, sea: 1, warm: .3 }); },
  run() { ashore(); S.z = STOP; S.y = S.pitch = S.speed = 0; setShip(); plane.spin(0); plane.door(1); sonny.root.position.set(-1.7, 0, -15.6); kt.root.position.set(1.9, 0, -17.6); sonny.root.rotation.y = kt.root.rotation.y = 0; S.vs = 2.6; S.vk = 1.6; Object.assign(sonny.state, { face: 'glad', speed: 2.6 }); Object.assign(kt.state, { speed: 1.6, smile: .5 }); kt.snap(); S.reach = 0; say('here', 3); },
  close() { $('reach').hidden = true; hands.group.visible = false; reunite(); Object.assign(sonny.state, { face: 'open', hold: null, speed: 0 }); const w = tall(); sonny.root.position.set(w ? -.31 : -.56, 0, w ? -2.15 : -1.95); sonny.root.rotation.y = w ? .14 : .26; kt.root.position.set(w ? .36 : .60, 0, w ? -2.6 : -2.2); kt.root.rotation.y = w ? -.13 : -.22; kt.state.speed = 0; kt.state.smile = .62; kt.snap(); eye.set(0, 1.7, 0); wantEye.copy(eye); aim.set(-.1, 1.1, -2); sound.home(); },
  end() { hush(); $('end').hidden = false; $('top').hidden = false; $('skip').hidden = true; $('home').focus({ preventScroll: true }); },
};
const STAGES = [.52, .64, .74, .84, .93, 1].map(k => pilot.full * k);
function setShip() { ship.position.set(0, S.y + 1.2, S.z); under.visible = S.y < 14 && !inSky(); under.position.z = S.z - .3; under.material.opacity = 1 - S.y / 14; }

/* ---------- cameras ---------- */
const local = v => body.localToWorld(v), RIDE = (a, b, lens) => { body.updateWorldMatrix(true, false); cam.up.set(0, 1, 0).applyQuaternion(body.quaternion); cam.position.copy(local(a)); cam.lookAt(local(b)); lensTo(lens); }, OUT = (a, b, lens) => { cam.up.set(0, 1, 0); cam.position.copy(a); cam.lookAt(b); lensTo(lens); }, lensTo = f => { if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); } }, tall = () => cam.aspect < .8;
const pan = (a, b, k) => a.clone().lerp(b, smooth(0, 1, k));
function shot() {
  const w = tall(), t = S.t, sway = calm.matches ? 0 : 1;
  if (S.at === 'title') { const a = .72 + Math.sin(S.all * .11) * .16 * sway, r = w ? 17 : 10.5; OUT(V(Math.sin(a) * r, 1.4, Math.cos(a) * r), V(0, w ? -1.4 : -.5, 0), 42); }
  else if (S.at === 'grow') {
    // Two faces seen in over the nose, the empty seat beside them. The nose hides everything below KT's collar: head and shoulders
    // only for her here. In between, the seat itself, filling up.
    if (t < 2.7 || t >= 4.8 && t < 7.6) { const b = t > 3; RIDE(V(b ? .09 : .24, b ? .45 : .415, 2.0), V((w ? -.12 : -.03) - (b ? .02 : 0), w ? .60 : .46, -.4), w ? 42 : 20); }
    else if (t < 4.8) RIDE(pan(V(-.16, .50, .40), V(-.10, .46, .34), (t - 2.7) / 2.1), V(.27, .06, -.16), w ? 66 : 52);
    else if (t < 12.4) RIDE(pan(V(-.14, .54, -.50), V(-.04, .44, -.36), (t - 7.6) / 4.8), V(.24, .06, .62), w ? 78 : 60);
    else RIDE(pan(V(-.3, 1.5, -2.7), V(1.3, 1.2, -2.9), (t - 12.4) / 5), pan(V(1.6, -.5, .4), V(3.2, -.2, .1), (t - 12.4) / 5), w ? 74 : 54); }
  else if (S.at === 'gusts' || S.at === 'cloud') { const d = w ? 17.5 : Math.max(9.4, 7.4 + 5 * Math.max(0, 1.7 - cam.aspect)), k = S.at === 'cloud' ? smooth(0, 3, t) : 0; OUT(V(ship.position.x * .4 + body.position.x * .4, 3.5 + d * .07 + k * .6, -d), V(body.position.x * .3, w ? -.9 : -.1 - k * 2.2, 5), w ? 56 : 52); }
  else if (S.at === 'cockpit') RIDE(pan(V(-.02, .62, -.86), V(.0, .60, -.70), t / 6), V(.02, .22, 1.6), w ? 82 : 66);
  else if (S.at === 'chase') { const k = t / 7.2, d = w ? 21 : 13; OUT(V(mix(-7, 5, k), S.y + 3.6 + (1 - k), S.z - d), V(0, S.y * .9 + 1.5, S.z + 26), w ? 62 : 50); }
  else {   // Kudos's own eyes
    cam.up.set(0, 1, 0); const b = sway * Math.sin(S.all * 1.25) * .006; cam.position.set(eye.x + sway * Math.sin(S.all * .6) * .008, eye.y + b, eye.z); cam.lookAt(aim); lensTo(!w ? S.at === 'terrace' ? 44 : 56 : S.at === 'terrace' ? clamp(Math.atan(6.4 / Math.max(9, -S.z) / cam.aspect) * 360 / PI, 25, 56) : S.at === 'run' ? mix(43, 66, smooth(-13, -3.4, sonny.root.position.z)) : 66); }   // upright on a phone, he looks harder at what is far off
}
const gaze = (dt, r = 3) => { const k = 1 - Math.exp(-r * dt); aim.lerp(wantAim, k); eye.lerp(wantEye, k); };

/* ---------- one step of everything ---------- */
const hold = () => (holds.l ? 1 : 0) - (holds.r ? 1 : 0), ring = { 1: $('wl').querySelector('.f'), '-1': $('wr').querySelector('.f') };
function walkTo(o, x, z, v, dt) { const p = o.root.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), m = Math.min(d, v * dt); if (d > 1e-3) { p.x += dx / d * m; p.z += dz / d * m; if (d > .15) { const a = Math.atan2(dx, dz), r = o.root.rotation; r.y += Math.atan2(Math.sin(a - r.y), Math.cos(a - r.y)) * (1 - Math.exp(-8 * dt)); } } return d - m; }
const PHASE = {
  title() { if (S.all < .1) pilot.grow(0); },
  grow() { once('a', 1.0, () => say('nobody', 3)); once('b', 4.6, () => say('look', 3)); once('face', 4.4, () => { sonny.state.face = 'wide'; }); once('smile', 5.2, () => { kt.state.smile = .5; }); kt.state.yaw = mix(-.15, .62, smooth(.8, 2.4, S.t)); kt.state.tip = .12 * smooth(3, 5, S.t); sonny.state.yaw = mix(-.35, .42, smooth(1.6, 3.4, S.t)); S.want = S.t < 1.8 ? 0 : S.t < 4.8 ? mix(1.2, 3.1, (S.t - 1.8) / 2) : S.t < 7.6 ? mix(3.2, 4.4, (S.t - 4.8) / 1.4) : S.t < 12.4 ? 4.4 : mix(4.4, STAGES[0], (S.t - 12.4) / 4.6); if (S.t > 17.4) to('gusts'); },
  gusts(dt) { for (const e of game.step(dt, hold())) { const g = GUSTS[game.i]; if (e === 'gust') { sound.gust(g.side); say(game.i === 0 ? 'left' : game.i === 1 ? 'right' : g.need ? 'less' : 'alone', 4.5); S.feet = 0; } if (e === 'caught') { sound.caught(game.caught); S.want = STAGES[game.caught]; hush(); } if (e === 'done') S.wait = 1.6; }
    if (game.done && (S.wait -= dt) <= 0) to('cloud'); },
  cloud() { S.white = smooth(1.8, 4.6, S.t); once('l', 3, () => say('lights', 3.6)); if (S.t > 5) { to('cockpit'); } },
  cockpit() { S.white = 1 - smooth(0, 1.6, S.t); kt.state.yaw = .1; sonny.state.yaw = 0; sonny.state.face = 'glad'; glide(-880, S.t); S.y += 14; if (S.t > 5.4) to('chase'); },
  chase() { S.white = 0; glide(-600, S.t); if (S.t > 7) blink(() => to('terrace')); },
  terrace(dt) { const u = glide(-372, S.t); wantAim.set(0, Math.max(1.0, S.y + 1.1), Math.min(-9, S.z)); gaze(dt, 2.6); plane.spin(u > 4.6 ? 0 : .8); once('down', (DOWN + 372) / FAST, () => sound.touch()); if (u > FAST / BRAKE + .5) blink(() => to('run')); },
  run(dt) {
    const p = sonny.root.position, k = kt.root.position, side = tall() ? .72 : .95, holding = holds.go && !$('reach').hidden; if (p.z > -9) $('reach').hidden = S.reach >= 1; stage.classList.toggle('asking', !$('reach').hidden);
    if (!$('reach').hidden || S.reach > 0) S.reach = clamp(S.reach + (holding ? dt / 1.5 : S.t > 14 ? dt / 3 : S.reach < 1 ? -dt * .35 : 0)); if (holding && Math.floor(S.reach * 8) !== S.note) { S.note = Math.floor(S.reach * 8); sound.hold(S.reach); }
    const go = S.reach > .55 || S.gone; if (go) S.gone = true; const goal = S.gone ? HUG() : NEAR, left = goal - p.z, v = left > .05 ? Math.min(3.7, 1.0 + left * 2.4) : 0; S.vs = mix(S.vs, v, 1 - Math.exp(-7 * dt)); const d = walkTo(sonny, 0, goal, S.vs, dt); sonny.state.speed = d < .02 ? 0 : S.vs; sonny.state.pose = p.z > -7 ? 'work' : '';
    const kl = -3.3 - k.z, kv = kl > .05 ? Math.min(3.0, .7 + kl * 1.3) : 0; S.vk = mix(S.vk, kv, 1 - Math.exp(-5 * dt)); const kd = walkTo(kt, side, -3.3, S.vk, dt); kt.state.speed = kd < .02 ? 0 : S.vk; if (kd < .3) kt.root.rotation.y += (-.24 - kt.root.rotation.y) * Math.min(1, dt * 4);
    if (sonny.state.speed > .5 && (S.feet += S.vs * dt) > .66) { S.feet = 0; sound.step(clamp(1.3 + p.z * .08, .2, 1)); }
    // he goes down to her height as he reaches
    const r = smooth(0, 1, S.reach); wantEye.set(0, mix(1.7, 1.2, r), 0); wantAim.set(p.x * .5 + .12 * (1 - r), mix(mix(1.15, .95, smooth(-9, -3, p.z)), 1.08, r), Math.min(p.z, -.9)); gaze(dt, 5); hands.group.visible = S.reach > .01; $('reach').querySelector('i').style.transform = `scaleX(${S.reach})`;
    if (S.gone && S.reach < 1) S.reach = Math.min(1, S.reach + dt / 2); if (S.gone && d < .03 && S.reach >= 1) { S.arrived = (S.arrived ?? 0) + dt; sonny.state.pose = ''; sonny.state.hold = ARMS; $('reach').hidden = true; if (S.arrived > 2.2) blink(() => to('close')); } },
  close(dt) { once('hi', 1.0, () => say('hi', 3.6)); once('gl', 2.2, () => { sonny.state.face = 'glad'; }); const t = S.t; sonny.state.tip = -.24; sonny.state.yaw = -.1; kt.state.yaw = 0; if (t < 5) wantAim.set(.02, tall() ? 1.12 : .93, -2); else { wantAim.set(0, tall() ? 1.22 : 1.0, -3.6); kt.state.yaw = -.35; } landing.forEach(s => { s.material.opacity = t > 6 && t < 6.5 || t > 6.9 && t < 7.4 ? 1 : .12; }); gaze(dt, 1.6); if (t > 9.4) to('end'); },
  end(dt) { tall() ? wantAim.set(0, .35, -2.2) : wantAim.set(-1.15, 1.15, -3.4); gaze(dt, .6); },
};
const ARMS = { lean: .10, out: .50, legOut: .05, look: -.1, L: { hand: [1.02, .37], foot: [.09, .02] }, R: { hand: [1.02, .37], foot: [.09, -.03] } };
function placeHands() { if (!hands.group.visible) return; const r = smooth(0, 1, S.reach), h = smooth(0, .6, S.arrived ?? 0), half = Math.tan(cam.fov * PI / 360), wide = Math.min(.30, half * cam.aspect * .47); for (const [o, s] of [[hands.right, 1], [hands.left, -1]]) { const w = tall(); o.position.set(s * (w ? mix(wide, .165, r) : mix(wide, Math.min(wide, .235), h)), mix(-.62, w ? -.07 : -.13, r) - h * .035, mix(-.34, w ? -.60 : -.50, r) - h * .05); /* beside her arms, never across her */ o.rotation.set(0, 0, 0); o.rotateY(s * mix(.05, tall() ? .04 : .26, r)); o.rotateX(-PI / 2 + mix(-.1, .34, r)); o.rotateY(s * mix(-1.0, -1.32, r) * -1); } }
function step(dt) {
  S.all += dt; S.t += dt; if (sayFor > 0 && (sayFor -= dt) <= 0) $('words').classList.remove('on'); pads(); PHASE[S.at]?.(dt);
  if (S.at !== 'title' || S.all < 1) { S.grow += (S.want - S.grow) * Math.min(1, dt * 2.6); if (inSky()) pilot.grow(S.grow); }
  // the gust tips her; the network, with your hand on that side, brings her back
  const side = S.at === 'gusts' ? game.side : 0, left = S.at === 'gusts' ? game.left : 0, helping = side && hold() === side; if (side) { A[side > 0 ? 'gustL' : 'gustR'] = Math.max(A[side > 0 ? 'gustL' : 'gustR'], left * .10); } if (inSky()) { A.dRoll += ((side * .40 * smooth(0, .6, left) - A.roll) * 5 - A.dRoll * 2.6) * dt; }
  plane.update(S.all, dt); pilot.update(dt); const reach = pilot.reach(), rough = side ? left : 0; if (side) plane.controls(clamp(A.aileron * Math.min(reach[0], reach[1]) - side * (helping ? .7 : .15) * left, -1, 1), A.elevator);
  const bob = inSky() ? 1 : clamp(S.y / 8) * .5, cl = calm.matches ? .4 : 1, air = inSky() ? 1 : clamp(S.y / 8); S.nose = mix(S.nose ?? 0, S.at === 'cloud' ? .16 : inSky() ? -A.pitch * .8 : -S.pitch, 1 - Math.exp(-3 * dt)); body.rotation.set(S.nose, A.roll * .25 * air, A.roll * cl * air, 'YXZ'); body.position.set(-A.roll * 1.3 * bob, (Math.sin(S.all * .8) * .10 + Math.sin(S.all * 1.9) * .03 + rough * Math.sin(S.all * 17) * .02 * cl) * bob, 0); if (!inSky()) setShip();
  streakU.uT.value = S.all; streakU.uK.value += ((side ? .25 + .75 * left : 0) * .55 - streakU.uK.value) * Math.min(1, dt * 5); streakU.uS.value = side || streakU.uS.value; streaks.visible = streakU.uK.value > .01;
  S.net += (Math.min(reach[0], reach[1]) - S.net) * Math.min(1, dt * .6); const U = sky.U; U.uNet.value = S.net * .95; U.uBeat.value += (Math.max(...A.act, helping ? .8 : 0) - U.uBeat.value) * Math.min(1, dt * 4); U.uT.value = S.all; U.uGo.value += dt * 21; pilot.glow(.18 + .2 * S.net + (helping ? .35 : 0)); sky.deck.position.y = -46 + (S.at === 'cloud' ? 40 * smooth(.6, 5, S.t) ** 2 : 0);
  { const d = beamOn.value * (S.at === 'close' || S.at === 'end' ? .12 : S.at === 'run' ? .3 : 1); const thick = 1 - Math.exp(-((Math.abs(S.z) * .0042) ** 2)), seen = S.at === 'terrace' || S.at === 'run'; beams.material.uniforms.uOp.value = .15 * d; halo.material.opacity = seen ? d * (.16 + .34 * thick) : 0; halo.scale.setScalar(5 + thick * 34); sky.rim.intensity = S.at === 'grow' && S.t < 12.4 ? 1.7 : 0; beams.visible = d > .13; if (S.at !== 'close') landing.forEach(s => { s.material.opacity = d * (seen ? 1 - .45 * thick : 1); }); const far = Math.abs(S.z); landing.forEach(s => s.scale.setScalar(S.at === 'terrace' ? .9 + far * .024 : .8)); }
  for (const [k, el] of [[1, $('wl')], [-1, $('wr')]]) { const on = side === k && game.need > 0; el.classList.toggle('on', on); el.classList.toggle('held', on && helping); if (on) ring[k].style.strokeDashoffset = String(302 * left); }
  if (S.blink > 0) { const was = S.blink; S.blink += dt; if (was < .22 && S.blink >= .22) { const f = S.onBlink; S.onBlink = null; f?.(); } if (S.blink > .8) S.blink = 0; } const k = S.blink ? S.blink < .22 ? smooth(0, .17, S.blink) : 1 - smooth(.32, .8, S.blink) : 0; $('lidA').style.transform = `translateY(${-101 + 101 * k}%)`; $('lidB').style.transform = `translateY(${101 - 101 * k}%)`; $('fade').style.opacity = S.white;
  bay.update(dt, calm.matches); if (riding ? ['title', 'grow', 'cockpit'].includes(S.at) : true) { kt.update(dt); sonny.update(dt); } kt.root.visible = !riding || S.at !== 'terrace'; sonny.root.visible = kt.root.visible && S.at !== 'cockpit';   // in the cockpit you look through her eyes
  { const g = S.at === 'grow', face = g && (S.t < 2.7 || S.t >= 4.8 && S.t < 7.6); for (const n of panes) n.visible = !face; if (g && !face) kt.root.visible = sonny.root.visible = false; }   // no glass between you and their faces; they stay out of the close shots of the seat, the dials and the wing
  shot(); placeHands(); cam.updateMatrixWorld();
  sound.mix({ engine: S.at === 'title' ? .3 : inSky() ? .85 : S.at === 'cockpit' || S.at === 'chase' ? .8 : S.at === 'terrace' ? clamp(1.1 + S.z / 330) * .7 * clamp(S.speed / 20 + .1) : 0, air: inSky() ? .8 + rough : S.at === 'chase' || S.at === 'cockpit' ? .5 : .05, sea: S.at === 'terrace' || !riding ? 1 : 0, warm: S.at === 'gusts' ? .3 + S.net * .5 : ['close', 'end'].includes(S.at) ? 1 : S.at === 'run' ? .6 : .3 }); const n = Math.floor(S.grow * 1.6); if (n > (S.bud ?? 0) && S.at !== 'title') sound.grow(n); S.bud = n;
}
const draw = dt => { if (!inSky()) look.draw(cam, dt); comp.render(dt); };

/* ---------- hands on it: fingers, keys, a controller ---------- */
const press = (side, on) => { const k = side > 0 ? 'l' : 'r'; if (on && !holds[k] && S.at === 'gusts') { game.tap(side); } holds[k] = on; }, fingers = new Map(), stage = $('game');
stage.addEventListener('pointerdown', e => { if (e.target.closest('button,a,.card')) return; const s = e.clientX < innerWidth / 2 ? 1 : -1; fingers.set(e.pointerId, s); press(s, true); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const s = fingers.get(e.pointerId); if (s) { fingers.delete(e.pointerId); if (![...fingers.values()].includes(s)) press(s, false); } });
{ const b = $('reach'), off = () => { holds.go = false; }; b.addEventListener('pointerdown', e => { e.preventDefault(); holds.go = true; try { b.setPointerCapture(e.pointerId); } catch { /* a synthetic finger */ } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); b.addEventListener('contextmenu', e => e.preventDefault()); }
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'go', Enter: 'go' }; addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyM' && !e.repeat) { mute(); return; } const k = KEYS[e.code]; if (!k || S.at === 'title' || S.at === 'end' || k === 'go' && e.target.closest?.('#top')) return; e.preventDefault(); if (!e.repeat) k === 'go' ? holds.go = true : press(k === 'l' ? 1 : -1, true); }); addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) k === 'go' ? holds.go = false : press(k === 'l' ? 1 : -1, false); }); addEventListener('blur', () => { holds = { l: false, r: false, go: false }; fingers.clear(); });
let padWas = {}; function pads() { const p = [...(navigator.getGamepads?.() ?? [])].find(Boolean); if (!p) return; const b = i => !!p.buttons[i]?.pressed, x = p.axes[0] ?? 0, now = { l: x < -.4 || b(14) || b(4) || b(6), r: x > .4 || b(15) || b(5) || b(7), go: b(0) }; if (now.l !== !!padWas.l) press(1, now.l); if (now.r !== !!padWas.r) press(-1, now.r); if (now.go !== !!padWas.go) { holds.go = now.go; if (now.go && S.at === 'title') $('board').click(); else if (now.go && S.at === 'end' && !$('home').disabled) $('home').click(); } padWas = now; }
const mute = () => { sound.mute(sound.on); $('mute').setAttribute('aria-pressed', String(sound.on)); }; $('mute').onclick = mute;
const begin = () => { if (!isOpen()) return; sound.start(); Object.assign(S, { reach: 0, gone: false, arrived: undefined, white: 0, blink: 0, note: -1 }); plane.door(0); plane.spin(1); $('title').hidden = $('end').hidden = true; $('top').hidden = $('skip').hidden = false; $('board').blur(); to('grow'); }; $('again').onclick = begin;
// Skip goes to the next big moment: from the air to Kudos, and from there to the end. The reunion counts either way.
$('skip').onclick = () => { hush(); $('skip').blur(); $('reach').hidden = true; if (S.blink) return; if (riding && S.at !== 'terrace') { S.white = 0; if (inSky()) aboard(); blink(() => { S.white = 0; to('terrace'); }); } else blink(() => { S.reach = 1; if (riding) { ENTER.run(); hush(); } to('close'); S.said.add('hi'); S.t = 9; }); };
document.addEventListener('visibilitychange', () => document.hidden ? sound.sleep() : sound.wake());

/* ---------- go ---------- */
if (!isOpen()) { $('open').hidden = true; $('shut').hidden = false; }
place(sky.scene); aboard(); step(1 / 60);
Promise.all([kt.ready, sonny.ready]).then(() => new Promise(r => { const m = T.DefaultLoadingManager; m.onLoad = r; setTimeout(r, 4000); })).then(async () => {
  // one still of the shore for the water, and everything warmed up, so nothing stalls once you're in the air
  bay.mirror(); await R.compileAsync?.(night, cam).catch(() => {}); $('board').textContent = 'Board'; $('board').disabled = !isOpen(); $('board').onclick = begin; document.documentElement.dataset.ready = '1'; }).catch(e => { console.error(e); window.f222Fail?.(); });
if (TEST) window.__f222 = { S, comp, get game() { return game; }, holds, kt, sonny, hands, cam, look, R, pilot, night, T, to, run(s, fps = 30) { for (let n = Math.round(s * fps); n > 0; n--) step(1 / fps); }, until(name, max = 60) { let n = max * 30; while (S.at !== name && n-- > 0) step(1 / 30); return S.at === name; }, draw() { shot(); cam.updateMatrixWorld(); draw(1 / 30); }, info: () => ({ at: S.at, t: +S.t.toFixed(2), z: +S.z.toFixed(1), y: +S.y.toFixed(1), reach: +S.reach.toFixed(2), caught: game.caught, side: game.side, left: +game.left.toFixed(2), sonny: sonny.root.position.toArray().map(v => +v.toFixed(2)) }) };
else { let last = 0, slow = 0, n = 0, first = 0; R.setAnimationLoop(ms => { const gap = (ms - last) / 1000 || .016; last = ms; if (gap < .5) { slow += gap; n++; if (slow > 3) { if (n / slow < 34 && dpr > .8) { dpr = Math.max(.8, dpr - .25); R.setPixelRatio(dpr); fit(); } slow = n = 0; } } const dt = Math.min(.05, gap); step(dt); draw(dt); first++; }); }
