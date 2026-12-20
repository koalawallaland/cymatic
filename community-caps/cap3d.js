// cap3d.js: the keycap itself. The 3D bench (lab/bench/) casts it and the Community Tray shows it, so both build
// the same cap from one place. Needs the page's import map for three (r0.165).
// Designs are KeyKollectiv's: KT & Joey made all of these together.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const lerp = (a, b, k) => a + (b - a) * k;
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...o });
const phys = o => new T.MeshPhysicalMaterial(o);
const mesh = (g, m, x, y, z, parent) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

export function capGeometry(w = .058, h = .036) {
  const g = new RoundedBoxGeometry(w, h, w, 4, .007), p = g.attributes.position, uvA = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = (y + h / 2) / h, s = lerp(1, .76, k); x *= s; z *= s;
    if (y > h / 2 - .002) { const d = 1 - Math.min(1, (x * x + z * z) / Math.pow(w * .38, 2)); y -= .004 * d; }
    p.setXYZ(i, x, y, z); uvA.setXY(i, x / w + .5, z / w + .5); }
  g.computeVertexNormals(); return g; }

export const DESIGNS = [
  { id: 'marble', name: 'Marble', jp: '大理石', mica: true, sw: '#ff8fbf', mold: '#f6a6c8', tip: 'Pick three micas. They’ll marble as you pour ✧' },
  { id: 'flub', name: 'Flubburt', jp: 'ゴム', mica: true, rubber: true, sw: '#e86fa0', mold: '#c9b8ef', tip: 'Flubburt: the squishy rubber artisan. Pick three micas for the swirl.' },
  { id: 'pawsky', name: 'Paw · sky', jp: '肉球', paw: true, sw: '#8fd2ff', body: '#8fd2ff', accent: '#ff8fc0', see: .55, mold: '#9fe6d2', tip: 'Beans first: pink pads cast into the toe pockets, then clear sky blue over them.' },
  { id: 'pawsakura', name: 'Paw · sakura', jp: '肉球', paw: true, sw: '#ffb6d4', body: '#ffbdd8', accent: '#3fb6a4', see: .1, mold: '#c9b8ef', tip: 'Teal beans set first, sakura pink body over the top.' },
  { id: 'melon', name: 'Seed face', jp: '西瓜', win: 'face', sw: '#5cc7b2', body: '#5cc7b2', winC: '#e2457f', mold: '#c9b8ef', tip: 'The pink window with its seed face sets first, then the mint body around it.' },
  { id: 'dragon', name: 'Dragonfruit', jp: '火龍果', win: 'seeds', sw: '#cdbff0', body: '#cdbff0', winC: '#2a5684', mold: '#f6a6c8', tip: 'Deep blue window full of seeds, lilac body.' },
  { id: 'custard', name: 'Custard', jp: '布丁', win: 'dots', sw: '#ffe27a', body: '#ffe27a', winC: '#fff5d2', mold: '#9fe6d2', tip: 'Cream window with three caramel dots, butter yellow body.' },
  { id: 'bean', name: 'Bean', jp: '豆', win: 'bean', sw: '#f07b86', body: '#f07b86', winC: '#fbf2ec', mold: '#c9b8ef', tip: 'Milk window with one bean in it, coral body.' },
  { id: 'daisy', name: 'Daisy', jp: '雛菊', clear: true, embed: 'daisy', sw: '#fff4f8', mold: '#f6a6c8', tip: 'A pressed daisy goes face down in the cavity. Clear resin, nothing else.' },
  { id: 'egg', name: 'Egg', jp: '目玉焼き', clear: true, embed: 'egg', sw: '#ffc23a', mold: '#9fe6d2', tip: 'The one you always wanted to make: a tiny fried egg, sunny side down, in clear.' },
];
export const designById = id => DESIGNS.find(d => d.id === id) || DESIGNS[0];

