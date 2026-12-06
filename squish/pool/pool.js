// SQUISH! Plush Pool: drop plush, floaties, flowers and lily pads into a sunny pool.
// Tap the tray to drop things in, drag them around, tap the water for ripples,
// put a plush on a floatie to give it a ride. The pool remembers what's in it.
// Libraries: three.js (MIT), canvas-confetti (ISC), ZzFX (MIT); see ../vendor/THIRD-PARTY-LICENSES.txt.
import * as THREE from 'three';
import confetti from '../vendor/confetti.module.mjs';
import {zzfx} from '../vendor/zzfx.js';
import {PLUSH} from '../plush/plush-data.js?v=2';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const artUrl = (id, v = 0) => `../plush/art/${id}-${v}.webp?v=3`;

// ---------- shared save with the Plush Shop (hearts, sound) + the pool's own ----------
const SHOP = 'squish-plush-v1', POOL = 'squish-pool-v1';
const readShop = () => { try { const v = JSON.parse(localStorage.getItem(SHOP) || 'null'); if (v && typeof v.hearts === 'number') return v; } catch {} return {hearts: 3, adopted: [], hugs: 0, sound: true}; };
const writeShop = v => { try { localStorage.setItem(SHOP, JSON.stringify(v)); } catch {} };
function addHearts(n) { const v = readShop(); v.hearts += n; writeShop(v); $('hearts').textContent = v.hearts; bump($('hearts').parentElement); }
let soundOn = readShop().sound !== false;
function setSound(on) {
  soundOn = on; const v = readShop(); v.sound = on; writeShop(v);
  const b = $('sound'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); b.textContent = on ? '♪' : '♪̸';
}
const SFX = {
  plop: [.5, .05, 320, .01, .03, .12, 0, 1.6, -6, 0, 0, 0, .02],
  splash: [.45, .3, 900, .01, .05, .25, 4, 1, 0, 0, 0, 0, .04, .6],
  squeak: [.5, .05, 880, .01, .04, .12, 0, 1.4, -18, 0, 0, 0, 0, .1],
  pick: [.3, .05, 600, 0, .02, .06, 0, 1.6, 6],
  swirl: [.4, .1, 200, .2, .4, .6, 0, 1, 1, 0, 0, 0, 0, .2],
  cheer: [.6, 0, 523, .02, .14, .4, 0, 1.1, 0, 0, 262, .09],
  bubble: [.3, .1, 500, .01, .02, .08, 0, 1.4, 30, 0, 0, 0, .05]
};
const sfx = n => { if (soundOn) try { zzfx(...SFX[n]); } catch {} };
function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
let toastT = 0;
function toast(text, ms = 2200) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }

// ---------- renderer and scene ----------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#f4ecdf');
const camera = new THREE.PerspectiveCamera(40, 1, .1, 200);
scene.add(new THREE.HemisphereLight('#fff6ea', '#9fd8e4', 1.25));
const sun = new THREE.DirectionalLight('#fff4e0', 2.2);
sun.position.set(-8, 16, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50});
sun.shadow.bias = -.0005;
scene.add(sun);

// canvas textures
function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 4;
  return t;
}
const deckTex = tex(256, 256, (g, w, h) => {
  g.fillStyle = '#efe4d2'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    g.fillStyle = (x + y) % 2 ? '#f6ecdc' : '#f1e6d4';
    g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
  }
}, [1, 1]);
const floorTex = tex(256, 256, (g, w, h) => {
  g.fillStyle = '#d7f1f4'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) g.fillRect(x * 32 + 1.5, y * 32 + 1.5, 29, 29);
  g.fillStyle = '#ffd6ea';
  for (let k = 0; k < 6; k++) { const x = (k * 97) % 8, y = (k * 53) % 8; g.fillRect(x * 32 + 1.5, y * 32 + 1.5, 29, 29); }
}, [1, 1]);
const bandTex = tex(256, 32, (g, w, h) => {
  for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#ff9fcb' : '#ffffff'; g.fillRect(x * 16, y * 16, 16, 16); }
}, [1, 1]);

