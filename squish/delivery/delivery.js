// SQUISH! Plush Delivery: drive a holo pink mini truck through a snowy village
// and bring each house the plush it wished for. Hearts earned here are shared
// with the Plush Shop (localStorage "squish-plush-v1").
// Libraries: three.js (MIT), canvas-confetti (ISC), ZzFX (MIT); see ../vendor/THIRD-PARTY-LICENSES.txt.
import * as THREE from 'three';
import confetti from '../vendor/confetti.module.mjs';
import {zzfx} from '../vendor/zzfx.js';
import {PLUSH as ALL, CREW} from '../plush/plush-data.js?v=2';
// Only the truck crew ride along and are wished for.
const PLUSH = ALL.filter(p => CREW.includes(p.id));

const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = Object.fromEntries(PLUSH.map(p => [p.id, p]));
const artUrl = (id, v = 0) => `../plush/art/${id}-${v}.webp?v=3`;

// ---------- shared hearts (same save as the Plush Shop) ----------
const KEY = 'squish-plush-v1';
function readSave() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && typeof v.hearts === 'number') return v;
  } catch {}
  return {hearts: 3, adopted: [], hugs: 0, sound: true};
}
function addHearts(n) {
  const v = readSave(); v.hearts += n;
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {}
  $('hearts').textContent = v.hearts; bump($('hearts').parentElement);
}
let soundOn = readSave().sound !== false;
function setSound(on) {
  soundOn = on; const v = readSave(); v.sound = on;
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {}
  const b = $('sound'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); b.textContent = on ? '♪' : '♪̸';
}
const SFX = {
  beep: [.5, 0, 520, .01, .08, .06, 1, 1, 0, 0, 0, 0, .1],
  load: [.4, .05, 700, 0, .03, .1, 0, 1.6, 8],
  drop: [.55, 0, 523, .02, .1, .3, 0, 1.2, 0, 0, 392, .08],
  cheer: [.6, 0, 523, .02, .14, .4, 0, 1.1, 0, 0, 262, .09],
  nope: [.35, 0, 260, 0, .05, .18, 0, 1, -8],
  bonk: [.4, .05, 120, 0, .02, .1, 3, 2, 0, 0, 0, 0, 0, .5]
};
const sfx = n => { if (soundOn) try { zzfx(...SFX[n]); } catch {} };
function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
let toastTimer = 0;
function toast(text, ms = 2200) {
  const t = $('toast'); t.textContent = text; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), ms);
}

// ---------- renderer, scene, sky ----------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .95;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#6f5cb4', 60, 170);
const camera = new THREE.PerspectiveCamera(55, 1, .1, 400);