// embeds: built at cap scale so the same piece can sit in the mold and inside the finished cap
export function makeEmbed(kind) { const g = new T.Group();
  if (kind === 'daisy') { const petal = phys({ color: '#fffafc', roughness: .45, sheen: 1, sheenColor: new T.Color('#ffd3e6'), emissive: '#fff0f6', emissiveIntensity: .12 });
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + layer * .2, p = mesh(new T.SphereGeometry(1, 12, 8), petal, 0, layer * .0008, 0, g);
      p.scale.set(.0075 - layer * .001, .0009, .0024); p.position.set(Math.cos(a) * (.0085 - layer * .001), layer * .0008 + .0012, Math.sin(a) * (.0085 - layer * .001)); p.rotation.set(0, -a, .22); }
    const ctr = mesh(new T.SphereGeometry(.0048, 18, 10), std('#e9c46d', { roughness: .9 }), 0, .0018, 0, g); ctr.scale.y = .55;
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * .004; mesh(new T.SphereGeometry(.0006, 6, 4), std(i % 3 ? '#d7a64a' : '#f1d27e'), Math.cos(a) * r, .0042 - r * .35, Math.sin(a) * r, g); } }
  if (kind === 'egg') { const wob = (r, n, seed) => { const s = new T.Shape(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, k = r * (1 + .09 * Math.sin(a * 3 + seed) + .05 * Math.sin(a * 7 + seed * 2) + .03 * Math.sin(a * 13));
        i ? s.lineTo(Math.cos(a) * k, Math.sin(a) * k) : s.moveTo(Math.cos(a) * k, Math.sin(a) * k); } return s; };
    const crisp = mesh(new T.ExtrudeGeometry(wob(.0128, 48, 1), { depth: .0006, bevelEnabled: true, bevelThickness: .0003, bevelSize: .0004, bevelSegments: 2 }), std('#c78a45', { roughness: .85 }), 0, 0, 0, g); crisp.rotation.x = -Math.PI / 2;
    const white = mesh(new T.ExtrudeGeometry(wob(.0116, 48, 1.3), { depth: .0012, bevelEnabled: true, bevelThickness: .0006, bevelSize: .0008, bevelSegments: 3 }), phys({ color: '#fffdf6', roughness: .35, clearcoat: .6, sheen: .4 }), 0, .0005, 0, g); white.rotation.x = -Math.PI / 2;
    const yolk = mesh(new T.SphereGeometry(.0054, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), phys({ color: '#f7a21b', roughness: .18, clearcoat: 1, clearcoatRoughness: .05, emissive: '#7a3a00', emissiveIntensity: .15 }), -.0018, .0018, -.0015, g); yolk.scale.y = .62; }
  g.traverse(o => { o.castShadow = false; }); return g; }

// cat paw beans on the cap top: a heart-shaped main pad (notch toward the toes) and four toe beans
export function addPaw(cap, accent) { const m = phys({ color: accent, roughness: .3, clearcoat: .7, clearcoatRoughness: .2, sheen: .6, sheenColor: new T.Color('#ffffff') });
  const h = new T.Shape(); h.moveTo(0, .0042); h.bezierCurveTo(-.003, .0095, -.0112, .0092, -.0112, .0018); h.bezierCurveTo(-.0112, -.0062, -.005, -.0092, 0, -.0092); h.bezierCurveTo(.005, -.0092, .0112, -.0062, .0112, .0018); h.bezierCurveTo(.0112, .0092, .003, .0095, 0, .0042);
  const pad = mesh(new T.ExtrudeGeometry(h, { depth: .0012, bevelEnabled: true, bevelThickness: .0018, bevelSize: .0016, bevelSegments: 5, curveSegments: 16 }), m, 0, .0168, .0062, cap); pad.rotation.x = -Math.PI / 2;
  [[-.0128, -.0062], [-.0046, -.0128], [.0046, -.0128], [.0128, -.0062]].forEach(([x, z], i) => { const b = mesh(new T.SphereGeometry(1, 20, 12), m, x, .0186, z, cap); b.scale.set(.0036, .0026, .0044); b.rotation.y = (i - 1.5) * .35; }); }

// window caps: a frosted rim and an inset window, painted top-down into the cap's texture
export function windowTex(d) { const N = 512, c = cv(N, N), g = c.getContext('2d'); g.fillStyle = d.body; g.fillRect(0, 0, N, N);
  const a = N * .245, b = N * .51, r = N * .05; const rr2 = (x, y, w, h, q) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, q) : g.rect(x, y, w, h); };
  g.fillStyle = '#ffffff66'; rr2(a - N * .025, a - N * .025, b + N * .05, b + N * .05, r * 1.4); g.fill();
  const gr = g.createLinearGradient(0, a, 0, a + b); gr.addColorStop(0, d.winC); gr.addColorStop(1, d.winC + 'd8'); g.fillStyle = gr; rr2(a, a, b, b, r); g.fill();
  g.save(); rr2(a, a, b, b, r); g.clip(); g.filter = 'blur(2px)';
  const seed = (x, y, w, h, rot, col = '#16101a') => { g.fillStyle = col; g.save(); g.translate(x * N, y * N); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, w * N, h * N, 0, 0, 7); g.fill(); g.restore(); };
  // canvas top is the cap's front edge, so faces are drawn with the eyes low on the canvas
  if (d.win === 'face') { seed(.41, .58, .05, .03, -.5); seed(.6, .58, .05, .03, .5); seed(.52, .4, .028, .045, .25); }
  if (d.win === 'seeds') for (let i = 0; i < 26; i++) { const x = .3 + ((i * 37) % 41) / 41 * .4, y = .3 + ((i * 23) % 37) / 37 * .4; seed(x, y, .009 + (i % 3) * .002, .006, i); }
  if (d.win === 'dots') { [[.44, .45], [.56, .47], [.5, .57]].forEach(([x, y]) => { g.fillStyle = '#e8a35a'; g.globalAlpha = .85; g.beginPath(); g.arc(x * N, y * N, N * .038, 0, 7); g.fill(); }); g.globalAlpha = 1; }
  if (d.win === 'bean') seed(.5, .58, .085, .055, 0, '#3b1c14');
  g.restore(); g.filter = 'none'; return ctex(c); }