// ---------- the pool (rebuilt when the screen turns) ----------
const DEPTH = 1.6, WATER_Y = -.18;
let PW = 16, PH = 10;           // inner size
const pool = new THREE.Group();
scene.add(pool);
const waterUniforms = {
  uTime: {value: 0}, uSwirl: {value: 0}, uSize: {value: new THREE.Vector2(PW, PH)},
  uRipples: {value: Array.from({length: 10}, () => new THREE.Vector4(0, 0, -99, 0))}
};
let water;
function buildPool() {
  pool.clear();
  const deckW = PW + 40, deckH = PH + 40;
  // deck with a hole for the pool
  const outer = new THREE.Shape();
  outer.moveTo(-deckW / 2, -deckH / 2); outer.lineTo(deckW / 2, -deckH / 2); outer.lineTo(deckW / 2, deckH / 2); outer.lineTo(-deckW / 2, deckH / 2); outer.closePath();
  const hole = new THREE.Path();
  const r = .9;
  hole.absarc(-PW / 2 + r, -PH / 2 + r, r, Math.PI, Math.PI * 1.5);
  hole.absarc(PW / 2 - r, -PH / 2 + r, r, Math.PI * 1.5, Math.PI * 2);
  hole.absarc(PW / 2 - r, PH / 2 - r, r, 0, Math.PI * .5);
  hole.absarc(-PW / 2 + r, PH / 2 - r, r, Math.PI * .5, Math.PI);
  outer.holes.push(hole);
  const dg = new THREE.ShapeGeometry(outer, 12);
  dg.rotateX(-Math.PI / 2);
  // tile UVs in world units
  const pos = dg.attributes.position, uv = dg.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 2.2, pos.getZ(i) / 2.2);
  const deck = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({map: deckTex, roughness: .85}));
  deck.receiveShadow = true;
  pool.add(deck);
  // coping: a soft rounded rim
  const rimShape = new THREE.Shape();
  const R = r + .45;
  rimShape.absarc(-PW / 2 + r, -PH / 2 + r, R, Math.PI, Math.PI * 1.5);
  rimShape.absarc(PW / 2 - r, -PH / 2 + r, R, Math.PI * 1.5, Math.PI * 2);
  rimShape.absarc(PW / 2 - r, PH / 2 - r, R, 0, Math.PI * .5);
  rimShape.absarc(-PW / 2 + r, PH / 2 - r, R, Math.PI * .5, Math.PI);
  rimShape.holes.push(hole);
  const rg = new THREE.ExtrudeGeometry(rimShape, {depth: .14, bevelEnabled: true, bevelSize: .1, bevelThickness: .08, bevelSegments: 3, curveSegments: 12});
  rg.rotateX(-Math.PI / 2);
  const rim = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({color: '#fffaf2', roughness: .6}));
  rim.position.y = .02; rim.castShadow = true; rim.receiveShadow = true;
  pool.add(rim);
  // floor and walls
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({map: floorTex, roughness: .7}));
  floorTex.repeat.set(PW / 4, PH / 4);
  floor.rotation.x = -Math.PI / 2; floor.position.y = -DEPTH; floor.receiveShadow = true;
  pool.add(floor);
  const wallMat = new THREE.MeshStandardMaterial({color: '#e8f8fa', roughness: .7, side: THREE.BackSide});
  const walls = new THREE.Mesh(new THREE.BoxGeometry(PW, DEPTH, PH), wallMat);
  walls.position.y = -DEPTH / 2;
  walls.receiveShadow = true;
  pool.add(walls);
  // the pink-and-white mosaic band just under the rim
  const bandMat = new THREE.MeshStandardMaterial({map: bandTex, side: THREE.BackSide, roughness: .5});
  const band = new THREE.Mesh(new THREE.BoxGeometry(PW - .01, .32, PH - .01, 1, 1, 1), [bandMat, bandMat, new THREE.MeshBasicMaterial({visible: false}), new THREE.MeshBasicMaterial({visible: false}), bandMat, bandMat]);
  bandTex.repeat.set(PW / 1.2, 1);
  band.position.y = -.2;
  pool.add(band);
  // ladder
  const steel = new THREE.MeshStandardMaterial({color: '#dfe7ee', metalness: .8, roughness: .25});
  for (const s of [-.45, .45]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 8, 16, Math.PI), steel);
    rail.rotation.y = Math.PI / 2; rail.position.set(PW / 2 - 2.2 + s, .02, PH / 2 - .02);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.4, 8), steel);
    leg.position.set(PW / 2 - 2.2 + s, -.7, PH / 2 - .5);
    pool.add(rail, leg);
  }
  // water
  waterUniforms.uSize.value.set(PW, PH);
  water = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH, 1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: waterUniforms,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `
      varying vec2 vP; uniform float uTime; uniform float uSwirl; uniform vec2 uSize; uniform vec4 uRipples[10];
      float wave(vec2 p){ return sin(p.x*1.7+uTime*1.1)*.5 + sin(p.y*2.3-uTime*.9+sin(p.x*.7))*.5; }
      float caust(vec2 p){
        float c = 0.;
        vec2 q = p;
        for (int i=0;i<3;i++){ q += vec2(sin(q.y*1.3+uTime*.6), cos(q.x*1.1-uTime*.5))*.45; c += abs(sin(q.x*2.1)*sin(q.y*2.1)); }
        return pow(1. - c/3., 6.);
      }
      void main(){
        vec2 p = vP;
        // whirlpool: twist the pattern around the middle
        float r = length(p); float a = atan(p.y, p.x) + uSwirl * 2.2 / (r*.35 + .6) + uSwirl*uTime*.8;
        vec2 sp = vec2(cos(a), sin(a)) * r;
        float ring = 0.;
        for (int i=0;i<10;i++){
          vec4 R = uRipples[i]; float age = uTime - R.z;
          if (age > 0. && age < 4.) {
            float d = length(p - R.xy); float front = age*2.6;
            ring += sin((d-front)*7.)*exp(-abs(d-front)*2.2)*exp(-age*1.1)*R.w;
          }
        }
        float c = caust(sp*.9 + ring*.25);
        vec3 deep = vec3(.33,.78,.86), shallow = vec3(.62,.92,.95);
        float edge = smoothstep(0., 1.4, min(uSize.x*.5-abs(p.x), uSize.y*.5-abs(p.y)));
        vec3 col = mix(shallow, deep, edge*.7);
        col += c*.55 + ring*.12;
        col += wave(sp*.6)*.03;
        // swirl foam ring
        col += uSwirl * smoothstep(.6,.0,abs(r-1.2-sin(a*3.)*.2)) * .35;
        gl_FragColor = vec4(col, .62 + c*.2);
      }`
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = WATER_Y;
  water.renderOrder = 10;
  water.name = 'water';
  pool.add(water);
  // two palms' soft shadows on the deck (just dark blobs, for that sunny look)
  const shade = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), new THREE.MeshBasicMaterial({color: '#6c5a3e', transparent: true, opacity: .07, depthWrite: false}));
  shade.rotation.x = -Math.PI / 2; shade.position.set(-PW / 2 - 2.5, .03, -PH / 2 - 1.5);
  pool.add(shade);
}

