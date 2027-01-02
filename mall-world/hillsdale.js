// The Receiving Level: the screen. First-person walking, a car you can drive down the truck ramp, the looping dock drive
// under Hillsdale, and the mall after closing. Rules live in hillsdale-game.js; the world in hillsdale-world.js.
import * as G from './hillsdale-game.js?v=2';
import { mountHud } from './mw-hud.js?v=web14-mk1';
import { mountKT } from './kt-body.js?v=walk1';
import { mend } from './mend.js?v=1';
import { makeLook } from './look.js?v=look10';
import { carve, contact, lampCones, rect, trace, wet } from './maps-look.js?v=look8';
let mwHud;
import { buildClub, buildSushi, buildVision, CLUB, SUSHI } from './hillsdale-extra.js?v=look8';
import { buildWorld, toLocal, toWorld, floorAt, FRAME, RAMP, END, SPAN, DIM, MALL, inPoly, makeCar, ATTRIBUTION } from './hillsdale-world.js?v=look8';
import { propSpots, placeProps, CREDIT as PROP_CREDIT } from './hillsdale-props.js?v=1';

const $ = id => document.getElementById(id);
const store = (() => { try { localStorage.setItem('_t', '1'); localStorage.removeItem('_t'); return localStorage; } catch { return null; } })();
const zh = document.documentElement.lang === 'zh-Hant' || /[?&]zh\b/.test(location.search);
if (zh) for (const [h, t] of [['oldmill.html', '老磨坊'], ['fordcity.html', '地下街'], ['venusfort.html', 'VenusFort'], ['night-shift.html', '夜班']]) { const l = document.querySelector(`#menu a[href="${h}"]`); if (l) { l.href = h + '?zh'; l.textContent = t; } }
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
const debug = /[?&]debug\b/.test(location.search);
let st = G.load(store);
const EYE = 1.65, R = .34, WALK = 3.1, RUN = 6.2, RW = 4.8;

// ---------- sound (WebAudio, all synthesised) ----------
const audio = (() => {
  let ac = null, master, hum, vent, engine, engGain, muzak;
  const on = () => { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination);
    const noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = .985 * b + .015 * (Math.random() * 2 - 1); d[i] = b * 4; }
    vent = ac.createBufferSource(); vent.buffer = noiseBuf; vent.loop = true; const vf = ac.createBiquadFilter(); vf.type = 'lowpass'; vf.frequency.value = 520; const vg = ac.createGain(); vg.gain.value = 0; vent.connect(vf).connect(vg).connect(master); vent.start(); vent.g = vg;
    hum = ac.createOscillator(); hum.frequency.value = 60; const h2 = ac.createOscillator(); h2.frequency.value = 120; const hg = ac.createGain(); hg.gain.value = 0; hum.connect(hg); h2.connect(hg); hg.connect(master); hum.start(); h2.start(); hum.g = hg;
    engine = ac.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 40; const ef = ac.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 300; engGain = ac.createGain(); engGain.gain.value = 0; engine.connect(ef).connect(engGain).connect(master); engine.start();
    muzak = ac.createGain(); muzak.gain.value = 0; muzak.connect(master);
  };
  const tone = (f, dur = .2, type = 'sine', vol = .2, at = 0, slide = 0) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05); };
  const noise = (dur = .3, f = 800, vol = .2, q = 1) => { if (!ac) return; const n = ac.createBufferSource(), buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); n.buffer = buf; const bf = ac.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = f; bf.Q.value = q; const g = ac.createGain(); g.gain.value = vol; n.connect(bf).connect(g).connect(master); n.start(); };
  let mt = 0; const notes = [523, 659, 784, 698, 587, 659, 523, 494];
  return {
    on, get ready() { return !!ac; },
    set(level, speed, inCar) { if (!ac) return; const t = ac.currentTime;
      vent.g.gain.setTargetAtTime(level === 'under' ? .16 : level.startsWith('mall') ? .05 : .03, t, .4);
      hum.g.gain.setTargetAtTime(level === 'under' ? .018 : level.startsWith('mall') ? .01 : 0, t, .4);
      engGain.gain.setTargetAtTime(inCar ? .06 + Math.min(.06, Math.abs(speed) * .004) : 0, t, .15); engine.frequency.setTargetAtTime(38 + Math.abs(speed) * 4.2, t, .1);
      muzak.gain.setTargetAtTime(level.startsWith('mall') ? .06 : 0, t, .6); },
    tick(level, dt) { if (!ac || !level.startsWith('mall')) return; mt -= dt; if (mt <= 0) { mt = .62; const f = notes[(Math.random() * notes.length) | 0] * (Math.random() < .2 ? .97 : 1); tone(f, .55, 'triangle', .035); tone(f / 2, .6, 'sine', .02); } },
    step(level) { noise(.06, level === 'under' ? 300 : level.startsWith('mall') ? 1200 : 600, .12, 2); },
    door(open) { noise(1.1, 160, .3, .7); tone(open ? 90 : 70, 1.0, 'sawtooth', .03, 0, open ? 1.4 : .7); },
    imp(n) { tone(440 * 2 ** (n / 7), .9, 'sine', .12); tone(660 * 2 ** (n / 7), 1.2, 'sine', .06, .08); },
    coin() { tone(1900, .08, 'square', .05); tone(2600, .3, 'sine', .06, .05); setTimeout(() => noise(.25, 3000, .1, 4), 450); },
    horn() { tone(392, .5, 'sawtooth', .08); tone(494, .5, 'sawtooth', .06); },
    loop() { tone(110, 2.4, 'sine', .14, 0, .5); tone(116.5, 2.4, 'sine', .1, 0, .5); },
    open() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.6, 'sine', .08, i * .14)); },
    reverse() { tone(1000, .4, 'square', .03); },
    scratch() { noise(.35, 900, .2, 3); tone(300, .3, 'sawtooth', .05, 0, .4); },
    club(on, c) { if (!ac) return; if (!on) { this._cb = 0; return; } const now = ac.currentTime, spb = 60 / c.bpm; if (!this._cb || this._cb < now) this._cb = now + .05;
      while (this._cb < now + .2) { const t = this._cb - now, n = this._cn = ((this._cn || 0) + 1) % 16;
        if (c.pattern !== 2 || n % 2 === 0) tone(110, .22, 'sine', .32, t, .35);
        if (n % 2 === 1) noise(.05, 8000, .06, 1);
        if (n % 4 === 2 && c.pattern !== 0) noise(.18, 1800, .12, 1.4);
        if (n % 8 === 0) tone([55, 49, 41, 46][(n / 8 | 0) % 4], .5, 'sawtooth', .05, t);
        this._cb += spb / 2; } },
    koto(on, dt, now) { if (!ac || !on) return; this._kt = (this._kt || 0) - dt; if (this._kt > 0 && !now) return; this._kt = 1.1 + Math.random() * 1.6; const f = [293.7, 329.6, 392, 440, 523.3, 587.3][Math.random() * 6 | 0]; tone(f, 1.4, 'triangle', .05); tone(f * 2, .6, 'sine', .02, .01); },
  };
})();

