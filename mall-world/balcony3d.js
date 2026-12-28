// The Balcony in 3D: KT's condo and its balcony, seen from inside by the open sliding door. It draws the same save the
// cards read (balcony-game.js) and does nothing on its own: every tap goes back to balcony.js through api.act, so the 3D
// scene and the buttons run the same code. balcony.js keeps the 2D view for when WebGL isn't there.
//   Look   Poly Haven CC0 scans (assets/polyhaven/tex and props), PBR materials, ACES, a sky that follows weather and the
//          hour, hills and an instanced city with its lights below. Plants are built in code, one mesh a pot.
//   Budget about 90 draw calls, 1k textures, one shadow map. It renders only while it is on screen.
// Words marked [ph] are Claude's placeholders for Astra.
import * as T from 'three';
import * as G from './balcony-game.js?v=2';
import { makeLook } from './look.js?v=look10';
const { CROPS, LIGHTS, WEATHER } = G;
export const CREDIT = 'Surfaces and props: Poly Haven (CC0)';
const TEX = new URL('./assets/polyhaven/tex/', import.meta.url).href, PROPS = new URL('./assets/polyhaven/props/', import.meta.url).href;
const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const C = h => new T.Color(h), many = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`, n2 = v => (Math.abs(v) < .005 ? 0 : v).toFixed(2).replace(/0$/, '');

// ---- weather looks: sky top and horizon, fog, sun and fill, cloud cover
const LOOK = {
  clear: { top: '#3f80cf', hor: '#cfe2ee', fog: '#c6d9e6', dens: .0011, sun: 3.1, sunC: '#fff0d8', hemi: 1, cloud: .12 },
  haze: { top: '#86a6c0', hor: '#e9dccb', fog: '#d9cfbf', dens: .0028, sun: 2.1, sunC: '#ffe2bd', hemi: 1.1, cloud: .3 },
  marine: { top: '#9aa5b0', hor: '#c9ced2', fog: '#c1c7cc', dens: .0105, sun: .7, sunC: '#e8edf3', hemi: 1.35, cloud: .95 },
  rain: { top: '#58626f', hor: '#8f99a3', fog: '#858f99', dens: .0085, sun: .3, sunC: '#dfe6ee', hemi: 1.15, cloud: 1, rain: 1 },
  santa: { top: '#2873d0', hor: '#f0c59a', fog: '#e7c49e', dens: .0008, sun: 3.4, sunC: '#ffdcae', hemi: .9, cloud: 0, wind: 1 },
};
const NIGHT = { top: C('#060b20'), hor: C('#2a2347'), fog: C('#16152a') }, DUSK = { top: C('#4b5a8c'), hor: C('#f0a066') };
// Limbo, after the event: the same world, pastel but increasingly impossible (Astra's rule). The grid is down, so no window is
// lit; an ember glow sits low on part of the horizon, as the condo's window shows it. The odd things grow with the days
// gardened in Limbo. Pastel dreamcore skies and physics that quietly break follow ideas seen in awesome-gpt-6.3-astra:
// @op7418's dreamcore scene in code, @HaileyAILabs' forest of impossible scenes, @LanzhiAI's floating castle and
// @Densitylucky's Folding City. Ideas only; no code was taken.
// The second moon and the hanging tower sit where both default views (phone and desk) see open sky: the top of the door
// glass, about 21 to 31 degrees right of straight out and 7 to 11 degrees up. Directions are in scene terms (x right, -z out).
const dirAt = (az, el) => new T.Vector3(Math.sin(az * Math.PI / 180) * Math.cos(el * Math.PI / 180), Math.sin(el * Math.PI / 180), -Math.cos(az * Math.PI / 180) * Math.cos(el * Math.PI / 180));
const MOON2 = dirAt(27.4, 9.3);
const LIMBO = { clear: { top: '#c3aee6', hor: '#f7cfc5' }, haze: { top: '#cbb8e3', hor: '#f5d6ca' }, marine: { top: '#c6badb', hor: '#e8d6e1' }, rain: { top: '#b2a4cc', hor: '#dac9db' }, santa: { top: '#c0abe5', hor: '#fbccb0' },
  fog: C('#e7d3e3'), fogWet: C('#d9cadf'), band: C('#c4f0d9'), sun: C('#fff3ef'), dusk: { top: C('#8a76b6'), hor: C('#f4acae') }, night: { top: C('#2a1b4c'), hor: C('#5b3a70'), fog: C('#3b2b4d') }, ember: C('#ff6a3c') };

// ---- the hills and the flats below the balcony.
// The window grids on the towers and the wet sheen in rain follow ideas seen in awesome-gpt-6.3-astra (github.com/flowith-ai):
// cities drawn only in code by @KanaWorks_AI and @zavrenn, and a rainy scene by @shotatykr. Ideas only; no code was taken.
const hash2 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, z) => { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return mix(mix(hash2(ix, iz), hash2(ix + 1, iz), u), mix(hash2(ix, iz + 1), hash2(ix + 1, iz + 1), u), v); };
const fbm = (x, z) => { let a = .5, s = 0; for (let i = 0; i < 5; i++) { s += a * vnoise(x, z); x *= 2.03; z *= 2.03; a *= .5; } return s; };
const FLAT = -42, groundY = (x, z) => FLAT + smooth(620, 1250, z + (fbm(x / 500, 3) - .5) * 220) * (60 + 170 * fbm(x / 300 + 9, z / 300)) + Math.max(0, z - 1500) * .1;

// ---- a mesh built by hand: positions and colours under a matrix stack. Plants and palm fronds are made with it.
class Mk {
  constructor() { this.p = []; this.c = []; this.ix = []; this.m = new T.Matrix4(); this.st = []; this.w = new T.Vector3(); }
  push(m) { this.st.push(this.m.clone()); this.m.multiply(m); return this; }
  pop() { this.m = this.st.pop(); return this; }
  v(x, y, z, c) { this.w.set(x, y, z).applyMatrix4(this.m); this.p.push(this.w.x, this.w.y, this.w.z); this.c.push(c.r, c.g, c.b); return this.p.length / 3 - 1; }
  q(a, b, c, d) { this.ix.push(a, b, c, a, c, d); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.ix); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}
const E = new T.Euler(), Q = new T.Quaternion(), V1 = new T.Vector3(), S1 = new T.Vector3();
const place = (x, y, z, yaw = 0, tilt = 0, roll = 0, s = 1) => new T.Matrix4().compose(V1.set(x, y, z), Q.setFromEuler(E.set(tilt, yaw, roll, 'YXZ')), S1.set(s, s, s));
// A box with rounded edges (an extruded rounded rectangle), for the things close enough to see their edges.
const rbox = (w, h, d, r = .02) => { r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001); const sh = new T.Shape(), x0 = -w / 2 + r, y0 = -h / 2 + r; sh.moveTo(x0, y0); sh.lineTo(-x0, y0); sh.lineTo(-x0, -y0); sh.lineTo(x0, -y0); sh.lineTo(x0, y0);
  const g = new T.ExtrudeGeometry(sh, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3, curveSegments: 1 }); g.translate(0, 0, -(d - 2 * r) / 2); return g; };
// A leaf from its base along +y, bending toward +z by curl. fold cups the edges, serr notches them, ruff waves them.
function leaf(k, { len, wid, curl = .6, fold = .25, c1, c2, serr = 0, n = 6, ruff = 0, round = .8 }) {
  let y = 0, z = 0; const dl = len / n, rows = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, th = curl * t; if (i) { y += Math.cos(th) * dl; z += Math.sin(th) * dl; }
    let w = wid * Math.sin(Math.PI * Math.min(1, t * 1.04)) ** round; if (serr && i % 2) w *= 1 - serr; const r = ruff ? Math.sin(i * 2.3) * ruff * w : 0;
    rows.push([k.v(-w, y, z + fold * w + r, c1), k.v(0, y, z, c2), k.v(w, y, z + fold * w - r, c1)]);
  }
  for (let i = 0; i < n; i++) { const [a0, m0, b0] = rows[i], [a1, m1, b1] = rows[i + 1]; k.q(a0, m0, m1, a1); k.q(m0, b0, b1, m1); }
}
// A tapered tube through points (local), coloured c0 to c1 along it.
function tube(k, pts, r0, r1, c0, c1 = c0, sides = 5, split = 1) {
  const up = new T.Vector3(1, 0, 0), rings = [], col = new T.Color();
  pts.forEach((p, i) => {
    const t = new T.Vector3().subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize(), a = Math.abs(t.x) > .9 ? new T.Vector3(0, 0, 1) : up;
    const nn = new T.Vector3().crossVectors(t, a).normalize(), b = new T.Vector3().crossVectors(t, nn), u = i / (pts.length - 1), r = mix(r0, r1, u); col.copy(c0).lerp(c1, clamp(u / split));
    rings.push(Array.from({ length: sides }, (_, s) => { const ang = s / sides * Math.PI * 2; return k.v(p.x + (nn.x * Math.cos(ang) + b.x * Math.sin(ang)) * r, p.y + (nn.y * Math.cos(ang) + b.y * Math.sin(ang)) * r, p.z + (nn.z * Math.cos(ang) + b.z * Math.sin(ang)) * r, col); }));
  });
  for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < sides; s++) k.q(rings[i][s], rings[i][(s + 1) % sides], rings[i + 1][(s + 1) % sides], rings[i + 1][s]);
}
function ball(k, x, y, z, r, c, sy = 1, seg = 7, top = null) {
  const rows = [];
  for (let j = 0; j <= seg; j++) { const ph = j / seg * Math.PI, rr = Math.sin(ph) * r * (sy < 1 ? 1 : 1 - .25 * (j / seg)), cc = top && j < 2 ? top : c; rows.push(Array.from({ length: seg + 1 }, (_, i) => { const th = i / seg * Math.PI * 2; return k.v(x + Math.cos(th) * rr, y + Math.cos(ph) * r * sy, z + Math.sin(th) * rr, cc); })); }
  for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) k.q(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]);
}
const curve = (a, b, bend, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return new T.Vector3(mix(a.x, b.x, t) + bend.x * Math.sin(t * Math.PI), mix(a.y, b.y, t) + bend.y * Math.sin(t * Math.PI), mix(a.z, b.z, t) + bend.z * Math.sin(t * Math.PI)); });
const flower = (k, x, y, z, yaw, tilt, petal, mid, size = .011) => { k.push(place(x, y, z, yaw, tilt)); for (let p = 0; p < 5; p++) { k.push(place(0, 0, 0, p * 1.2566, 1.35)); leaf(k, { len: size, wid: size * .55, curl: .4, fold: 0, c1: petal, c2: petal, n: 3 }); k.pop(); } ball(k, 0, .002, 0, size * .3, mid, 1, 5); k.pop(); };

// ---- the nine crops in 3D, at full size; the pot's mesh is scaled by growth. u is 0..1, look carries bloom/set/dry.
const P = { leaf: C('#3f8a3a'), leaf2: C('#5fae4a'), pale: C('#cfe6b8'), white: C('#f4f6ea'), yolk: C('#f5c518'), wool: C('#d9c9a3') };
function plantGeo(crop, u, { bloom = false, set = false, dry = 0, seed = 1 }) {
  const k = new Mk(), r = rnd(seed * 97 + crop.length), wilt = dry ? .55 : 0, tint = c => dry ? c.clone().lerp(C('#b8a66a'), .38) : c;
  ball(k, 0, -.012, 0, .022, tint(P.wool), .6, 5);   // the grow plug in the net cup
  const rosette = (n, f) => { for (let j = 0; j < n; j++) { k.push(place(Math.cos(j * 2.4) * .006, 0, Math.sin(j * 2.4) * .006, j * 2.4 + r() * .4, 0)); f(j, j / Math.max(1, n - 1)); k.pop(); } };
  switch (crop) {
    case 'micro': for (let j = 0; j < 26; j++) { const a = j * 2.4, rad = .06 * Math.sqrt(j / 26), x = Math.cos(a) * rad, z = Math.sin(a) * rad, h = .045 + r() * .03, purple = j % 3 === 0, top = new T.Vector3(x + (r() - .5) * .01, h, z + (r() - .5) * .01);
      tube(k, [new T.Vector3(x, 0, z), top], .0016, .0012, tint(purple ? C('#e3b2d1') : C('#e8f3cf')), undefined, 3); for (const s of [0, Math.PI]) { k.push(place(top.x, top.y, top.z, a + s, 1.25 + wilt)); leaf(k, { len: .017, wid: .009, curl: .2, fold: .3, c1: tint(purple ? C('#9c4d8a') : C('#78c457')), c2: tint(C('#a9dc84')), n: 3 }); k.pop(); } } break;
    case 'mizuna': rosette(15, (j, t) => { k.push(place(0, 0, 0, 0, .18 + .5 * r() + wilt)); leaf(k, { len: .17 + .06 * r(), wid: .016, curl: .8 + wilt, fold: .15, serr: .55, n: 12, c1: tint(j % 2 ? P.leaf2 : C('#82c862')), c2: tint(C('#e6f5d0')) }); k.pop(); }); break;
    case 'lettuce': rosette(9, () => { k.push(place(0, .004, 0, 0, .95 + .3 * r() + wilt)); leaf(k, { len: .12 + .02 * r(), wid: .07, curl: .7, fold: .55, ruff: .3, n: 7, round: .5, c1: tint(C('#a5d86c')), c2: tint(C('#e4f6c6')) }); k.pop(); });
      if (u > .4) rosette(6, () => { k.push(place(0, .006, 0, 0, .3 + .2 * r())); leaf(k, { len: .085, wid: .055, curl: .9, fold: .9, ruff: .2, n: 6, round: .5, c1: tint(C('#c6ec98')), c2: tint(C('#f0fadf')) }); k.pop(); }); break;
    case 'basil': case 'shiso': { const sh = crop === 'shiso', h = sh ? .22 : .25, nodes = 2 + Math.round(u * 3), stem = curve(new T.Vector3(0, 0, 0), new T.Vector3(.008, h, 0), new T.Vector3(.01, 0, .006));
      tube(k, stem, .0045, .0025, tint(sh ? C('#5e4a52') : C('#8c4a86')), tint(sh ? C('#6f4c6b') : C('#a2629b')));
      for (let n = 0; n < nodes; n++) { const y = h * (.2 + .78 * n / Math.max(1, nodes - 1)), s = 1 - .3 * n / nodes; for (const side of [0, Math.PI]) { k.push(place(.004, y, 0, n * 1.5708 + side, 1.05 + wilt)); leaf(k, sh ? { len: .075 * s, wid: .05 * s, curl: .45, fold: .25, serr: .22, n: 10, round: .6, c1: tint(C('#6a3a6c')), c2: tint(C('#8d5b8a')) } : { len: .06 * s, wid: .03 * s, curl: .5, fold: .4, n: 6, c1: tint(C('#3f8f3c')), c2: tint(C('#8ccf74')) }); k.pop(); } }
      if (!sh && u >= .85) for (let i = 0; i < 9; i++) ball(k, .008 + Math.cos(i * 2.1) * .007, h + .006 + i * .007, Math.sin(i * 2.1) * .007, .005, C('#b48ad8'), 1, 4); break; }
    case 'scallion': for (let j = 0; j < 7; j++) { const a = j * 2.4, h = .2 + .08 * r(), lean = .015 + .04 * r() + wilt * .05; tube(k, curve(new T.Vector3(Math.cos(a) * .008, 0, Math.sin(a) * .008), new T.Vector3(Math.cos(a) * lean, h, Math.sin(a) * lean), new T.Vector3(Math.cos(a) * .01, 0, Math.sin(a) * .01), 5), .0065, .0025, tint(P.white), tint(C('#4cab3a')), 6, .3); } break;
    case 'bok': rosette(7, () => { const tilt = .28 + .2 * r() + wilt, L = .085; tube(k, [new T.Vector3(0, 0, 0), new T.Vector3(0, Math.cos(tilt) * L, Math.sin(tilt) * L)], .011, .008, tint(C('#eef4dc')), tint(C('#cfe3b0')), 6); k.push(place(0, Math.cos(tilt) * L, Math.sin(tilt) * L, 0, tilt + .1)); leaf(k, { len: .11, wid: .062, curl: .45 + wilt, fold: .35, n: 7, round: .55, c1: tint(C('#2f7d36')), c2: tint(C('#cfe5b5')) }); k.pop(); }); break;
    case 'berry': rosette(6, () => { const tilt = .65 + .25 * r() + wilt, L = .1, end = new T.Vector3(0, Math.cos(tilt) * L, Math.sin(tilt) * L); tube(k, curve(new T.Vector3(0, 0, 0), end, new T.Vector3(0, .01, 0), 3), .0025, .002, tint(C('#6f8f3c')), undefined, 4);
        for (const yaw of [-.75, 0, .75]) { k.push(place(end.x, end.y, end.z, yaw, tilt + .25)); leaf(k, { len: .045, wid: .032, curl: .3, fold: .3, serr: .3, n: 8, round: .55, c1: tint(C('#2e7a34')), c2: tint(C('#7fb36a')) }); k.pop(); } });
      if (u > .3 && u < .8 || bloom) for (let f = 0; f < 3; f++) flower(k, Math.cos(f * 2.1) * .05, .075, Math.sin(f * 2.1) * .05, f * 2.1, .4, P.white, P.yolk, .011);
      if (u >= .55) for (let f = 0; f < 3; f++) { const a = f * 2.1 + 1, x = Math.cos(a) * .085, z = Math.sin(a) * .085, fu = clamp((u - .55) / .45), col = fu < .6 ? C('#d6e6a6').lerp(C('#f2c0b0'), fu / .6) : C('#f2c0b0').lerp(C('#cf1f35'), (fu - .6) / .4);
        tube(k, curve(new T.Vector3(x * .4, .06, z * .4), new T.Vector3(x, .03, z), new T.Vector3(0, .02, 0), 3), .0015, .0015, C('#6f8f3c'), undefined, 3); ball(k, x, .012, z, .013 + .006 * fu, col, 1.3, 7, C('#3d8a33')); } break;
    case 'tomato': { const h = .3, stem = curve(new T.Vector3(0, 0, 0), new T.Vector3(.01, h, .004), new T.Vector3(.012, 0, .01), 6); tube(k, stem, .0055, .003, tint(C('#4f8a32')), tint(C('#6aa043')));
      for (let n = 0; n < 4; n++) { const y = .05 + n * .065; k.push(place(.004, y, 0, n * 2.3, 1.05 + wilt)); tube(k, [new T.Vector3(0, 0, 0), new T.Vector3(0, .1, .02)], .002, .0015, tint(C('#4f8a32')), undefined, 4);
        for (let l = 0; l < 3; l++) for (const s of [-1, 1]) { k.push(place(0, .025 + l * .03, .004 * l, s * 1.2, .3)); leaf(k, { len: .032, wid: .016, curl: .4, fold: .3, serr: .2, n: 6, c1: tint(C('#3a7d34')), c2: tint(C('#86bb6b')) }); k.pop(); }
        k.push(place(0, .1, .02, 0, .5)); leaf(k, { len: .03, wid: .016, curl: .3, fold: .3, n: 5, c1: tint(C('#3a7d34')), c2: tint(C('#86bb6b')) }); k.pop(); k.pop(); }
      const cl = [[-.05, .2, .02], [.06, .25, -.015], [.01, .15, .055]];
      if (!set) { if (bloom || u >= .5) for (const [x, y, z] of cl) for (let f = 0; f < 3; f++) flower(k, x + Math.cos(f * 2.1) * .014, y + f * .006, z + Math.sin(f * 2.1) * .014, f * 2.1, 2.6, C('#ffd12e'), C('#f0a41c'), .014); }
      else { const fu = clamp((u - 4 / 7) / (3 / 7)), col = fu < .7 ? C('#78ae3e').lerp(C('#e7a238'), fu / .7) : C('#e7a238').lerp(C('#d32a1a'), (fu - .7) / .3); for (const [x, y, z] of cl) for (let f = 0; f < 2; f++) ball(k, x + (f ? .016 : -.008), y - .02 - f * .012, z + (f ? -.008 : .01), .012 + .009 * fu, col, .9, 8, C('#2f7a2c')); } break; }
  }
  return k.geo();
}

// ---- canvases for the panel cells and the two little screens
const cvs = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function cellsTex() { const c = cvs(512, 296), x = c.getContext('2d'); x.fillStyle = '#d9dde2'; x.fillRect(0, 0, 512, 296); const cw = 512 / 10, ch = 296 / 6, r = rnd(5);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) { const g = x.createLinearGradient(0, j * ch, 0, (j + 1) * ch), b = 18 + r() * 8; g.addColorStop(0, `rgb(${b},${b + 10},${b + 34})`); g.addColorStop(1, `rgb(${b - 6},${b},${b + 20})`); x.fillStyle = g; x.fillRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4); x.fillStyle = '#5d6a7c'; for (const f of [.33, .66]) x.fillRect(i * cw + cw * f, j * ch + 2, 1.2, ch - 4); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
function lcd(w, h) { const c = cvs(w, h), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return { c, x: c.getContext('2d'), t }; }

export function mountBalcony3D(container, api) {
  const mobile = matchMedia('(pointer:coarse)').matches || Math.min(globalThis.screen?.width ?? 1e4, globalThis.screen?.height ?? 1e4) < 700, calm = matchMedia('(prefers-reduced-motion:reduce)');
  const renderer = new T.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75)); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; const cv = renderer.domElement; cv.className = 'b3'; cv.setAttribute('aria-hidden', 'true'); container.prepend(cv);
  const tag = Object.assign(document.createElement('p'), { className: 'tag' }); tag.setAttribute('aria-hidden', 'true'); container.append(tag);
  const credit = Object.assign(document.createElement('small'), { className: 'credit', textContent: CREDIT }); container.append(credit);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .05, 2400), disposers = [], maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  scene.fog = new T.FogExp2(0xc6d9e6, .0011);

  // ---- textures: the scanned sets, shared, with repeat set per use
  const loader = new T.TextureLoader(), cache = new Map();
  // One image per file; each use is a clone sharing it, with its own repeat. A clone isn't marked for upload until the image
  // has arrived (a clone made before that would warn "no image data").
  const tex = (name, k) => { const key = name + k; if (!cache.has(key)) { const e = { users: [] }; e.t = loader.load(`${TEX}${name}/${k}.jpg`, () => { e.ready = true; for (const u of e.users) u.needsUpdate = true; }); cache.set(key, e); } return cache.get(key); };
  const pbr = (name, rx, ry, o = {}) => { const m = new T.MeshStandardMaterial({ roughness: 1, ...o }); for (const [slot, k] of [['map', 'diff'], ['normalMap', 'nor'], ['roughnessMap', 'rough']]) { const e = tex(name, k), t = e.t.clone(); t.version = 0; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = maxAniso; if (k === 'diff') t.colorSpace = T.SRGBColorSpace; t.repeat.set(rx, ry); if (e.ready) t.needsUpdate = true; else e.users.push(t); m[slot] = t; disposers.push(t); } return m; };
  const std = o => new T.MeshStandardMaterial(o);
  const M = {
    floor: pbr('concrete_pavement', 2.6, 1.05, { color: C('#e2ddd5') }), wall: pbr('precast_concrete_wall', 1.1, 1.3, { color: C('#efe9e1') }), plaster: pbr('white_plaster_02', 2, 1.5, { color: C('#f3eee6') }),
    soffit: pbr('white_plaster_02', 3, 1.2, { color: C('#e8e2d8') }), parquet: pbr('herringbone_parquet', 2.2, 1.2), metal: std({ color: C('#3a3d40'), metalness: .85, roughness: .38 }),
    steel: std({ color: C('#c9ccd0'), metalness: .9, roughness: .28 }), bronze: std({ color: C('#3b342e'), metalness: .7, roughness: .45 }),
    glass: new T.MeshPhysicalMaterial({ color: C('#d7ece9'), metalness: 0, roughness: .04, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.6 }),
    white: std({ color: C('#eef0ee'), roughness: .42 }), tray: new T.MeshPhysicalMaterial({ color: C('#f4f5f2'), roughness: .45, clearcoat: .3 }), dark: std({ color: C('#1d2124'), roughness: .55 }), cup: std({ color: C('#2a2e30'), roughness: .7 }),
    plant: std({ vertexColors: true, side: T.DoubleSide, roughness: .58, metalness: 0 }),
  };
  M.panelFrame = std({ color: C('#2a2d31'), metalness: .8, roughness: .35 });
  M.cells = new T.MeshPhysicalMaterial({ map: cellsTex(), metalness: .25, roughness: .32, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.3 });
  M.led = { off: std({ color: C('#f3e3ee'), emissive: C('#ff2fb0'), emissiveIntensity: 0, roughness: .3 }) };   // the condo's pink grow bars
  // Indoor walls in the condo's lilac: the plaster scan gives relief and roughness only, its own colour is dropped.
  const relief = (name, rx, ry, color, o = {}) => { const m = pbr(name, rx, ry, { color: C(color), ...o }); m.map = null; return m; };
  M.room = relief('white_plaster_02', 2, 1.5, '#e4d7ee'); M.ceiling = relief('white_plaster_02', 3, 2, '#f1e9f2');
  M.cabinet = new T.MeshPhysicalMaterial({ color: C('#f6f2ee'), roughness: .38, clearcoat: .5, clearcoatRoughness: .25 }); M.counter = std({ color: C('#4f4a58'), roughness: .3, metalness: .1 }); M.brass = std({ color: C('#c9a36a'), metalness: .9, roughness: .3 }); M.pane = new T.MeshPhysicalMaterial({ color: C('#e4f1f0'), roughness: .03, transparent: true, opacity: .1, depthWrite: false, envMapIntensity: 1.4 });
  M.sill = std({ color: C('#8d9196'), metalness: .3, roughness: .62 }); M.lid = std({ color: C('#fbfbf8'), roughness: .38 });
  M.body = new T.MeshPhysicalMaterial({ color: C('#f2f4f3'), roughness: .42, clearcoat: .35, clearcoatRoughness: .3 }); M.navy = new T.MeshPhysicalMaterial({ color: C('#2a2f4a'), roughness: .5, clearcoat: .4, clearcoatRoughness: .35 });
  M.cooler = new T.MeshPhysicalMaterial({ color: C('#e9f6ff'), roughness: .45, clearcoat: .3 }); M.lid2 = std({ color: C('#7fb9d8'), roughness: .5 }); M.tape = std({ color: C('#efe3c2'), roughness: .9 }); M.wood = pbr('herringbone_parquet', .3, .3);
  M.dome = new T.MeshPhysicalMaterial({ color: C('#e6f7ff'), roughness: .04, transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.6 });
  M.water = new T.MeshPhysicalMaterial({ color: C('#58b6dc'), roughness: .05, transparent: true, opacity: .78, depthWrite: false });
  M.shell = new T.MeshPhysicalMaterial({ color: C('#eef8fb'), roughness: .08, transparent: true, opacity: .26, depthWrite: false, side: T.DoubleSide });
  M.hood = new T.MeshPhysicalMaterial({ color: C('#f4fbff'), roughness: .55, transparent: true, opacity: .13, depthWrite: false, side: T.FrontSide, clearcoat: 1, clearcoatRoughness: .15, envMapIntensity: .7 });   // frosted acrylic
  M.ring = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, depthWrite: false, toneMapped: false });
  M.sel = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, depthWrite: false, toneMapped: false });

  // Everything is laid out looking down +z, then the world is turned half round so the camera looks down -z, with +x on the right.
  const world = new T.Group(); world.rotation.y = Math.PI; world.updateMatrixWorld(); scene.add(world); const root = new T.Group(); world.add(root);
  const hitRoot = new T.Group(); hitRoot.rotation.y = Math.PI; hitRoot.updateMatrixWorld(); const W2 = v => v.clone().applyMatrix4(hitRoot.matrixWorld);
  const mesh = (g, m, x = 0, y = 0, z = 0, p = root, cast = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
  const box = (w, h, d, m, x, y, z, p, cast) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z, p, cast);
  const hits = [], hit = (kind, i, w, h, d, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d)); hitRoot.add(o); o.position.set(x, y, z); o.updateMatrixWorld(); o.userData = { kind, i }; hits.push(o); return o; };

  // ---- sky: gradient, sun disc and glow, drifting clouds, stars at night
  const skyU = { top: { value: C('#3f80cf') }, hor: { value: C('#cfe2ee') }, sunDir: { value: new T.Vector3(0, .5, 1).normalize() }, sunC: { value: C('#fff0d8') }, sunA: { value: 1 }, cloud: { value: .1 }, night: { value: 0 }, t: { value: 0 }, band: { value: C('#c4f0d9') }, bandA: { value: 0 }, emberC: { value: C('#ff6a3c') }, ember: { value: 0 }, emberDir: { value: new T.Vector2(.25, -1).normalize() }, moonDir: { value: MOON2.clone() }, moon2: { value: 0 }, drift: { value: 1 } };
  const sky = new T.Mesh(new T.SphereGeometry(1800, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top, hor, sunDir, sunC, band, emberC, moonDir; uniform float sunA, cloud, night, t, bandA, ember, moon2, drift; uniform vec2 emberDir; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n(p); p *= 2.03; a *= .5; } return s; }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.); vec3 c = mix(hor, top, pow(y, .5));
        c = mix(c, band, bandA * exp(-pow((d.y - .085) / .04, 2.)));
        c += emberC * ember * pow(max(dot(normalize(d.xz + vec2(1e-4)), emberDir), 0.), 9.) * exp(-max(d.y - .085, 0.) * 16.) * smoothstep(-.02, .07, d.y);   // just above the hills
        float sd = max(dot(d, sunDir), 0.); c += sunC * (smoothstep(.9994, .9997, sd) * 14. + pow(sd, 14.) * .35 + pow(sd, 3.) * .08) * sunA * (1. - cloud * .8);
        if (d.y > 0.) { vec2 uv = d.xz / (d.y + .12) * .9 + vec2(t * .006, t * .002) * drift; float k = smoothstep(.62 - cloud * .42, .95 - cloud * .25, fbm(uv)); vec3 cc = mix(vec3(1.05), hor * .92, .35 + cloud * .4) * (1. - night * .88); c = mix(c, cc, k * min(1., .3 + cloud) * smoothstep(0., .12, d.y)); }
        if (night > 0.) { vec2 g = floor(d.xz / (d.y + .25) * 260.); c += step(.9982, h(g)) * night * smoothstep(.04, .3, d.y) * (1. - cloud); }
        // the second moon: a mint-blue disc with a violet rim and soft seas, so it holds against a pastel sky, by day or night
        float ma = length(d - moonDir), R = .031, disc = 1. - smoothstep(R - .0012, R, ma), rim = smoothstep(R - .0065, R - .0015, ma);
        vec3 mt = normalize(cross(moonDir, vec3(0., 1., 0.))), mb = cross(mt, moonDir); vec2 mp = vec2(dot(d, mt), dot(d, mb)) / R;
        vec3 mc = mix(vec3(.54, .86, .92), vec3(.84, .98, 1.), smoothstep(.35, .7, n(mp * 2.2 + 3.))); mc = mix(mc, vec3(.4, .3, .64), rim);
        c = mix(c, mc, moon2 * disc); c += vec3(.55, .85, 1.) * moon2 * (1. - disc) * exp(-(ma - R) * 90.) * .22;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---- the land: one terrain mesh, hills behind the flats
  let LAND = null;
  { const g = new T.PlaneGeometry(4400, 2300, 120, 64); g.rotateX(-Math.PI / 2); g.translate(0, 0, 1160); const p = g.attributes.position, col = [], c = new T.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = groundY(x, z), hill = smooth(FLAT + 8, FLAT + 120, y), n = fbm(x / 60, z / 60); p.setY(i, y);
      c.set('#8e8a80').lerp(C('#5f7150'), n * .7).lerp(C('#7c8a5c'), hill).lerp(C('#a08c6a'), hill * smooth(.55, .8, n)).lerp(C('#6d7a59'), hill * smooth(.75, .35, n) * .6); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); M.land = std({ vertexColors: true, roughness: 1 }); LAND = mesh(g, M.land, 0, 0, 0, world, false); LAND.receiveShadow = false; }
  // the flats: low buildings, a taller line of towers, tree canopy and palms; houses on the hills; night lights over all of it
  const R = rnd(2026), lights = [], city = new T.Group(); world.add(city); const CITY = { float: [] };
  const inst = (geo, mat, n) => { const o = new T.InstancedMesh(geo, mat, n); o.castShadow = o.receiveShadow = false; city.add(o); return o; };
  // Window grids drawn by the shader from world position (no texture, one draw call): darker glass by day, a share of them lit at night.
  const winU = { uNight: { value: 0 }, uGlass: { value: C('#262f3a') } }, towerMat = std({ roughness: .82 });
  // With glow (the buildings that float in Limbo) the underside and the lowest few metres light up, so the gap under it reads.
  const winShader = (sh, glow = false) => { sh.uniforms.uNight = winU.uNight; sh.uniforms.uGlass = winU.uGlass;
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn; varying float vLow;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vWn = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal); vLow = position.y * length(instanceMatrix[1].xyz);');
    sh.fragmentShader = 'uniform float uNight; uniform vec3 uGlass; varying vec3 vWp; varying vec3 vWn; varying float vLow;\nfloat wh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  float wside = 1. - step(.5, abs(vWn.y)); vec2 wq = vec2(abs(vWn.x) > .5 ? vWp.z : vWp.x, vWp.y + 60.) / vec2(2.6, 3.3), wc = floor(wq), wf = fract(wq);
  float win = wside * step(.16, wf.x) * step(wf.x, .84) * step(.26, wf.y) * step(wf.y, .8), wlit = step(.64, wh(wc + floor(vWp.xz * .013)));
  diffuseColor.rgb = mix(diffuseColor.rgb, uGlass + .1 * wh(wc), win * .78);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += win * wlit * uNight * vec3(1., .8, .52) * 1.8;' + (glow ? '\n  totalEmissiveRadiance += vec3(1., .5, .74) * (pow(1. - clamp(vLow / 3.5, 0., 1.), 2.) * 1.8 + step(vLow, .05) * 2.2);' : '')); };
  towerMat.onBeforeCompile = sh => winShader(sh); const floatMat = std({ roughness: .82 }); floatMat.onBeforeCompile = sh => winShader(sh, true);
  { const unit = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), N = mobile ? 900 : 1400, b = inst(unit, towerMat, N), m = new T.Matrix4(), c = new T.Color(), tones = ['#d8cfbf', '#c4baa8', '#b7ad9c', '#e3dccf', '#9fa5a8', '#c9b79c', '#8e959a', '#b59f86', '#a7a092'];
    for (let i = 0; i < N; i++) { let z = 28 + R() ** 1.3 * 560, x = (R() - .5) * (z * 2.6 + 120), tower = z > 230 && Math.abs(z - 290) < 30 && R() < .45, w = tower ? 14 + R() * 18 : 7 + R() * 16, d = tower ? 14 + R() * 16 : 7 + R() * 14, h = tower ? 22 + R() * 48 : z < 90 ? 3 + R() * 7 : 4 + R() ** 2 * 13;
      const y = groundY(x, z), ry = (R() - .5) * .08; if (y > FLAT + 20) { i--; continue; } m.compose(V1.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S1.set(w, h, d)); b.setMatrixAt(i, m); if (!tower && z > 120 && z < 230 && h > 6 && w > 10 && (-x / z > -.34 && -x / z < -.04 || -x / z > .48 && -x / z < .58)) CITY.float.push({ i, x, y, z, w, h, d, ry, m: m.clone(), door: -x / z > 0 }); b.setColorAt(i, c.set(tones[i % tones.length]));
      for (let k = 0, nl = tower ? 18 : R() < .4 ? 2 : 0; k < nl; k++) lights.push(x + (R() - .5) * w, y + 2 + R() * (h - 3), z - d / 2 - .3, R() < .7 ? 1 : 0); }
    const trees = inst(new T.IcosahedronGeometry(1, 1), std({ roughness: 1, flatShading: true }), mobile ? 700 : 1100);
    for (let i = 0; i < trees.count; i++) { const z = 22 + R() ** 1.15 * 650, x = (R() - .5) * (z * 2.7 + 100), y = groundY(x, z), s = 2.5 + R() * 3.5; m.compose(V1.set(x, y + s * .7, z), Q.identity(), S1.set(s, s * .85, s)); trees.setMatrixAt(i, m); trees.setColorAt(i, c.set('#3f5a35').lerp(C('#6d7f45'), R() * .8)); }
    const fr = new Mk(), green = C('#3e5a34'); for (let f = 0; f < 9; f++) { fr.push(place(0, 0, 0, f * .698, 1.2 + (f % 2) * .35)); leaf(fr, { len: 4.2, wid: .75, curl: 1.4, fold: -.2, serr: .4, n: 8, c1: green, c2: C('#58704a') }); fr.pop(); }
    const NP = mobile ? 90 : 150, trunks = inst(new T.CylinderGeometry(.18, .32, 1, 5).translate(0, .5, 0), std({ color: C('#6e6253'), roughness: 1 }), NP), crowns = inst(fr.geo(), std({ vertexColors: true, side: T.DoubleSide, roughness: .9 }), NP);
    for (let i = 0; i < NP; i++) { const row = i % 3, z = [46, 92, 170][row] + R() * 6, x = (R() - .5) * (z * 2.4 + 80), y = groundY(x, z), h = 14 + R() * 12, lean = (R() - .5) * .08; m.compose(V1.set(x, y, z), Q.setFromEuler(E.set(lean, 0, lean)), S1.set(1, h, 1)); trunks.setMatrixAt(i, m); m.compose(V1.set(x + lean * h, y + h, z - lean * h), Q.setFromEuler(E.set(0, R() * 6, 0)), S1.set(1, 1, 1)); crowns.setMatrixAt(i, m); }
    CITY.b = b; CITY.trees = trees; CITY.crowns = crowns; CITY.trunks = trunks; CITY.unit = unit;
    const houses = inst(unit, std({ roughness: .9 }), mobile ? 260 : 420); CITY.houses = houses;
    for (let i = 0; i < houses.count; i++) { const z = 700 + R() * 700, x = (R() - .5) * (z * 2.3), y = groundY(x, z); if (y < FLAT + 30) { i--; continue; } const s = 6 + R() * 8; m.compose(V1.set(x, y - 1, z), Q.setFromEuler(E.set(0, R() * 3, 0)), S1.set(s, 4 + R() * 4, s * .8)); houses.setMatrixAt(i, m); houses.setColorAt(i, c.set(R() < .7 ? '#ece7de' : '#c9b49a')); lights.push(x, y + 3, z - s * .4 - .3, 1); }
    for (let gx = -900; gx <= 900; gx += 46) for (let z = 30; z < 400; z += 7 + R() * 5) { if (R() < .55) continue; const x = gx + (R() - .5) * 3; if (Math.abs(x) > z * 1.3 + 60) continue; lights.push(x, groundY(x, z) + 5, z, 0); }
    for (let z = 40; z < 400; z += 38) for (let x = -(z * 1.3 + 60); x < z * 1.3 + 60; x += 6 + R() * 6) lights.push(x, groundY(x, z) + 5, z, 0); }
  // the buildings that float in Limbo (the biggest few mid-distance ones in the kitchen window and the door glass) and the tower that hangs from the sky
  // (all in one instanced mesh, one draw call). The hanging tower is darker than the pastel sky behind it and has its roof mast
  // pointing down; it hangs in the top of the door glass, where the phone and the desk views both see it (see MOON2).
  { const big = (a, b) => b.h * b.w - a.h * a.w, door = CITY.float.filter(f => f.door).sort(big), win = CITY.float.filter(f => !f.door).sort(big); CITY.float = [0, 1, 2].flatMap(k => [door[k], win[k]]).filter(Boolean); } const floaters = inst(CITY.unit, floatMat, 8); floaters.count = 0; floaters.frustumCulled = false; ['#7fd1b0', '#b08ae6', '#f08fb7', '#7fc6dc', '#f3b37a', '#a98be0'].forEach((c, i) => floaters.setColorAt(i, C(c)));
  const HANG = (() => { const az = 23.2 * Math.PI / 180, r = 300; return { x: -Math.sin(az) * r, z: Math.cos(az) * r, y: 88, w: 12, h: 52, d: 12, mast: 10 }; })(), ZERO = new T.Matrix4().makeScale(0, 0, 0);
  const HANG_COL = C('#6f5f97'); floaters.setColorAt(6, HANG_COL); floaters.setColorAt(7, C('#4e4270'));
  const keepCol = o => o.instanceColor ? o.instanceColor.array.slice() : null; for (const k of ['b', 'trees', 'houses']) CITY[k + 'Col'] = keepCol(CITY[k]);
  const glowTex = (() => { const c = cvs(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const lightPts = (() => { const pos = [], col = [], warm = C('#ffcf8a'), cool = C('#e6f0ff'), sodium = C('#ffb357'); for (let i = 0; i < lights.length; i += 4) { pos.push(lights[i], lights[i + 1], lights[i + 2]); const c = lights[i + 3] ? (R() < .8 ? warm : cool) : sodium; col.push(c.r, c.g, c.b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const o = new T.Points(g, new T.PointsMaterial({ size: 3.2, map: glowTex, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false })); o.frustumCulled = false; world.add(o); return o; })();

  // ---- the home. We stand in the condo by the open sliding door, as condo-eco.js has it: indoors the shelf of pods under
  // pink grow bars by the kitchen window, the water maker with its tank by the door, the battery, and (once the box has come)
  // the cooler and the egg under glass on the battery. Out on the balcony: the panels and the hydropanel on the rail, the
  // neighbor's table, a potted plant, and the city beyond. Positions are in screen terms: X(s) is s metres right of the middle.
  const X = s => -s, D = 2.1, W = 2.75, RAIL = 2.05, RH = 1.08, CEIL = 2.62, IN = 3.6;
  const solid = (w, h, d, m, s, y, z, cast = true) => { const o = box(w, h, d, m, X(s), y, z, root, cast); hit(null, 0, w, h, d, X(s), y, z); return o; };
  { const f = mesh(new T.PlaneGeometry(5.2, IN), M.parquet, X(.25), .001, -IN / 2, root, false); f.rotation.x = -Math.PI / 2; }
  solid(5.2, .1, IN, M.ceiling, .25, CEIL + .05, -IN / 2, false); solid(.12, CEIL, IN, M.room, -2.2, CEIL / 2, -IN / 2, false); solid(.12, CEIL, IN, M.room, 2.72, CEIL / 2, -IN / 2, false);
  box(5.2, .08, .02, M.white, X(.25), .04, -.2, root, false);   // skirting along the front wall
  // the front wall: the kitchen window on the left, a pier, the sliding door on the right
  solid(.4, CEIL, .2, M.room, -2.0, CEIL / 2, -.1); solid(1.3, .95, .2, M.room, -1.15, .475, -.1); solid(1.3, CEIL - 2.1, .2, M.room, -1.15, (CEIL + 2.1) / 2, -.1);
  solid(.45, CEIL, .2, M.room, -.275, CEIL / 2, -.1); solid(2.0, CEIL - 2.3, .2, M.room, .95, (CEIL + 2.3) / 2, -.1); solid(.8, CEIL, .2, M.room, 2.35, CEIL / 2, -.1);
  for (const [w, h, s, y] of [[1.3, .05, -1.15, .95], [1.3, .05, -1.15, 2.1], [.05, 1.15, -1.8, 1.52], [.05, 1.15, -.5, 1.52], [.035, 1.15, -1.15, 1.52]]) box(w, h, .08, M.bronze, X(s), y, -.06);
  box(1.26, 1.1, .01, M.pane, X(-1.15), 1.52, -.06, root, false); box(1.4, .03, .16, M.white, X(-1.15), .94, -.25, root, false);
  for (const s of [-.05, 1.95]) box(.06, 2.3, .14, M.bronze, X(s), 1.15, -.04); box(2.06, .06, .14, M.bronze, X(.95), 2.3, -.04); box(2.04, .025, .22, M.sill, X(.95), .012, -.04, root, false);
  for (const [z, s] of [[-.03, 1.45], [-.12, 1.43]]) { box(.98, 2.24, .01, M.pane, X(s), 1.14, z, root, false); for (const e of [-.48, .48]) box(.035, 2.24, .035, M.bronze, X(s + e), 1.14, z); }
  // ---- the condo's own look (dream-morning.js, dream-condo.js, textures.js): lilac walls, the dark wallpaper with arcs on the
  // pier, pink-striped sheers either side of the kitchen window, white kitchen cabinets with a dark counter along the kitchen
  // wall, a pink pendant, and the hexagon runner on the floor.
  const art = (w, h, draw, rx = 1, ry = 1) => { const c = cvs(w, h); draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = maxAniso; return t; };
  const paperT = art(256, 256, (g, w) => { g.fillStyle = '#2b1f2b'; g.fillRect(0, 0, w, w); for (let row = -1; row < 4; row++) for (let col = -1; col < 4; col++) { const x = col * 96 + (row % 2) * 48, y = row * 80 + 52;
    for (let r = 40; r >= 16; r -= 8) { g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.strokeStyle = r % 16 === 8 ? '#a684c2' : '#a39e66'; g.lineWidth = r % 16 === 8 ? 6 : 3; g.stroke(); }
    g.strokeStyle = '#9d80bd'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 8, y + 30); g.lineTo(x - 8, y); g.arc(x, y, 8, Math.PI, 0); g.lineTo(x + 8, y + 30); g.stroke(); } }, 1.4, 5.2);
  const rugT = art(256, 256, (g, w) => { g.fillStyle = '#35202f'; g.fillRect(0, 0, w, w); const r = rnd(7);
    for (let y = -64; y < 320; y += 74) for (let x = -64; x < 320; x += 128) for (const dx of [0, 64]) { const cx = x + dx, cy = y + (dx ? 37 : 0), hexa = (rad, fill, line, lw) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
      hexa(36, null, '#9a9560', 4); hexa(28, null, '#b48fc0', 5); hexa(18, '#ead0e6', null); }
    for (let i = 0; i < 6000; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; g.fillRect(r() * w, r() * w, 1, 1); } }, 1, 3);
  const plasterRelief = (k, rx, ry) => { const e = tex('white_plaster_02', k), t = e.t.clone(); t.version = 0; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); if (e.ready) t.needsUpdate = true; else e.users.push(t); disposers.push(t); return t; };
  const paper = (w, h) => { const t = paperT.clone(); t.repeat.set(w / .34, h / .34); t.needsUpdate = true; disposers.push(t); return new T.MeshStandardMaterial({ map: t, normalMap: plasterRelief('nor', w / .6, h / .6), roughness: .82 }); };
  const sheer = (stripe) => new T.MeshPhysicalMaterial({ color: C(stripe ? '#efc0d3' : '#f6dbe6'), roughness: .9, sheen: 1, sheenColor: C('#ffe3ef'), transparent: true, opacity: stripe ? .95 : .82, side: T.DoubleSide, depthWrite: !!stripe });
  // the pier between the kitchen window and the door, and the strip right of the door, papered
  for (const [s, w] of [[-.275, .45], [2.35, .8]]) mesh(new T.PlaneGeometry(w, CEIL), paper(w, CEIL), X(s), CEIL / 2, -.201, root, false).rotation.y = Math.PI;
  // sheers either side of the kitchen window, each with three pink stripes, on a rod
  for (const s of [-1.9, -.58]) { mesh(new T.BoxGeometry(.26, 2.2, .02), sheer(false), X(s), 1.37, -.26, root, false); for (let i = 0; i < 3; i++) box(.05, 2.2, .026, sheer(true), X(s - .08 + i * .08), 1.37, -.262, root, false); }
  box(1.8, .025, .025, M.metal, X(-1.2), 2.5, -.27, root, false);
  // the kitchen run along the left wall: white doors, brass pulls, a dark counter, the papered splash above it
  { const K0 = -.75, K1 = -3.3, KS = -1.86, kz = (K0 + K1) / 2, kl = K0 - K1, kitchen = new T.Group(); root.add(kitchen);
    mesh(rbox(.6, .86, kl, .015), M.cabinet, X(KS), .43, kz, kitchen); mesh(rbox(.64, .04, kl + .02, .01), M.counter, X(KS), .88, kz, kitchen); hit(null, 0, .6, .9, kl, X(KS), .45, kz);
    for (let z = K0 - .3; z > K1 + .2; z -= .6) { box(.012, .8, .58, M.cabinet, X(KS + .301), .43, z, kitchen, false); box(.02, .14, .014, M.brass, X(KS + .32), .72, z + .2, kitchen, false); }
    mesh(new T.PlaneGeometry(kl, 1.4), paper(kl, 1.4), X(-2.135), 1.6, kz, kitchen, false).rotation.y = -Math.PI / 2;
    const bulb = std({ color: C('#fff3dc'), emissive: C('#ffe7c4'), emissiveIntensity: 1.4 }); mesh(new T.CylinderGeometry(.006, .006, .55, 5), M.metal, X(-1.75), CEIL - .28, -1.2, kitchen, false);
    mesh(new T.SphereGeometry(.1, 16, 12), bulb, X(-1.75), CEIL - .72, -1.2, kitchen, false); mesh(new T.ConeGeometry(.16, .13, 20, 1, true), std({ color: C('#f3c9da'), roughness: .5, side: T.DoubleSide }), X(-1.75), CEIL - .6, -1.2, kitchen, false); }
  // the hexagon runner, from the shelf back into the room
  { const rug = mesh(new T.PlaneGeometry(.92, 2.3), new T.MeshStandardMaterial({ map: rugT, roughness: 1 }), X(-1.0), .009, -1.85, root, false); rug.rotation.x = -Math.PI / 2; box(.95, .006, 2.33, std({ color: C('#2a1b30'), roughness: 1 }), X(-1.0), .003, -1.85, root, false); }
  // outdoors: the slab, the floor above, a side wall on the left, the glass rail
  box(W * 2, .2, D + .1, M.floor, 0, -.1, D / 2, root, false); hit(null, 0, W * 2, .3, IN + D, 0, -.15, (D - IN) / 2);
  solid(.22, 2.95, D + .2, M.wall, -2.9, 1.47, D / 2);
  box(W * 2 + .4, .26, D + .3, M.soffit, 0, 2.98, D / 2 + .05, root, false); box(W * 2 + .4, .34, .14, M.plaster, 0, 2.74, D + .12, root, false); hit(null, 0, W * 2 + .4, .7, D + .3, 0, 2.95, D / 2 + .05);
  { const posts = new T.InstancedMesh(new T.BoxGeometry(.05, RH, .05), M.steel, 9), panes = new T.InstancedMesh(new T.BoxGeometry(1, .92, .014), M.glass, 8), m = new T.Matrix4(); let p = 0, q = 0;
    for (let i = 0; i <= 4; i++) { const x = -W + i * W / 2; m.makeTranslation(x, RH / 2, RAIL); posts.setMatrixAt(p++, m); if (i < 4) { m.compose(V1.set(x + W / 4, .52, RAIL), Q.identity(), S1.set(W / 2 - .07, 1, 1)); panes.setMatrixAt(q++, m); } }
    for (let i = 1; i <= 4; i++) { const z = RAIL - i * D / 4.2; m.makeTranslation(-W, RH / 2, z); posts.setMatrixAt(p++, m); m.compose(V1.set(-W, .52, z + D / 8.4), Q.setFromEuler(E.set(0, Math.PI / 2, 0)), S1.set(D / 4.2 - .07, 1, 1)); panes.setMatrixAt(q++, m); }
    posts.castShadow = true; root.add(posts, panes); box(W * 2 + .06, .05, .07, M.steel, 0, RH, RAIL); box(.07, .05, D, M.steel, -W, RH, RAIL - D / 2 + .03); box(W * 2, .05, .07, M.metal, 0, .03, RAIL, root, false); }
  hit(null, 0, W * 2, .12, .2, 0, RH, RAIL); hit(null, 0, .2, RH, D, -W, RH / 2, D / 2);

  // ---- solar panels hung on the outside of the rail, angled up toward the sun; how many comes from the gifts
  const PW = 1.34, PD = .76, TILT = -1.1, panels = { frame: new T.InstancedMesh(new T.BoxGeometry(PW, .036, PD), M.panelFrame, 3), cells: new T.InstancedMesh(new T.PlaneGeometry(PW - .05, PD - .05).rotateX(-Math.PI / 2), M.cells, 3), arm: new T.InstancedMesh(new T.BoxGeometry(.03, .34, .03), M.metal, 6), n: -1 };
  for (const o of [panels.frame, panels.cells, panels.arm]) { o.castShadow = true; root.add(o); }
  const panelHits = [0, 1, 2].map(i => hit('panels', i, PW, .72, .5, 0, -9, 0));
  function setPanels(n) { if (panels.n === n) return; panels.n = n; const xs = [[0], [-.71, .71], [-1.42, 0, 1.42]][n - 1], m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(E.set(TILT, 0, 0));
    xs.forEach((x, i) => { const at = V1.set(x, RH - .36, RAIL + .2); m.compose(at, q, S1.set(1, 1, 1)); panels.frame.setMatrixAt(i, m); m.compose(V1.set(x, RH - .36, RAIL + .2).add(new T.Vector3(0, .019, 0).applyQuaternion(q)), q, S1.set(1, 1, 1)); panels.cells.setMatrixAt(i, m);
      for (const s of [-1, 1]) { m.compose(V1.set(x + s * .45, RH - .03, RAIL + .2), Q.setFromEuler(E.set(Math.PI / 2, 0, 0)), S1.set(1, 1.15, 1)); panels.arm.setMatrixAt(i * 2 + (s > 0), m); }
      panelHits[i].position.set(x, RH - .36, RAIL + .25); panelHits[i].updateMatrixWorld(); });
    for (let i = xs.length; i < 3; i++) { panelHits[i].position.y = -9; panelHits[i].updateMatrixWorld(); }
    panels.frame.count = panels.cells.count = n; panels.arm.count = n * 2; for (const o of [panels.frame, panels.cells, panels.arm]) { o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); } }

  // ---- the hydroponic shelf by the kitchen window: up to three tiers of four pods, a pink grow bar over each tier
  const PS = .29, SX = X(-1.15), SZ = -.43, ROW = .5, Y0 = .24, PODX = i => SX + PS * 1.5 - (i % 4) * PS, PODY = i => Y0 + Math.floor(i / 4) * ROW + .052;
  const shelf = { posts: new T.InstancedMesh(new T.BoxGeometry(.028, 1, .028).translate(0, .5, 0), M.white, 4), trays: new T.InstancedMesh(rbox(1.2, .085, .36, .02), M.tray, 3), lids: new T.InstancedMesh(rbox(1.16, .014, .32, .006), M.lid, 3), bars: new T.InstancedMesh(rbox(1.12, .024, .06, .01), M.led.off, 3), cups: new T.InstancedMesh(new T.CylinderGeometry(.05, .04, .06, 14, 1, true), M.cup, 12), rims: new T.InstancedMesh(new T.TorusGeometry(.05, .007, 5, 16).rotateX(Math.PI / 2), M.dark, 12), rows: 0 };
  shelf.top = box(1.26, .03, .04, M.white, SX, 1, SZ - .05); for (const k of ['posts', 'trays', 'lids', 'bars', 'cups', 'rims']) { shelf[k].castShadow = k !== 'bars'; shelf[k].receiveShadow = true; root.add(shelf[k]); }
  const growLights = [0, 1, 2].map(r => { const l = new T.PointLight(0xff8fd8, 0, .6, 1.4); /* reaches its own tier, not the floor (a glossy floor made a pink spark) */ l.position.set(SX, Y0 + r * ROW + .4, SZ - .08); root.add(l); return l; });
  const barHits = [0, 1, 2].map(r => hit('lights', r, 1.2, .12, .42, SX, -9, SZ));
  const podHits = Array.from({ length: 12 }, (_, i) => hit('pod', i, PS, .44, .4, PODX(i), PODY(i) + .17, SZ - .02));
  function setShelf(rows) { if (shelf.rows === rows) return; shelf.rows = rows; const m = new T.Matrix4(), H = Y0 + rows * ROW + .02;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => { m.compose(V1.set(SX + a * .6, 0, SZ + b * .17), Q.identity(), S1.set(1, H, 1)); shelf.posts.setMatrixAt(i, m); });
    for (let r = 0; r < 3; r++) { const y = Y0 + r * ROW; m.makeTranslation(SX, y, SZ); shelf.trays.setMatrixAt(r, m); m.makeTranslation(SX, y + .048, SZ); shelf.lids.setMatrixAt(r, m); m.makeTranslation(SX, y + .45, SZ - .06); shelf.bars.setMatrixAt(r, m); barHits[r].position.y = r < rows ? y + .45 : -9; barHits[r].updateMatrixWorld(); }
    for (let i = 0; i < 12; i++) { m.makeTranslation(PODX(i), PODY(i) - .02, SZ); shelf.cups.setMatrixAt(i, m); m.makeTranslation(PODX(i), PODY(i) + .008, SZ); shelf.rims.setMatrixAt(i, m); }
    shelf.trays.count = shelf.lids.count = shelf.bars.count = rows; shelf.cups.count = shelf.rims.count = rows * 4; for (const k of ['posts', 'trays', 'lids', 'bars', 'cups', 'rims']) { shelf[k].instanceMatrix.needsUpdate = true; shelf[k].computeBoundingSphere(); }
    shelf.top.position.y = H - .015; hood.scale.y = H + .08; hood.position.y = (H + .08) / 2; }
  // state rings at the pods: mint = empty, gold = ready, yellow = in flower, blue = thirsty
  const rings = new T.InstancedMesh(new T.RingGeometry(.06, .074, 28).rotateX(-Math.PI / 2), M.ring, 12); rings.renderOrder = 3; rings.castShadow = false; root.add(rings);
  // the clear hood: frosted acrylic with rounded edges
  const hood = mesh(rbox(1.32, 1, .48, .05), M.hood, SX, .5, SZ, root, false); hood.renderOrder = 2; hood.castShadow = false;
  // sensors: a stake in each planted pod once the sensors arrive
  const stakes = new T.InstancedMesh(new T.CylinderGeometry(.004, .004, .13).translate(0, .065, 0), M.steel, 12), leds = new T.InstancedMesh(new T.SphereGeometry(.007, 8, 6), std({ color: C('#123'), emissive: C('#38e0b0'), emissiveIntensity: 2.2 }), 12); root.add(stakes, leds);

  // ---- the water maker by the door, its tank on top; the battery beside it, by the door jamb
  const MX = X(-.27), MZ = -.45, MT = .52;
  mesh(rbox(.42, .5, .44, .025), M.body, MX, .25, MZ); mesh(rbox(.39, .014, .41, .005), M.dark, MX, .505, MZ); box(.44, .02, .46, M.dark, MX, .01, MZ, root, false);
  const grille = cvs(256, 192), gx = grille.getContext('2d'); gx.fillStyle = '#e4e8e7'; gx.fillRect(0, 0, 256, 192); gx.strokeStyle = '#b9c1c0'; gx.lineWidth = 3; gx.strokeRect(6, 6, 244, 180); for (let y = 22; y < 176; y += 11) { gx.fillStyle = '#7f8988'; gx.fillRect(22, y, 212, 5); gx.fillStyle = '#f7f9f9'; gx.fillRect(22, y + 5, 212, 2); }
  const gt = new T.CanvasTexture(grille); gt.colorSpace = T.SRGBColorSpace; mesh(new T.PlaneGeometry(.36, .26), std({ map: gt, roughness: .55 }), MX, .18, MZ - .222, root, false).rotation.y = Math.PI;
  const mk = lcd(256, 112); mesh(new T.PlaneGeometry(.22, .096), std({ map: mk.t, emissive: C('#fff'), emissiveMap: mk.t, emissiveIntensity: .9, roughness: .3 }), MX, .405, MZ - .222, root, false).rotation.y = Math.PI;
  mesh(new T.CylinderGeometry(.16, .16, .5, 32, 1, true), M.shell, MX, MT + .25, MZ, root, false).renderOrder = 2; mesh(new T.CylinderGeometry(.165, .165, .035, 32), std({ color: C('#7fb9d8'), roughness: .4 }), MX, MT + .5, MZ);
  const water = mesh(new T.CylinderGeometry(.148, .148, 1, 32), M.water, MX, MT, MZ, root, false); water.renderOrder = 1;
  for (let k = 1; k < 5; k++) mesh(new T.TorusGeometry(.161, .0025, 4, 32, 1).rotateX(Math.PI / 2).rotateY(1.2), M.dark, MX, MT + k * .1, MZ, root, false);
  const BX = X(.24), BZ = -.58, BH = .4, bat = lcd(256, 160), battery = new T.Group(); battery.position.set(BX, 0, BZ); battery.rotation.y = .22; root.add(battery);
  mesh(rbox(.5, BH - .02, .3, .03), M.navy, 0, BH / 2 + .01, 0, battery); mesh(rbox(.46, .02, .26, .008), M.dark, 0, .012, 0, battery); mesh(rbox(.3, .03, .045, .014), M.dark, 0, BH + .03, 0, battery);
  for (const s of [-1, 1]) mesh(rbox(.03, .045, .045, .01), M.dark, s * .135, BH + .01, 0, battery);
  mesh(new T.PlaneGeometry(.42, .26), std({ map: bat.t, emissive: C('#fff'), emissiveMap: bat.t, emissiveIntensity: 1, roughness: .3 }), 0, BH / 2 + .03, -.151, battery, false).rotation.y = Math.PI;
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(BX + .22, .1, BZ + .05), new T.Vector3(BX + .3, .02, BZ + .1), new T.Vector3(MX - .3, .02, MZ - .05), new T.Vector3(MX - .21, .08, MZ)]), 24, .007, 5), M.dark, 0, 0, 0, root, false);
  hit('maker', 0, .46, .52, .48, MX, .26, MZ); hit('tank', 0, .36, .54, .36, MX, MT + .27, MZ); hit('battery', 0, .52, BH + .06, .34, BX, (BH + .06) / 2, BZ);
  // the box with no label: the cooler by the door, and its egg under glass on top of the battery
  const cold = new T.Group(); root.add(cold); const cooler = new T.Group(); cooler.position.set(X(.8), 0, -.95); cooler.rotation.y = .3; cold.add(cooler);
  mesh(rbox(.36, .24, .26, .03), M.cooler, 0, .12, 0, cooler); mesh(rbox(.38, .05, .28, .02), M.lid2, 0, .265, 0, cooler); mesh(rbox(.16, .02, .04, .008), M.dark, 0, .3, 0, cooler); mesh(new T.PlaneGeometry(.14, .05), M.tape, 0, .14, -.131, cooler, false).rotation.y = Math.PI;
  const dome = new T.Group(); dome.position.set(BX, BH, BZ); cold.add(dome); mesh(new T.CylinderGeometry(.11, .12, .025, 28), M.wood, 0, .012, 0, dome);
  const egg = mesh(new T.SphereGeometry(.045, 18, 14).scale(1, 1.32, 1), std({ color: C('#fffdf4'), emissive: C('#fff3d0'), emissiveIntensity: .25, roughness: .35 }), 0, .085, 0, dome);
  mesh(new T.SphereGeometry(.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.5, 1), M.dome, 0, .025, 0, dome, false).renderOrder = 2;
  const boxHits = [hit('box', 0, .42, .32, .34, X(.8), -9, -.95), hit('box', 1, .26, .2, .26, BX, -9, BZ)];

  // ---- the neighbor's table out on the balcony: a bowl waiting for what they asked for
  const AX = X(.7), AZ = 1.15, table = new T.Group(); table.position.set(AX, 0, AZ); root.add(table);
  mesh(new T.CylinderGeometry(.28, .28, .025, 36), std({ color: C('#d9d2c4'), roughness: .35, metalness: .1 }), 0, .72, 0, table); mesh(new T.CylinderGeometry(.018, .022, .7, 10), M.metal, 0, .36, 0, table); mesh(new T.CylinderGeometry(.18, .2, .02, 28), M.metal, 0, .01, 0, table);
  mesh(new T.LatheGeometry([[.0, 0], [.05, 0], [.07, .01], [.095, .05], [.1, .065]].map(([x, y]) => new T.Vector2(x, y)), 28), std({ color: C('#f4efe4'), roughness: .3, side: T.DoubleSide }), .06, .733, .02, table);
  const note = mesh(new T.PlaneGeometry(.11, .08), std({ color: C('#fbf6e6'), roughness: .9, side: T.DoubleSide }), -.12, .736, -.05, table); note.rotation.set(-Math.PI / 2, 0, -.4);
  const askRing = mesh(new T.RingGeometry(.12, .14, 32).rotateX(-Math.PI / 2), M.ring.clone(), .06, .74, .02, table, false); askRing.material.color.set('#ffc23d');
  hit('ask', 0, .66, .95, .66, AX, .47, AZ);
  // the hydropanel, once it's given: hung on the side rail, facing in
  const hydro = new T.Group(); hydro.position.set(X(2.95), RH - .36, 1.05); hydro.rotation.y = -Math.PI / 2; root.add(hydro); const tilt = new T.Group(); tilt.rotation.x = TILT; hydro.add(tilt);
  mesh(rbox(1.0, .06, .6, .02), std({ color: C('#e9f2f2'), roughness: .35 }), 0, 0, 0, tilt);
  { const t = cvs(128, 64), x = t.getContext('2d'); x.fillStyle = '#163c4a'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#2c6c7c'; for (let i = 0; i < 8; i++) x.fillRect(4 + i * 15.5, 4, 12, 56); const tt = new T.CanvasTexture(t); tt.colorSpace = T.SRGBColorSpace; mesh(new T.PlaneGeometry(.92, .52).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ map: tt, clearcoat: 1, roughness: .3 }), 0, .031, 0, tilt, false); }
  const hydroHit = hit('hydro', 0, .7, .9, 1.1, X(2.95), -9, 1.05);
  // the sky, between the soffit and the hills: tap it (twice) to let the day run
  const dayHit = { userData: { kind: 'day', i: 0 } };

  // ---- scanned props, after the first frame: a big potted plant, a planter by the rail, a stool by the table
  let gone = false; const props = new T.Group(); root.add(props);
  import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => { const gl = new GLTFLoader();
    for (const [n, x, z, ry] of [['potted_plant_01', -1.95, 1.55, .4], ['planter_box_01', 1.55, 1.78, 0], ['metal_stool_02', -.15, 1.55, .3]]) gl.load(PROPS + n + '.glb', g => { if (gone) return; const o = g.scene; o.position.set(x, 0, z); o.rotation.y = ry; o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); props.add(o); }, undefined, () => {}); }).catch(() => {});

  // ---- weather in motion: rain beyond the rail (the floor above keeps the balcony dry), dust on the Santa Ana
  const streaks = (n, origin, size, color) => { const pos = [], e = [], r = rnd(n); for (let i = 0; i < n; i++) { const x = origin.x + r() * size.x, y = origin.y + r() * size.y, z = origin.z + r() * size.z; pos.push(x, y, z, x, y, z); e.push(0, 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('e', new T.Float32BufferAttribute(e, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, dir: { value: new T.Vector3(.12, -1, .04).normalize() }, speed: { value: 9 }, len: { value: .45 }, origin: { value: origin }, size: { value: size }, color: { value: C(color) }, alpha: { value: 0 } },
      vertexShader: 'attribute float e; uniform float t, speed, len; uniform vec3 dir, origin, size; void main(){ vec3 p = origin + mod(position - origin + dir * speed * t, size); p -= dir * len * e; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
      fragmentShader: 'uniform vec3 color; uniform float alpha; void main(){ gl_FragColor = vec4(color, alpha); }' });
    const o = new T.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 4; world.add(o); return o; };
  const rain = streaks(mobile ? 900 : 1500, new T.Vector3(-12, -14, RAIL + .35), new T.Vector3(24, 18, 26), '#dfe9f2'), dust = streaks(mobile ? 140 : 240, new T.Vector3(-16, -3, RAIL + .5), new T.Vector3(32, 6, 22), '#ffe9cc');
  dust.material.uniforms.dir.value.set(1, -.03, .12).normalize(); dust.material.uniforms.speed.value = 16; dust.material.uniforms.len.value = 1.4;

  // ---- light: the sun (with the one shadow map), sky fill, the room's lamp behind us at night, and the sky as reflections
  const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: .5, far: 36 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.target.position.set(0, .5, 0); scene.add(sun, sun.target); const rimL = new T.DirectionalLight(0xffffff, .5); rimL.position.set(-1.5, .25, -6); scene.add(rimL);   // the sky through the door, along the edges of the pots
  const hemi = new T.HemisphereLight(0xcfe2ee, 0x8a7d6e, 1); scene.add(hemi); const lamp = new T.PointLight(0xffe0bc, 0, 8, 1.2); lamp.position.set(.2, 2.35, 1.7);   // the room's ceiling light, behind us scene.add(lamp);
  const pmrem = new T.PMREMGenerator(renderer), envScene = new T.Scene(), envSky = new T.Mesh(sky.geometry, sky.material); envScene.add(envSky); let envRT = null, envKey = '';

  // ---- state from the save
  let lastType = matchMedia('(pointer:fine)').matches ? 'mouse' : 'touch', s = null, f = null, wx = 'clear', sunA = null, night = 0, lightsTo = 0, lightsNow = 0, levelB = 0, levelT = 0, wantB = 0, wantT = 0, sing = -1, focus = -1, hover = null, tagUntil = 0, seen = true, raf = 0;
  let limbo = false, depth = 0, tinted = false;
  const plants = Array.from({ length: 12 }, () => ({ mesh: null, sig: '', hop: 0 })), look = { top: C('#000'), hor: C('#000'), fog: C('#000') };
  const LIGHT = { off: 0, dim: .45, full: 1 };
  function drawBattery() { const { x } = bat, p = clamp(s.charge / G.gear(s).cell), lit = Math.ceil(p * 4 - .08); x.fillStyle = '#1f2338'; x.fillRect(0, 0, 256, 160); x.strokeStyle = '#3c4363'; x.lineWidth = 4; x.strokeRect(6, 6, 244, 148);
    for (let i = 0; i < 4; i++) { x.fillStyle = i < lit ? '#b9f27a' : '#363c58'; x.fillRect(22 + i * 46, 96, 38, 40); } x.fillStyle = '#eef2ff'; x.font = '700 42px "Inter Tight",system-ui,sans-serif'; x.textBaseline = 'middle'; x.fillText(`${Math.round(p * 100)}%`, 22, 48);
    x.font = '500 20px "Inter Tight",system-ui,sans-serif'; x.fillStyle = '#9aa3c6'; x.fillText(`${n2(s.charge)} kWh`, 140, 50); x.strokeStyle = '#9aa3c6'; x.lineWidth = 3; x.beginPath(); x.arc(220, 116, 13, -1.1, 4.2); x.moveTo(220, 99); x.lineTo(220, 113); x.stroke(); bat.t.needsUpdate = true; }
  function drawMaker() { const { x } = mk; x.fillStyle = '#0d1a20'; x.fillRect(0, 0, 256, 112); x.fillStyle = '#7fd8f2'; x.beginPath(); x.moveTo(34, 22); x.bezierCurveTo(52, 46, 56, 56, 56, 66); x.arc(34, 66, 22, 0, Math.PI); x.bezierCurveTo(12, 56, 16, 46, 34, 22); x.fill();
    x.font = '700 44px "Inter Tight",system-ui,sans-serif'; x.textBaseline = 'middle'; x.fillStyle = '#e8f7fb'; x.fillText(`${n2(s.make)} L`, 76, 50); x.font = '500 20px "Inter Tight",system-ui,sans-serif'; x.fillStyle = '#8fb6c2'; x.fillText(s.make ? 'from the air today' : 'resting', 76, 88); mk.t.needsUpdate = true; }   // [ph]

  function update(next) {
    poke(900);
    const was = s; s = next; f = G.forecast(s); const g = G.gear(s);
    setPanels(g.watts / 400); setShelf(g.pods / 4); hood.visible = g.hood; hydro.visible = g.hydro; hydroHit.position.y = g.hydro ? RH - .36 : -9; hydroHit.updateMatrixWorld();
    const box3 = G.hasBox(s); cold.visible = box3; boxHits[0].position.y = box3 ? .16 : -9; boxHits[1].position.y = box3 ? BH + .12 : -9; for (const h of boxHits) h.updateMatrixWorld();
    if (!was || was.charge !== s.charge || G.gear(was).cell !== g.cell) drawBattery(); if (!was || was.make !== s.make) drawMaker();
    wantB = clamp(s.charge / g.cell); wantT = clamp(s.tank / g.tank); lightsTo = LIGHT[s.lights] ?? 0; askRing.visible = G.canGive(s); note.visible = !!G.ask(s);
    const m = new T.Matrix4(); let nr = 0, ns = 0;
    for (let i = 0; i < 12; i++) {
      const p = i < g.pods ? s.pods[i] : null, pl = plants[i], c = p && CROPS[p.crop], u = p ? clamp(p.age / c.days) : 0, ripe = G.ripe(p), bloom = G.needsBuzz(p), q = Math.round(u * 12) / 12;
      const sig = p ? `${p.crop}:${q}:${bloom ? 'b' : ''}${p.set ? 's' : ''}${p.dry ? 'd' : ''}` : '';
      if (pl.sig !== sig) { pl.sig = sig; if (pl.mesh) { root.remove(pl.mesh); pl.mesh.geometry.dispose(); pl.mesh = null; }
        if (p) { pl.mesh = mesh(plantGeo(p.crop, q, { bloom, set: p.set, dry: p.dry, seed: i + 1 }), M.plant, PODX(i), PODY(i), SZ); pl.mesh.rotation.y = i * 1.7; pl.base = (.45 + .55 * q) * 1.22; pl.mesh.scale.setScalar(pl.base); } }
      podHits[i].position.y = i < g.pods ? PODY(i) + .16 : -9; podHits[i].updateMatrixWorld();
      if (i < g.pods && (!p || ripe || bloom || p.dry)) { m.makeTranslation(PODX(i), PODY(i) + .012, SZ); rings.setMatrixAt(nr, m); rings.setColorAt(nr++, C(!p ? '#7dffc4' : ripe ? '#ffc23d' : bloom ? '#fff06a' : '#8fd3ff')); }
      if (g.ears && p) { m.makeTranslation(PODX(i) + .035, PODY(i) - .01, SZ - .03); stakes.setMatrixAt(ns, m); m.makeTranslation(PODX(i) + .035, PODY(i) + .125, SZ - .03); leds.setMatrixAt(ns++, m); }
    }
    rings.count = nr; rings.instanceMatrix.needsUpdate = true; if (rings.instanceColor) rings.instanceColor.needsUpdate = true; rings.computeBoundingSphere();
    stakes.count = leds.count = ns; stakes.instanceMatrix.needsUpdate = leds.instanceMatrix.needsUpdate = true; stakes.computeBoundingSphere(); leds.computeBoundingSphere();
    if (f.weather !== wx || !envRT) { wx = f.weather; weather(); }
    if (hover) showTag(hover, false);
  }

  // ---- Limbo: pastel city, the odd things placed by depth (days gardened in Limbo)
  const PASTEL = { b: ['#b9e2cf', '#f2c2d2', '#d2b9ef', '#f4e2c2', '#f4cdb8', '#bfe0e6', '#e3c8ea'], trees: ['#93c6a8', '#a9d2b2', '#b9d3a2'], houses: ['#f2dbe8', '#d9c6ee', '#d3ecdf'] };
  function tint(on) { if (tinted === on) return; tinted = on; const c = new T.Color();
    for (const k of ['b', 'trees', 'houses']) { const o = CITY[k]; if (!o.instanceColor) continue; if (on) for (let i = 0; i < o.count; i++) o.setColorAt(i, c.set(PASTEL[k][i % PASTEL[k].length])); else o.instanceColor.array.set(CITY[k + 'Col']); o.instanceColor.needsUpdate = true; }
    CITY.crowns.material.color.set(on ? '#d6eadc' : '#ffffff'); CITY.trunks.material.color.set(on ? '#e3d3d6' : '#6e6253'); }
  function setLimbo(on, d = 0) { on = !!on; d = Math.max(0, d | 0); if (on === limbo && d === depth) return; limbo = on; depth = d; tint(on); placeFloaters(clock, true); weather(); poke(900); }
  // A few buildings lift 26 to 44 m (eight to thirteen storeys) and turn (from day 6), one tower hangs from the sky (from day 18);
  // reduced motion holds them still. Half float in the kitchen window, half in the door glass, so phone and desk both see some.
  const FM = new T.Matrix4(), FLOAT = a => 26 + 18 * a; let floatN = 0; function placeFloaters(t, hide = false) {
    const a = limbo ? clamp((depth - 6) / 10) : 0, still = calm.matches; let n = 0;
    CITY.float.forEach((f, k) => { const on = a > 0 && k < Math.ceil(a * CITY.float.length); if (hide) CITY.b.setMatrixAt(f.i, on ? ZERO : f.m); if (!on) return;
      const lift = FLOAT(a) + (still ? 0 : 2.5 * Math.sin(t * .22 + k * 1.7)), turn = f.ry + (still ? .3 * k : t * .035 * (k % 2 ? 1 : -1)) * a;   // several storeys clear of the roofs round it
      FM.compose(V1.set(f.x, f.y + lift, f.z), Q.setFromEuler(E.set(0, turn, 0)), S1.set(f.w, f.h, f.d)); floaters.setMatrixAt(n++, FM); });
    if (limbo && depth >= 18) { const y = HANG.y + (still ? 0 : Math.sin(t * .15) * 2); Q.setFromEuler(E.set(Math.PI, still ? .4 : t * .02, 0));
      for (floatN = n; n < 6; n++) floaters.setMatrixAt(n, ZERO); FM.compose(V1.set(HANG.x, y, HANG.z), Q, S1.set(HANG.w, HANG.h, HANG.d)); floaters.setMatrixAt(n++, FM);
      FM.compose(V1.set(HANG.x, y - HANG.h, HANG.z), Q, S1.set(1.2, HANG.mast, 1.2)); floaters.setMatrixAt(n++, FM); }
    else floatN = n; floaters.count = n; floaters.instanceMatrix.needsUpdate = true; if (hide) CITY.b.instanceMatrix.needsUpdate = true; }
  // ---- the hour and the weather: sky, fog, lights, reflections
  function weather() {
    const L = LOOK[wx], a = sunA ?? 2.15, up = Math.sin(a), day = clamp(up * 2.4) * (1 - night), dusk = clamp(1 - up * 2.6) * (1 - night) * clamp(up * 8 + .6);
    const P = limbo ? { top: C(LIMBO[wx].top), hor: C(LIMBO[wx].hor), fog: L.rain || L.cloud > .9 ? LIMBO.fogWet : LIMBO.fog, dusk: LIMBO.dusk, night: LIMBO.night } : { top: C(L.top), hor: C(L.hor), fog: C(L.fog), dusk: DUSK, night: NIGHT };
    look.top.copy(P.top).lerp(P.dusk.top, dusk * .55).lerp(P.night.top, night); look.hor.copy(P.hor).lerp(P.dusk.hor, dusk * .6 * (1 - L.cloud * .6)).lerp(P.night.hor, night); look.fog.copy(P.fog).lerp(P.dusk.hor, dusk * .35 * (1 - L.cloud * .6)).lerp(P.night.fog, night);
    skyU.top.value.copy(look.top); skyU.hor.value.copy(look.hor); skyU.cloud.value = L.cloud; skyU.night.value = night; skyU.sunA.value = day * (1 - L.cloud * .9) + dusk * .4;
    const elev = Math.max(-.15, up) * .95, dir = skyU.sunDir.value.set(Math.cos(a) * .85, elev, -.42).normalize(); skyU.sunC.value.copy(limbo ? LIMBO.sun : C(L.sunC)).lerp(C(limbo ? '#ffc2b8' : '#ffb070'), dusk); skyU.bandA.value = limbo ? .5 * (1 - night) * (1 - L.cloud * .5) : 0; skyU.ember.value = limbo ? .3 + .3 * night : 0; skyU.moon2.value = limbo ? clamp((depth - 10) / 6) * .9 : 0; skyU.drift.value = limbo && depth >= 1 ? -1.6 : 1;
    scene.fog.color.copy(look.fog); scene.fog.density = mix(L.dens, Math.max(L.dens, .0022), night);
    sun.position.copy(sun.target.position).addScaledVector(dir, 16); sun.intensity = L.sun * day * (limbo ? .85 : 1); sun.color.copy(skyU.sunC.value); sun.castShadow = sun.intensity > .05;
    hemi.intensity = L.hemi * (.18 + .82 * clamp(up * 3 + .3)) * (1 - night * .82); hemi.color.copy(look.top).lerp(C('#ffffff'), limbo ? .8 : .45); hemi.groundColor.set(wx === 'santa' ? '#9a7e60' : '#857a6c').multiplyScalar(1 - night * .7);
    rimL.color.copy(look.hor); rimL.intensity = .3 + .5 * day; lamp.intensity = 1.3 + night * 1.8; winU.uNight.value = limbo ? 0 : clamp(night + dusk * .35); winU.uGlass.value.set(limbo ? '#7d7499' : '#262f3a'); M.floor.roughness = L.rain ? .5 : 1; M.floor.envMapIntensity = L.rain ? 1.6 : 1; lightPts.material.opacity = limbo ? 0 : clamp(night * 1.15 + dusk * .25 + (L.cloud > .9 ? .12 : 0)) * (wx === 'marine' ? .55 : 1);   // the grid is down in Limbo
    renderer.toneMappingExposure = .92 + night * .35 + (L.cloud > .9 ? .08 : 0) - (limbo ? .08 : 0);
    M.land.color.set(limbo ? '#ffe6f4' : wx === 'santa' ? '#e8cfae' : '#ffffff'); M.land.emissive.set(limbo ? '#2a1f33' : '#000000'); rain.material.uniforms.alpha.value = L.rain ? (limbo ? .3 : .38) : 0; rain.material.uniforms.speed.value = limbo ? 4.2 : 9; rain.material.uniforms.color.value.set(limbo ? '#f7e9f3' : '#dfe9f2'); rain.visible = !!L.rain; dust.material.uniforms.alpha.value = L.wind ? .22 : 0; dust.visible = !!L.wind;
    scene.environmentIntensity = .35 + .65 * clamp(up * 3) * (1 - night * .85);
    const key = wx + (limbo ? ':limbo' : ''); if (key !== envKey) { envKey = key; const keep = [skyU.night.value, skyU.sunA.value]; skyU.night.value = 0; skyU.sunA.value = .3; envRT?.dispose(); envRT = pmrem.fromScene(envScene, .04); scene.environment = envRT.texture; [skyU.night.value, skyU.sunA.value] = keep; }
  }

  // ---- camera: standing in the room by the door, a little drag to look around. On a narrow screen it stands closer to the
  // shelf so each pot is a thumb wide (44 px or more); on a wide one it steps back to take in the door and the balcony.
  // (World x is screen right; world z runs back into the room.)
  const EYE = [new T.Vector3(-.92, 1.6, 2.45), new T.Vector3(-.42, 1.5, 2.6)], AIM = [new T.Vector3(-.72, .9, -.45), new T.Vector3(-.44, .62, -.5)], HFOV = [57, 66];
  const eye = new T.Vector3(), aim = new T.Vector3(); let base = new T.Spherical(), yaw = 0, pitch = 0, w0 = 0, h0 = 0;
  function frame() { const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return; if (w !== w0 || h !== h0) { w0 = w; h0 = h; renderer.setSize(w, h, false); comp?.setSize(w, h, false); const t = clamp((w - 400) / 200), hf = mix(HFOV[0], HFOV[1], t); eye.lerpVectors(EYE[0], EYE[1], t); aim.lerpVectors(AIM[0], AIM[1], t); base = new T.Spherical().setFromVector3(aim.clone().sub(eye)); rackKey = ''; poke(); camera.aspect = w / h; camera.fov = clamp(2 * Math.atan(Math.tan(hf / 2 * Math.PI / 180) / camera.aspect) * 180 / Math.PI, 48, 78); camera.updateProjectionMatrix(); } }
  function aimCam(t) { const sp = base.clone(); sp.theta += yaw + (calm.matches ? 0 : Math.sin(t * .00021) * .006); sp.phi -= pitch + (calm.matches ? 0 : Math.sin(t * .00017) * .004); camera.position.copy(eye); camera.lookAt(new T.Vector3().setFromSpherical(sp).add(eye)); }

  // ---- what's under the finger
  const ray = new T.Raycaster(), ndc = new T.Vector2(); let rackKey = '', hot = 0; const poke = (ms = 700) => { hot = Math.max(hot, performance.now() + ms); };
  function under(cx, cy) { const r = cv.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); const got = ray.intersectObjects(hits, false)[0];
    if (got) return got.object.userData.kind ? got.object.userData : null; return ray.ray.direction.y > .12 && !onLand(ray.ray) ? dayHit.userData : null; }
  // The day only runs from open sky: above the hills, below the floor above (walls, ceilings and frames are null boxes).
  const LP = new T.Vector3(); function onLand(r) { for (let d = 60; d < 1700; d += 40) { LP.copy(r.direction).multiplyScalar(d).add(r.origin); if (LP.y < groundY(-LP.x, -LP.z) + 4) return true; } return false; }
  // Changes that are hard to see coming ask first: the day (everywhere), and on touch the lights and the water maker, whose
  // label says what the next tap will do. A second tap within 4 s does it.
  let armed = { key: '', t: 0 }; const isArmed = o => armed.key === o.kind + o.i && performance.now() - armed.t < 4000;
  const NEXT_LIGHT = { off: 'dim', dim: 'full', full: 'off' };
  function say(o) {   // [ph] every line here is a placeholder for Astra. A mouse clicks, a finger taps.
    const { kind, i } = o, g = G.gear(s), v = lastType === 'mouse' ? 'click' : 'tap', V = v[0].toUpperCase() + v.slice(1);
    if (kind === 'pod') { const p = s.pods[i], c = p && CROPS[p.crop]; return !p ? `Empty pot · ${v} to plant` : G.ripe(p) ? `${c.name} · ready, ${v} to pick` : G.needsBuzz(p) ? `${c.name} in flower · ${v} to buzz` : `${c.name} · ${many(G.left(p), 'day')} left${p.dry ? ', thirsty' : ''}`; }
    const again = isArmed(o) ? `${v} again` : v;
    if (kind === 'lights') return `Grow lights: ${LIGHTS[s.lights].name} · ${again} for ${LIGHTS[NEXT_LIGHT[s.lights]].name}`;
    if (kind === 'maker') return s.make >= G.MAKER_MAX ? `Water from air: ${n2(s.make)} L, the most · ${again} to turn it off` : `Water from air: ${n2(s.make)} L · ${again} for ${n2(s.make + G.STEP)} L`;
    if (kind === 'tank') return `Tank ${n2(s.tank)} of ${g.tank} L · tonight ${n2(f.tank)}`;
    if (kind === 'battery') return `Battery ${n2(s.charge)} of ${g.cell} kWh · tonight ${n2(f.charge)}`;
    if (kind === 'panels') return `${g.watts} W of panels · ${n2(f.sun)} kWh today`;
    if (kind === 'hydro') return `Hydropanel · ${n2(f.hydro)} L today`;
    if (kind === 'ask') { const a = G.ask(s); return a ? G.canGive(s) ? `${a.who} · hand it over` : `${a.who} is asking` : 'Nobody waiting'; }
    if (kind === 'box') return 'The box with no label';
    if (kind === 'day') return api.busy() ? 'The day is running' : isArmed(o) ? `${V} again to let day ${s.day} run` : `Day ${s.day} · ${v} the sky twice to let it run`;
    return '';
  }
  const centerOf = o => o.kind === 'day' ? null : (o.kind === 'pod' ? podHits : hits.filter(h => h.userData.kind === o.kind))[o.kind === 'pod' ? o.i : Math.min(o.i, hits.filter(h => h.userData.kind === o.kind).length - 1)];
  const P2 = new T.Vector3(); function toScreen(v) { P2.copy(v).project(camera); return { x: (P2.x * .5 + .5) * w0, y: (-P2.y * .5 + .5) * h0, behind: P2.z > 1 }; }
  const sel = mesh(new T.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), M.sel, 0, -9, 0, root, false); sel.renderOrder = 5;
  function showTag(o, flash = true, at = null) { if (!o) { tag.classList.remove('on'); sel.visible = false; return; } tag.textContent = say(o); tag.dataset.k = o.kind; tag.classList.add('on'); tag._o = o; tag._at = at; if (flash) tagUntil = performance.now() + 1800; }
  const half = () => Math.min(w0 / 2, tag.offsetWidth / 2 + 8);
  const top = () => (container.querySelector('.askline')?.offsetHeight ? 96 : 40);   // keep labels clear of the ask strip on phones
  function placeTag() { const o = tag._o; if (!o || !tag.classList.contains('on')) { sel.visible = false; return; } const h = centerOf(o);
    if (h) { const b = h.geometry.parameters; sel.visible = true; sel.position.set(h.position.x, h.position.y - b.height / 2 + .006, h.position.z); sel.scale.setScalar(Math.max(b.width, b.depth) * .55); const p = toScreen(W2(new T.Vector3(h.position.x, h.position.y + b.height / 2, h.position.z))); tag.style.transform = `translate(${clamp(p.x, half(), w0 - half())}px,${clamp(p.y - 6, top(), h0)}px)`; }
    else { sel.visible = false; const p = tag._at ?? { x: w0 / 2, y: 60 }; tag.style.transform = `translate(${clamp(p.x, half(), w0 - half())}px,${clamp(p.y - 10, top(), h0)}px)`; } }

  // Walls hide a point; the tap zones round the pots and switches don't.
  function seenAt(v) { frame(); aimCam(performance.now()); camera.updateMatrixWorld(); const p = toScreen(v); if (p.behind || p.x < 0 || p.y < 0 || p.x > w0 || p.y > h0) return null;
    ndc.set(p.x / w0 * 2 - 1, -p.y / h0 * 2 + 1); ray.setFromCamera(ndc, camera); const got = ray.intersectObjects(hits, false).find(h => !h.object.userData.kind); if (got && got.distance < camera.position.distanceTo(v)) return null; const r = cv.getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; }

  // ---- the finish: parquet that mirrors the door and the shelf, light under the pendant, glow and grade. Where the effects can't load, the plain picture stays.
  const finish = makeLook({ renderer, scene, mobile, still: calm.matches }), Q0 = new URLSearchParams(location.search); let comp = null, mirrorAt = 0; finish.floor({ x: .25, z: IN / 2, w: 5.2, d: IN - .06, y: .001, strength: .5, blur: 1.4, rough: .5, tint: '#ffeede', far: .05 });
  const pool = finish.beams([[-1.75, CEIL - .78, 1.2]], { color: '#ffdcb0', opacity: .06, r0: .08, r1: .5, length: .95, haze: .05, near: [.9, 2] });
  if (Q0.get('fx') !== '0') import('postprocessing').then(P => { if (gone) return; const c = new P.EffectComposer(renderer, { frameBufferType: T.HalfFloatType, multisampling: mobile ? 0 : 4 }); c.addPass(new P.RenderPass(scene, camera)); renderer.toneMapping = T.NoToneMapping;
    c.addPass(new P.EffectPass(camera, new P.BloomEffect({ intensity: .3, luminanceThreshold: 1.1, luminanceSmoothing: .25, mipmapBlur: true, radius: .65, resolutionScale: mobile ? .4 : .5 }), new P.ToneMappingEffect({ mode: P.ToneMappingMode.ACES_FILMIC }), new P.VignetteEffect({ darkness: .3, offset: .3 }), finish.grade(P, 'mall', { amount: .5 }))); comp = c; if (w0) c.setSize(w0, h0, false); poke(); }).catch(() => {});
  // At rest the loop runs at about 20 frames a second on purpose, so the mirror is only refreshed once a second then (or look.js would take it for a slow device).
  function draw(now = performance.now(), moving = true) { if (pool) pool.material.uniforms.uOp.value = .05 + night * .15; if (moving || now - mirrorAt > 1050) { finish.draw(camera, Math.min(.05, (now - mirrorAt) / 1000)); mirrorAt = now; } comp ? comp.render() : renderer.render(scene, camera); }

  // ---- pointer: tap acts, drag looks, mouse hovers
  let down = null; const pt = e => ({ x: e.clientX, y: e.clientY });
  const onDown = e => { poke(); lastType = e.pointerType || lastType; if (e.button > 0) return; down = { ...pt(e), id: e.pointerId, yaw, pitch, moved: false, type: e.pointerType }; };
  const onMove = e => { poke(); if (down && down.id === e.pointerId) { const dx = e.clientX - down.x, dy = e.clientY - down.y; if (!down.moved && Math.hypot(dx, dy) > 7) { down.moved = true; cv.setPointerCapture?.(e.pointerId); cv.classList.add('drag'); } if (down.moved) { yaw = clamp(down.yaw + dx * .0035, -.5, .5); if (down.type === 'mouse') pitch = clamp(down.pitch - dy * .0025, -.14, .16); } return; }
    if (e.pointerType === 'mouse') { lastType = 'mouse'; const o = under(e.clientX, e.clientY); cv.style.cursor = o ? 'pointer' : ''; const r = cv.getBoundingClientRect(); if (o?.kind !== hover?.kind || o?.i !== hover?.i) { hover = o; showTag(o, false, o?.kind === 'day' ? { x: e.clientX - r.left, y: e.clientY - r.top } : null); } } };
  // The action waits for the click that follows pointerup: a sheet opened on pointerup would catch that click on its backdrop and close.
  let dragged = false;
  const onUp = e => { if (!down || down.id !== e.pointerId) return; dragged = down.moved; down = null; cv.classList.remove('drag'); };
  const onClick = e => { poke(); if (dragged) { dragged = false; return; } const type = e.pointerType || lastType; lastType = type; const o = under(e.clientX, e.clientY), r = cv.getBoundingClientRect(), at = { x: e.clientX - r.left, y: e.clientY - r.top }; if (!o) { armed.key = ''; showTag(null); return; }
    if (o.kind === 'day' && api.busy()) return; const ask = o.kind === 'day' || type !== 'mouse' && (o.kind === 'lights' || o.kind === 'maker');
    if (ask && !isArmed(o)) { armed = { key: o.kind + o.i, t: performance.now() }; showTag(o, true, o.kind === 'day' ? at : null); return; }
    if (o.kind === 'day') { armed.key = ''; showTag(null); api.act('day'); return; }
    armed = ask ? { key: o.kind + o.i, t: performance.now() } : { key: '', t: 0 }; api.act(o.kind, o.i); if (type !== 'mouse' || ask) showTag(o, true); };
  const onLeave = () => { if (!down) { hover = null; showTag(null); cv.style.cursor = ''; } };
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('click', onClick); cv.addEventListener('pointercancel', () => { down = null; cv.classList.remove('drag'); }); cv.addEventListener('pointerleave', onLeave);
  cv.addEventListener('contextmenu', e => e.preventDefault());

  // ---- keyboard: the pod buttons sit over their pots, so Tab walks the shelf and Enter does what a tap does
  const rack = api.rack;
  const onFocus = e => { const b = e.target.closest?.('[data-pod]'); focus = b ? +b.dataset.pod : -1; if (b) showTag({ kind: 'pod', i: focus }, false); }, onBlur = () => { focus = -1; if (!hover) showTag(null); };
  rack?.addEventListener('focusin', onFocus); rack?.addEventListener('focusout', onBlur);
  function placeRack() { if (!rack) return; const key = `${w0}x${h0}:${yaw.toFixed(3)}:${pitch.toFixed(3)}:${shelf.rows}`; if (key === rackKey) return; rackKey = key; for (const b of rack.querySelectorAll('[data-pod]')) { const h = podHits[+b.dataset.pod], p = toScreen(W2(h.position)); b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; } }

  // ---- the loop
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(container);
  const ro = new ResizeObserver(() => frame()); ro.observe(container);
  let last = performance.now(), clock = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop); if (!seen || document.hidden) { last = now; return; }
    // Full speed while something moves (rain, dust, a drag, a light or level easing, a hop, the day running); ~20 fps otherwise.
    const moving = rain.visible || dust.visible || down || now < hot || Math.abs(lightsTo - lightsNow) > .003 || Math.abs(wantB - levelB) > .003 || Math.abs(wantT - levelT) > .003 || plants.some(p => p.hop > 0);
    if (!moving && now - last < 48) return; const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt; frame(); if (!w0) return;
    aimCam(now); const L = LOOK[wx], wind = L.wind ? 1 : 0, still = calm.matches;
    skyU.t.value = still && limbo ? 0 : clock; rain.material.uniforms.t.value = clock; dust.material.uniforms.t.value = clock;
    if (limbo && !still) { if (depth >= 6) placeFloaters(clock); const br = clamp((depth - 3) / 8) * .016 * Math.sin(clock * .28); LAND.scale.y = 1 + br; LAND.position.y = FLAT * -br; skyU.ember.value = (.3 + .3 * night) * (1 + .18 * Math.sin(clock * 7) * Math.sin(clock * 2.3)); }
    else if (LAND.scale.y !== 1) { LAND.scale.y = 1; LAND.position.y = 0; }
    lightsNow += (lightsTo - lightsNow) * Math.min(1, dt * 6); M.led.off.emissiveIntensity = lightsNow * 3.2; M.led.off.color.setScalar(.85 + lightsNow * .15); growLights.forEach((l, r) => { l.intensity = r < shelf.rows ? lightsNow * (.55 + night * .5) : 0; });
    levelB += (wantB - levelB) * Math.min(1, dt * 4); levelT += (wantT - levelT) * Math.min(1, dt * 4); water.scale.y = Math.max(.002, levelT * .47); water.position.y = MT + .01 + water.scale.y / 2; water.visible = levelT > .004;
    const pulse = .55 + .45 * Math.sin(clock * 3.2); M.ring.opacity = .45 + .45 * pulse; askRing.material.opacity = .4 + .5 * pulse; M.sel.opacity = .7 + .25 * pulse;
    plants.forEach((pl, i) => { if (!pl.mesh) return; const amp = still ? 0 : wind ? .07 : .014, sp = wind ? 2.6 : .9; pl.mesh.rotation.z = Math.sin(clock * sp + i * 1.3) * amp + (wind ? .05 : 0); pl.mesh.rotation.x = Math.cos(clock * sp * .8 + i) * amp * .6;
      let k = pl.base; if (pl.hop > 0) { pl.hop = Math.max(0, pl.hop - dt / .6); k *= 1 + Math.sin((1 - pl.hop) * Math.PI) * .18; } if (i === sing || i === focus) k *= 1.06; pl.mesh.scale.setScalar(k); });
    if (tag._o && !hover && focus < 0 && now > tagUntil && tagUntil) { tagUntil = 0; showTag(null); }
    if (tag.classList.contains('on') && tag._o) tag.textContent = say(tag._o);
    placeTag(); placeRack(); draw(now, !!moving);
  }

  frame(); aimCam(0); raf = requestAnimationFrame(loop);
  return {
    update, canvas: cv, setLimbo,
    // where the second moon and the hanging tower show, in window px, or null when off the picture or behind a wall (for tests)
    limboInfo: () => ({ moonAt: limbo && depth >= 10 ? seenAt(camera.position.clone().addScaledVector(MOON2, 900)) : null, floatAt: CITY.float.slice(0, floatN).map(f => { const y = f.y + FLOAT(clamp((depth - 6) / 10)); for (const [dx, dy] of [[0, 1], [-.35, 1], [.35, 1], [0, 2.5], [0, 5]]) { const p = seenAt(W2(new T.Vector3(f.x + dx * f.w, y + dy, f.z - f.d / 2))); if (p) return p; } return null; }), hangAt: limbo && depth >= 18 ? seenAt(W2(new T.Vector3(HANG.x, HANG.y - HANG.h + 8, HANG.z))) : null, exposure: renderer.toneMappingExposure, limbo, depth, uNight: winU.uNight.value, cityLights: lightPts.material.opacity, floating: floatN, hanging: limbo && depth >= 18, moon2: skyU.moon2.value, drift: skyU.drift.value, band: skyU.bandA.value, ember: skyU.ember.value }),
    time(a = null, n = 0) { sunA = a; night = n; weather(); poke(400); },
    sing(i) { sing = i ?? -1; }, hop(i) { if (plants[i]) plants[i].hop = 1; },
    // where an object is, in px inside the scene (or in the window with page=true): for the "+1" pop and for tests
    where(kind, i = 0, page = false) { frame(); aimCam(performance.now()); camera.updateMatrixWorld(); const r = cv.getBoundingClientRect(), off = page ? { x: r.left, y: r.top } : { x: 0, y: 0 };
      if (kind === 'day') { const sky = []; for (let y = h0 * .03; y < h0 * .7; y += 6) for (let x = w0 * .05; x < w0 * .95; x += 10) if (document.elementFromPoint(r.left + x, r.top + y) === cv && under(r.left + x, r.top + y)?.kind === 'day' && under(r.left + x, r.top + y - 5)?.kind === 'day' && under(r.left + x, r.top + y + 5)?.kind === 'day' && under(r.left + x - 8, r.top + y)?.kind === 'day' && under(r.left + x + 8, r.top + y)?.kind === 'day') sky.push([x, y]); if (!sky.length) return null; const [x, y] = sky[sky.length >> 1]; return { x: off.x + x, y: off.y + y }; } const h = centerOf({ kind, i }); if (!h || h.position.y < -5) return null; const b = h.geometry.parameters;
      // the first point on the object a tap would really reach (not hidden behind something, not under the page's own overlays)
      for (const [dx, dy] of [[0, 0], [0, .3], [0, .42], [-.3, .3], [.3, .3], [-.3, 0], [.3, 0], [0, -.3]]) { const p = toScreen(W2(new T.Vector3(h.position.x + dx * b.width, h.position.y + dy * b.height, h.position.z))); if (p.x < 0 || p.y < 0 || p.x > w0 || p.y > h0) continue;
        const hitKind = under(r.left + p.x, r.top + p.y); if (hitKind?.kind === kind && hitKind.i === i && document.elementFromPoint(r.left + p.x, r.top + p.y) === cv) return { x: off.x + p.x, y: off.y + p.y }; }
      const p = toScreen(W2(h.position)); return { x: off.x + p.x, y: off.y + p.y }; },
    kindAt: (x, y) => under(x, y)?.kind ?? null, exposure: () => renderer.toneMappingExposure,
    frames: () => renderer.info.render.frame,   // what a tap at this window point would reach (for tests)
    stats: () => (renderer.render(scene, camera), { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
    render() { frame(); aimCam(performance.now()); draw(); },
    dispose() { gone = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); rack?.removeEventListener('focusin', onFocus); rack?.removeEventListener('focusout', onBlur); if (rack) for (const b of rack.querySelectorAll('[data-pod]')) b.style.transform = '';
      scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose?.(); } }); for (const t of [...[...cache.values()].map(e => e.t), ...disposers, glowTex]) t.dispose(); envRT?.dispose(); pmrem.dispose(); comp?.dispose();
      renderer.dispose(); renderer.forceContextLoss(); cv.remove(); tag.remove(); credit.remove(); },
  };
}