// ---------- things that float ----------
const loader = new THREE.TextureLoader();
const plushTex = {};
PLUSH.forEach(p => { plushTex[p.id] = loader.load(artUrl(p.id, 0), t => { t.colorSpace = THREE.SRGBColorSpace; }); });
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({color, roughness: .45, ...extra});

function stripeTex(a, b, n = 8) {
  return tex(256, 16, (g, w, h) => { for (let i = 0; i < n * 2; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / (n * 2), 0, w / (n * 2) + 1, h); } });
}
function donutTex() {
  return tex(256, 64, (g, w, h) => {
    g.fillStyle = '#ffd9a8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff9fcb'; g.fillRect(0, 0, w, h * .58);
    const cols = ['#fff', '#8fe8ff', '#ffe08a', '#b9ff9c', '#c98cf5'];
    for (let i = 0; i < 70; i++) { g.fillStyle = pick(cols); g.save(); g.translate(Math.random() * w, Math.random() * h * .55); g.rotate(Math.random() * 3); g.fillRect(-4, -1.2, 8, 2.4); g.restore(); }
  });
}
const KINDS = {
  // floaties (plush can ride these)
  donut: {tab: 'float', label: 'Donut', emo: '🍩', r: 1, seat: true, make() {
    const m = new THREE.Mesh(new THREE.TorusGeometry(.72, .32, 18, 40), std('#fff', {map: donutTex(), roughness: .35}));
    m.rotation.x = -Math.PI / 2; return m; }},
  ring: {tab: 'float', label: 'Stripy ring', emo: '🛟', r: 1, seat: true, make() {
    const m = new THREE.Mesh(new THREE.TorusGeometry(.72, .3, 18, 40), std('#fff', {map: stripeTex('#ff6fb1', '#ffffff', 4), roughness: .3}));
    m.rotation.x = -Math.PI / 2; return m; }},
  rainbow: {tab: 'float', label: 'Rainbow ring', emo: '🌈', r: 1, seat: true, make() {
    const t = tex(256, 16, (g, w) => ['#ff8fc4', '#ffcf6b', '#fff27a', '#9ff0b0', '#8fd8ff', '#c98cf5'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 6, 0, w / 6 + 1, 16); }));
    const m = new THREE.Mesh(new THREE.TorusGeometry(.72, .3, 18, 40), std('#fff', {map: t, roughness: .3}));
    m.rotation.x = -Math.PI / 2; return m; }},
  star: {tab: 'float', label: 'Star float', emo: '⭐', r: 1.05, seat: true, make() {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? .5 : 1.1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: .16, bevelEnabled: true, bevelSize: .16, bevelThickness: .14, bevelSegments: 4});
    g.rotateX(-Math.PI / 2); g.translate(0, .02, 0);
    return new THREE.Mesh(g, std('#ffe08a', {roughness: .3})); }},
  duck: {tab: 'float', label: 'Ducky', emo: '🐥', r: .7, make() {
    const g = new THREE.Group();
    const y = std('#ffdd55', {roughness: .35});
    const body = new THREE.Mesh(new THREE.SphereGeometry(.5, 20, 14), y); body.scale.set(1.2, .8, 1); body.position.y = .1;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.32, 20, 14), y); head.position.set(.4, .62, 0);
    const beak = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), std('#ff8a3d')); beak.scale.set(1.5, .6, 1); beak.position.set(.72, .58, 0);
    const eye = std('#2b2030');
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), eye); e1.position.set(.6, .72, .16);
    const e2 = e1.clone(); e2.position.z = -.16;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(.16, .3, 10), y); tail.rotation.z = -1; tail.position.set(-.62, .3, 0);
    g.add(body, head, beak, e1, e2, tail);
    return g; }},
  // flowers and pads
  lily: {tab: 'bloom', label: 'Lily pad', emo: '🪷', r: .85, pad: true, make() {
    const g = new THREE.Group();
    const geo = new THREE.CircleGeometry(.8, 32, .35, Math.PI * 2 - .7); geo.rotateX(-Math.PI / 2);
    const pad = new THREE.Mesh(geo, std('#5cc46e', {side: THREE.DoubleSide, roughness: .55}));
    const vein = new THREE.Mesh(new THREE.RingGeometry(.25, .3, 24, 1, .35, Math.PI * 2 - .7), std('#7fdc8c', {side: THREE.DoubleSide}));
    vein.rotation.x = -Math.PI / 2; vein.position.y = .005;
    g.add(pad, vein);
    return g; }},
  lotus: {tab: 'bloom', label: 'Lotus', emo: '🌸', r: .55, make: () => blossom('#ffc4df', '#ff8fc4', '#ffe08a', 8, .5, .9) },
  hibiscus: {tab: 'bloom', label: 'Hibiscus', emo: '🌺', r: .55, make: () => blossom('#ff5f8f', '#ff2f6a', '#ffd23a', 5, .55, .25) },
  plumeria: {tab: 'bloom', label: 'Plumeria', emo: '🌼', r: .5, make: () => blossom('#ffffff', '#fff3c4', '#ffcf3a', 5, .45, .3) },
  daisy: {tab: 'bloom', label: 'Daisy', emo: '🌼', r: .45, make: () => blossom('#ffffff', '#f3f3ff', '#ffcf3a', 12, .32, .15) },
};
function blossom(c1, c2, mid, n, len, cup) {
  const g = new THREE.Group();
  for (let ring = 0; ring < (cup > .5 ? 2 : 1); ring++) {
    for (let i = 0; i < n; i++) {
      const petal = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), std(ring ? c2 : c1, {roughness: .5}));
      const L = len * (ring ? .7 : 1);
      petal.scale.set(L * .52, .06, L * .28);
      const a = (i + ring * .5) / n * Math.PI * 2;
      petal.position.set(Math.cos(a) * L * .48, .05 + ring * .06, Math.sin(a) * L * .48);
      petal.rotation.y = -a;
      petal.rotation.z = cup * .5 + ring * .3;
      g.add(petal);
    }
  }
  const c = new THREE.Mesh(new THREE.SphereGeometry(len * .16, 12, 8), std(mid)); c.position.y = .1; c.scale.y = .7;
  g.add(c);
  return g;
}