// ---------- boot ----------
let T, R3, scene, cam, W, comp = null, car, lights = [];
const me = { x: 0, z: 0, y: 0, yaw: 0, pitch: 0, level: 'surface', inCar: false, vy: 0 };
const carS = { x: 0, z: 0, y: 0, yaw: 0, v: 0, steer: 0, lights: true };
const keys = new Set(); let joy = { x: 0, y: 0, on: false }, lookTouch = null, running = false;
let started = false, paused = false, fadeT = 0, fadeTo = null, toast = '', toastT = 0;

async function boot() {
  T = await import('three');
  const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
  R3 = new T.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' });
  R3.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2)); R3.setSize(innerWidth, innerHeight);
  R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1.1; R3.outputColorSpace = T.SRGBColorSpace;
  $('view').append(R3.domElement);
  cam = new T.PerspectiveCamera(mobile ? 72 : 68, innerWidth / innerHeight, .08, 900); cam.rotation.order = 'YXZ';
  W = buildWorld(T, { renderer: R3, mobile, merge: (...a) => mend(mergeGeometries(...a)) });
  // The forklifts on the platform: get on one and it's the night shift (night-shift.html).
  for (const it of W.inter.filter(i => i.kind === 'door' && i.dock.side === 0 && i.dock.i % 12 === 4)) W.inter.unshift({ kind: 'shift', level: 'under', lx: it.lx, lz: it.lz, r: 2.2, label: () => zh ? '開堆高機上夜班' : 'Work the night shift' });
  scene = W.scene; buildClub(T, W); buildSushi(T, W); W.vision = buildVision(T, mergeGeometries);
  // scanned props stream in after the first frame; their collision is in place now
  if (!/noprops/.test(location.search)) W.props = placeProps(T, propSpots(W, { DIM, DRIVE: G.DRIVE, RAMP, SPAN, MALL, CLUB, SUSHI, mobile })).then(n => { W.propCount = n; }, e => console.warn(e));
  // night sky, moon, environment for reflections
  scene.background = new T.Color('#05070d'); scene.fog = new T.FogExp2('#14121a', .0042);
  W.mallScene.background = new T.Color('#06070b'); W.mallScene.fog = new T.FogExp2('#1b1622', .014);
  const moon = new T.DirectionalLight('#a9bdff', 1.1); W.moon = moon; moon.position.set(-260, 210, -130); scene.add(moon);
  W.hemi = new T.HemisphereLight('#4a5a80', '#1a140e', 1.0); scene.add(W.hemi);
  const skyG = new T.SphereGeometry(800, 32, 16), skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: {},
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 v; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); } void main(){ float y = max(v.y, 0.); vec3 c = mix(vec3(.16,.10,.08), vec3(.02,.03,.07), pow(y, .45)); c += vec3(.25,.12,.05) * exp(-y * 18.); vec3 q = floor(v * 420.); float s = step(.9975, h(q)) * smoothstep(.05, .4, y); c += s * .9; float m = smoothstep(.9985, .9992, dot(v, normalize(vec3(-.45,.55,-.3)))); c += m * vec3(1.,.97,.9) * 1.6; gl_FragColor = vec4(c, 1.); }' });
  const sky = new T.Mesh(skyG, skyM); sky.renderOrder = -1; scene.add(sky); W.sky = sky;
  W.mallScene.add(new T.HemisphereLight('#3d4a70', '#1e170f', .45));
  const env = new T.Scene(); env.background = new T.Color('#0c0e14'); const box = (c, x, y, z, s) => { const m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box('#ffe1b0', 0, 10, 0, 8); box('#8fa8ff', 10, 3, 0, 6); box('#ffb46a', -10, 2, 4, 6); box('#3a4155', 0, -10, 0, 20);
  const pm = new T.PMREMGenerator(R3); const envTex = pm.fromScene(env, .04).texture; scene.environment = envTex; W.mallScene.environment = envTex; pm.dispose();
  // a pool of real lights that follows the player to the nearest fixtures
  const N = mobile ? 5 : 10;
  for (let i = 0; i < N; i++) { const l = new T.PointLight('#fff', 0, 18, 2); scene.add(l); lights.push(l); }
  W.mallLights = []; for (let i = 0; i < N; i++) { const l = new T.PointLight('#fff', 0, 22, 1.6); W.mallScene.add(l); W.mallLights.push(l); }
  // the car, with headlights
  car = makeCar(T); car.add(contact()); scene.add(car);
  const hl = new T.SpotLight('#fff3dc', 0, 60, .5, .45, 1.4); hl.position.set(0, .8, 2.3); hl.target.position.set(0, -.5, 14); car.add(hl, hl.target); car.userData.hl = hl;
  // the lot: start by the car, at the top of the ramp
  const [sx, sz] = toWorld(-6.8, -19); Object.assign(carS, { x: sx, z: sz, yaw: FRAME.yaw + Math.PI, v: 0 });
  const [px, pz] = toWorld(-4.6, -20); Object.assign(me, { x: px, z: pz, y: 0, yaw: FRAME.yaw + Math.PI, level: 'surface' });
  if (st.step === 'mall' || st.step === 'directory' || st.step === 'done') { me.level = 'mall0'; me.x = -5; me.z = 3; me.yaw = Math.PI; }
  // The finish. Outside: asphalt still wet from rain, light under the lamps. Below: the sealed floor shines. Inside: the terrazzo mirrors.
  { const o = { renderer: R3, mobile, still: matchMedia('(prefers-reduced-motion:reduce)').matches }, [mx, mz] = toWorld(0, RAMP + SPAN / 2), S = 340, [c0, c1] = MALL.court, H = MALL.half, C = MALL.courtHalf, V = MALL.voidHalf, U = MALL.upper;
    fin = makeLook({ ...o, scene }); finMall = makeLook({ ...o, scene: W.mallScene });
    wet(fin.floor({ x: FRAME.x, z: FRAME.z, w: S, d: S, y: .034, strength: .5, rough: 1, blur: 2, tint: '#fff2e2', when: () => !me.level.startsWith('mall') && me.level !== 'under' }), x => { W.wetGround(x, trace); x.fillStyle = '#000'; trace(x, [[-5.4, -.2], [5.4, -.2], [5.4, RAMP + 2], [-5.4, RAMP + 2]].map(p => toWorld(...p))); x.fill(); });
    carve(fin.floor({ x: mx, z: mz, w: 300, d: 300, y: -6.2 + .004, strength: .3, rough: .6, blur: 2.6, when: () => me.level === 'under' }), [[[-DIM.HW, RAMP], [DIM.HW, RAMP], [DIM.HW, END], [-DIM.HW, END]].map(p => toWorld(...p))]);
    const inside = up => () => me.level.startsWith('mall') && (cam.position.y > U + .3) === up, long = { x: 5, z: 90, w: 42, d: 180, rough: .5, blur: 1, tint: '#fff0dd' };
    carve(finMall.floor({ ...long, y: .002, strength: .36, when: inside(false) }), [rect(-H, 0, H, c0), rect(-C, c0, C, c1), rect(-H, c1, H, MALL.len), rect(CLUB.x0, CLUB.z0, CLUB.x1, CLUB.z1)]);
    carve(finMall.floor({ ...long, y: U + .102, strength: .4, when: inside(true) }), [...[-1, 1].flatMap(s => { const r = (a, b, z, q) => rect(Math.min(s * a, s * b), z, Math.max(s * a, s * b), q); return [r(V, H, 0, c0), r(V, H, c1, MALL.len), r(12.4, C, c0, c1), r(H, 12.4, c0, c0 + 4), r(H, 12.4, c1 - 4, c1)]; }), rect(-12.4, MALL.bridge[0], 12.4, MALL.bridge[1])]);
    const lot = lampCones(fin, lights, { opacity: .45, lift: .25, r0: .22, r1: 3.6, length: 8.6, near: [2.5, 8] }), tube = lampCones(fin, lights, { opacity: .24, lift: .3, r0: .3, r1: 1.7, length: 4.4 }), can = lampCones(finMall, W.mallLights, { opacity: .24, lift: .42, r0: .24, r1: 1.7, length: 4.6 }), is = k => l => l.userData.kind === k ? l.intensity / (l.userData.base || l.intensity) : 0;
    cones = mall => mall ? can(is('mall')) : (lot(is('sodium')), tube(is('tube'))); }
  // postprocessing
  try { const P = await import('postprocessing');
    const grain = new P.NoiseEffect({ premultiply: true, blendFunction: P.BlendFunction.SCREEN }); grain.blendMode.opacity.value = .035;
    comp = new P.EffectComposer(R3, { frameBufferType: T.HalfFloatType, multisampling: mobile ? 0 : 4 }); W.rp = new P.RenderPass(scene, cam); comp.addPass(W.rp);
    comp.addPass(new P.EffectPass(cam, new P.BloomEffect({ intensity: 1.05, luminanceThreshold: .62, luminanceSmoothing: .35, mipmapBlur: true }), new P.VignetteEffect({ darkness: .5, offset: .32 }), grain, fin.grade(P, 'mall')));
  } catch { comp = null; }
  addEventListener('resize', () => { R3.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); comp?.setSize(innerWidth, innerHeight); });
  updateDockNumbers(); setStair(); hud(true);
  $('attr').textContent = `Map: ${ATTRIBUTION}. Aerial: USGS. ${PROP_CREDIT}. Target sheet: CIA ${G.DOC.id}.`;
  mwHud = mountHud({ here: 'the Receiving Level', hidden: true, zh, avoid: ['.top'], minTop: () => innerWidth < 560 ? 200 : 172, onOpen: () => { paused = true; }, onClose: () => { if ($('feedback').hidden && $('menu').hidden) paused = false; } });
  $('loading').hidden = true; $('title').hidden = false;
  // Behind her: walls, pillars, trucks and shopfronts stop the camera; benches, plants and kerbs don't.
  const LOW = new Set(['bench', 'planter', 'platform', 'trench', 'hydrant', 'counter', 'fountain', 'esc', 'pole', 'car', 'dump', 'bar', 'dj', 'cube', 'pane']), low = s => LOW.has(s[4]), pt = { x: 0, z: 0 }, hit = (w, x, z) => { pt.x = x; pt.z = z; return w.resolve(pt, .2, low) > 0; };
  const nearCar = (x, y, z) => { const a = x - carS.x, b = z - carS.z, s = Math.sin(carS.yaw), c = Math.cos(carS.yaw); return y < carS.y + 2.1 && Math.abs(a * c - b * s) < 1.3 && Math.abs(a * s + b * c) < 2.9; };
  kt = mountKT({ cam, zh,  menuRow: $('resume').parentElement, at: () => { const mall = me.level.startsWith('mall'); return { x: me.x, z: me.z, y: me.level === 'mall1' ? MALL.upper : mall ? me.yOff || 0 : me.y, yaw: me.yaw, pitch: me.pitch, speed: pace, show: !me.inCar, dim: mall ? .85 : 1, scene: mall ? W.mallScene : scene }; },
    blocked: (x, y, z) => { if (me.level.startsWith('mall')) return z < .3 || z > CLUB.z1 - .3 || (z < MALL.len && x < -MALL.courtHalf + .2) || (x > (z > MALL.len ? CLUB.x1 : z > SUSHI.z0 && z < SUSHI.z1 ? SUSHI.x1 : MALL.courtHalf) - .2) || hit(W.mallWalls[me.level === 'mall1' ? 1 : 0], x, z); if (nearCar(x, y, z)) return true; if (me.level === 'surface') return hit(W.surface, x, z); const [lx, lz] = toLocal(x, z); return Math.abs(lx) > (lz < RAMP ? RW : 8.2) - .2 || hit(W.under, lx, lz); }, top: () => (me.level === 'mall1' ? MALL.upper : me.level === 'mall0' ? me.yOff || 0 : me.y) + 3.2 });
  if (debug) window.__hd = { kt, state: () => st, me, carS, W, G, warp, step: (n, dt) => { for (let i = 0; i < n; i++) frame(dt || 1 / 30); }, look: (yaw, pitch) => { me.yaw = yaw; me.pitch = pitch; }, use, toggleCar, render,
    place: (lx, lz) => { const [x, z] = toWorld(lx, lz); Object.assign(me, { x, z, y: floorAt(lz), level: lz < 0 ? 'surface' : 'under', inCar: false }); },
    aim: (lx, y, lz) => { const [x, z] = toWorld(lx, lz), dx = x - me.x, dz = z - me.z, dy = y - (me.y + EYE); me.yaw = Math.atan2(-dx, -dz); me.pitch = Math.atan2(dy, Math.hypot(dx, dz)); },
    looking: () => lookId, keys, near: () => nearby().map(n => n.kind), vision: () => visionOn, playVision };
  let last = performance.now();
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (started && !paused && !visionOn) frame(dt); render(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

let fin = null, finMall = null, cones = null, visionOn = false, kt = null, pace = 0;
function playVision() { visionOn = true; W.vision.t = 0; document.exitPointerLock?.(); document.body.classList.add('vision'); $('vision').hidden = false; }
function endVision() { if (!visionOn) return; visionOn = false; if (!mobile && started) R3.domElement.requestPointerLock?.(); document.body.classList.remove('vision'); $('vision').hidden = true; say(zh ? '盡頭有什麼打開了。' : 'Something opened at the far end.', 3.5); }
function render() {
  if (visionOn) { if (W.vision.tick(1 / 60, innerWidth / innerHeight)) endVision(); if (comp) { W.rp.mainScene = W.vision.scene; W.rp.mainCamera = W.vision.cam; comp.render(); W.rp.mainCamera = cam; } else R3.render(W.vision.scene, W.vision.cam); return; }
  const mall = me.level.startsWith('mall'), paint = () => { cones?.(mall); (mall ? finMall : fin)?.draw(cam); if (comp) { W.rp.mainScene = mall ? W.mallScene : scene; comp.render(); } else R3.render(mall ? W.mallScene : scene, cam); };
  if (kt) kt.draw(paint); else paint();
}

// ---------- per frame ----------
let stepT = 0, lightT = 0, lookId = null, lookT = 0;
function frame(dt) {
  kt?.tick(dt); pace = 0; st.t += dt;
  // input
  const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) + (joy.on ? -joy.y : 0);
  const s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + (joy.on ? joy.x : 0);
  const run = running || keys.has('ShiftLeft') || keys.has('ShiftRight');
  if (me.inCar) driveCar(dt, f, s); else walk(dt, f, s, run);
  // escalators move you
  if (me.level === 'mall0' || me.level === 'mall1') escalate(dt);
  placeCamera(dt);
  // perception (under the mall only)
  if (me.level === 'under' && st.step === 'drive') {
    lookId = whatAmILookingAt(); const ev = G.perceive(st, lookId, dt);
    for (const e of ev) { if (e.type === 'impression') { impression(e); mwHud?.bump('perceive', `perceived ${e.imp?.word || 'an impression'} in the drive`); } if (e.type === 'open') { setStair(); audio.open(); playVision(); } }
    $('ring').style.setProperty('--p', G.progress(st, lookId)); $('ring').classList.toggle('on', G.progress(st, lookId) > 0);
  } else $('ring').classList.remove('on');
  // the loop
  if (me.level === 'under') { const [lx, lz] = toLocal(me.inCar ? carS.x : me.x, me.inCar ? carS.z : me.z);
    if (lz > RAMP + 156 && !G.open(st)) { const ev = G.reachEnd(st); if (ev.type === 'loop') { shiftAlong(-144); updateDockNumbers(); audio.loop(); say(zh ? `又是第 ${st.dockBase} 號平台。這條車道沒有盡頭。` : `Dock ${st.dockBase} again. The drive does not end.`, 3.2); G.save(store, st); } } }
  // doors animate
  for (const d of W.docks) if (d.open !== d.target) { d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * .8); d.door.scale.y = 1 - d.open * .92; d.door.position.y = -6.2 + 1.25 + 1.55 + d.open * 1.43; }
  for (const a of W.anim) if (a.kind === 'esc') a.tex.offset.y = (a.tex.offset.y + dt * .45 * a.dir) % 1;
  if (W.jet) W.jet.scale.y = 1 + Math.sin(st.t * 7) * .04;
  { const inClub = me.level === 'mall0' && me.z > MALL.len - 6, inSushi = me.level === 'mall0' && me.x > MALL.half - 4 && me.z > SUSHI.z0 - 6 && me.z < SUSHI.z1 + 6;
    const kick = W.club.tick(st.t, inClub); for (const l of W.mallLights) if (l.userData.club) l.intensity = l.userData.base * (inClub ? .35 + kick * .9 : .6);
    W.sushi.tick(dt, inSushi); audio.club(inClub, W.club); audio.koto(inSushi, dt);
    if (inClub && !st.seen.club) { st.seen.club = 1; say(zh ? 'OCULUS。關門後的俱樂部。' : 'OCULUS. The club after closing.', 3); }
    if (inSushi && !st.seen.sushi) { st.seen.sushi = 1; say(zh ? '夜桜。花瓣在落。' : 'Yozakura. Petals are falling.', 3); } }
  // lights follow the player
  lightT -= dt; if (lightT <= 0) { lightT = .2; assignLights(); }
  for (const l of lights) if (l.userData.flicker) l.intensity = l.userData.base * (Math.random() < .06 ? .2 : 1);
  // sound
  { const under = me.level === 'under'; scene.fog.density += ((under ? .02 : .0042) - scene.fog.density) * Math.min(1, dt * 3); scene.fog.color.set(under ? '#15151c' : '#261f2e'); W.hemi.intensity = under ? .05 : .95; W.moon.intensity = under ? 0 : 1.7; R3.toneMappingExposure = under ? 1.05 : me.level.startsWith('mall') ? .85 : 1.1; W.sky.position.copy(cam.position); scene.environmentIntensity = under ? .12 : .35; W.mallScene.environmentIntensity = .16; }
  audio.set(me.level, carS.v, me.inCar); audio.tick(me.level, dt);
  // interactions available
  hud();
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('say').textContent = ''; }
  if (fadeTo) { fadeT += dt * 2.2; $('fade').style.opacity = Math.min(1, fadeT); if (fadeT >= 1) { const fn = fadeTo; fadeTo = null; fn(); } }
  else if (fadeT > 0) { fadeT = Math.max(0, fadeT - dt * 1.6); $('fade').style.opacity = fadeT; }
  if (((st.t * 10) | 0) % 50 === 0) G.save(store, st);
}

