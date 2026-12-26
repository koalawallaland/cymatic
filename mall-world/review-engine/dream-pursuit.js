// dream-pursuit.js — you're being followed (KT, 23 Dec: "gamify the other levels, like having to continue hiding from the
// watchers and guards throughout"). Guards walk their rounds, hear you run, come and look, and hunt you by sight; a W4TCHER
// floats above them and calls them to you. You hide in lockers, break their line of sight, blind a visor or a lens with
// paint (KT: "blinding is definitely okay"), or dash through the swing. Three surveillance tapes are in decks around the
// level: pull all three and they lose your file. Guards are people: nothing here can hurt them.
// If they are on you when you leave, they come after you into the next level.
// Guard: one Meshy model, rigged by Meshy, moving on Carnegie Mellon motion capture (tools/mocap/README.md). The rest is
// built here in code. How they think is pursuit-core.js.
import * as T from 'three';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import { G, HEAR, makeGrid, makeGuard, think, tell, hot, tall, clearSight, wrap } from './pursuit-core.js?v=1';
import { load as loadWorld, save as saveWorld, bump, give } from '../mw-state.js?v=15';

const KEY = 'mw-pursuit-v1', QUIET_FOR = 20 * 60e3;   // how long a level forgets you
// Each level: where guards may go, their rounds, the W4TCHER's round, lockers [x, z, facing], decks [x, z, facing], where you wake.
export const LEVELS = {
  concourse: {
    name: 'the concourse', bounds: { x0: 676, x1: 740, z0: -428, z1: -292 }, wake: [690, -303.6, 0], entry: [690, -304.6],
    dim: (x, z) => z < -356 && x > 693.5 && z > -399,
    rounds: [[[690, -327], [697.5, -341], [690, -362], [682, -341.5]], [[709.6, -350], [709.6, -328.5], [725.6, -327], [725.6, -350]], [[706, -360], [723, -372], [714, -410], [731, -404], [723, -390]]],
    watcher: [[690, -316], [690, -342], [703, -342], [719.5, -337], [703, -342], [690, -342], [690, -360]],
    lockers: [[693.05, -312.5, -1], [679.45, -347.6, 1], [706.45, -326.2, 1], [735.5, -353.6, -1], [686.95, -364, 1], [716, -358.45, 'z-'], [705.5, -401.5, 1], [736.5, -420, -1]],
    decks: [[700.55, -336.2, -1], [735.45, -326.4, -1], [705.55, -421.5, 1]], woke: 'by the escalator',
  },
  // The upper mall after Chapter I: a guard each for the Hotel, Toilet World and Tokyo. The atrium is safe ground: they won't come in.
  wings: {
    name: 'the mall', bounds: { x0: -44, x1: 44, z0: -60, z1: 26 }, wake: [0, 16, 0], entry: [0, -26.5], safe: { minX: -15.7, maxX: 15.7, minZ: -23.6, maxZ: 23.7 },
    rounds: [[[-21, -2], [-39, -2], [-39, 6], [-28, 14], [-20, 6]], [[19, -10], [39, -10], [39, 6], [39, 14], [19, 14], [19, 6]], [[-20, -28], [20, -28], [20, -52], [-20, -52]]],
    watcher: [[-14, -30], [14, -30], [14, -48], [-14, -48]],
    lockers: [[-41.45, 9, 1], [-31, 15.5, 'z-'], [41.45, -4, -1], [30, 15.5, 'z-'], [-23.45, -34, 1], [23.45, -44, -1], [-7, -57.5, 'z+']],
    decks: [[-41.45, -7, 1], [41.45, 11, -1], [23.45, -31, -1]], woke: 'in the atrium',
  },
};
const FACE = { 1: Math.PI / 2, [-1]: -Math.PI / 2, 'z-': Math.PI, 'z+': 0 };   // which way a thing on a wall looks, as a turn about y (0 looks toward +z)
const COL = ['#ff1493', '#d8ff3e', '#e6d4f7'];

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
let splatTex; const splat = () => splatTex ??= canvas(128, 128, x => { x.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 14 + (i * 37 % 34); x.beginPath(); x.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 16 - r * .24 + (i % 3) * 2, 0, 7); x.fill(); } x.beginPath(); x.arc(64, 64, 32, 0, 7); x.fill(); for (const k of [48, 66, 80]) x.fillRect(k, 64, 5, 30 + k % 17); });
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .7, ...o });
const mesh = (geo, mat, x, y, z, to) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };

let poolTex; const pool = () => poolTex ??= canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, '#ffffffff'); q.addColorStop(.5, '#ffffff66'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });   // a soft round pool of light or shade
let lockerN = 14;
function lockerProp() {   // a pair of staff lockers: painted steel, louvres you can see out of
  const g = new T.Group(), paint = canvas(256, 512, (x, w, h) => { x.fillStyle = '#8a5f72'; x.fillRect(0, 0, w, h); const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffffff22'); q.addColorStop(.7, '#00000010'); q.addColorStop(1, '#1a0c1466'); x.fillStyle = q; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.fillStyle = i % 3 ? '#5c3b4a55' : '#d9b9c555'; const y = Math.pow(Math.random(), .5) * h; x.fillRect(Math.random() * w, y, 1 + Math.random() * 26, 1 + Math.random() * 2); } x.strokeStyle = '#2b1a2455'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#f1e4d2dd'; x.font = '700 58px ui-monospace,monospace'; x.textAlign = 'center'; x.fillText(String(lockerN++).padStart(3, '0'), w / 2, h * .56); }),
    steel = std('#ffffff', { map: paint, metalness: .1, roughness: .55 }), dark = std('#1d2529', { roughness: .8 }), chrome = std('#cfd6da', { metalness: .8, roughness: .25 });
  mesh(new T.BoxGeometry(1.0, 2.02, .55), std('#6d4a5a'), 0, 1.01, 0, g); { const sh = mesh(new T.PlaneGeometry(1.7, 1.3), new T.MeshBasicMaterial({ map: pool(), color: '#12080f', transparent: true, opacity: .7, depthWrite: false }), 0, .016, .1, g); sh.rotation.x = -Math.PI / 2; } mesh(new T.BoxGeometry(1.04, .08, .59), dark, 0, .04, 0, g);
  for (const s of [-1, 1]) {
    mesh(new T.BoxGeometry(.475, 1.84, .03), steel, s * .247, 1.03, .285, g); mesh(new T.BoxGeometry(.012, 1.84, .036), dark, s * .004, 1.03, .286, g);
    for (let i = 0; i < 6; i++) for (const y of [1.62, .34]) mesh(new T.BoxGeometry(.3, .014, .012), dark, s * .247, y + i * .034, .304, g);
    mesh(new T.BoxGeometry(.03, .14, .035), chrome, s * .06, 1.05, .315, g); mesh(new T.BoxGeometry(.12, .05, .008), std('#efe7d2'), s * .247, 1.44, .304, g);
  }
  return g;
}
function deckProp() {   // a guard's tape deck: monitor, recorder, a red light
  const g = new T.Group(), shell = std('#2b2a31', { roughness: .55 }), trim = std('#8e8b97', { metalness: .5, roughness: .4 });
  mesh(new T.BoxGeometry(.9, .06, .5), trim, 0, .86, 0, g); for (const s of [-1, 1]) mesh(new T.BoxGeometry(.05, .86, .44), shell, s * .4, .43, 0, g); mesh(new T.BoxGeometry(.8, .5, .03), shell, 0, .6, -.2, g);
  mesh(new T.BoxGeometry(.74, .58, .42), shell, 0, 1.31, -.02, g); mesh(new T.BoxGeometry(.7, .54, .02), std('#d8cfdf', { roughness: .5 }), 0, 1.31, .19, g); mesh(new T.BoxGeometry(.62, .13, .42), shell, 0, .955, 0, g);
  const pic = document.createElement('canvas'); pic.width = 160; pic.height = 120; const tex = new T.CanvasTexture(pic); tex.colorSpace = T.SRGBColorSpace; tex.magFilter = T.NearestFilter;
  mesh(new T.PlaneGeometry(.6, .45), new T.MeshBasicMaterial({ map: tex, fog: false }), 0, 1.31, .203, g); const glow = mesh(new T.PlaneGeometry(2.4, 2.0), new T.MeshBasicMaterial({ map: pool(), color: '#7fe3ff', transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending }), 0, .02, .75, g); glow.rotation.x = -Math.PI / 2;
  mesh(new T.BoxGeometry(.24, .045, .01), std('#0c0b10'), -.1, .955, .213, g); const tape = mesh(new T.BoxGeometry(.2, .03, .06), std('#e6d4f7', { emissive: '#7b5cff', emissiveIntensity: .5 }), -.1, .955, .2, g);
  const led = mesh(new T.SphereGeometry(.026, 10, 8), new T.MeshBasicMaterial({ color: '#ff2f6d', fog: false }), .22, .955, .22, g);
  return { g, tex, pic: pic.getContext('2d'), tape, led, glow };
}
function watcherProp() {   // the W4TCHER: one lens in a white shell, a dark band, three thin fins
  const g = new T.Group(), shell = std('#eef0f4', { roughness: .22, metalness: .15, emissive: '#8f94a6', emissiveIntensity: .1 }), dark = std('#15161c', { roughness: .3, metalness: .6 }), lensMat = new T.MeshBasicMaterial({ color: '#ff2f6d' });
  mesh(new T.SphereGeometry(.34, 32, 22), shell, 0, 0, 0, g); const band = mesh(new T.TorusGeometry(.35, .04, 10, 40), dark, 0, 0, 0, g); const cap = mesh(new T.SphereGeometry(.348, 32, 12, 0, 6.3, 0, .95), dark, 0, 0, 0, g); cap.rotation.x = -Math.PI / 2; for (let i = 0; i < 3; i++) mesh(new T.BoxGeometry(.2 - i * .05, .012, .02), std('#ff8fb4', { emissive: '#ff2f6d', emissiveIntensity: 1.4 }), 0, .06 - i * .06, -.35, g);   // a dark back with three vents
  const socket = mesh(new T.CylinderGeometry(.19, .22, .1, 28), dark, 0, 0, .31, g); socket.rotation.x = Math.PI / 2;
  const iris = mesh(new T.TorusGeometry(.15, .014, 8, 32), std('#cfd6da', { metalness: .9, roughness: .2 }), 0, 0, .365, g), lens = mesh(new T.SphereGeometry(.13, 22, 14), lensMat, 0, 0, .355, g); lens.scale.z = .5;
  const fins = [0, 1, 2].map(i => { const f = mesh(new T.CapsuleGeometry(.025, .36, 4, 8), shell, 0, 0, 0, g), a = i / 3 * 6.283 + .5; f.position.set(Math.cos(a) * .44, Math.sin(a) * .44, -.08); f.rotation.z = a - Math.PI / 2; return f; });
  const paint = mesh(new T.CircleGeometry(.24, 20), new T.MeshBasicMaterial({ map: splat(), transparent: true, depthWrite: false, color: COL[0] }), 0, .02, .44, g); paint.visible = false;
  return { g, band, iris, lensMat, fins, paint };
}

export function mountPursuit({ scene, world, player, camera, avatar, morning, where = () => null, enabled = () => true, mercy = () => false, getActive = () => true, storage = (() => { try { return localStorage; } catch { return null; } })() }) {
  // ---- what is remembered: which tapes you hold, and which levels have forgotten you ----
  let mem = { tapes: {}, clear: {} }; try { const v = JSON.parse(storage?.getItem(KEY) || 'null'); if (v && typeof v === 'object') mem = { tapes: v.tapes && typeof v.tapes === 'object' ? v.tapes : {}, clear: v.clear && typeof v.clear === 'object' ? v.clear : {} }; } catch {}
  const keep = () => { try { storage?.setItem(KEY, JSON.stringify(mem)); } catch {} };
  const seen = (n, why) => { try { const s = loadWorld(storage); bump(s, n, why); saveWorld(storage, s); } catch {} };
  const forgot = id => Date.now() - (mem.clear[id] || 0) < QUIET_FOR, held = id => Array.isArray(mem.tapes[id]) ? mem.tapes[id] : [];

  // ---- the display: an eye that fills, a wedge that says where from, tapes, and what just happened ----
  const css = document.createElement('style'); css.textContent = `
  #pursuit{position:fixed;inset:0;pointer-events:none;z-index:7;color:#fff}#pursuit[hidden]{display:none}
  #pursuit .eye{position:absolute;left:50%;top:calc(max(12px,env(safe-area-inset-top)) + 74px);width:92px;height:92px;margin-left:-46px;opacity:0;transition:opacity .25s}#pursuit .eye.on{opacity:1}
  #pursuit .eye svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 1px 5px #1a1030)}
  #pursuit .word{position:absolute;left:50%;top:calc(max(12px,env(safe-area-inset-top)) + 172px);transform:translateX(-50%);width:max-content;max-width:70vw;text-align:center;padding:5px 18px 7px;border-radius:999px;background:linear-gradient(100deg,#3a1d52e8,#2a2256e6 58%,#1d3550e6);box-shadow:0 0 0 1px #ffd1f388,0 0 22px #ff8fdc44;font:500 italic clamp(17px,2.4vw,23px)/1.2 'Fraunces',Georgia,serif;text-shadow:0 0 10px #ff7fd688;opacity:0;transition:opacity .25s}#pursuit .word.on{opacity:1}
  #pursuit .tapes{position:absolute;left:max(16px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 92px);display:flex;gap:8px;align-items:center;padding:8px 14px;border-radius:999px;background:#2a2256d9;box-shadow:0 0 0 1px #ffd1f377;font:600 13px ui-monospace,Menlo,monospace}
  #pursuit .tapes i{width:26px;height:16px;border-radius:3px;box-shadow:inset 0 0 0 1.5px #ffd9f4aa;position:relative}#pursuit .tapes i::before{content:'';position:absolute;inset:4px 5px;background:radial-gradient(circle at 20% 50%,#ffd9f4aa 2.5px,#0000 3px),radial-gradient(circle at 80% 50%,#ffd9f4aa 2.5px,#0000 3px)}#pursuit .tapes i.got{background:#ff8fdc;box-shadow:0 0 12px #ff8fdc}#pursuit .tapes i.got::before{background:radial-gradient(circle at 20% 50%,#2a2256 2.5px,#0000 3px),radial-gradient(circle at 80% 50%,#2a2256 2.5px,#0000 3px)}
  #pursuit-door{position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0;transition:opacity .3s;--bar:#120f16;background:linear-gradient(180deg,var(--bar) 0 21vh,#0000 23vh 74vh,var(--bar) 76vh),repeating-linear-gradient(180deg,#0000 0 9.2vh,var(--bar) 9.7vh 10.9vh,#0000 11.4vh);background-position:0 0,0 21vh;box-shadow:inset 0 0 20vh 4vh #08060b}#pursuit-door.on{opacity:1}
  #pursuit-door::before{content:'';position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1px;background:#08060b}
  #pursuit .edge{position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 130px 24px #ff2f6d}#pursuit .scan{position:absolute;left:0;right:0;height:30vh;top:-34vh;background:linear-gradient(180deg,#8ff6ff00,#d9fdffcc 48%,#fff 50%,#8ff6ff00);opacity:0}#pursuit .scan.on{animation:pursuit-scan 1.15s cubic-bezier(.4,0,.5,1)}
  @keyframes pursuit-scan{0%{opacity:1;top:-34vh}85%{opacity:1;top:104vh}100%{opacity:0;top:104vh}}
  #pursuit .dark{position:absolute;inset:0;background:#05040a;opacity:0;transition:opacity .45s}#pursuit .dark.on{opacity:1}
  @media (max-width:640px){#pursuit .word{top:calc(max(12px,env(safe-area-inset-top)) + 226px);max-width:58vw;border-radius:20px}body.pursued #concourse-map{width:96px!important;height:96px!important;top:calc(max(12px,env(safe-area-inset-top)) + 122px)!important}#pursuit .eye{top:calc(max(12px,env(safe-area-inset-top)) + 122px)}#pursuit .tapes{padding:6px 10px;gap:5px;top:calc(max(12px,env(safe-area-inset-top)) + 136px)}#pursuit .tapes i{width:20px;height:13px}}
  @media (prefers-reduced-motion:reduce){#pursuit .scan.on{animation:none}}`; document.head.append(css);
  const ui = document.createElement('div'); ui.id = 'pursuit'; ui.hidden = true;
  ui.innerHTML = `<div class="edge"></div><div class="scan"></div><div class="eye"><svg viewBox="-46 -46 92 92" aria-hidden="true"><path class="from" d="M-9 -41 L0 -46 L9 -41 A42 42 0 0 0 -9 -41Z" fill="#ff2f6d"/><circle r="34" fill="#1a1030b8" stroke="#ffffff33" stroke-width="3"/><circle class="fill" r="34" fill="none" stroke="#8fe9ff" stroke-width="4" stroke-dasharray="213.6" stroke-dashoffset="213.6" transform="rotate(-90)" stroke-linecap="round"/><path d="M-20 0 Q0 -17 20 0 Q0 17 -20 0Z" fill="none" stroke="#fff" stroke-width="2.6"/><circle class="iris" r="6.5" fill="#fff"/></svg></div><div class="word" role="status"></div><div class="tapes" aria-label="Tapes"></div><div class="dark"></div>`; document.body.append(ui);
  const $ = q => ui.querySelector(q), el = { eye: $('.eye'), fill: $('.fill'), from: $('.from'), iris: $('.iris'), word: $('.word'), tapes: $('.tapes'), slats: document.createElement('div'), edge: $('.edge'), scan: $('.scan'), dark: $('.dark') };
  el.slats.id = 'pursuit-door'; document.body.append(el.slats);
  // Every line this file shows KT is a stand-in until Astra writes it. [ph]
  let wordT = 0; const word = (s, secs = 1.6) => { if (el.word.textContent !== s) el.word.textContent = s; el.word.classList.add('on'); wordT = secs; };
  const showTapes = id => { const n = held(id).length; el.tapes.innerHTML = LEVELS[id].decks.map((_, i) => `<i class="${i < n ? 'got' : ''}"></i>`).join('') + ` ${n}/${LEVELS[id].decks.length}`; el.tapes.setAttribute('aria-label', `Tapes ${n} of ${LEVELS[id].decks.length}`); };

  // ---- sound: boots, a radio, a heartbeat ----
  const tone = (hz, at, dur, vol, type) => { const s = morning.sound; try { if (s?.ctx && s.now !== undefined) s.tone(hz, s.now + .001 + at, dur, vol, type); } catch {} };
  const radio = up => { for (let i = 0; i < 4; i++) tone((up ? 900 + i * 180 : 1300 - i * 170), i * .07, .05, .03, 'square'); };

  // ---- one level at a time ----
  const root = new T.Group(); root.name = 'pursuit'; scene.add(root);
  let file = null; const guardFile = () => file ??= import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader().loadAsync('./models/guard.glb?v=1')).catch(e => { console.warn('guards could not load', e?.message ?? e); return null; });
  const built = {};   // level id → { group, lockers, decks, guards, watcher, grid, walls }
  let level = null, hide = null, down = 0, trail = 0, sprayAt = 0, t = 0, sprays = 0, near = 99, beat = 0, told = false, rest = false, stepNoise = 0;
  let seed = 31; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // the light he throws on the floor: a fan, cut where walls cut it
  const RAYS = 26, beamMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: {}, vertexShader: 'attribute float aR; attribute float aS; varying float vR; varying float vS; varying vec3 vC; attribute vec3 color; void main(){ vR = aR; vS = aS; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float vR; varying float vS; varying vec3 vC; void main(){ float side = 1. - smoothstep(.72, 1., abs(vS)); float a = side * (.5 * (1. - vR * .72) + .22 * smoothstep(.03, .0, abs(vR - .985))); gl_FragColor = vec4(vC, a * smoothstep(.02, .1, vR)); }' });
  const makeBeam = () => { const g = new T.BufferGeometry(), n = RAYS + 1, p = new Float32Array(n * 6), r = new Float32Array(n * 2), s = new Float32Array(n * 2), c = new Float32Array(n * 6), idx = []; for (let i = 0; i < n; i++) { r[i * 2 + 1] = 1; s[i * 2] = s[i * 2 + 1] = i / RAYS * 2 - 1; if (i < RAYS) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aR', new T.BufferAttribute(r, 1)); g.setAttribute('aS', new T.BufferAttribute(s, 1)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(idx); const m = new T.Mesh(g, beamMat); m.frustumCulled = false; m.renderOrder = 2; return m; };
  const tint = new T.Color(), CALM = new T.Color('#9fe6ff'), WARM = new T.Color('#ffb347'), HOT = new T.Color('#ff2f6d');
  function drawBeam(m, x, z, yaw, half, range, k, walls) {
    const p = m.geometry.attributes.position, r = m.geometry.attributes.aR, c = m.geometry.attributes.color; tint.copy(CALM); if (k < .5) tint.lerp(WARM, k * 2); else tint.copy(WARM).lerp(HOT, k * 2 - 1);
    const close = walls.filter(b => b.maxX > x - range && b.minX < x + range && b.maxZ > z - range && b.minZ < z + range);
    for (let i = 0; i <= RAYS; i++) { const a = yaw + (i / RAYS * 2 - 1) * half, dx = Math.sin(a), dz = Math.cos(a); let far = range; for (const b of close) far = Math.min(far, rayBox(x, z, dx, dz, b, far));
      p.setXYZ(i * 2, x + dx * .35, .03, z + dz * .35); p.setXYZ(i * 2 + 1, x + dx * far, .03, z + dz * far); r.setX(i * 2 + 1, far / range); for (const j of [i * 2, i * 2 + 1]) c.setXYZ(j, tint.r, tint.g, tint.b); }
    p.needsUpdate = r.needsUpdate = c.needsUpdate = true;
  }
  const rayBox = (x, z, dx, dz, b, max) => { let t0 = 0, t1 = max; for (const [o, d, lo, hi] of [[x, dx, b.minX, b.maxX], [z, dz, b.minZ, b.maxZ]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return max; continue; } let p = (lo - o) / d, q = (hi - o) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) return max; } return t0; };

  // paint: a burst of drops, and the splat it leaves on glass
  const N = 90, pos = new Float32Array(N * 3).fill(-999), col = new Float32Array(N * 3), drops = Array.from({ length: N }, () => ({ v: new T.Vector3(), life: 0 })), pg = new T.BufferGeometry(); let di = 0;
  pg.setAttribute('position', new T.BufferAttribute(pos, 3)); pg.setAttribute('color', new T.BufferAttribute(col, 3)); const points = new T.Points(pg, new T.PointsMaterial({ size: .1, vertexColors: true, map: splat(), transparent: true, alphaTest: .3 })); points.frustumCulled = false; root.add(points);
  const spray = (to, c) => { const from = avatar.gripWorld?.(new T.Vector3()) ?? new T.Vector3(player.pos.x, 1.3, player.pos.z), dir = to.clone().sub(from), k = new T.Color(c); for (let i = 0; i < 46; i++) { const d = drops[di]; pos.set([from.x, from.y, from.z], di * 3); col.set([k.r, k.g, k.b], di * 3); d.v.copy(dir).multiplyScalar(3.4 + Math.random() * 1.6).add(new T.Vector3().randomDirection().multiplyScalar(.9)); d.life = .3 + Math.random() * .35; di = (di + 1) % N; } for (let i = 0; i < 6; i++) tone(5200 - i * 300, i * .03, .06, .012, 'sawtooth'); };

  function build(id) {
    if (built[id]) return built[id]; const L = LEVELS[id], group = new T.Group(); root.add(group);
    const place = (g, [x, z, f]) => { g.position.set(x, 0, z); g.rotation.y = FACE[f]; group.add(g); return { x, z, yaw: FACE[f], fx: Math.sin(FACE[f]), fz: Math.cos(FACE[f]) }; };
    const solid = (o, w, d, top) => { const flat = Math.abs(o.fx) > .5; world.colliders.push({ minX: o.x - (flat ? d : w) / 2, maxX: o.x + (flat ? d : w) / 2, minZ: o.z - (flat ? w : d) / 2, maxZ: o.z + (flat ? w : d) / 2, top }); };
    const lockers = L.lockers.map(p => { const m = lockerProp(), o = place(m, p); o.g = m; solid(o, 1.04, .59, 2.02); return o; });
    const decks = L.decks.map((p, i) => { const d = deckProp(), o = { ...place(d.g, p), ...d, i }; solid(o, .9, .5, 1.5); return o; });
    const w = { ...watcherProp(), x: L.watcher[1][0], z: L.watcher[1][1], wp: 2, yaw: 0, see: 0, blind: 0, said: 0, beam: makeBeam(), blindC: 0 }; w.shade = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), new T.MeshBasicMaterial({ map: pool(), color: '#0a0814', transparent: true, opacity: .5, depthWrite: false })); w.shade.rotation.x = -Math.PI / 2; group.add(w.g, w.beam, w.shade);
    return built[id] = { id, L, group, lockers, decks, watcher: w, guards: [], grid: null, walls: [] };
  }
  async function dress(lv) {   // the guards themselves arrive with their model
    if (lv.dressing) return; lv.dressing = true; const gl = await guardFile(); if (!gl) return;
    gl.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material.roughness = Math.min(1, (o.material.roughness ?? 1) * 1.05); o.material.color.setScalar(1.45); o.material.emissive?.set('#ffffff'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = .5; o.material.metalness = Math.min(.6, o.material.metalness); } });
    lv.L.rounds.forEach((route, id) => {
      const rig = cloneRig(gl.scene), bone = n => rig.getObjectByName(n), body = new T.Group(); body.add(rig); lv.group.add(body);
      const mixer = new T.AnimationMixer(rig), clips = {}; for (const a of gl.animations) { const c = clips[a.name] = mixer.clipAction(a); c.play(); c.setEffectiveWeight(a.name === 'Idle' ? 1 : 0); if (['Swing', 'Spot'].includes(a.name)) { c.timeScale = 0; } if (a.name === 'Idle') c.time = id * 1.3; }
      const wand = new T.Group(); wand.scale.setScalar(100); bone('RightHand')?.add(wand); const grip = mesh(new T.CylinderGeometry(.016, .019, .17, 12), std('#101118', { roughness: .4 }), 0, 0, 0, wand), light = new T.MeshBasicMaterial({ color: '#8ff6ff' }); wand.position.set(0, 9, 3); wand.rotation.set(Math.PI / 2, 0, 0); mesh(new T.CapsuleGeometry(.017, .46, 6, 12), light, 0, .33, 0, wand); mesh(new T.CylinderGeometry(.024, .024, .02, 12), std('#cfd6da', { metalness: .8, roughness: .3 }), 0, .09, 0, wand);
      const paint = new T.Mesh(new T.SphereGeometry(12.9, 20, 14, Math.PI / 2 - .95, 1.9, .85, 1.5), new T.MeshBasicMaterial({ map: splat(), transparent: true, depthWrite: false, color: COL[0], polygonOffset: true, polygonOffsetFactor: -4, side: T.DoubleSide, fog: false })); paint.visible = false; bone('Head')?.add(paint); paint.position.set(0, 12, -.6);   // wrapped round the visor, not stuck in front of it
      const strip = new T.Mesh(new T.TorusGeometry(12.2, .42, 6, 28, 2.1), light); strip.rotation.set(Math.PI / 2, 0, Math.PI / 2 - 1.05); strip.position.set(0, 15.5, -1.8); bone('Head')?.add(strip);   // a thin line of light over the visor, so he reads far off and says what he is thinking
      const shade = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), new T.MeshBasicMaterial({ map: canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(10,8,20,.75)'); q.addColorStop(1, 'rgba(10,8,20,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = .015; body.add(shade);
      const beam = makeBeam(); lv.group.add(beam); const g = makeGuard({ x: route[0][0], z: route[0][1], route, id }); g.wp = 1;
      Object.assign(g, { body, mixer, clips, light, paint, beam, head: bone('Head'), w: { Idle: 1 }, phase: rnd(), last_: 0 }); g.yaw = Math.atan2(route[1][0] - route[0][0], route[1][1] - route[0][1]); lv.guards.push(g);
    });
  }
  // They were on you when you left: a few seconds later two of them come in the way you came, already looking.
  function follow(lv) { const [x, z] = lv.L.entry; lv.guards.slice(0, 2).forEach((g, i) => { g.x = x + i * .9 - .45; g.z = z; g.last = [player.pos.x, player.pos.z]; g.mode = 'search'; g.searchT = G.search; g.look = 3.5 + i; g.t = 0; g.goal = null; g.path = []; }); lv.after = 0; { const far = lv.L.watcher.reduce((a, b) => Math.hypot(b[0] - x, b[1] - z) > Math.hypot(a[0] - x, a[1] - z) ? b : a); Object.assign(lv.watcher, { x: far[0], z: far[1], see: 0 }); } word('They followed you', 3); radio(true); }

  function animate(g, dt) {   // the captured clips, shared out by what he is doing
    const run = T.MathUtils.smoothstep(g.speed, 2, 3.2), go = T.MathUtils.smoothstep(g.speed, .05, .5), creep = g.mode === 'search' || g.mode === 'wonder' ? 1 : 0, want = { Idle: 1 - go, Walk: go * (1 - run) * (1 - creep), Search: go * (1 - run) * creep, Run: go * run, Swing: 0, Spot: 0, Blind: 0 };
    const only = n => { for (const k in want) want[k] = k === n ? 1 : 0; };
    if (g.mode === 'spot') { only('Spot'); g.clips.Spot.time = .15 + Math.min(.95, g.t * 1.1); } if (g.mode === 'wind') { only('Swing'); g.clips.Swing.time = .1 + Math.min(1, g.t / G.wind) * .5; } if (g.mode === 'swing') { only('Swing'); g.clips.Swing.time = .6 + Math.min(1, g.t / .2) * .3; }
    if (g.mode === 'rest' && g.t < .5) { only('Swing'); g.clips.Swing.time = .9 + g.t * .8; } if (g.mode === 'blind' || g.mode === 'stumble') { only('Blind'); g.clips.Blind.timeScale = g.mode === 'stumble' ? 1.2 : .75; }
    const fast = g.mode === 'swing' || g.mode === 'wind' || g.mode === 'stumble' ? 22 : 9; let sum = 0; for (const k in want) sum += g.w[k] = (g.w[k] ?? 0) + (want[k] - (g.w[k] ?? 0)) * (1 - Math.exp(-fast * dt)); for (const k in want) g.clips[k]?.setEffectiveWeight(g.w[k] / (sum || 1));
    const stride = creep ? .81 : 1.6 + run * .85; const was = g.phase; g.phase = (g.phase + g.speed * dt / stride) % 1; for (const k of ['Walk', 'Run', 'Search']) { const c = g.clips[k]; if (c) { c.timeScale = 0; c.time = g.phase * c.getClip().duration; } }
    g.mixer.update(dt); g.body.position.set(g.x, 0, g.z); g.body.rotation.y = g.yaw;
    if (Math.floor(was * 2) !== Math.floor(g.phase * 2) && g.speed > .3) { const d = Math.hypot(g.x - player.pos.x, g.z - player.pos.z); if (d < 16) { const v = Math.pow(1 - d / 16, 2) * (run > .5 ? .09 : .05); tone(74, 0, .07, v, 'triangle'); tone(1700, 0, .015, v * .12, 'square'); } }
    // his head follows what he is looking for
    if (g.head && g.mode !== 'blind' && g.mode !== 'stumble') { const to = g.see > .1 || hot(g) ? wrap(Math.atan2(player.pos.x - g.x, player.pos.z - g.z) - g.yaw) : g.speed < .2 ? Math.sin(g.clock * .8 + g.id * 2) * .7 : 0; g.turn = (g.turn ?? 0) + (Math.max(-1, Math.min(1, to)) - (g.turn ?? 0)) * (1 - Math.exp(-5 * dt)); g.head.rotateY(g.turn * .8); }
  }

  const talking = () => { const v = document.getElementById('vn'); return !!v && !v.hidden; };
  const you = { x: 0, z: 0, hidden: false, knownHide: false, moving: false, running: false, dashing: false, noise: 0, dim: false };
  function getIn(lv, o) {
    you.knownHide = lv.guards.some(g => hot(g) && g.since < .9); hide = o; o.g.visible = false;
    player.sit({ id: 'locker', x: o.x, z: o.z, yaw: Math.atan2(-o.fx, -o.fz), height: .96, exit: [o.x + o.fx * .85, o.z + o.fz * .85] }); el.slats.classList.add('on'); tone(150, 0, .12, .06, 'square'); tone(96, .1, .2, .05, 'triangle'); if (you.knownHide) word('They saw you get in', 2);
  }
  function pull(lv, d) {
    mem.tapes[lv.id] = [...held(lv.id), d.i]; keep(); d.tape.visible = false; showTapes(lv.id); seen(-3, 'pulled a tape'); try { const s = loadWorld(storage); give(s, 'tape'); saveWorld(storage, s); } catch {}
    for (let i = 0; i < 5; i++) tone(420 - i * 60, i * .05, .07, .05, 'square'); const n = held(lv.id).length;
    if (n >= lv.L.decks.length) { mem.clear[lv.id] = Date.now(); delete mem.tapes[lv.id]; keep(); seen(-15, 'they lost your file'); word('They lost your file', 4); morning.say?.('Three tapes. On every screen in here, the halls are empty. They go home.', 7); for (let i = 0; i < 6; i++) tone([523, 659, 784, 1047, 1319, 1568][i], .15 + i * .12, .5, .05, 'sine'); lv.leaving = 6; }
    else { word(`Tape ${n} of ${lv.L.decks.length}. They heard that`, 2.4); for (const g of lv.guards) if (Math.hypot(g.x - d.x, g.z - d.z) < HEAR.tape * 1.6) tell(g, d.x + d.fx, d.z + d.fz, true); radio(true); }
  }
  function caught(lv) {
    if (down > 0) return; down = 2.3; if (hide) out(); player.frozen = true; player.vel.set(0, 0, 0); el.scan.classList.remove('on'); void el.scan.offsetWidth; el.scan.classList.add('on'); word('Scanned', 2); avatar.actor.brace = 1; seen('caught', 'scanned by a guard'); for (let i = 0; i < 12; i++) tone(300 + i * 90, i * .06, .1, .04, 'sine');
    const h = held(lv.id); lv.lost = h.length > 0; if (h.length) { mem.tapes[lv.id] = h.slice(0, -1); keep(); } lv.woke = false;
  }
  function wake(lv) {
    const [x, z, yaw] = lv.L.wake; player.pos.set(x, player.pos.y, z); player.vel.set(0, 0, 0); player.keys?.clear?.(); player.yaw = yaw; player.pitch = 0; player.frozen = false; avatar.actor.brace = 0; el.dark.classList.remove('on'); showTapes(lv.id); syncDecks(lv);
    const gone_ = mercy() && lv.guards.length ? lv.guards.splice(lv.guards.reduce((b, g, i, a) => Math.hypot(g.x - x, g.z - z) < Math.hypot(a[b].x - x, a[b].z - z) ? i : b, 0), 1)[0] : null; if (gone_) gone_.body.visible = gone_.beam.visible = false;   // in the story nobody gets stuck here: each scan sends one of them home (KT's chapter, 26 Dec)
    for (const g of lv.guards) { const r = g.route[g.wp]; if (Math.hypot(g.x - x, g.z - z) < 24) { g.x = r[0]; g.z = r[1]; } g.mode = 'patrol'; g.see = 0; g.since = 99; g.wait = 2; g.path = []; } morning.say?.(gone_ ? `You wake ${lv.L.woke}. One of them has gone to write you up. ${lv.guards.length ? lv.guards.length === 1 ? 'One' : 'Two' : 'None'} left.` : lv.lost ? `You wake ${lv.L.woke}, one tape lighter. They wrote down your face again.` : `You wake ${lv.L.woke}. They wrote down your face again.`, 6);
  }
  const syncDecks = lv => { const h = held(lv.id); for (const d of lv.decks) d.tape.visible = !h.includes(d.i) && !forgot(lv.id); };
  function out() { if (hide) hide.g.visible = true; hide = null; you.hidden = you.knownHide = false; el.slats.classList.remove('on'); if (player.seat?.id === 'locker') player.stand(); }
  function leave() { if (!level) return; if (level.guards.some(g => hot(g) || g.mode === 'search')) trail = 90; if (hide) out(); if (down > 0) { down = 0; player.frozen = false; avatar.actor.brace = 0; el.dark.classList.remove('on'); } el.edge.style.opacity = 0; level.group.visible = false; level = null; ui.hidden = true; document.body.classList.remove('pursued'); }
  function enter(id) {
    level = build(id); level.group.visible = true; ui.hidden = false; document.body.classList.add('pursued'); const b = level.L.bounds, near_ = world.colliders.filter(c => c.maxX > b.x0 && c.minX < b.x1 && c.maxZ > b.z0 && c.minZ < b.z1);
    level.grid = makeGrid(level.L.safe ? [...near_, level.L.safe] : near_, b); level.walls = near_.filter(tall); syncDecks(level); showTapes(id); level.at = 0; for (const g of level.guards) if (Math.hypot(g.x - player.pos.x, g.z - player.pos.z) < 14) { const far = g.route.reduce((a, b) => Math.hypot(b[0] - player.pos.x, b[1] - player.pos.z) > Math.hypot(a[0] - player.pos.x, a[1] - player.pos.z) ? b : a); g.x = far[0]; g.z = far[1]; g.mode = 'patrol'; g.path = []; g.see = 0; }   // nobody waits right where you come in
    dress(level); level.after = trail > 0 ? 4.5 : 0; trail = 0;
  }

  const v = new T.Vector3(), target = () => {   // glass close in front of her that she could paint: a visor, or the W4TCHER's lens
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); let best = null, bd = 3.3; const at = (x, z, o, reach) => { const dx = x - player.pos.x, dz = z - player.pos.z, d = Math.hypot(dx, dz); if (d < Math.min(bd, reach) && (d < .9 || (dx * fx + dz * fz) / d > .45) && clearSight(level.walls, player.pos.x, player.pos.z, x, z)) { bd = d; best = o; } };
    for (const g of level.guards) if (g.blind <= 0 && Math.cos(wrap(Math.atan2(player.pos.x - g.x, player.pos.z - g.z) - g.yaw)) > -.1) at(g.x, g.z, { g }, 3);
    const w = level.watcher; if (w.blind <= 0) at(w.x, w.z, { w }, 3.3); return best; };
  function paintIt(o) {
    if (t < sprayAt) return; sprayAt = t + .5; const c = COL[sprays++ % 3];
    if (o.g) { o.g.head?.getWorldPosition(v); spray(v, c); o.g.blind = G.blind; o.g.see = 0; o.g.paint.material.color.set(c); o.g.paint.rotation.y = (rnd() - .5) * .5; o.g.paint.visible = true; word('Blinded', 1.4); radio(false); } else { spray(v.set(o.w.x, o.w.g.position.y, o.w.z), c); o.w.blind = 14; o.w.see = 0; o.w.paint.material.color.set(c); word('Lens painted', 1.4); seen('camBlind', 'painted a lens'); }
    dispatchEvent(new CustomEvent('mallworld:spray'));
  }
  addEventListener('mallworld:land', () => { stepNoise = Math.max(stepNoise, HEAR.land); });

  function floatWatcher(lv, dt) {   // it never chases: it looks, and it tells
    const w = lv.watcher; w.blind = Math.max(0, w.blind - dt); w.said -= dt; const route = lv.L.watcher, [tx, tz] = route[w.wp % route.length], dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz), px = player.pos.x - w.x, pz = player.pos.z - w.z, pd = Math.hypot(px, pz), off = Math.abs(wrap(Math.atan2(px, pz) - w.yaw));
    const can = w.blind <= 0 && !you.hidden && down <= 0 && pd < 7.5 && off < .55 && clearSight(lv.walls, w.x, w.z, player.pos.x, player.pos.z); w.see = Math.max(0, Math.min(1, w.see + (can ? dt * (1.15 - pd * .07) : -dt * .5)));
    if (w.blind > 0) w.yaw += Math.sin(t * 7) * dt * 3; else if (can || w.see > .15) w.yaw += wrap(Math.atan2(px, pz) - w.yaw) * Math.min(1, dt * 4); else { w.yaw += Math.max(-.9, Math.min(.9, wrap(Math.atan2(dx, dz) + Math.sin(t * .8) * .5 - w.yaw) * 1.6)) * dt; if (d < .5) w.wp++; else { w.x += dx / d * 1.15 * dt; w.z += dz / d * 1.15 * dt; } }
    if (w.see >= 1 && w.said <= 0) { w.said = 7; let n = 0; for (const g of lv.guards) if (Math.hypot(g.x - player.pos.x, g.z - player.pos.z) < 75 && tell(g, player.pos.x, player.pos.z, true)) n++; word('The W4TCHER called them', 2.2); for (let i = 0; i < 3; i++) tone(1760, i * .16, .09, .05, 'square'); w.see = .5; }
    const y = 2.35 + Math.sin(t * 1.7) * .08 - (w.blind > 0 ? .5 : 0); w.g.position.set(w.x, y, w.z); w.g.rotation.set(w.blind > 0 ? .5 + Math.sin(t * 9) * .1 : .42, w.yaw, w.blind > 0 ? Math.sin(t * 6) * .25 : 0, 'YXZ'); w.shade.position.set(w.x, .018, w.z); w.band.rotation.y += dt * (1.5 + w.see * 6); w.iris.scale.setScalar(1 - w.see * .4); w.paint.visible = w.blind > 0; w.fins.forEach((f, i) => { f.scale.y = 1 + .12 * Math.sin(t * 5 + i * 2); });
    w.lensMat.color.set(w.blind > 0 ? '#3a3440' : w.see > .5 ? '#ff2f6d' : '#ff8fb4'); w.beam.visible = w.blind <= 0; if (w.beam.visible) drawBeam(w.beam, w.x, w.z, w.yaw, .55, 7.5, w.see, lv.walls);
  }

  let frame = 0;
  morning.hooks.push(({ active, dt }) => {
    t += dt; trail = Math.max(0, trail - dt); const id = enabled() && !rest ? where() : null;
    if (id !== level?.id) { leave(); if (id) enter(id); }
    if (!level) return null;
    const lv = level; lv.at += dt; lv.group.visible = true; if (!active) return null; frame++;
    const gone = forgot(lv.id) && !(lv.leaving > 0); if (lv.leaving > 0) lv.leaving -= dt;
    if (el.word.classList.contains('on') && (wordT -= dt) <= 0) el.word.classList.remove('on');
    for (let i = 0; i < N; i++) { const d = drops[i]; if (d.life <= 0) continue; d.life -= dt; d.v.y -= 7 * dt; pos[i * 3] += d.v.x * dt; pos[i * 3 + 1] += d.v.y * dt; pos[i * 3 + 2] += d.v.z * dt; if (d.life <= 0) pos[i * 3 + 1] = -999; } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
    if (frame % 5 === 0) for (const d of lv.decks) if (Math.abs(d.x - player.pos.x) + Math.abs(d.z - player.pos.z) < 26) { const g = d.pic, has = d.tape.visible; const lit = has || forgot(lv.id); d.glow.visible = lit; g.fillStyle = lit ? '#123038' : '#05060a'; g.fillRect(0, 0, 160, 120); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(190,235,240,${Math.random() * (lit ? .22 : .06)})`; g.fillRect(Math.random() * 160, Math.random() * 120, 3, 2); } if (lit) { g.strokeStyle = '#9fe6ff'; g.lineWidth = 2; g.strokeRect(46, 34, 68, 60); g.beginPath(); g.moveTo(46, 34); g.lineTo(18, 12); g.moveTo(114, 34); g.lineTo(142, 12); g.moveTo(46, 94); g.lineTo(10, 118); g.moveTo(114, 94); g.lineTo(150, 118); g.stroke(); if (has) { g.fillStyle = '#ff8fdc'; g.fillRect(76 + Math.sin(t) * 14, 64, 8, 22); } g.fillStyle = '#fff'; g.font = '700 12px monospace'; g.fillText(!has ? 'NO TAPE' : 'REC ' + (has ? String(Math.floor(t) % 60).padStart(2, '0') : ''), 8, 16); } d.led.visible = has && Math.sin(t * 5) > -.3; d.tex.needsUpdate = true; }
    for (const o of [...lv.guards.map(g => g.body), ...lv.guards.map(g => g.beam), lv.watcher.g, lv.watcher.beam, lv.watcher.shade]) o.visible = !gone;
    el.tapes.style.display = gone ? 'none' : ''; if (gone) { el.eye.classList.remove('on'); el.edge.style.opacity = 0; if (hide && player.seat?.id !== 'locker') out(); }

    if (lv.after > 0 && lv.guards.length && (lv.after -= dt) <= 0) { if (Math.hypot(player.pos.x - lv.L.entry[0], player.pos.z - lv.L.entry[1]) < 6 && lv.at < 30 || talking()) lv.after = .5; else follow(lv); }   // not on top of her: they wait until she has moved off
    // you, as they see and hear you
    if (hide && player.seat?.id !== 'locker') out();
    const v_ = Math.hypot(player.vel.x, player.vel.z); you.x = player.pos.x; you.z = player.pos.z; { const s = lv.L.safe, was = lv.home; lv.home = !!s && you.x > s.minX && you.x < s.maxX && you.z > s.minZ && you.z < s.maxZ; if (lv.home && !was && lv.guards.some(hot)) word('They won’t come in here', 2.2); } you.hidden = !!hide || lv.home; if (lv.home) you.knownHide = false; you.moving = v_ > .3; you.running = v_ > 2.6; you.dashing = !!player.dashing; you.dim = !!lv.L.dim?.(you.x, you.z);
    you.noise = you.dashing ? HEAR.dash : you.running ? HEAR.run : you.moving ? HEAR.walk : stepNoise; stepNoise = 0;
    if (down > 0) { down -= dt; if (down <= 1.15 && !lv.woke) el.dark.classList.add('on'); if (down <= .55 && el.dark.classList.contains('on') && !lv.woke) { lv.woke = true; wake(lv); } if (down <= 0) lv.woke = false; }
    if (gone) return prompts(lv, true);

    // them
    floatWatcher(lv, dt); let most = lv.watcher.see * .8, from = lv.watcher.see > .2 ? lv.watcher : null, anyHot = false, hunting = false; near = 99;
    for (const g of lv.guards) {
      const e = down > 0 ? null : think(g, you, dt, { grid: lv.grid, walls: lv.walls, rnd }); const d = Math.hypot(g.x - you.x, g.z - you.z); near = Math.min(near, d);
      if (e === 'wonder' && d < 24) { word('Something moved', 1.3); tone(620, 0, .08, .03, 'square'); }
      if (e === 'spot') { word('They see you', 1.6); radio(true); for (const o of lv.guards) if (o !== g && Math.hypot(o.x - g.x, o.z - g.z) < 24) tell(o, you.x, you.z, true); if (!told) { told = true; morning.say?.('Run, turn a corner, and get into a locker while they can’t see you.', 7); } }
      if (e === 'swing') { tone(240, 0, .16, .07, 'sawtooth'); tone(900, .02, .12, .03, 'sine'); }
      if (e === 'dodge') { word('Perfect dodge', 1.4); for (let i = 0; i < 4; i++) tone(880 * (1 + i * .25), i * .05, .2, .04, 'sine'); player.fovKick = player.calmFx ? 0 : 9; }
      if (e === 'caught') caught(lv);
      if (e === 'giveup' && d < 40) { word('They lost you', 2); seen(-2, 'lost a guard'); radio(false); }
      animate(g, dt); if (g.blind <= 0) g.paint.visible = false;
      const h = hot(g), k = h ? 1 : g.mode === 'wonder' || g.mode === 'search' ? Math.max(.5, g.see) : g.see * .8; anyHot ||= h; hunting ||= h || g.mode === 'search'; if (g.blind <= 0 && (h ? 1 : g.see) > most) { most = h ? 1 : g.see; from = g; }
      g.light.color.set(h ? '#ff4f7f' : '#8ff6ff'); g.beam.visible = g.blind <= 0 && !gone && d < 34; if (g.beam.visible && (frame + g.id) % 2 === 0) drawBeam(g.beam, g.x, g.z, g.yaw + (g.turn ?? 0) * .5, G.half, you.dim ? G.dimRange : G.range, k, lv.walls);
    }
    if (lv.leaving > 0) for (const g of lv.guards) { g.mode = 'patrol'; g.see = 0; }
    // what you feel
    const show = most > .03 || hunting; el.eye.classList.toggle('on', show); el.fill.style.strokeDashoffset = 213.6 * (1 - most); el.fill.style.stroke = most >= 1 ? '#ff2f6d' : most > .4 ? '#ffb347' : '#8fe9ff'; el.iris.setAttribute('r', (6.5 + most * 4).toFixed(1)); el.from.style.display = from ? '' : 'none';
    if (from) { const a = Math.atan2(from.x - you.x, from.z - you.z), rel = wrap(player.yaw + Math.PI - a); el.from.setAttribute('transform', `rotate(${(rel * 57.3).toFixed(0)})`); }
    el.edge.style.opacity = anyHot ? (.35 + .2 * Math.sin(t * 6)).toFixed(2) : 0;
    beat -= dt; if (hunting && beat <= 0) { const p = hide ? Math.max(.42, near / 9) : Math.max(.5, near / 12); beat = Math.min(1.3, p); const loud = hide ? .11 : .06; tone(52, 0, .12, loud, 'sine'); tone(46, .16, .14, loud * .8, 'sine'); }
    if (down <= 0) { const w = lv.guards.some(g => g.mode === 'wind' && Math.hypot(g.x - you.x, g.z - you.z) < 3); if (w !== lv.braced) { lv.braced = w; avatar.actor.brace = w ? .7 : 0; } }
    return prompts(lv, false);
  });
  function prompts(lv, gone) {
    if (down > 0) return null; if (hide) return { label: 'Step out', run: () => { out(); } }; if (player.seat || player.airborne || player.frozen) return null;
    if (!gone) { const o = target(); if (o) return { label: o.g ? 'Paint his visor' : 'Paint the lens', run: () => paintIt(o) }; }
    const by = (o, r) => Math.hypot(player.pos.x - (o.x + o.fx * .8), player.pos.z - (o.z + o.fz * .8)) < r;
    if (!gone) for (const d of lv.decks) if (d.tape.visible && by(d, 1.15)) return { label: 'Pull the tape', run: () => pull(lv, d) };
    for (const o of lv.lockers) if (by(o, 1.1)) return { label: 'Hide', run: () => getIn(lv, o) };
    return null;
  }
  return { get level() { return level; }, get hidden() { return !!hide; }, get trail() { return trail; }, set rest(k) { rest = !!k; if (k) leave(); }, get rest() { return rest; }, you, tell: (x, z) => level?.guards.forEach(g => tell(g, x, z, true)), get held() { return level ? held(level.id).length : 0; }, reset() { mem = { tapes: {}, clear: {} }; keep(); if (level) { syncDecks(level); showTapes(level.id); } }, LEVELS };
}