// ---------- the floating things ----------
const things = [];  // {kind, id?, obj, x, z, vx, vz, r, phase, ride?, rider?, y, drop}
const ray = new THREE.Raycaster();
function makeThing(kind, id) {
  let obj, r;
  if (kind === 'plush') {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: plushTex[id], transparent: true, alphaTest: .05}));
    const img = plushTex[id].image, aspect = img && img.width ? img.width / img.height : .7;
    s.scale.set(1.9 * aspect, 1.9, 1);
    s.center.set(.5, .22);           // a bit of them sits under the water line
    s.renderOrder = 5;
    obj = s; r = .75;
  } else {
    obj = KINDS[kind].make();
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.renderOrder = kind === 'lily' ? 11 : 12; } });
    r = KINDS[kind].r;
  }
  obj.userData.thing = true;
  scene.add(obj);
  const t = {kind, id, obj, x: 0, z: 0, vx: 0, vz: 0, r, phase: Math.random() * 6, ride: null, rider: null, y: 4, drop: 0, spin: rnd(-.3, .3), rot: Math.random() * 6};
  obj.userData.ref = t;
  things.push(t);
  return t;
}
function freeSpot(r) {
  for (let k = 0; k < 40; k++) {
    const x = rnd(-PW / 2 + r + .3, PW / 2 - r - .3), z = rnd(-PH / 2 + r + .3, PH / 2 - r - .3);
    if (things.every(o => o.ride || Math.hypot(o.x - x, o.z - z) > o.r + r + .2)) return [x, z];
  }
  return [rnd(-2, 2), rnd(-1.5, 1.5)];
}
function dropIn(kind, id, at) {
  if (things.length >= 40) { toast('The pool is full! Tap 🧹 to tidy up'); return null; }
  const t = makeThing(kind, id);
  const [x, z] = at || freeSpot(t.r);
  t.x = x; t.z = z; t.y = 3.5; t.drop = 1;
  // a plush dropped onto a free floatie climbs in
  if (kind === 'plush') { const f = seatAt(x, z, t); if (f) sitOn(t, f); }
  save();
  return t;
}
function seatAt(x, z, plush) {
  return things.find(o => o !== plush && KINDS[o.kind]?.seat && !o.rider && Math.hypot(o.x - x, o.z - z) < o.r + .2) || null;
}
function sitOn(p, f) { p.ride = f; f.rider = p; p.x = f.x; p.z = f.z; }
function hop(p) { if (p.ride) { p.ride.rider = null; p.ride = null; } }