// Flubburt: a rubber cap, rounder and a little lumpy
export function flubGeometry() { const g = capGeometry(.06, .038), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) || 1, n = 1 + .07 * Math.sin(x * 160 + y * 90) * Math.cos(z * 140) + .06 * Math.sin(Math.atan2(z, x) * 5 + y * 60) + .05 * Math.max(0, y / .019);
    p.setXYZ(i, x * n, y + .0025 * Math.sin(x * 120) * Math.cos(z * 110), z * n); }
  g.computeVertexNormals(); return g; }

/* ---------- the underside: a real cap is hollow below, with a stem that grips the switch ---------- */
// Cuts the flat bottom out of a cap so you can see inside it. The rounded lip stays.
function openBottom(src) { const g = src.index ? src.toNonIndexed() : src, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; g.computeBoundingBox();
  const floor = g.boundingBox.min.y, tall = g.boundingBox.max.y - floor, pos = [], nor = [], uv = [];
  for (let i = 0; i < P.count; i += 3) { const down = (N.getY(i) + N.getY(i + 1) + N.getY(i + 2)) / 3 < -.85, low = Math.max(P.getY(i), P.getY(i + 1), P.getY(i + 2)) < floor + tall * .2;
    if (down && low) continue;
    for (let k = i; k < i + 3; k++) { pos.push(P.getX(k), P.getY(k), P.getZ(k)); nor.push(N.getX(k), N.getY(k), N.getZ(k)); uv.push(U.getX(k), U.getY(k)); } }
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return out; }
// Sizes are the real parts scaled to this cap (an 18 mm cap is .058 wide here).
const MM = .058 / 18;
export const STEMS = { topre: 'Topre', mx: 'MX cruciform' };
// 'mx': the round post with a + slot that pushes onto a Cherry MX cross. 'topre': the open tube with two wings that clips into a Topre slider.
export function makeStem(kind, mat, H) { const g = new T.Group(), ring = (R, hole) => { const s = new T.Shape(); s.absarc(0, 0, R, 0, Math.PI * 2, false); s.holes.push(hole); return s; };
  const ext = shape => { const m = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false, curveSegments: 40 }), mat); m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m); return m; };
  if (kind === 'mx') { const a = 4.1 * MM / 2, b = 1.35 * MM / 2, c = 1.17 * MM / 2, x = new T.Path();   // the + is 4.1 mm across, its arms 1.35 and 1.17 mm wide
    [[-c, a], [c, a], [c, b], [a, b], [a, -b], [c, -b], [c, -a], [-c, -a], [-c, -b], [-a, -b], [-a, b], [-c, b]].forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.closePath();
    ext(ring(5.5 * MM / 2, x)); }
  else { const hole = new T.Path(); hole.absarc(0, 0, 4.4 * MM / 2, 0, Math.PI * 2, true); ext(ring(5.7 * MM / 2, hole));
    for (const side of [-1, 1]) { const w = new T.Mesh(new T.BoxGeometry(1.1 * MM, H * .55, 1.9 * MM), mat); w.position.set(side * (5.7 * MM / 2 + .45 * MM), -H * .275, 0); w.castShadow = true; g.add(w); } }
  g.userData.stem = kind; return g; }