// Noclip: lean into a wall long enough and you fall through into the Backrooms (backrooms.html).
let clipT = 0;
function noclip(dt, want, got) {
  clipT = want > .01 && got < want * .25 ? clipT + dt : Math.max(0, clipT - dt * 2);
  if (clipT > 1.2 && clipT - dt <= 1.2) say(zh ? '牆好像變薄了。' : 'The wall feels thin.', 2);
  if (clipT > 3) { clipT = -99; G.save(store, st); mwHud?.bump('noclip', 'noclipped out of the Receiving Level'); document.body.classList.add('noclip'); go(() => { location.href = 'backrooms.html?from=hillsdale'; }); }
}
function walk(dt, f, s, run) {
  const sp = (run ? RUN : WALK) * Math.min(1, Math.hypot(f, s));
  const len = Math.hypot(f, s) || 1, fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), rx = Math.cos(me.yaw), rz = -Math.sin(me.yaw);
  const go = kt.glide((fx * f + rx * s) / len * sp, (fz * f + rz * s) / len * sp, dt, WALK), vx = go.x, vz = go.z;
  const nx = me.x + vx * dt, nz = me.z + vz * dt, ox = me.x, oz = me.z;
  moveBody(me, nx, nz, R);
  pace = Math.min(go.speed, Math.hypot(me.x - ox, me.z - oz) / dt); noclip(dt, go.speed * dt, Math.hypot(me.x - ox, me.z - oz));
  if (go.speed > .1) { stepT -= dt * (run ? 1.6 : 1); if (kt.footfall() ?? stepT <= 0) { stepT = .48; audio.step(me.level); } }
  me.bob = go.speed > .1 ? (me.bob || 0) + dt * go.speed * 2.2 : (me.bob || 0) * .9;
}