// ripples
let rippleI = 0;
function ripple(x, z, strength = 1) {
  const R = waterUniforms.uRipples.value[rippleI++ % 10];
  R.set(x, -z, waterUniforms.uTime.value, strength); // water plane is rotated, so z flips
}
function ringAt(x, z) {
  let h = 0;
  for (const R of waterUniforms.uRipples.value) {
    const age = waterUniforms.uTime.value - R.z;
    if (age > 0 && age < 4) {
      const d = Math.hypot(x - R.x, -z - R.y), front = age * 2.6;
      h += Math.sin((d - front) * 7) * Math.exp(-Math.abs(d - front) * 2.2) * Math.exp(-age * 1.1) * R.w;
    }
  }
  return h;
}
function splashBurst(x, z, n = 14) {
  // little droplets that hop out of the water
  const geo = new THREE.SphereGeometry(.06, 6, 4), mat = new THREE.MeshBasicMaterial({color: '#e8fbff', transparent: true, opacity: .9});
  for (let i = 0; i < n; i++) {
    const d = new THREE.Mesh(geo, mat); d.position.set(x, WATER_Y, z);
    const a = Math.random() * Math.PI * 2, s = rnd(1.2, 2.6);
    drops.push({m: d, vx: Math.cos(a) * s, vy: rnd(2.5, 4.5), vz: Math.sin(a) * s});
    scene.add(d);
  }
}
const drops = [];

// ---------- swirl, save ----------
let swirl = 0, swirlUntil = 0;
function save() {
  try {
    localStorage.setItem(POOL, JSON.stringify(things.map(t => ({k: t.kind, id: t.id, x: +t.x.toFixed(2), z: +t.z.toFixed(2), on: t.ride ? things.indexOf(t.ride) : -1}))));
  } catch {}
}
function restore() {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(POOL) || '[]'); } catch {}
  if (!Array.isArray(list) || !list.length) {
    // a starter pool: a few pads and flowers and one floatie
    list = [{k: 'lily', x: -4.5, z: -2.2}, {k: 'lily', x: 5, z: 2.4}, {k: 'lotus', x: -4.4, z: -2.2}, {k: 'hibiscus', x: 2, z: -2.8}, {k: 'plumeria', x: -1.5, z: 2.6}, {k: 'donut', x: 0, z: 0}];
  }
  const made = list.map(o => {
    if (o.k !== 'plush' && !KINDS[o.k]) return null;
    if (o.k === 'plush' && !plushTex[o.id]) return null;
    const t = makeThing(o.k, o.id);
    t.x = Math.max(-PW / 2 + t.r, Math.min(PW / 2 - t.r, o.x)); t.z = Math.max(-PH / 2 + t.r, Math.min(PH / 2 - t.r, o.z)); t.y = 0;
    return t;
  });
  list.forEach((o, i) => { const t = made[i], f = made[o.on]; if (t && f && f.rider == null && KINDS[f.kind]?.seat) sitOn(t, f); });
}