// Opens the cap's underside and hangs a stem from its ceiling. cap.userData.setStem(kind) swaps the stem later.
function addUnderside(cap, d, tint, stem) { const g0 = cap.geometry; g0.computeBoundingBox(); const y0 = g0.boundingBox.min.y, h = g0.boundingBox.max.y - y0, w = g0.boundingBox.max.x * 2;
  cap.geometry = openBottom(g0); g0.dispose(); cap.material.side = T.DoubleSide;
  const yc = y0 + h * .39, inner = w * lerp(1, .76, .39) * .97;   // the cavity's ceiling: solid resin above it, so embeds stay cast in
  const shade = new T.Color(tint).multiplyScalar(.86), deep = new T.Color(tint).multiplyScalar(.42);
  const mat = phys(d.clear ? { color: '#ffffff', roughness: .08, transmission: .75, thickness: .01, ior: 1.5, clearcoat: 1, attenuationColor: new T.Color('#ffe9f3'), attenuationDistance: .2 } : { color: shade, roughness: .3, clearcoat: .6, clearcoatRoughness: .2 });
  const ceil = new T.Mesh(new T.PlaneGeometry(inner, inner), d.clear ? cap.material : mat); ceil.rotation.x = Math.PI / 2; ceil.position.y = yc; cap.add(ceil);
  // the bottom of the stem's socket sits in shadow, so the + or the tube reads at a glance
  const pit = new T.Mesh(new T.CircleGeometry(5.5 * MM / 2, 40), new T.MeshBasicMaterial({ color: d.clear ? '#b9a9c4' : deep, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); pit.rotation.x = Math.PI / 2; pit.position.y = yc - .0009; cap.add(pit);
  const H = (yc - y0) * .9; let now = null;
  cap.userData.setStem = kind => { if (now) { cap.remove(now); now.traverse(o => o.geometry?.dispose()); } now = makeStem(kind === 'mx' ? 'mx' : 'topre', mat, H); now.position.y = yc; cap.add(now); cap.userData.stem = now.userData.stem; };
  cap.userData.setStem(stem); }

// The finished cap for a design. `map` is the pour's own marbling (mica designs only); `tint` is its first colour.
export function capMesh(d, { map = null, tint = '#fff', stem = 'topre' } = {}) { let mat;
  if (d.mica) mat = phys(d.rubber ? { color: '#fff', map, roughness: .42, clearcoat: .25, clearcoatRoughness: .3, sheen: .6, sheenColor: new T.Color('#ffffff'), transmission: .18, thickness: .04, ior: 1.45, attenuationColor: new T.Color(tint), attenuationDistance: .06, envMapIntensity: 2 }
      : { color: '#fff', map, envMapIntensity: 3, roughness: .02, clearcoat: 1, clearcoatRoughness: .01, transmission: .1, thickness: .04, ior: 1.52, iridescence: .7, iridescenceIOR: 1.4, attenuationColor: new T.Color(tint), attenuationDistance: .08 });
  else if (d.clear) mat = phys({ color: '#ffffff', transmission: 1, thickness: .012, roughness: .04, ior: 1.5, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.5, attenuationColor: new T.Color('#ffe9f3'), attenuationDistance: .3, iridescence: .15 });
  else if (d.win) mat = phys({ color: '#ffffff', map: windowTex(d), roughness: .14, clearcoat: .8, clearcoatRoughness: .1, transmission: .1, thickness: .04, ior: 1.5, sheen: .3, attenuationColor: new T.Color(d.body), attenuationDistance: .06, envMapIntensity: 2 });
  else mat = phys({ color: d.body, roughness: .08, clearcoat: 1, transmission: d.see, thickness: .04, ior: 1.5, attenuationColor: new T.Color(d.body), attenuationDistance: .05, envMapIntensity: 2.5 });
  const c = new T.Mesh(d.rubber ? flubGeometry() : capGeometry(), mat); c.castShadow = c.receiveShadow = true;
  if (d.paw) addPaw(c, d.accent); if (d.embed) { const e = makeEmbed(d.embed); e.position.y = .006; e.scale.setScalar(1.2); c.add(e); }
  addUnderside(c, d, d.mica ? tint : d.clear ? '#ffffff' : d.body, stem);
  return c; }

/* ---------- what the Community Tray keeps: an 8x8 colour sample of the cap's top (192 hex digits) and the design's id ---------- */
const hex3 = (r, g, b) => [r, g, b].map(v => Math.round(v / 17).toString(16)).join('');
// `canvas` is the pour's marbling for mica designs. Other designs sample their own window art or body colour, so each design reads as itself.
export function castTexture(d, canvas) { const c = cv(8, 8), g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = d.clear ? d.sw : d.body || '#332238'; g.fillRect(0, 0, 8, 8);
  const src = d.mica ? canvas : d.win ? windowTex(d).image : null; if (src) g.drawImage(src, 0, 0, 8, 8);
  const p = g.getImageData(0, 0, 8, 8).data; let out = ''; for (let i = 0; i < p.length; i += 4) out += hex3(p[i], p[i + 1], p[i + 2]); return out; }
// The marbling back from a saved sample, smoothed up so it reads as resin and not as pixels.
export function textureMap(texture, N = 256) { const small = cv(8, 8), s = small.getContext('2d');
  for (let i = 0; i < 64; i++) { s.fillStyle = '#' + texture.slice(i * 3, i * 3 + 3); s.fillRect(i % 8, Math.floor(i / 8), 1, 1); }
  const c = cv(N, N), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(small, -N / 16, -N / 16, N + N / 8, N + N / 8); return ctex(c); }
// A saved cast as a 3D cap. Casts shared before designs were recorded are marble pours.
export function castMesh(cast, stem = 'topre') { const d = designById(cast.design || 'marble');
  return d.mica ? capMesh(d, { map: textureMap(cast.texture), tint: '#' + cast.texture.slice(0, 3), stem }) : capMesh(d, { stem }); }