// Move a body (walker or car) with collision for its level; handles ramp entry and exit.
function moveBody(b, nx, nz, rad, isCar = false) {
  if (b === me && me.level.startsWith('mall')) { const p = { x: nx, z: nz }; W.mallWalls[me.level === 'mall1' ? 1 : 0].resolve(p, rad); const inClub = p.z > MALL.len, inSushi = p.x > MALL.half && p.z > SUSHI.z0 && p.z < SUSHI.z1; if (inClub) { p.x = Math.max(CLUB.x0 + rad, Math.min(CLUB.x1 - rad, p.x)); p.z = Math.min(CLUB.z1 - rad, p.z); } else if (inSushi) { p.x = Math.min(SUSHI.x1 - rad, p.x); } else { p.x = Math.max(-MALL.courtHalf + rad, Math.min(MALL.courtHalf - rad, p.x)); } p.z = Math.max(rad, p.z); b.x = p.x; b.z = p.z; return; }
  const level = isCar ? carS.level || me.level : me.level;
  if (level === 'surface') {
    const p = { x: nx, z: nz }; W.surface.resolve(p, rad, s => isCar ? false : s[4] === 'car' && false); b.x = p.x; b.z = p.z; b.y = 0;
    const [lx, lz] = toLocal(b.x, b.z); if (lz > 0 && lz < RAMP && Math.abs(lx) < RW) { if (isCar) carS.level = 'under'; else me.level = 'under'; }
  } else {
    const [lx, lz] = toLocal(nx, nz); const p = { x: lx, z: lz }; W.under.resolve(p, rad); p.x = Math.max(-8.3, Math.min(8.3, p.x)); if (p.z > RAMP) p.x = Math.max(-4.5 + rad, Math.min(4.5 - rad, p.x));
    const [wx, wz] = toWorld(p.x, p.z); b.x = wx; b.z = wz; b.y = floorAt(p.z);
    if (p.z < 0) { if (isCar) carS.level = 'surface'; else me.level = 'surface'; b.y = 0; }
  }
}
// Shift everything in the drive along its axis (the seamless loop).
function shiftAlong(d) {
  for (const b of [me, carS]) { const lvl = b === me ? me.level : carS.level; if (lvl !== 'under') continue; const [lx, lz] = toLocal(b.x, b.z); if (lz < RAMP + 20) continue; const [wx, wz] = toWorld(lx, lz + d); b.x = wx; b.z = wz; }
}