const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {t: {value: 0}},
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec3 vP; uniform float t;
    void main(){
      float h = clamp(vP.y, -.2, 1.);
      vec3 c = mix(vec3(.55,.42,.78), vec3(.09,.07,.24), smoothstep(-.05,.6,h));
      float a = atan(vP.z, vP.x);
      float band = sin(a*3. + t*.15 + sin(a*7. - t*.2)*.6) * .5 + .5;
      float curtain = smoothstep(.12,.32,h) * (1.-smoothstep(.32,.7,h));
      vec3 aur = mix(vec3(.35,1.,.75), vec3(1.,.45,.85), band);
      c += aur * curtain * band * .55;
      float s = fract(sin(dot(floor(vP*180.), vec3(12.9898,78.233,45.164)))*43758.5453);
      c += step(.9975, s) * smoothstep(.15,.5,h) * vec3(1.);
      gl_FragColor = vec4(c,1.);
    }`
}));
scene.add(sky);

// A soft, colourful room for reflections, so the holo paint has something to shimmer with.
{
  const pm = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  const g = new THREE.SphereGeometry(10, 24, 12);
  const cols = [];
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 10, x = pos.getX(i) / 10;
    const c = new THREE.Color().setHSL((.62 + x * .35 + y * .25 + 1) % 1, .9, .45 + y * .35);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
  const panel = (x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({color: c, side: THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  panel(0, 8, 0, '#ffffff'); panel(8, 3, 2, '#9fe9ff'); panel(-8, 2, -3, '#ffd1f0'); panel(2, 3, 8, '#fff2b0');
  scene.environment = pm.fromScene(env, .02).texture;
  pm.dispose();
}

scene.add(new THREE.HemisphereLight('#b7a6ff', '#f2e9ff', .6));
const moon = new THREE.DirectionalLight('#fff0fb', 1.5);
moon.position.set(-18, 30, 14);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
Object.assign(moon.shadow.camera, {left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90});
moon.shadow.bias = -.0008;
scene.add(moon, moon.target);
// a soft fill from behind the camera so the back of the truck (and its bow) is never in the dark
const fill = new THREE.DirectionalLight('#ffd9f0', .9);
scene.add(fill, fill.target);

// ---------- ground and paths ----------
const snowMat = new THREE.MeshStandardMaterial({color: '#ebe6ff', roughness: .92});
{
  const g = new THREE.CircleGeometry(160, 96);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r > 34) p.setY(i, Math.sin(x * .13) * Math.cos(z * .11) * .9 * Math.min(1, (r - 34) / 20));
  }
  g.computeVertexNormals();
  const ground = new THREE.Mesh(g, snowMat);
  ground.receiveShadow = true; ground.name = 'ground';
  scene.add(ground);
  const pathMat = new THREE.MeshStandardMaterial({color: '#ddd3f2', roughness: 1});
  const ring = new THREE.Mesh(new THREE.RingGeometry(17.5, 21, 96), pathMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = .02; ring.receiveShadow = true;
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(4, 16), pathMat);
  lane.rotation.x = -Math.PI / 2; lane.position.set(0, .021, 10); lane.receiveShadow = true;
  scene.add(ring, lane);
}

// ---------- village ----------
const obstacles = [];   // {x, z, r}
const clickables = [];  // meshes that set a drive target
const glowMat = c => new THREE.MeshStandardMaterial({color: c, emissive: c, emissiveIntensity: 1.6, roughness: .4});
const BULBS = ['#ff7ac0', '#ffd36b', '#8fe8ff', '#b9ff9c', '#ffffff'];

function stringLights(parent, x0, x1, y, z, n) {
  for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), glowMat(BULBS[i % BULBS.length]));
    const t = i / (n - 1);
    b.position.set(x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * .18, z);
    parent.add(b);
  }
}
function roof(w, d, h, color) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - .35, 0); s.lineTo(w / 2 + .35, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: d + .6, bevelEnabled: false});
  g.translate(0, 0, -(d + .6) / 2);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color, roughness: .8}));
  m.castShadow = true;
  return m;
}

// Plush Shop (the depot) in the middle.
const PAD = new THREE.Vector3(0, 0, 3.2);
{
  const shop = new THREE.Group();
  shop.position.set(0, 0, -2);
  const body = new THREE.Mesh(new THREE.BoxGeometry(7, 4, 5), new THREE.MeshStandardMaterial({color: '#fff3fa', roughness: .7}));
  body.position.y = 2; body.castShadow = body.receiveShadow = true;
  const r = roof(7, 5, 2.2, '#ffffff'); r.position.y = 4;
  // striped awning
  const stripes = document.createElement('canvas'); stripes.width = 256; stripes.height = 16;
  const sc = stripes.getContext('2d');
  for (let i = 0; i < 8; i++) { sc.fillStyle = i % 2 ? '#fff6fb' : '#ff8fc4'; sc.fillRect(i * 32, 0, 32, 16); }
  const awnTex = new THREE.CanvasTexture(stripes); awnTex.colorSpace = THREE.SRGBColorSpace;
  const awn = new THREE.Mesh(new THREE.BoxGeometry(7.4, .12, 1.6), new THREE.MeshStandardMaterial({map: awnTex, roughness: .7}));
  awn.position.set(0, 3, 3.1); awn.rotation.x = .35; awn.castShadow = true;
  const win = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.7), glowMat('#ffe2a8'));
  win.material.emissiveIntensity = .9; win.position.set(0, 1.6, 2.51);
  // sign
  const sign = document.createElement('canvas'); sign.width = 512; sign.height = 128;
  const g2 = sign.getContext('2d');
  g2.fillStyle = '#fffaf2'; g2.beginPath(); g2.roundRect(8, 8, 496, 112, 40); g2.fill();
  g2.font = '900 64px "Zen Maru Gothic", system-ui, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  const grad = g2.createLinearGradient(0, 20, 0, 110); grad.addColorStop(0, '#ff6fb1'); grad.addColorStop(1, '#c56cf0');
  g2.fillStyle = grad; g2.fillText('PLUSH SHOP', 256, 68);
  const signTex = new THREE.CanvasTexture(sign); signTex.colorSpace = THREE.SRGBColorSpace;
  const signM = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshBasicMaterial({map: signTex, transparent: true}));
  signM.position.set(0, 4.25, 2.62);
  shop.add(body, r, awn, win, signM);
  stringLights(shop, -3.4, 3.4, 4.05, 2.56, 15);
  scene.add(shop);
  obstacles.push({x: 0, z: -2, r: 4});
  clickables.push(body);
  body.userData.target = PAD;
  // glowing loading pad
  const pad = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 48), new THREE.MeshBasicMaterial({color: '#ff7ac0', transparent: true, opacity: .85}));
  pad.rotation.x = -Math.PI / 2; pad.position.set(PAD.x, .04, PAD.z);
  pad.name = 'pad';
  scene.add(pad);
}

// Houses around the ring road.
const HOUSE_COLORS = ['#ffd6e8', '#d9ecff', '#fff1c7', '#dff7e6', '#eadcff', '#ffe0cc'];
const DOOR_COLORS = ['#e8505b', '#4a8fe0', '#f0a030', '#3fae7a', '#9b5de5', '#ff7a59'];
const houses = [];
for (let i = 0; i < 6; i++) {
  const a = i / 6 * Math.PI * 2 + Math.PI / 6;
  const R = 26.5;
  const g = new THREE.Group();
  g.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
  g.rotation.y = a + Math.PI;   // front faces the middle
  const w = 4.4, h = 3.2, d = 4;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({color: HOUSE_COLORS[i], roughness: .75}));
  body.position.y = h / 2; body.castShadow = body.receiveShadow = true;
  const r = roof(w, d, 2, '#ffffff'); r.position.y = h;
  const chim = new THREE.Mesh(new THREE.BoxGeometry(.6, 1.4, .6), new THREE.MeshStandardMaterial({color: '#c98f8f'}));
  chim.position.set(w * .25, h + 1.4, -.6); chim.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, .12), new THREE.MeshStandardMaterial({color: DOOR_COLORS[i], roughness: .5}));
  door.position.set(0, .9, d / 2 + .02);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(.22, .07, 8, 18), new THREE.MeshStandardMaterial({color: '#2f8a4a'}));
  wreath.position.set(0, 1.4, d / 2 + .1);
  const winMat = glowMat('#ffd88a'); winMat.emissiveIntensity = .5;
  const w1 = new THREE.Mesh(new THREE.PlaneGeometry(.9, .8), winMat); w1.position.set(-1.35, 1.7, d / 2 + .01);
  const w2 = w1.clone(); w2.position.x = 1.35;
  g.add(body, r, chim, door, wreath, w1, w2);
  stringLights(g, -w / 2, w / 2, h + .05, d / 2 + .05, 11);
  scene.add(g);
  const doorPos = new THREE.Vector3(0, 0, d / 2 + 2.4).applyEuler(g.rotation).add(g.position);
  body.userData.target = doorPos; door.userData.target = doorPos;
  clickables.push(body, door);
  obstacles.push({x: g.position.x, z: g.position.z, r: 3.1});
  houses.push({group: g, door: doorPos, winMat, want: null, done: false, bubble: null, nag: 0, wiggle: 0});
}

// Trees and lamps.
{
  const trunk = new THREE.MeshStandardMaterial({color: '#8a5a44'});
  const leaf = new THREE.MeshStandardMaterial({color: '#2f7a5a', roughness: .8});
  const tip = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .9});
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
  for (let k = 0; k < 70; k++) {
    const a = rnd() * Math.PI * 2, r = 33 + rnd() * 34;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const t = new THREE.Group(); t.position.set(x, 0, z);
    const sc = .8 + rnd() * .9; t.scale.setScalar(sc);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.18, .24, .9, 6), trunk); tr.position.y = .45;
    t.add(tr);
    for (let j = 0; j < 3; j++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.4 - j * .35, 1.5, 8), leaf); c.position.y = 1.3 + j * .85; c.castShadow = true;
      const s = new THREE.Mesh(new THREE.ConeGeometry(.55 - j * .12, .5, 8), tip); s.position.y = 1.8 + j * .85;
      t.add(c, s);
    }
    scene.add(t);
    obstacles.push({x, z, r: .9 * sc});
  }
  const pole = new THREE.MeshStandardMaterial({color: '#6a5a8a', metalness: .3, roughness: .5});
  for (let k = 0; k < 12; k++) {
    const a = (k + .5) / 12 * Math.PI * 2, r = 22.2;
    const l = new THREE.Group(); l.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 3.2, 6), pole); p.position.y = 1.6; p.castShadow = true;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.28, 12, 8), glowMat('#ffe6b0')); bulb.position.y = 3.3;
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(.12, .04, 6, 12), glowMat(k % 2 ? '#ff7ac0' : '#ffffff'));
    stripe.position.y = 2.6; stripe.rotation.x = Math.PI / 2;
    l.add(p, bulb, stripe);
    scene.add(l);
    obstacles.push({x: l.position.x, z: l.position.z, r: .3});
  }
}

// ---------- the truck: a holo hot pink mini open truck with a bow ----------
const truck = new THREE.Group();
const rig = new THREE.Group();   // bounces and leans inside the truck group
const model = new THREE.Group(); // built nose-first along +x, turned to face +z
model.rotation.y = -Math.PI / 2;
rig.add(model);
truck.add(rig);
scene.add(truck);
const holo = new THREE.MeshPhysicalMaterial({
  color: '#ff4fae', metalness: .7, roughness: .14, clearcoat: 1, clearcoatRoughness: .08,
  iridescence: 1, iridescenceIOR: 1.75, iridescenceThicknessRange: [220, 820], envMapIntensity: 1.5
});
const trim = new THREE.MeshStandardMaterial({color: '#3a2d48', roughness: .55, metalness: .3});
const W = 1.36;
{
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; model.add(m); return m; };
  // wedge hood (nose to cowl), sideways profile extruded across the width
  const hood = new THREE.Shape();
  hood.moveTo(.3, .28); hood.lineTo(1.32, .28); hood.lineTo(1.38, .5); hood.lineTo(.3, .8); hood.closePath();
  const hg = new THREE.ExtrudeGeometry(hood, {depth: W, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2});
  hg.translate(0, 0, -W / 2);
  add(hg, holo, 0, 0, 0);
  add(new THREE.BoxGeometry(1.62, .26, W), holo, -.5, .41, 0);                    // tub floor
  add(new THREE.BoxGeometry(1.62, .34, .08), holo, -.5, .71, W / 2 - .04);         // side walls
  add(new THREE.BoxGeometry(1.62, .34, .08), holo, -.5, .71, -W / 2 + .04);
  add(new THREE.BoxGeometry(.08, .34, W), holo, -1.27, .71, 0);                    // tailgate
  add(new THREE.BoxGeometry(.06, .3, W - .16), trim, -.42, .7, 0);                // cab / bed divider
  // the famous triangle, as open roll bars on each side
  const bar = (x0, y0, x1, y1, z) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const b = add(new THREE.BoxGeometry(len, .085, .085), holo, (x0 + x1) / 2, (y0 + y1) / 2, z);
    b.rotation.z = Math.atan2(y1 - y0, x1 - x0);
  };
  for (const z of [W / 2 - .05, -W / 2 + .05]) { bar(.32, .8, -.1, 1.22, z); bar(-.1, 1.22, -1.26, .88, z); }
  add(new THREE.BoxGeometry(.085, .085, W - .1), holo, -.1, 1.22, 0);               // roll bar across the top
  // seat and steering wheel
  const seat = new THREE.MeshStandardMaterial({color: '#fff4fb', roughness: .6});
  add(new THREE.BoxGeometry(.46, .14, W - .3), seat, -.18, .6, 0);
  add(new THREE.BoxGeometry(.12, .42, W - .3), seat, -.38, .82, 0);
  const wheel = add(new THREE.TorusGeometry(.15, .03, 8, 20), trim, .18, .86, .26);
  wheel.rotation.y = Math.PI / 2; wheel.rotation.x = -.5;
  // light bars
  add(new THREE.BoxGeometry(.03, .04, W - .1), glowMat('#ffffff'), 1.39, .49, 0);
  add(new THREE.BoxGeometry(.03, .05, W - .1), glowMat('#ff2a4a'), -1.32, .82, 0);
  // wheels with holo hubs
  const tyre = new THREE.MeshStandardMaterial({color: '#2b2433', roughness: .85});
  rig.userData.wheels = [];
  for (const [x, z] of [[.85, W / 2 + .02], [.85, -W / 2 - .02], [-.85, W / 2 + .02], [-.85, -W / 2 - .02]]) {
    const wg = new THREE.Group(); wg.position.set(x, .28, z);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .22, 20), tyre); t.rotation.x = Math.PI / 2; t.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .24, 6), holo); hub.rotation.x = Math.PI / 2;
    wg.add(t, hub); model.add(wg); rig.userData.wheels.push(wg);
  }
  // a big satin Christmas bow on the tailgate
  const ribbon = new THREE.MeshPhysicalMaterial({color: '#e3142f', roughness: .28, sheen: 1, sheenColor: '#ff8fa0', clearcoat: .5});
  const bow = new THREE.Group(); bow.position.set(-1.36, .74, 0); bow.rotation.y = -Math.PI / 2;
  for (const s of [1, -1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(.17, .06, 10, 24), ribbon);
    loop.scale.set(1.25, .8, .6); loop.position.set(s * .2, .05, 0); loop.rotation.z = s * .35; loop.castShadow = true;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(.1, .4, .03), ribbon);
    tail.position.set(s * .1, -.22, 0); tail.rotation.z = s * .45;
    bow.add(loop, tail);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), ribbon); knot.scale.set(1, 1.1, .8);
  bow.add(knot);
  model.add(bow);
  // the ribbon running over the bed rails, like a wrapped present
  add(new THREE.BoxGeometry(.1, .02, W + .02), ribbon, -1.0, .89, 0);
}
truck.position.set(0, 0, 10);
truck.scale.setScalar(1.2);
let yaw = Math.PI, speed = 0;   // facing the shop

// Cargo in the bed: plush sprites.
const textures = {};
const loader = new THREE.TextureLoader();
const images = {};
await Promise.all(PLUSH.map(p => new Promise(res => {
  textures[p.id] = loader.load(artUrl(p.id, 1), t => { t.colorSpace = THREE.SRGBColorSpace; res(); }, undefined, res);
  const im = new Image(); im.src = artUrl(p.id, 0); images[p.id] = im;
})));
await Promise.all(Object.values(images).map(im => im.decode().catch(() => {})));

const BED = [[-.72, .3], [-.72, -.3], [-1.08, .3], [-1.08, -.3]];
let cargo = [];  // [{id, sprite}]
function cargoSprite(id) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: textures[id], transparent: true, toneMapped: false, fog: false}));
  const t = textures[id].image, aspect = t ? t.width / t.height : .7;
  s.scale.set(.62 * aspect, .62, 1);
  s.center.set(.5, 0);
  return s;
}
function layoutCargo() {
  cargo.forEach((c, i) => { const [x, z] = BED[i]; c.sprite.position.set(x, .52, z); });
  const slots = $('slots');
  slots.replaceChildren(...Array.from({length: 4}, (_, i) => {
    const d = document.createElement('div'); d.className = 'slot';
    if (cargo[i]) { const im = new Image(); im.src = artUrl(cargo[i].id, 0); im.alt = byId[cargo[i].id].name; d.append(im); if (cargo[i].fresh) d.classList.add('pop'); cargo[i].fresh = false; }
    return d;
  }));
}

// Wish bubbles over each house.
function bubbleTexture(id) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 300;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.strokeStyle = '#ffb3d6'; g.lineWidth = 8;
  g.beginPath(); g.roundRect(10, 10, 236, 236, 64); g.moveTo(108, 244); g.lineTo(128, 288); g.lineTo(150, 244); g.fill(); g.stroke();
  if (id === 'heart') {
    g.font = '150px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💗', 128, 134);
  } else {
    const im = images[id];
    if (im && im.naturalWidth) { const h = 210, w = h * im.naturalWidth / im.naturalHeight; g.drawImage(im, 128 - w / 2, 26, w, h); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const bubbleTex = Object.fromEntries([...PLUSH.map(p => p.id), 'heart'].map(id => [id, bubbleTexture(id)]));
for (const h of houses) {
  h.bubble = new THREE.Sprite(new THREE.SpriteMaterial({map: bubbleTex.heart, transparent: true, depthTest: false, toneMapped: false, fog: false}));
  h.bubble.scale.set(2.4, 2.8, 1); h.bubble.center.set(.5, 0); h.bubble.renderOrder = 5;
  h.bubble.position.copy(h.door).setY(5.6);
  scene.add(h.bubble);
}

// Guide arrow and tap marker.
const arrow = new THREE.Mesh(new THREE.ConeGeometry(.32, .8, 4), glowMat('#ff7ac0'));
arrow.geometry.rotateX(Math.PI / 2);
scene.add(arrow);
const marker = new THREE.Mesh(new THREE.RingGeometry(.5, .75, 32), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .9}));
marker.rotation.x = -Math.PI / 2; marker.visible = false;
scene.add(marker);

// Falling snow.
const snow = (() => {
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 70; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = (Math.random() - .5) * 70; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({color: '#ffffff', size: .14, transparent: true, opacity: .9, depthWrite: false}));
  scene.add(p);
  return p;
})();

// ---------- game state ----------
let round = 0;
function newRound() {
  round++;
  const ids = PLUSH.map(p => p.id);
  const wants = [...ids, pick(ids), pick(ids)].sort(() => Math.random() - .5);
  houses.forEach((h, i) => {
    h.want = wants[i]; h.done = false;
    h.bubble.material.map = bubbleTex[h.want]; h.bubble.material.needsUpdate = true;
    h.winMat.emissiveIntensity = .5;
  });
  $('done').textContent = 0; $('total').textContent = houses.length;
}
function loadUp() {
  if (cargo.length >= 4) return;
  const counts = {};
  cargo.forEach(c => counts[c.id] = (counts[c.id] || 0) + 1);
  const need = [];
  houses.filter(h => !h.done).forEach(h => { if (counts[h.want]) counts[h.want]--; else need.push(h.want); });
  const add = [];
  while (cargo.length + add.length < 4) add.push(need.length ? need.shift() : pick(PLUSH).id);
  add.forEach((id, k) => setTimeout(() => {
    const sprite = cargoSprite(id); model.add(sprite);
    cargo.push({id, sprite, fresh: true}); layoutCargo(); sfx('load');
  }, k * (calm ? 0 : 170)));
  toast('Loaded up! Go find the houses 🎁');
}
function deliver(h) {
  const i = cargo.findIndex(c => c.id === h.want);
  const {sprite, id} = cargo[i];
  cargo.splice(i, 1);
  // fly from the bed to the door
  const from = sprite.getWorldPosition(new THREE.Vector3());
  model.remove(sprite); scene.add(sprite); sprite.position.copy(from);
  const to = h.door.clone().setY(.2);
  flights.push({sprite, from, to, t: 0});
  layoutCargo();
  h.done = true;
  h.winMat.emissiveIntensity = 1.6;
  h.bubble.material.map = bubbleTex.heart; h.bubble.material.needsUpdate = true; h.wiggle = 1;
  sfx('drop');
  addHearts(2);
  const done = houses.filter(x => x.done).length;
  $('done').textContent = done; bump($('done').parentElement);
  toast(pick([`${byId[id].name} found a new home! ♡`, `Yay! They love ${byId[id].name}!`, 'Special delivery! 💗', 'Happy holidays! ✨']));
  const sp = to.clone().setY(2).project(camera);
  if (!calm) confetti({particleCount: 70, spread: 70, startVelocity: 30, origin: {x: (sp.x + 1) / 2, y: (1 - sp.y) / 2},
    colors: ['#ff8fc4', '#ffc4df', '#c98cf5', '#ffcf6b', '#ffffff', '#9fe3ff'], zIndex: 8, disableForReducedMotion: true});
  if (done === houses.length) setTimeout(win, 1300);
}
function win() {
  sfx('cheer');
  addHearts(5);
  $('win-line').textContent = `You brought a plush to every house and earned bonus hearts! 💗 Round ${round} done.`;
  $('win').hidden = false;
  if (!calm) [.2, .5, .8].forEach((x, i) => setTimeout(() => confetti({particleCount: 110, spread: 100, origin: {x, y: .4}, zIndex: 12,
    colors: ['#ff8fc4', '#ffc4df', '#c98cf5', '#ffcf6b', '#ffffff']}), i * 220));
  $('again').focus();
}
const flights = [];

// ---------- input ----------
const input = {x: 0, y: 0};          // joystick, screen space, -1..1
const keys = new Set();
let target = null;                    // autopilot target (Vector3)
const stick = $('stick'), knob = stick.querySelector('i');
const ray = new THREE.Raycaster();
let ptr = null;
canvas.addEventListener('pointerdown', e => {
  if (ptr) return;
  ptr = {id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), drag: false};
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!ptr || e.pointerId !== ptr.id) return;
  const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, d = Math.hypot(dx, dy);
  if (!ptr.drag && d > 14) {
    ptr.drag = true; target = null; marker.visible = false;
    stick.style.left = `${ptr.x}px`; stick.style.top = `${ptr.y}px`; stick.classList.add('on');
  }
  if (ptr.drag) {
    const k = Math.min(1, d / 60), nx = d ? dx / d : 0, ny = d ? dy / d : 0;
    input.x = nx * k; input.y = ny * k;
    knob.style.transform = `translate(${nx * k * 38}px, ${ny * k * 38}px)`;
  }
});
const release = e => {
  if (!ptr || e.pointerId !== ptr.id) return;
  if (!ptr.drag && performance.now() - ptr.t < 400) tapAt(e.clientX, e.clientY);
  ptr = null; input.x = input.y = 0; stick.classList.remove('on'); knob.style.transform = '';
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
function tapAt(x, y) {
  const v = new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(v, camera);
  const hit = ray.intersectObjects(clickables, false)[0];
  if (hit) target = hit.object.userData.target.clone();
  else {
    const p = new THREE.Vector3();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) return;
    target = p;
  }
  marker.position.set(target.x, .06, target.z); marker.visible = true; marker.scale.setScalar(1.4);
}
addEventListener('keydown', e => { keys.add(e.key.toLowerCase()); if (e.key === ' ') honk(); });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
function honk() {
  sfx('beep'); setTimeout(() => sfx('beep'), 160);
  hop = 1;
  houses.forEach(h => { if (h.group.position.distanceTo(truck.position) < 12) h.wiggle = 1; });
}
let hop = 0;
$('horn').onclick = honk;
$('sound').onclick = () => setSound(!soundOn);
$('go').onclick = () => { $('intro').hidden = true; toast('Drive onto the pink circle to load up! 🎀', 3200); };
$('again').onclick = () => { $('win').hidden = true; newRound(); toast('New wishes! Load up at the shop 🎁', 3000); };

// ---------- loop ----------
const clock = new THREE.Clock();
let camYaw = yaw, t = 0, padCool = 0;
const fwd = new THREE.Vector3(), tmp = new THREE.Vector3();
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 68 : 55; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function step(dt) {
  t += dt;
  sky.material.uniforms.t.value = t;
  // desired direction from joystick / keys (relative to camera) or autopilot
  let ix = input.x, iy = input.y;
  if (keys.has('arrowleft') || keys.has('a')) ix -= 1;
  if (keys.has('arrowright') || keys.has('d')) ix += 1;
  if (keys.has('arrowup') || keys.has('w')) iy -= 1;
  if (keys.has('arrowdown') || keys.has('s')) iy += 1;
  let mag = Math.min(1, Math.hypot(ix, iy)), desired = null;
  if (mag > .08) {
    target = null; marker.visible = false;
    const camF = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
    const camR = new THREE.Vector3(-camF.z, 0, camF.x);
    tmp.copy(camF).multiplyScalar(-iy).addScaledVector(camR, ix);
    desired = Math.atan2(tmp.x, tmp.z);
  } else if (target) {
    tmp.subVectors(target, truck.position).setY(0);
    const d = tmp.length();
    if (d < 1.1) { target = null; marker.visible = false; mag = 0; }
    else { desired = Math.atan2(tmp.x, tmp.z); mag = Math.min(1, .35 + d / 6); }
  } else mag = 0;
  let turn = 0;
  if (desired !== null) {
    let diff = desired - yaw; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    turn = Math.max(-1, Math.min(1, diff * 2.2));
    yaw += turn * 2.8 * dt * Math.min(1, .35 + Math.abs(speed) / 4);
    if (Math.abs(diff) > 1.9) mag *= .35;   // slow down to swing round
  }
  const top = 9.5 * mag;
  speed += Math.sign(top - speed) * Math.min(Math.abs(top - speed), (top > speed ? 9 : 14) * dt);
  fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
  truck.position.addScaledVector(fwd, speed * dt);
  // bump into things
  for (const o of obstacles) {
    const dx = truck.position.x - o.x, dz = truck.position.z - o.z, d = Math.hypot(dx, dz), min = o.r + 1.05;
    if (d < min && d > 0.0001) {
      truck.position.x = o.x + dx / d * min; truck.position.z = o.z + dz / d * min;
      if (speed > 4) { sfx('bonk'); hop = .6; }
      speed *= .4;
    }
  }
  const rr = Math.hypot(truck.position.x, truck.position.z);
  if (rr > 64) truck.position.multiplyScalar(64 / rr);
  truck.rotation.y = yaw;
  // bounce, lean, wheels
  hop = Math.max(0, hop - dt * 2.4);
  rig.position.y = Math.abs(Math.sin(t * 14)) * .03 * Math.min(1, speed / 6) + Math.sin(hop * Math.PI) * .35;
  rig.rotation.z = -turn * .06 * Math.min(1, speed / 6);
  rig.rotation.x = 0;
  rig.userData.wheels.forEach(w => { w.children[0].rotation.y -= speed * dt / .28; w.children[1].rotation.y -= speed * dt / .28; });
  // load at the shop
  padCool -= dt;
  if (truck.position.distanceTo(PAD) < 2.4 && cargo.length < 4 && padCool <= 0) { padCool = 1.5; loadUp(); }
  // deliveries
  for (const h of houses) {
    h.wiggle = Math.max(0, h.wiggle - dt * 1.8);
    const bob = Math.sin(t * 2 + h.door.x) * .18;
    h.bubble.position.y = 5.4 + bob + Math.sin(h.wiggle * 9) * h.wiggle * .3;
    const s = 1 + Math.sin(h.wiggle * Math.PI) * .25;
    h.bubble.scale.set(2.4 * s, 2.8 * s, 1);
    if (h.done) continue;
    if (truck.position.distanceTo(h.door) < 3.6) {
      if (cargo.some(c => c.id === h.want)) deliver(h);
      else if (t > h.nag) {
        h.nag = t + 4; h.wiggle = 1; sfx('nope');
        toast(cargo.length ? `This house wants ${byId[h.want].name}! Get one at the shop 🎀` : 'Your truck is empty! Load up at the Plush Shop 🎀', 2600);
      }
    }
  }
  // flying plush
  for (let i = flights.length - 1; i >= 0; i--) {
    const f = flights[i]; f.t += dt / .75;
    const k = Math.min(1, f.t);
    f.sprite.position.lerpVectors(f.from, f.to, k); f.sprite.position.y += Math.sin(k * Math.PI) * 2.2;
    f.sprite.material.opacity = k > .85 ? (1 - k) / .15 : 1;
    if (k >= 1) { scene.remove(f.sprite); flights.splice(i, 1); }
  }
  // guide arrow: to a house we can serve, else to the shop
  let goal = null, best = Infinity;
  for (const h of houses) if (!h.done && cargo.some(c => c.id === h.want)) {
    const d = h.door.distanceTo(truck.position); if (d < best) { best = d; goal = h.door; }
  }
  if (!goal && houses.some(h => !h.done)) goal = PAD;
  arrow.visible = !!goal && (goal !== PAD || truck.position.distanceTo(PAD) > 3);
  if (arrow.visible) {
    arrow.position.copy(truck.position).setY(2.1 + Math.sin(t * 4) * .12);
    tmp.subVectors(goal, truck.position).setY(0);
    arrow.rotation.set(0, Math.atan2(tmp.x, tmp.z), 0);
    arrow.position.addScaledVector(tmp.normalize(), 1.2);
  }
  if (marker.visible) { marker.scale.setScalar(Math.max(1, marker.scale.x - dt * 2)); marker.material.opacity = .6 + Math.sin(t * 6) * .3; }
  scene.getObjectByName('pad').material.opacity = .55 + Math.sin(t * 4) * .3;
  // snow follows the camera
  const sp = snow.geometry.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    let y = sp.getY(i) - dt * (1.4 + (i % 5) * .25);
    if (y < 0) y += 30;
    sp.setY(i, y);
    sp.setX(i, sp.getX(i) + Math.sin(t + i) * dt * .2);
  }
  sp.needsUpdate = true;
  snow.position.set(truck.position.x, 0, truck.position.z);
  // camera
  let dy = yaw - camYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  camYaw += dy * (1 - Math.exp(-dt * 2.2));
  const portrait = innerWidth < innerHeight;
  const back = portrait ? 8 : 6.6, up = portrait ? 5.4 : 3.9;
  tmp.set(truck.position.x - Math.sin(camYaw) * back, up, truck.position.z - Math.cos(camYaw) * back);
  camera.position.lerp(tmp, 1 - Math.exp(-dt * 4));
  camera.lookAt(truck.position.x + Math.sin(camYaw) * 3, 1.1, truck.position.z + Math.cos(camYaw) * 3);
  moon.position.set(truck.position.x - 18, 30, truck.position.z + 14);
  moon.target.position.copy(truck.position);
  fill.position.copy(camera.position).add(new THREE.Vector3(0, 4, 0));
  fill.target.position.copy(truck.position);
}

newRound();
layoutCargo();
$('hearts').textContent = readSave().hearts;
setSound(soundOn);
$('loading').hidden = true;
camera.position.set(0, 6, -2); camera.lookAt(truck.position);
renderer.setAnimationLoop(() => {
  const dt = Math.min(.05, clock.getDelta());
  step(dt);
  renderer.render(scene, camera);
});
window.__delivery = {truck, houses, get cargo() { return cargo.map(c => c.id); }, PAD, drive: p => { target = p.clone(); }};