// ---------- the tray ----------
const TABS = {
  plush: PLUSH.map(p => ({kind: 'plush', id: p.id, label: p.name})),
  float: ['donut', 'ring', 'rainbow', 'star', 'duck'].map(k => ({kind: k, label: KINDS[k].label, emo: KINDS[k].emo})),
  bloom: ['lily', 'lotus', 'hibiscus', 'plumeria', 'daisy'].map(k => ({kind: k, label: KINDS[k].label, emo: KINDS[k].emo})),
  tools: [{tool: 'swirl', label: 'Whirlpool', emo: '🌀'}, {tool: 'wave', label: 'Big splash', emo: '🌊'}, {tool: 'bubbles', label: 'Bubbles', emo: '🫧'}, {tool: 'party', label: 'Pool party', emo: '🎉'}, {tool: 'tidy', label: 'Tidy up', emo: '🧹'}]
};
let tidyArmed = false;
function showTab(name) {
  document.querySelectorAll('.tab').forEach(b => { const on = b.dataset.tab === name; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
  const box = $('items');
  box.replaceChildren(...TABS[name].map(it => {
    const b = document.createElement('button');
    b.className = 'item' + (it.tool ? ' magic' : '');
    b.innerHTML = (it.kind === 'plush' ? `<img src="${artUrl(it.id, 0)}" alt="">` : `<span class="emo" aria-hidden="true">${it.emo}</span>`) + `<span>${it.label}</span>`;
    b.setAttribute('aria-label', it.tool ? it.label : `Drop ${it.label} in the pool`);
    b.onclick = () => it.tool ? useTool(it.tool, b) : (dropIn(it.kind, it.id), sfx('pick'));
    return b;
  }));
}
document.querySelectorAll('.tab').forEach(b => b.onclick = () => { showTab(b.dataset.tab); sfx('pick'); });

let partyDone = false;
function useTool(tool, btn) {
  if (tool !== 'tidy') { tidyArmed = false; document.querySelectorAll('.item.armed').forEach(e => e.classList.remove('armed')); }
  if (tool === 'swirl') {
    swirlUntil = performance.now() / 1000 + 7; sfx('swirl'); toast('Wheee! Whirlpool! 🌀');
  } else if (tool === 'wave') {
    sfx('splash');
    for (const t of things) { const d = Math.hypot(t.x, t.z) || 1; t.vx += t.x / d * 3.5; t.vz += t.z / d * 3.5; }
    ripple(0, 0, 2); ripple(-PW / 4, 0, 1.4); ripple(PW / 4, 0, 1.4);
    splashBurst(0, 0, 30);
  } else if (tool === 'bubbles') {
    for (let i = 0; i < 14; i++) setTimeout(() => { const x = rnd(-PW / 2 + 1, PW / 2 - 1), z = rnd(-PH / 2 + 1, PH / 2 - 1); ripple(x, z, .6); splashBurst(x, z, 4); sfx('bubble'); }, i * 120);
  } else if (tool === 'party') {
    // every plush jumps in, each onto a floatie if there's one free
    const inPool = new Set(things.filter(t => t.kind === 'plush').map(t => t.id));
    let k = 0;
    for (const p of PLUSH) if (!inPool.has(p.id)) setTimeout(() => { dropIn('plush', p.id); sfx('plop'); }, (k++) * 260);
    const free = ['donut', 'ring', 'rainbow', 'star'];
    for (let i = things.filter(t => KINDS[t.kind]?.seat).length; i < 3; i++) setTimeout(() => dropIn(pick(free)), 120 + i * 300);
    setTimeout(() => {
      // seat plush that are swimming next to a free floatie
      for (const p of things.filter(t => t.kind === 'plush' && !t.ride)) { const f = things.find(o => KINDS[o.kind]?.seat && !o.rider); if (f) sitOn(p, f); }
      checkParty(true);
    }, (k + 1) * 260 + 600);
  } else if (tool === 'tidy') {
    if (!tidyArmed) { tidyArmed = true; btn.classList.add('armed'); toast('Tap 🧹 again to empty the pool'); return; }
    tidyArmed = false; btn.classList.remove('armed');
    for (const t of things.splice(0)) { scene.remove(t.obj); splashBurst(t.x, t.z, 3); }
    sfx('splash'); save(); toast('All tidy ✨');
  }
}
function checkParty(force) {
  const swimming = new Set(things.filter(t => t.kind === 'plush').map(t => t.id));
  if (!partyDone && (force || swimming.size === PLUSH.length) && swimming.size === PLUSH.length) {
    partyDone = true;
    sfx('cheer'); toast('Pool party! Everyone’s swimming 🎉 +3 💗', 3200);
    addHearts(3);
    if (!calm) [.25, .5, .75].forEach((x, i) => setTimeout(() => confetti({particleCount: 90, spread: 90, origin: {x, y: .45}, colors: ['#ff8fc4', '#ffc4df', '#c98cf5', '#ffcf6b', '#9fe3ff', '#ffffff'], zIndex: 8}), i * 200));
  }
}

// ---------- touch: drag things, tap the water ----------
let grab = null, down = null;
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WATER_Y);
function toWater(e) {
  const v = new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(v, camera);
  const p = new THREE.Vector3();
  return ray.ray.intersectPlane(plane, p) ? p : null;
}
function thingAt(e) {
  const v = new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(v, camera);
  const hits = ray.intersectObjects(things.map(t => t.obj), true);
  // plush first: they sit on top of floaties
  let best = null;
  for (const h of hits) {
    let o = h.object; while (o && !o.userData.ref) o = o.parent;
    if (o && (!best || o.userData.ref.kind === 'plush')) best = o.userData.ref;
    if (best && best.kind === 'plush') break;
  }
  if (best) return best;
  // fall back to the nearest thing under the finger on the water
  const p = toWater(e); if (!p) return null;
  let near = null, nd = Infinity;
  for (const t of things) { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < t.r + .25 && d < nd) { nd = d; near = t; } }
  return near;
}
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  down = {x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, moved: false};
  const t = thingAt(e);
  if (t) { grab = t; t.held = true; t.vx = t.vz = 0; }
});
canvas.addEventListener('pointermove', e => {
  if (!down || e.pointerId !== down.id) return;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) {
    if (!down.moved && grab) { if (grab.kind === 'plush') hop(grab); sfx('pick'); }
    down.moved = true;
  }
  if (grab && down.moved) {
    const p = toWater(e); if (!p) return;
    const nx = Math.max(-PW / 2 + grab.r, Math.min(PW / 2 - grab.r, p.x)), nz = Math.max(-PH / 2 + grab.r, Math.min(PH / 2 - grab.r, p.z));
    grab.vx = (nx - grab.x) * 20; grab.vz = (nz - grab.z) * 20;
    grab.x = nx; grab.z = nz;
  }
});
function release(e) {
  if (!down || e.pointerId !== down.id) return;
  const tap = !down.moved && performance.now() - down.t < 450;
  if (grab) {
    grab.held = false;
    if (tap) {
      // tap a thing: plush squeak and bounce, others bob
      grab.boing = 1; sfx(grab.kind === 'plush' ? 'squeak' : 'bubble'); ripple(grab.x, grab.z, .7);
      if (grab.kind === 'plush' && Math.random() < .5) toast(pick(['Splish splash! 💦', 'So refreshing!', 'Wheee!', 'I love swimming! ♡', 'Float time ☀️']), 1500);
    } else {
      grab.vx *= .25; grab.vz *= .25;
      if (grab.kind === 'plush') { const f = seatAt(grab.x, grab.z, grab); if (f) { sitOn(grab, f); sfx('squeak'); } }
      ripple(grab.x, grab.z, 1); sfx('plop'); splashBurst(grab.x, grab.z, 6);
      checkParty();
    }
    save();
  } else if (tap) {
    const p = toWater(e);
    if (p && Math.abs(p.x) < PW / 2 && Math.abs(p.z) < PH / 2) {
      ripple(p.x, p.z, 1); sfx('bubble'); splashBurst(p.x, p.z, 5);
      for (const t of things) { const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz); if (d < 3 && d > .01) { t.vx += dx / d * (3 - d) * .6; t.vz += dz / d * (3 - d) * .6; } }
    }
  }
  grab = null; down = null;
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);