function driveCar(dt, f, s) {
  const acc = f > 0 ? 9 : f < 0 ? (carS.v > .5 ? -16 : -6) : -Math.sign(carS.v) * Math.min(Math.abs(carS.v), 3 * dt) / dt;
  carS.v += acc * dt; carS.v = Math.max(-6, Math.min(carS.level === 'under' ? 13 : 24, carS.v));
  carS.steer += (s * .55 - carS.steer) * Math.min(1, dt * 6);
  carS.yaw -= carS.steer * carS.v * dt / 2.9;
  const nx = carS.x - Math.sin(carS.yaw) * carS.v * dt, nz = carS.z - Math.cos(carS.yaw) * carS.v * dt;
  const ox = carS.x, oz = carS.z; carS.level ||= me.level;
  moveBody(carS, nx, nz, 1.25, true);
  const moved = Math.hypot(carS.x - ox, carS.z - oz); if (moved < Math.abs(carS.v) * dt * .5 && Math.abs(carS.v) > 2) carS.v *= .5;
  me.x = carS.x; me.z = carS.z; me.level = carS.level;
  car.userData.tail.emissiveIntensity = f < 0 ? 3 : .9;
  for (const w of car.userData.wheels) w.children.forEach(c => c.rotation.x -= carS.v * dt / .36);
}

function escalate(dt) {
  const E = MALL.esc, up = me.x > E.up[0] && me.x < E.up[1], dn = me.x > E.down[0] && me.x < E.down[1];
  if (me.level === 'mall0') { if (up && me.z > E.z0 && me.z < E.z1 + .6) { me.z += dt * .55; me.yOff = Math.min(MALL.upper, (me.z - E.z0) / (E.z1 - E.z0) * MALL.upper); if (me.z >= E.z1) { me.level = 'mall1'; me.z = MALL.bridge[0] + .5; me.yOff = 0; } } else me.yOff = 0; }
  else { if (dn && me.z < MALL.bridge[0] + .4 && me.z > E.z0 - 2) { me.level = 'mall0'; me.z = E.z1 - .1; } }
  if (me.level === 'mall0' && dn && me.z > E.z0 && me.z < E.z1) { me.z -= dt * .55; me.yOff = (me.z - E.z0) / (E.z1 - E.z0) * MALL.upper; if (me.z <= E.z0 + .05) me.yOff = 0; }
}

let camY = EYE;
function placeCamera(dt) {
  if (me.inCar) {
    car.position.set(carS.x, carS.y, carS.z); car.rotation.set(0, carS.yaw + Math.PI, 0);
    const [lx, lz] = toLocal(carS.x, carS.z); const pitchCar = carS.level === 'under' && lz > 0 && lz < RAMP ? Math.atan2(floorAt(lz) - floorAt(lz + 1), 1) : 0; car.rotation.x = -pitchCar;
    const back = carS.level === 'under' ? 6.2 : 7.5, up = carS.level === 'under' ? 2.2 : 2.8;
    const tx = carS.x + Math.sin(carS.yaw + me.yaw * 0) * back, tz = carS.z + Math.cos(carS.yaw) * back;
    cam.position.x += (tx - cam.position.x) * Math.min(1, dt * 6); cam.position.z += (tz - cam.position.z) * Math.min(1, dt * 6); cam.position.y += (carS.y + up - cam.position.y) * Math.min(1, dt * 6);
    cam.lookAt(carS.x - Math.sin(carS.yaw) * 4, carS.y + 1.2, carS.z - Math.cos(carS.yaw) * 4);
    car.userData.hl.intensity = carS.lights ? (carS.level === 'under' ? 60 : 90) : 0;
    return;
  }
  car.position.set(carS.x, carS.y, carS.z); car.rotation.set(0, carS.yaw + Math.PI, 0); car.userData.hl.intensity = carS.lights ? 40 : 0;
  car.visible = !me.level.startsWith('mall');
  const base = me.level === 'mall1' ? MALL.upper : me.level === 'mall0' ? (me.yOff || 0) : me.y;
  camY += (base + EYE + Math.sin(me.bob || 0) * .035 - camY) * Math.min(1, dt * 12);
  cam.position.set(me.x, camY, me.z); cam.rotation.set(me.pitch, me.yaw, 0);
}

// ---------- perception ----------
const ray = { r: null, v: null };
function whatAmILookingAt() {
  if (!ray.r) { ray.r = new T.Raycaster(); ray.r.far = 26; ray.v = new T.Vector2(0, 0); }
  const [lx, lz] = toLocal(me.x, me.z);
  // looking down the drive's length, level, in the drive proper: the drive is long
  const along = new T.Vector3(); cam.getWorldDirection(along); const axis = new T.Vector3(Math.sin(FRAME.yaw), 0, Math.cos(FRAME.yaw));
  if (lz > RAMP + 4 && along.dot(axis) > .985 && Math.abs(me.pitch) < .18 && !me.inCar) return 'end';
  if (me.pitch < -.85 && !me.inCar) return 'below';
  ray.r.setFromCamera(ray.v, cam); const hits = ray.r.intersectObjects(W.lookables, false);
  for (const h of hits) { const lk = h.object.userData.look; if (lk) return lk; }
  return null;
}
function impression(e) {
  audio.imp(e.n); const card = $('imp'); card.querySelector('b').textContent = e.imp.word; card.querySelector('p').textContent = zh ? e.imp.zh : e.imp.line;
  card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
  hud(true); G.save(store, st);
}

// ---------- lights ----------
const tmpV = []; function assignLights() {
  const mall = me.level.startsWith('mall');
  const pool = mall ? W.mallLights : lights, spots = mall ? W.mallSpots : W.lightSpots;
  const cand = [];
  for (const sp of spots) { let x, y, z; if (sp.level === 'under') { [x, z] = toWorld(sp.lx, sp.lz); y = sp.ly; } else ({ x, y, z } = sp);
    if (!mall && (me.level === 'under') !== (sp.level === 'under')) continue;
    const d = (x - me.x) ** 2 + (z - me.z) ** 2 + (y - (me.y || 0)) ** 2; cand.push([d, x, y, z, sp.kind]); }
  cand.sort((a, b) => a[0] - b[0]);
  pool.forEach((l, i) => { const c = cand[i]; if (!c) { l.intensity = 0; return; } l.position.set(c[1], c[2], c[3]); l.userData.kind = c[4];
    const k = c[4]; l.color.set(k === 'clubR' ? '#ff4a3a' : k === 'clubV' ? '#8a5cff' : k === 'clubW' ? '#ffe7d6' : k === 'clubG' ? '#7dffb0' : k === 'sakura' ? '#ff8cc6' : k === 'sodium' ? '#ffb15e' : k === 'dock' ? '#ffcc85' : k === 'tube' ? '#e6eeff' : k === 'fountain' ? '#7fd6ff' : k === 'court' ? '#b9c4ff' : '#fff0d8');
    l.intensity = k.startsWith('club') ? 60 : k === 'sakura' ? 34 : k === 'sodium' ? 520 : k === 'dock' ? 14 : k === 'tube' ? 22 : k === 'fountain' ? 30 : k === 'court' ? 90 : 110; l.distance = k === 'sodium' ? 46 : k === 'court' || k === 'mall' ? 24 : 16;
    l.userData.base = l.intensity; l.userData.club = k.startsWith('club'); l.userData.flicker = k === 'tube' && ((c[3] * 7) | 0) % 11 === 0; });
}