// ---------- layout ----------
function resize() {
  const w = innerWidth, h = innerHeight, portrait = w < h;
  const nw = portrait ? 10 : 16, nh = portrait ? 14 : 10;
  if (nw !== PW || !water) {
    PW = nw; PH = nh; buildPool();
    for (const t of things) { t.x = Math.max(-PW / 2 + t.r, Math.min(PW / 2 - t.r, t.x)); t.z = Math.max(-PH / 2 + t.r, Math.min(PH / 2 - t.r, t.z)); }
  }
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // fit the pool between the top bar and the tray
  const dist = portrait ? 25 : 19;
  camera.position.set(0, dist * .86, dist * .52);
  camera.lookAt(0, -.6, portrait ? .9 : .7);
  camera.fov = portrait ? 44 : 40;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
restore();
showTab('plush');
$('hearts').textContent = readShop().hearts;
setSound(soundOn);
$('sound').onclick = () => setSound(!soundOn);
$('loading').hidden = true;

// ---------- loop ----------
const clock = new THREE.Clock();
let saveT = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(.05, clock.getDelta()), now = performance.now() / 1000;
  const T = (waterUniforms.uTime.value += dt);
  swirl += ((now < swirlUntil ? 1 : 0) - swirl) * Math.min(1, dt * 1.5);
  waterUniforms.uSwirl.value = swirl;
  for (const t of things) {
    if (t.ride) continue;
    if (!t.held) {
      // a lazy current, and the whirlpool when it's on
      t.vx += Math.sin(T * .25 + t.z * .4 + t.phase) * .05 * dt * 10;
      t.vz += Math.cos(T * .2 + t.x * .35 + t.phase) * .05 * dt * 10;
      if (swirl > .01) {
        const d = Math.hypot(t.x, t.z) + .3;
        t.vx += (-t.z / d * 2.6 - t.x / d * .5) * swirl * dt * 2.2;
        t.vz += (t.x / d * 2.6 - t.z / d * .5) * swirl * dt * 2.2;
        t.rot += swirl * dt * 2;
      }
      const drag = Math.pow(.35, dt);
      t.vx *= drag; t.vz *= drag;
      t.x += t.vx * dt; t.z += t.vz * dt;
      const mx = PW / 2 - t.r, mz = PH / 2 - t.r;
      if (t.x < -mx) { t.x = -mx; t.vx = Math.abs(t.vx) * .4; } if (t.x > mx) { t.x = mx; t.vx = -Math.abs(t.vx) * .4; }
      if (t.z < -mz) { t.z = -mz; t.vz = Math.abs(t.vz) * .4; } if (t.z > mz) { t.z = mz; t.vz = -Math.abs(t.vz) * .4; }
    }
  }
  // gentle bumping apart (flowers can sit on lily pads, plush ride floaties)
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) {
    const a = things[i], b = things[j];
    if (a.ride || b.ride) continue;
    const soft = (KINDS[a.kind]?.pad && KINDS[b.kind] && !KINDS[b.kind].pad && !KINDS[b.kind].seat && b.kind !== 'duck') || (KINDS[b.kind]?.pad && KINDS[a.kind] && !KINDS[a.kind].pad && !KINDS[a.kind].seat && a.kind !== 'duck');
    if (soft) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = a.r + b.r;
    if (d < min && d > .001) {
      const push = (min - d) * .5, nx = dx / d, nz = dz / d;
      if (!a.held) { a.x -= nx * push; a.z -= nz * push; a.vx -= nx * .2; a.vz -= nz * .2; }
      if (!b.held) { b.x += nx * push; b.z += nz * push; b.vx += nx * .2; b.vz += nz * .2; }
    }
  }
  for (const t of things) {
    if (t.ride) { t.x = t.ride.x; t.z = t.ride.z; }
    // falling in, then bobbing on the ripples
    let base = WATER_Y;
    if (t.drop > 0) { t.y -= dt * 9 * (1 + (3.5 - t.y) * .6); if (t.y <= 0) { t.y = 0; t.drop = 0; ripple(t.x, t.z, 1.2); splashBurst(t.x, t.z, 10); sfx('plop'); if (t.kind === 'plush') checkParty(); } }
    const bob = calm ? 0 : Math.sin(T * 1.7 + t.phase) * .05 + ringAt(t.x, t.z) * .12;
    t.boing = Math.max(0, (t.boing || 0) - dt * 2.5);
    const hopUp = Math.sin((t.boing || 0) * Math.PI) * .6;
    const lift = t.held ? .5 : 0;
    const o = t.obj;
    if (t.kind === 'plush') {
      const seatY = t.ride ? (t.ride.kind === 'star' ? .12 : .02) : -.12;
      o.position.set(t.x, base + t.y + bob + seatY + hopUp + lift, t.z + (t.ride ? .05 : 0));
      o.material.rotation = Math.sin(T * 1.3 + t.phase) * .04 + (t.vx * -.02);
      const sq = 1 + Math.sin((t.boing || 0) * Math.PI * 2) * .08;
      const img = plushTex[t.id].image, aspect = img && img.width ? img.width / img.height : .7;
      o.scale.set(1.9 * aspect * sq, 1.9 / sq, 1);
    } else {
      const flat = KINDS[t.kind].pad ? .04 : KINDS[t.kind].seat ? .02 : .06;
      o.position.set(t.x, base + t.y + bob + flat + lift, t.z);
      t.rot += t.spin * dt * .3;
      o.rotation.y = t.rot;
      if (o.isMesh && KINDS[t.kind].seat && t.kind !== 'star') { o.rotation.set(-Math.PI / 2, 0, t.rot); }
      o.rotation.x = (o.isMesh && KINDS[t.kind].seat && t.kind !== 'star') ? -Math.PI / 2 + Math.sin(T * 1.2 + t.phase) * .05 : Math.sin(T * 1.2 + t.phase) * .05;
      const s = 1 + Math.sin((t.boing || 0) * Math.PI * 2) * .1;
      o.scale.setScalar(s);
    }
  }
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.vy -= 12 * dt;
    d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt;
    if (d.m.position.y < WATER_Y) { scene.remove(d.m); drops.splice(i, 1); }
  }
  if ((saveT += dt) > 3) { saveT = 0; save(); }
  renderer.render(scene, camera);
});
window.__pool = {things, dropIn, useTool};