// ---------- doors, stair, docks ----------
function dockTex(n) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d6ad1a'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#141414'; x.font = '900 92px "Inter Tight",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 128, 70); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function updateDockNumbers() { for (const d of W.docks) { const n = G.dockNo(st, d.side, d.k); if (d.n === n) continue; d.n = n; d.num.material.map?.dispose(); d.num.material.map = dockTex(n); d.num.material.needsUpdate = true; } }
function setStair() { W.stair.visible = G.open(st); }

// What can be done here, nearest first.
function nearby() {
  const out = [];
  if (!me.inCar && me.level !== 'mall0' && me.level !== 'mall1' && Math.hypot(carS.x - me.x, carS.z - me.z) < 3.4 && (carS.level || 'surface') === me.level) out.push({ kind: 'car', label: () => zh ? '上車' : 'Get in the car' });
  if (me.inCar) out.push({ kind: 'car', label: () => zh ? '下車' : 'Get out' });
  const [lx, lz] = toLocal(me.x, me.z);
  for (const it of W.inter) {
    if (it.when && !it.when()) continue;
    if (it.level === 'under' && me.level === 'under' && !me.inCar) { if (Math.hypot(it.lx - lx, it.lz - lz) < it.r) out.push(it); }
    else if (it.level === me.level && !me.inCar) { if (Math.hypot(it.x - me.x, it.z - me.z) < it.r) out.push(it); }
  }
  if (me.level === 'surface' && !me.inCar) { const d = Math.hypot(mallDoor[0] - me.x, mallDoor[1] - me.z); if (d < 5) out.push({ kind: 'mallDoor', label: () => zh ? '進入商場' : 'Enter the mall' }); }
  if (me.level === 'mall0' && me.z < 3 && Math.abs(me.x + 5) < 2.2) out.push({ kind: 'svc', label: () => zh ? '回到收貨區' : 'Back down to receiving' });
  return out;
}
const mallDoor = (() => { const a = [42, 159], b = [105, 102], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return [m[0] + 6, m[1] + 6]; })();

function use() {
  audio.on(); const it = nearby()[0]; if (!it) return;
  if (it.kind === 'car') return toggleCar();
  if (it.kind === 'shift') return go(() => { location.href = 'night-shift.html' + (zh ? '?zh' : ''); });
  if (it.kind === 'door') { it.dock.target = it.dock.target ? 0 : 1; audio.door(!!it.dock.target); return; }
  if (it.kind === 'stair') return go(() => { me.level = 'mall0'; me.inCar = false; me.x = -5; me.z = 2.4; me.yaw = Math.PI; me.pitch = 0; G.enter(st, 'mall'); G.save(store, st); say(zh ? G.GOALS.mall.zh : G.GOALS.mall.en, 4); });
  if (it.kind === 'mallDoor') return go(() => { me.level = 'mall0'; me.x = 0; me.z = MALL.len - 3; me.yaw = 0; me.pitch = 0; if (st.step === 'lot' || st.step === 'drive') say(zh ? '商場已經打烊。收貨區在下面。' : 'The mall is closed. Receiving is below it.', 4); });
  if (it.kind === 'svc') return go(() => { const [x, z] = toWorld(0, END - 3); me.level = 'under'; me.x = x; me.z = z; me.y = floorAt(END - 3); me.yaw = FRAME.yaw; me.pitch = 0; });
  if (it.kind === 'coin') { st.coins++; W.coins.count = Math.min(160, W.coins.count + 1); audio.coin(); say(zh ? '你丟了一枚硬幣。' : `You tossed a coin. (${st.coins})`, 2); return; }
  if (it.kind === 'directory') { if (!G.open(st)) { const f = st.got.length; say(zh ? G.EARLY.zh(f) : G.EARLY.en(f), 6); return; } return feedback(); }
  if (it.kind === 'dj') { W.club.pattern = (W.club.pattern + 1) % 3; W.club.bpm = [122, 128, 96][W.club.pattern]; audio.scratch(); say(zh ? '換了一張唱片。' : ['Record one: slow sweep.', 'Record two: four on the floor.', 'Record three: half time.'][W.club.pattern], 2); return; }
  if (it.kind === 'booth') { me.x = CLUB.x0 + 13.4; me.z = CLUB.z1 - 1.8; me.yaw = 0; me.pitch = -.05; say(zh ? '你在包廂裡，從圓窗看出去。' : 'You sit in the booth and watch the floor through the round windows.', 3); return; }
  if (it.kind === 'sushi') { me.x = SUSHI.x0 + 2.45; me.z = SUSHI.z0 + 2.6 + (W.sushi.served % 4) * 1.6; me.yaw = -Math.PI / 2; me.pitch = -.2; const n = W.sushi.serve(); audio.koto(true, 1, true); say(zh ? '師傅放下一貫壽司。' : `The chef sets down a piece. (${n})`, 2.2); return; }
}
function toggleCar() {
  audio.on();
  if (me.inCar) { me.inCar = false; const side = 2.2; me.x = carS.x + Math.cos(carS.yaw) * side; me.z = carS.z - Math.sin(carS.yaw) * side; me.level = carS.level || me.level; me.yaw = carS.yaw; me.pitch = 0; moveBody(me, me.x, me.z, R); return; }
  me.inCar = true; carS.level = me.level; st.drove = true; cam.position.set(carS.x, carS.y + 3, carS.z); audio.reverse();
}
function go(fn) { fadeTo = fn; fadeT = 0; }
function warp(where) { if (where === 'drive') { const [x, z] = toWorld(0, RAMP + 6); Object.assign(me, { x, z, y: floorAt(RAMP + 6), level: 'under', yaw: FRAME.yaw + Math.PI, pitch: 0, inCar: false }); G.enter(st, 'drive'); } if (where === 'mall') { Object.assign(me, { level: 'mall0', x: -5, z: 3, yaw: Math.PI, pitch: 0, inCar: false }); G.enter(st, 'mall'); } }

// ---------- HUD ----------
let lastHud = '';
function hud(force) {
  if (me.level === 'under' && st.step === 'lot') { G.enter(st, 'drive'); force = true; say(zh ? '比外面更涼。' : 'It is cooler down here.', 3); }
  const g = G.goal(st), it = nearby()[0];
  const ll = G.toLatLon(me.x, me.z);
  const key = [g.en, st.got.length, it?.label?.() || '', me.level, me.inCar].join('|');
  $('coords').textContent = me.level.startsWith('mall') ? (zh ? '商場內 · 打烊後' : 'INSIDE · AFTER CLOSING') : `${G.fmtLL(ll)} · ${me.level === 'under' ? (zh ? '地下' : 'BELOW GRADE') : (zh ? '地面' : 'GRADE')}`;
  if (!force && key === lastHud) return; lastHud = key;
  $('goal').textContent = zh ? g.zh : g.en;
  $('dots').innerHTML = G.IMPRESSIONS.map(i => `<i class="${st.got.includes(i.id) ? 'on' : ''}" title="${i.word}"></i>`).join('');
  $('use').hidden = !it; if (it) $('use').textContent = it.label();
  $('carBtn').hidden = !(me.inCar || (it && it.kind === 'car'));
  $('carBtn').textContent = me.inCar ? (zh ? '下車' : 'Get out') : (zh ? '上車' : 'Car');
  document.body.classList.toggle('driving', me.inCar);
}
function say(t, sec = 2.5) { $('say').textContent = t; toastT = sec; }

// The directory is the feedback: the real target, what you perceived, and the source.
function feedback() {
  const r = G.readDirectory(st); if (r.early) return; const s = r; G.save(store, st); mwHud?.bump('directory', 'read the directory: the target named');
  $('fbGot').innerHTML = G.IMPRESSIONS.map(i => `<li class="${st.got.includes(i.id) ? 'hit' : ''}"><b>${i.word}</b> <span>${zh ? i.zh : i.line}</span></li>`).join('');
  $('fbLoops').textContent = zh ? `你在車道裡繞了 ${st.loops} 圈。` : `You looped the drive ${st.loops} time${st.loops === 1 ? '' : 's'}.`;
  $('feedback').hidden = false; paused = true; document.exitPointerLock?.();
  try { window.CymaticResearch?.capture?.({ source: 'viewing', kind: 'observation', title: 'Receiving Level (Hillsdale, CIA STARGATE target)', note: s.text + ' Mall World. REAL target sheet; the game is STORY.', params: { impressions: s.impressions.join(', '), loops: s.loops, coins: s.coins } }); } catch {}
}

// ---------- input ----------
addEventListener('keydown', e => { if (e.target.matches?.('input,textarea') || mwHud?.isOpen()) return; if (visionOn && ['Space', 'Enter', 'KeyE', 'Escape'].includes(e.code)) { e.preventDefault(); endVision(); return; } keys.add(e.code); if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyE' || e.code === 'Enter') use(); if (e.code === 'KeyF') { if (me.inCar || nearby().some(n => n.kind === 'car')) toggleCar(); } if (e.code === 'KeyH' && me.inCar) audio.horn(); if (e.code === 'KeyL' && me.inCar) carS.lights = !carS.lights; if (e.code === 'Escape') menu(true); });
addEventListener('keyup', e => keys.delete(e.code));
const view = () => $('view');
function lookBy(dx, dy) { if (me.inCar) return; me.yaw -= dx * .0032; me.pitch = Math.max(-1.35, Math.min(1.25, me.pitch - dy * .0032)); }
addEventListener('mousemove', e => { if (document.pointerLockElement) lookBy(e.movementX, e.movementY); else if (e.buttons & 1 && e.target === R3?.domElement) lookBy(e.movementX * 1.4, e.movementY * 1.4); });
function bindTouch() {
  const pad = $('pad'), knob = $('knob');
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); joy.on = true; joy.id = e.pointerId; const r = pad.getBoundingClientRect(); joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; moveJoy(e); audio.on(); });
  const moveJoy = e => { if (!joy.on || e.pointerId !== joy.id) return; let dx = (e.clientX - joy.cx) / 50, dy = (e.clientY - joy.cy) / 50; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } joy.x = dx; joy.y = dy; running = m > 1.35; knob.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; };
  pad.addEventListener('pointermove', moveJoy);
  const end = e => { if (e.pointerId !== joy.id) return; joy.on = false; joy.x = joy.y = 0; running = false; knob.style.transform = ''; };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  const v = $('touchlook');
  v.addEventListener('pointerdown', e => { v.setPointerCapture(e.pointerId); lookTouch = { id: e.pointerId, x: e.clientX, y: e.clientY }; audio.on(); });
  v.addEventListener('pointermove', e => { if (!lookTouch || e.pointerId !== lookTouch.id) return; lookBy((e.clientX - lookTouch.x) * 1.5, (e.clientY - lookTouch.y) * 1.5); lookTouch.x = e.clientX; lookTouch.y = e.clientY; });
  const lend = e => { if (lookTouch?.id === e.pointerId) lookTouch = null; }; v.addEventListener('pointerup', lend); v.addEventListener('pointercancel', lend);
}
function menu(show) { $('menu').hidden = !show; paused = show; if (show) document.exitPointerLock?.(); }

// ---------- buttons ----------
$('start').onclick = () => { audio.on(); $('title').hidden = true; started = true; $('hud').hidden = false; mwHud?.show(); if (!mobile) R3.domElement.requestPointerLock?.(); if (st.step === 'lot') say(zh ? '找到收貨區的坡道。車就在你身邊。' : 'Find the truck ramp. Your car is right here.', 4); };
$('use').onclick = () => use();
$('carBtn').onclick = () => toggleCar();
$('menuBtn').onclick = () => menu(true);
$('resume').onclick = () => { menu(false); if (!mobile) R3.domElement.requestPointerLock?.(); };
$('restart').onclick = () => { st = G.start(); G.save(store, st); location.reload(); };
$('realBtn').onclick = () => { $('real').hidden = false; };
$('realClose').onclick = () => { $('real').hidden = true; };
$('fbReal').onclick = () => { $('real').hidden = false; };
$('fbStay').onclick = () => { $('feedback').hidden = true; paused = false; };
for (const b of document.querySelectorAll('[data-hold]')) { const k = b.dataset.hold; b.addEventListener('pointerdown', () => keys.add(k)); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => keys.delete(k)); }
$('horn').onclick = () => audio.horn();
$('vision').onclick = () => endVision();
document.addEventListener('click', e => { if (started && !paused && !mobile && e.target === R3?.domElement && !document.pointerLockElement) R3.domElement.requestPointerLock?.(); });
bindTouch();
boot().catch(err => { console.error(err); $('loading').textContent = (zh ? '3D 無法載入：' : 'The 3D view could not load: ') + err.message; });
