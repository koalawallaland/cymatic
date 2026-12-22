// kingyo-hall.js — Kingyo Hall · 8F [ph name, for Astra]: a department-store goldfish gallery after closing.
// Inspired by Art Aquarium Museum GINZA (Hidetomo Kimura): living goldfish as art among flowers, light and Japanese
// craft. Every piece here is our own: the flower ceiling, the bowls, the prism tank on its rings, the lantern bowl and
// its line-art panels, the bamboo spiral and the spider-lily room. Nothing is modelled on a specific artwork.
// Built once, on the first visit, so the rest of Mall World pays nothing for it. Coordinates are local to the hall
// (metres; the landing at z 0, the rooms run toward -z).
import * as T from 'three';
import { School, FishField } from './kingyo-fish.js?v=3';

export const ROOMS = [   // [ph] room names
  { name: '8F LANDING', z0: 10, z1: -2, w: 12, h: 3.6 },
  { name: 'FLOWER HALL', z0: -2, z1: -30, w: 18, h: 4.4 },
  { name: 'PRISM TANK', z0: -30, z1: -48, w: 14, h: 5.2 },
  { name: 'LANTERN BOWL', z0: -48, z1: -68, w: 16, h: 5.2 },
  { name: 'BAMBOO SPIRAL', z0: -68, z1: -92, w: 18, h: 5.6 },
  { name: 'SPIDER LILIES', z0: -92, z1: -112, w: 16, h: 3.8 },
];
export const roomAt = z => { for (let i = 0; i < ROOMS.length; i++) if (z <= ROOMS[i].z0 && z > ROOMS[i].z1) return i; return z > 0 ? 0 : ROOMS.length - 1; };
export const ARRIVAL = [0, 4.2];
export const BOUNDS = { minX: -10, maxX: 10, minZ: -113, maxZ: 11 };
// The bowls' lights, in the order a tap steps through them. [ph] names
export const PALETTE = [['warm gold', '#ffa33c'], ['peony pink', '#ff76b4'], ['moon white', '#dfeaff'], ['koi red', '#ff3324'], ['jade', '#4fe0b0']];

const rnd = (() => { let s = 20261222; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const pickW = w => { const total = w.reduce((a, b) => a + b, 0); return r => { let x = r * total; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i; } return w.length - 1; }; };

// ---------- small geometry helpers ----------
function merge(list) {
  const geos = list.map(g => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); return n; });
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), hasCol = geos.some(g => g.attributes.color), col = hasCol ? new Float32Array(n * 3) : null;
  let o = 0;
  for (const g of geos) {
    const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    if (col) { if (g.attributes.color) col.set(g.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + c) * 3); }
    o += c;
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('uv', new T.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', new T.BufferAttribute(col, 3));
  return out;
}
const tint = (g, c) => { const col = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
const boxAt = (x, y, z, w, h, d) => new T.BoxGeometry(w, h, d).translate(x, y, z);
function bar(a, b, r, seg = 6) {   // a thin cylinder between two points
  const d = new T.Vector3().subVectors(b, a), len = d.length();
  const g = new T.CylinderGeometry(r, r, len, seg, 1, true);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}
// Petal cards: a list of {m: Matrix4, len, wid, curl, b0, b1} -> one geometry (+x along the petal, lifted by curl).
function petals(list, segs = 2) {
  const P = [], C = [], I = [], v = new T.Vector3();
  for (const p of list) {
    const base = P.length / 3;
    for (let r = 0; r <= segs; r++) {
      const s = r / segs, w = p.wid * Math.sin(Math.PI * (.12 + s * .8)) * (p.point ? 1 - s * .7 : 1), lift = p.curl * s * s * p.len, b = p.b0 + (p.b1 - p.b0) * s;
      for (const side of [-.5, .5]) { v.set(s * p.len, lift, side * w).applyMatrix4(p.m); P.push(v.x, v.y, v.z); C.push(b * (p.r ?? 1), b * (p.g ?? 1), b * (p.bl ?? 1)); }
    }
    for (let r = 0; r < segs; r++) { const a = base + r * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
const orient = (x, y, z, yaw, pitch, roll = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, yaw, pitch + roll, 'YZX')), new T.Vector3(1, 1, 1));
function ringFlower(rings, center = .4, segs = 2) {   // a bloom facing +y: rings of petals, outer rings low and inner ones upright
  const L = [];
  rings.forEach(([n, len, wid, elev, curl, b0, b1], k) => { for (let i = 0; i < n; i++) L.push({ m: orient(0, k * .006, 0, i / n * 6.283 + k * .7, elev), len, wid, curl, b0, b1 }); });
  for (let i = 0; i < 5; i++) L.push({ m: orient(0, .01, 0, i * 1.26, 1.2), len: .018, wid: .014, curl: .3, b0: center, b1: center * 1.2, r: 1.15, g: .95, bl: .45 });
  return petals(L, segs);
}
const chrysanthemum = () => ringFlower([[16, .09, .024, -.3, .9, .62, 1], [14, .075, .024, .15, .8, .7, 1], [11, .058, .022, .62, .6, .78, 1], [8, .04, .02, 1.05, .4, .85, 1]], .9, 2);   // cupped: outer petals droop and curl up, inner ones stand
const peony = () => ringFlower([[6, .095, .075, .2, .55, .72, 1], [7, .078, .066, .65, .5, .8, 1], [8, .058, .05, 1.05, .4, .85, 1]], .9);
function orchid() {
  const L = [];
  for (let i = 0; i < 3; i++) L.push({ m: orient(0, 0, 0, i * 2.094 + 1.57, .05), len: .07, wid: .03, curl: -.1, b0: .85, b1: 1, point: true });
  for (const s of [-1, 1]) L.push({ m: orient(0, .002, 0, 1.57 + s * 1.05, .1), len: .062, wid: .06, curl: -.15, b0: .9, b1: 1 });
  L.push({ m: orient(0, .006, 0, -1.57, .5), len: .035, wid: .026, curl: .8, b0: .45, b1: .7 });
  return petals(L, 1);
}
function wisteria(q) {   // a full hanging raceme, 1 m long at scale 1: three florets a tier, dark at the stem, pale at the tip
  const L = [], N = q > .5 ? 30 : 20;
  for (let i = 0; i < N; i++) {
    const t = i / N, y = -.03 - t * .97, x = .08 * t * t, r = .075 * (1 - t * .7);
    for (const k of [0, 2.09, 4.19]) { const a = i * 2.4 + k; L.push({ m: orient(x + Math.cos(a) * r * .45, y, Math.sin(a) * r * .45, a, -.7), len: .05 * (1 - t * .45), wid: .036 * (1 - t * .4), curl: .9, b0: .55 + t * .25, b1: .78 + t * .22 }); }
  }
  return petals(L, 1);
}
function leaf() { return petals([{ m: orient(0, 0, 0, 0, -.2), len: .16, wid: .06, curl: -.3, b0: .5, b1: .85, point: true }, { m: orient(0, 0, 0, 2.3, -.4), len: .13, wid: .05, curl: -.3, b0: .5, b1: .8, point: true }, { m: orient(0, 0, 0, -2.3, -.4), len: .13, wid: .05, curl: -.3, b0: .5, b1: .8, point: true }]); }
function lilyHead() {   // a spider-lily umbel: five florets of six recurved petals and long stamens
  const L = [];
  for (let f = 0; f < 6; f++) {
    const fa = f / 6 * 6.283, root = new T.Matrix4().makeRotationY(fa).multiply(new T.Matrix4().makeRotationZ(.55)).multiply(new T.Matrix4().makeTranslation(.03, 0, 0));
    for (let i = 0; i < 6; i++) { const m = root.clone().multiply(new T.Matrix4().makeRotationX(i / 6 * 6.283)).multiply(new T.Matrix4().makeRotationZ(.55)); L.push({ m, len: .085, wid: .012, curl: -1.4, b0: .7, b1: 1, point: true }); }
    for (let i = 0; i < 6; i++) { const m = root.clone().multiply(new T.Matrix4().makeRotationX(i / 6 * 6.283 + .5)).multiply(new T.Matrix4().makeRotationZ(.22)); L.push({ m, len: .15, wid: .003, curl: .55, b0: .9, b1: 1.05 }); }
  }
  return petals(L, 2);
}

// ---------- canvas textures (drawn once) ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const noise = (x, w, h, n, a, c = '255,255,255') => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${c},${Math.random() * a})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
function checkerTex() {   // black lacquer and gold leaf, 4 x 4 squares a tile; the leaf has seams and flecks
  const map = canvasTex(512, 512, (x, w) => {
    const s = w / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      if ((i + j) % 2) { x.fillStyle = '#070506'; x.fillRect(i * s, j * s, s, s); continue; }
      const g = x.createLinearGradient(i * s, j * s, i * s + s, j * s + s); g.addColorStop(0, '#c99a45'); g.addColorStop(.5, '#e5c16f'); g.addColorStop(1, '#b8873a'); x.fillStyle = g; x.fillRect(i * s, j * s, s, s);
      x.strokeStyle = 'rgba(90,55,15,.35)'; x.lineWidth = 1; for (let k = 1; k < 3; k++) { x.beginPath(); x.moveTo(i * s + k * s / 3, j * s); x.lineTo(i * s + k * s / 3 + 2, j * s + s); x.stroke(); x.beginPath(); x.moveTo(i * s, j * s + k * s / 3); x.lineTo(i * s + s, j * s + k * s / 3 - 2); x.stroke(); }
    }
    noise(x, w, w, 2500, .25, '255,235,170');
    x.strokeStyle = '#1a1008'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, w); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); }
  });
  const rm = canvasTex(64, 64, (x, w) => { const s = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const gold = (i + j) % 2 === 0; x.fillStyle = gold ? 'rgb(0,90,255)' : 'rgb(0,30,0)'; x.fillRect(i * s, j * s, s, s); } }, false);
  rm.magFilter = T.NearestFilter;
  return { map, rm };
}
function neonTex() {   // three panels of our own red line art: a pair of circling fish, waves under a moon, rising water
  return canvasTex(1536, 640, (x, W, H) => {
    x.fillStyle = '#050102'; x.fillRect(0, 0, W, H);
    const stroke = path => { x.lineCap = 'round'; x.lineJoin = 'round'; for (const [w, c, b] of [[14, 'rgba(255,40,30,.25)', 28], [6, 'rgba(255,60,40,.8)', 12], [2.2, '#ffd9cf', 0]]) { x.shadowColor = '#ff2014'; x.shadowBlur = b; x.lineWidth = w; x.strokeStyle = c; x.beginPath(); path(); x.stroke(); } x.shadowBlur = 0; };
    const fish = (cx, cy, s, a) => stroke(() => { x.save(); x.translate(cx, cy); x.rotate(a); x.scale(s, s);
      x.moveTo(60, 0); x.bezierCurveTo(40, -34, -20, -36, -46, -6); x.bezierCurveTo(-70, -40, -110, -34, -122, -14); x.bezierCurveTo(-100, -4, -100, 4, -122, 14); x.bezierCurveTo(-110, 34, -70, 40, -46, 6); x.bezierCurveTo(-20, 36, 40, 34, 60, 0);
      x.moveTo(34, -8); x.arc(32, -8, 3, 0, 6.283); x.moveTo(-6, -30); x.quadraticCurveTo(-14, -52, -30, -46); x.restore(); });
    // panel 1
    x.save(); x.translate(256, 320); stroke(() => x.arc(0, 0, 210, 0, 6.283)); fish(0, -86, 1.1, 0); fish(0, 86, 1.1, Math.PI); x.restore();
    // panel 2: waves stacked under a moon
    x.save(); x.translate(512 + 256, 0); stroke(() => { x.arc(0, 190, 95, 0, 6.283); });
    for (let row = 0; row < 4; row++) for (let i = -3; i <= 3; i++) { const cx = i * 72 + (row % 2) * 36, cy = 360 + row * 62; for (const r of [34, 22, 10]) stroke(() => x.arc(cx, cy, r, Math.PI, 0)); }
    x.restore();
    // panel 3: water lines and bubbles rising to one small fish
    x.save(); x.translate(1024 + 256, 0);
    for (let k = 0; k < 5; k++) stroke(() => { x.moveTo(-200, 420 + k * 36); for (let s = -200; s <= 200; s += 20) x.lineTo(s, 420 + k * 36 + Math.sin(s * .03 + k) * 10); });
    for (const [bx, by, r] of [[-60, 340, 16], [-30, 270, 11], [-50, 205, 8], [-20, 150, 6]]) stroke(() => x.arc(bx, by, r, 0, 6.283));
    fish(60, 160, .8, -.4); x.restore();
  });
}
function screenTex() {   // folding-screen leaf: red lacquer, a gold frame, faint gold clouds
  return canvasTex(256, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8d0f12'); g.addColorStop(1, '#4a0507'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(230,180,90,.45)'; x.lineWidth = 3; for (let k = 0; k < 5; k++) { const y = 80 + k * 90, cx = 40 + (k % 2) * 120; x.beginPath(); x.moveTo(cx - 40, y); x.bezierCurveTo(cx - 20, y - 30, cx + 20, y - 30, cx + 40, y); x.bezierCurveTo(cx + 60, y - 20, cx + 90, y - 10, cx + 100, y); x.stroke(); }
    noise(x, w, h, 900, .06);
    x.strokeStyle = '#d6a44f'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); x.strokeStyle = '#2b0405'; x.lineWidth = 2; x.strokeRect(14, 14, w - 28, h - 28);
  });
}
function paperTex() {   // lantern paper: warm fibres, bamboo ribs every few centimetres
  return canvasTex(256, 256, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * .7); g.addColorStop(0, '#fff1d6'); g.addColorStop(1, '#f2b67a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    noise(x, w, h, 1800, .12, '170,90,40'); x.strokeStyle = 'rgba(120,50,20,.55)'; x.lineWidth = 2; for (let y = 8; y < h; y += 16) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y + 1); x.stroke(); }
  });
}
function spotTex() {   // the photo mark on the floor: a ring and four corners of a frame
  return canvasTex(256, 256, (x, w) => {
    x.strokeStyle = '#ffd27a'; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, w / 2, 70, 0, 6.283); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(w / 2, w / 2, 86, 0, 6.283); x.stroke();
    x.lineWidth = 7; const c = 18, L = 40; for (const [px, py, sx, sy] of [[c, c, 1, 1], [w - c, c, -1, 1], [c, w - c, 1, -1], [w - c, w - c, -1, -1]]) { x.beginPath(); x.moveTo(px, py + sy * L); x.lineTo(px, py); x.lineTo(px + sx * L, py); x.stroke(); }
    x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(w / 2, w / 2, 7, 0, 6.283); x.fill();
  });
}
function signTex(kind) {   // [ph] wording for Astra; the credit line is the real one
  if (kind === '8F') return canvasTex(512, 160, (x, w, h) => {
    x.fillStyle = '#080506'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b98a3e'; x.lineWidth = 5; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = '#f0c879'; x.font = '600 128px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('8F', w / 2, h / 2 + 6);
  });
  return canvasTex(1024, 614, (x, w, h) => {
    x.fillStyle = '#0a0607'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#f0c879'; x.font = '600 150px Georgia, serif'; x.fillText('8F', w / 2, 130);
    x.font = '78px Georgia, serif'; x.fillText('KINGYO HALL', w / 2, 285);
    x.fillStyle = '#d8a85a'; x.font = '34px ui-monospace, Menlo, monospace'; x.fillText('GOLDFISH · FLOWERS · LIGHT', w / 2, 375);
    x.strokeStyle = '#6a4a2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(150, 440); x.lineTo(w - 150, 440); x.stroke();
    x.fillStyle = '#efdcbf'; x.font = 'italic 46px Georgia, serif'; x.fillText('Inspired by Art Aquarium Museum GINZA,', w / 2, 505); x.fillText('Hidetomo Kimura', w / 2, 565);
  });
}
function cardTex() {   // the floor card's face: one goldfish in gold line, no words
  return canvasTex(256, 320, (x, w, h) => {
    x.fillStyle = '#0a0607'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c99a50'; x.lineWidth = 3; x.strokeRect(10, 10, w - 20, h - 20);
    x.translate(w / 2, h / 2); x.rotate(-.5); x.strokeStyle = '#f0c879'; x.lineWidth = 3; x.beginPath();
    x.moveTo(50, 0); x.bezierCurveTo(30, -30, -20, -30, -40, -4); x.bezierCurveTo(-60, -36, -96, -30, -104, -12); x.bezierCurveTo(-86, -4, -86, 4, -104, 12); x.bezierCurveTo(-96, 30, -60, 36, -40, 4); x.bezierCurveTo(-20, 30, 30, 30, 50, 0); x.stroke();
    x.beginPath(); x.arc(28, -7, 3, 0, 6.283); x.stroke(); for (const [bx, by, r] of [[70, -30, 6], [84, -54, 4], [76, -74, 3]]) { x.beginPath(); x.arc(bx, by, r, 0, 6.283); x.stroke(); }
  });
}
function blossoms(x, w, h, opaque) {   // a painted mass of blossoms and leaves, for the canopy behind the 3D flowers
  if (opaque) { x.fillStyle = '#1a0d12'; x.fillRect(0, 0, w, h); }
  const cols = ['#f6b6cf', '#fff1f4', '#f48aa8', '#f7d65a', '#d8283a', '#d9b8f0', '#ffcfe0', '#f2a0c0'];
  for (let i = 0; i < 70; i++) { x.fillStyle = ['#2d5228', '#3d6b2d', '#24461f'][i % 3]; x.save(); x.translate(Math.random() * w, Math.random() * h); x.rotate(Math.random() * 6.28); x.beginPath(); x.ellipse(0, 0, 26, 9, 0, 0, 6.283); x.fill(); x.restore(); }
  for (let i = 0; i < 150; i++) {
    const cx = Math.random() * w, cy = Math.random() * h, r = 10 + Math.random() * 22, c = cols[i % cols.length], n = 6 + (i % 4) * 3;
    x.fillStyle = c; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + i; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55, r * .5, r * .26, a, 0, 6.283); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(cx, cy, r * .35, 0, 6.283); x.fill(); x.fillStyle = '#f2c14a'; x.beginPath(); x.arc(cx, cy, r * .14, 0, 6.283); x.fill();
  }
}
function rippleTex() {   // a soft normal map for water surfaces
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const cx = Math.random() * w, cy = Math.random() * h, r = 8 + Math.random() * 40; x.strokeStyle = `rgba(${100 + Math.random() * 56},${100 + Math.random() * 56},255,.35)`; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, r, 0, 6.283); x.stroke(); }
  }, false);
}

// ---------- the build ----------
export function buildKingyoHall({ renderer, q = 1, reduced = () => false }) {
  const hi = q > .5, group = new T.Group(); group.name = 'kingyo-hall';
  const colliders = [], interact = [], proxies = [], shared = { uTime: { value: 0 }, uSway: { value: 1 }, uPlayer: { value: new T.Vector3(0, 1.6, 4) } };
  // An environment of our own: a dark room with warm gold, pink and red panels, so lacquer and glass have something to reflect.
  let env = null;
  try {
    const es = new T.Scene(), bm = c => new T.MeshBasicMaterial({ color: c, side: T.BackSide });
    es.add(new T.Mesh(new T.BoxGeometry(20, 8, 20), bm('#060304')));
    for (const [c, x, y, z, w, h, d] of [['#ffb45a', 0, 3.9, 0, 9, .1, 2.2], ['#ff7aa8', -6, 3.9, -4, 5, .1, 5], ['#ff3a2a', 7, 2, 0, .1, 3, 7], ['#e8f0ff', 0, 2.5, -9.9, 6, 2.2, .1], ['#ffd08a', -9.9, 1.2, 3, .1, 1.2, 6]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(3) })); m.position.set(x, y, z); es.add(m); }
    const pm = new T.PMREMGenerator(renderer); env = pm.fromScene(es, .03).texture; pm.dispose(); es.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  } catch { env = null; }

  // Poly Haven CC0 scans, each loaded once (a clone shares the image when only the repeat changes).
  const loader = new T.TextureLoader(), tex = {};
  const clones = new Map();
  const scan = (name, kind, srgb) => { const key = name + kind; if (!tex[key]) { clones.set(key, []); tex[key] = loader.load(new URL(`../assets/polyhaven/tex/${name}/${kind}.jpg`, import.meta.url).href, () => { for (const c of clones.get(key)) c.needsUpdate = true; }); tex[key].wrapS = tex[key].wrapT = T.RepeatWrapping; tex[key].userData.key = key; if (srgb) tex[key].colorSpace = T.SRGBColorSpace; } return tex[key]; };
  const rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); if (t.image) c.needsUpdate = true; else clones.get(t.userData.key).push(c); return c; };

  // ---------- materials (shared roles) ----------
  const M = {
    lacquer: new T.MeshPhysicalMaterial({ color: '#0b0707', roughness: .32, clearcoat: 1, clearcoatRoughness: .2, envMap: env, envMapIntensity: .4 }),
    lacquerRed: new T.MeshPhysicalMaterial({ color: '#5e0709', roughness: .5, clearcoat: .5, clearcoatRoughness: .4, envMap: env, envMapIntensity: .5 }),
    matte: new T.MeshStandardMaterial({ color: '#0a0708', roughness: .9 }),
    lacquerWall: new T.MeshPhysicalMaterial({ color: '#0b0707', roughness: .5, clearcoat: .45, clearcoatRoughness: .4, envMap: env, envMapIntensity: .5 }),
    charcoal: new T.MeshStandardMaterial({ color: '#100d0c', roughness: .85 }),
    gold: new T.MeshStandardMaterial({ color: '#c8963e', metalness: 1, roughness: .28, envMap: env, envMapIntensity: 1.2 }),
    floor: new T.MeshStandardMaterial({ color: '#040203', roughness: .24, metalness: .05, envMap: env, envMapIntensity: .14, normalMap: rep(scan('marble_01', 'nor'), 9, 62), normalScale: new T.Vector2(.12, .12) }),
    velvet: new T.MeshStandardMaterial({ color: '#7a0e14', roughness: .95, emissive: '#3a0508', emissiveIntensity: .7, map: rep(scan('velour_velvet', 'diff', true), 4, 2), normalMap: rep(scan('velour_velvet', 'nor'), 4, 2) }),
    glass: new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .03, metalness: 0, transparent: true, opacity: .1, clearcoat: 1, clearcoatRoughness: .03, iridescence: .6, iridescenceIOR: 1.32, iridescenceThicknessRange: [160, 420], envMap: env, envMapIntensity: 1.0, depthWrite: false, side: T.DoubleSide }),
    edge: new T.MeshStandardMaterial({ color: '#f3fbff', roughness: .1, emissive: '#bcd6ff', emissiveIntensity: .55, transparent: true, opacity: .7, envMap: env }),
    bamboo: new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: '#2a1c08', emissiveIntensity: .8, side: T.DoubleSide, envMap: env, envMapIntensity: .35 }),
    stem: new T.MeshStandardMaterial({ color: '#2f5a24', roughness: .7 }),
    candle: new T.MeshStandardMaterial({ color: '#c0140c', roughness: .12, emissive: '#ff2a10', emissiveIntensity: .7, transparent: true, opacity: .82, envMap: env }),
    flame: new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    strip: new T.MeshBasicMaterial({ color: '#ffb35a', toneMapped: false }),
    sand: new T.MeshStandardMaterial({ color: '#d8ccb4', roughness: .9 }),
  };
  const ripple = rippleTex(); ripple.wrapS = ripple.wrapT = T.RepeatWrapping;
  M.bowlGlass = M.glass.clone(); M.bowlGlass.opacity = .055; M.bowlGlass.envMapIntensity = .55; M.bowlGlass.iridescence = .35;
  const ck = checkerTex(); ck.map.wrapS = ck.map.wrapT = ck.rm.wrapS = ck.rm.wrapT = T.RepeatWrapping;
  M.checker = new T.MeshStandardMaterial({ map: ck.map, roughnessMap: ck.rm, metalnessMap: ck.rm, roughness: 1, metalness: 1, envMap: env, envMapIntensity: 1.1 });
  // Caustics: drawn from hall position, so any floor plane can carry them; colour rides on the vertices.
  // Each patch fades out softly toward its edge (from its own uv), so no square tile shows.
  const caustic = new T.ShaderMaterial({ uniforms: shared, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, toneMapped: false,
    vertexShader: 'varying vec3 vW; varying vec3 vC; varying vec2 vU; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vC = color; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; varying vec3 vW; varying vec3 vC; varying vec2 vU;
      void main(){ vec2 p = vW.xz * 4.2; float t = uTime * .8;
        vec2 w = p + .35 * vec2(sin(p.y * 1.7 + t * .9), sin(p.x * 1.9 - t * .8));
        float a = sin(w.x * 3.1 + t * .6) * sin(w.y * 2.7 - t * .5);
        vec2 w2 = p * 1.37 + .4 * vec2(sin(p.y * 2.3 - t * .7), sin(p.x * 2.1 + t * .75));
        float b = sin(w2.x * 2.9 - t * .4) * sin(w2.y * 3.3 + t * .55);
        float c = pow(max(0.0, 1.0 - abs(a + b)), 6.0);
        float edge = 1.0 - smoothstep(.45, 1.0, length(vU - .5) * 2.0);
        gl_FragColor = vec4(vC * (c * 1.1 + .06) * edge, 1.0); }` });
  const poolTex = canvasTex(128, 128, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }, false);
  const glowMat = c => new T.MeshBasicMaterial({ color: c, map: poolTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  // Water, surfaces, caustics and light pools are each one draw for the whole hall: every piece carries its colour on
  // its vertices, and a bowl that changes light rewrites only its own range.
  const vEmit = (m, key) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;'); }; m.customProgramCacheKey = () => key; return m; };
  class Batch {
    constructor(mat, name) { this.mat = mat; this.name = name; this.parts = []; }
    add(geo, color) { this.parts.push(tint(geo, color)); return [this, this.parts.length - 1]; }
    finish() { if (!this.parts.length) return; this.ranges = []; let o = 0; for (const g of this.parts) { const n = g.index ? g.index.count : g.attributes.position.count; this.ranges.push([o, n]); o += n; } this.mesh = new T.Mesh(merge(this.parts), this.mat); this.mesh.name = this.name; group.add(this.mesh); }
    set(i, c) { const [o, n] = this.ranges[i], a = this.mesh.geometry.attributes.color; for (let k = o; k < o + n; k++) a.setXYZ(k, c.r, c.g, c.b); a.needsUpdate = true; }
  }
  const bWater = new Batch(vEmit(new T.MeshStandardMaterial({ vertexColors: true, color: '#2a2a2a', roughness: .1, transparent: true, opacity: .42, emissive: '#ffffff', emissiveIntensity: 1.6, depthWrite: false, side: T.BackSide }), 'kingyo-water'), 'kingyo-water');
  const bSurf = new Batch(vEmit(new T.MeshStandardMaterial({ vertexColors: true, color: '#1c2a2c', roughness: .05, metalness: .2, transparent: true, opacity: .32, emissive: '#ffffff', emissiveIntensity: .35, envMap: env, envMapIntensity: 1.4, normalMap: ripple, normalScale: new T.Vector2(.4, .4), depthWrite: false }), 'kingyo-surface'), 'kingyo-surfaces');
  const bCaus = new Batch(caustic, 'kingyo-caustics');
  const bPool = new Batch(new T.MeshBasicMaterial({ vertexColors: true, map: poolTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), 'kingyo-light-pools');
  const hidden = (geo, item) => { const m = new T.Mesh(geo); m.visible = false; m.userData.item = item; group.add(m); proxies.push(m); return m; };

  // ---------- kit: static pieces merged by material ----------
  const kit = new Map(); const K = (mat, g) => { if (!kit.has(mat)) kit.set(mat, []); kit.get(mat).push(g); return g; };
  const solid = (minX, maxX, minZ, maxZ) => colliders.push({ minX, maxX, minZ, maxZ });
  const wallX = (x, z0, z1, h, mat, inward) => { K(mat, boxAt(x + inward * .1, h / 2, (z0 + z1) / 2, .2, h, Math.abs(z0 - z1))); solid(x - .15, x + .15, Math.min(z0, z1), Math.max(z0, z1)); };
  // a cross wall at z with a doorway, faced on each side with that room's finish
  const DOOR = 1.6, DOOR_H = 3;
  const crossWall = (z, wA, hA, matA, wB, hB, matB) => {
    for (const [w, h, mat, s] of [[wA, hA, matA, 1], [wB, hB, matB, -1]]) {
      const half = w / 2, zz = z + s * .08;
      K(mat, boxAt(-(half + DOOR) / 2, h / 2, zz, half - DOOR, h, .16)); K(mat, boxAt((half + DOOR) / 2, h / 2, zz, half - DOOR, h, .16));
      K(mat, boxAt(0, (h + DOOR_H) / 2, zz, DOOR * 2, h - DOOR_H, .16));
    }
    const half = Math.max(wA, wB) / 2; solid(-half, -DOOR, z - .2, z + .2); solid(DOOR, half, z - .2, z + .2);
    // a lacquer frame with a gold inner edge
    for (const s of [-1, 1]) { K(M.lacquer, boxAt(s * (DOOR + .12), DOOR_H / 2, z, .24, DOOR_H, .5)); K(M.gold, boxAt(s * (DOOR - .01), DOOR_H / 2, z, .02, DOOR_H, .5)); }
    K(M.lacquer, boxAt(0, DOOR_H + .12, z, DOOR * 2 + .48, .24, .5)); K(M.gold, boxAt(0, DOOR_H - .01, z, DOOR * 2, .02, .5));
  };
  const finish = [M.lacquerWall, M.matte, M.lacquerWall, M.lacquerRed, M.charcoal, M.velvet];
  ROOMS.forEach((r, i) => {
    const half = r.w / 2;
    wallX(-half, r.z0, r.z1, r.h, finish[i], 1); wallX(half, r.z0, r.z1, r.h, finish[i], -1);
    if (i !== 1) K(i === 4 ? M.charcoal : M.matte, boxAt(0, r.h + .1, (r.z0 + r.z1) / 2, r.w, .2, r.z0 - r.z1));
    // a black lacquer skirting with a gold line along both walls
    if (i !== 1) for (const s of [-1, 1]) { K(M.lacquer, boxAt(s * (half - .23), .25, (r.z0 + r.z1) / 2, .06, .5, r.z0 - r.z1)); K(M.gold, boxAt(s * (half - .26), .5, (r.z0 + r.z1) / 2, .02, .02, r.z0 - r.z1)); }
  });
  for (let i = 0; i < ROOMS.length - 1; i++) { const a = ROOMS[i], b = ROOMS[i + 1]; crossWall(a.z1, a.w, a.h, i === 1 ? M.matte : finish[i], b.w, b.h, finish[i + 1]); }
  // end walls
  K(M.lacquer, boxAt(0, 1.8 - 1.5, 10.1, 12, 6.6, .2)); solid(-6, 6, 10, 10.4);
  { const r = ROOMS[5]; K(M.velvet, boxAt(-(r.w / 2 + DOOR) / 2, r.h / 2, r.z1 + .1, r.w / 2 - DOOR, r.h, .2)); K(M.velvet, boxAt((r.w / 2 + DOOR) / 2, r.h / 2, r.z1 + .1, r.w / 2 - DOOR, r.h, .2)); K(M.velvet, boxAt(0, (r.h + DOOR_H) / 2, r.z1 + .1, DOOR * 2, r.h - DOOR_H, .2)); solid(-8, 8, r.z1 - .3, r.z1 + .15); }
  // The floor: one sheet of black gloss, cut away where the escalator comes up.
  K(M.floor, new T.PlaneGeometry(18, 117.6).rotateX(-Math.PI / 2).translate(0, 0, -112 + 117.6 / 2));
  for (const s of [-1, 1]) K(M.floor, new T.PlaneGeometry(4.8, 4.4).rotateX(-Math.PI / 2).translate(s * 3.6, 0, 7.8));

  // ---------- lights: colour per room, warm gold through all of it ----------
  // Each room has its own lights on paper, but only a small pool of real ones (4 on computers, 3 on phones) exists.
  // They take the nearest settings as you walk, and the farthest fades out before it swaps, so nothing pops.
  // The pool stays in the scene once built (at zero outside), so the light count never changes and nothing recompiles.
  const LIGHTS = [['#ffcf8a', 10, 13, 0, 3.2, 3], ['#ff9ac8', 14, 15, 0, 3.6, -9], ['#ffe2bf', 13, 15, 0, 3.6, -22], ['#d8f4ff', 18, 13, 1.5, 4.1, -38], ['#5fe0d8', 9, 9, 0, .9, -40],
    ['#ff2a1c', 20, 16, 0, 4.2, -55], ['#ff6a2a', 11, 10, 0, 1.2, -64], ['#ffb347', 22, 13, -2, .5, -76], ['#38d6c8', 18, 14, 3, 4.4, -84], ['#ffc060', 14, 11, 1, .5, -88], ['#ff4a22', 24, 16, 0, 3.2, -99], ['#ffb070', 14, 12, 0, 3.0, -107]]
    .map(([c, i, d, x, y, z]) => ({ color: new T.Color(c), i, d, p: new T.Vector3(x, y, z), dist: 0 }));
  const lights = Array.from({ length: hi ? 4 : 3 }, () => { const l = new T.PointLight('#ffffff', 0, 12, 1.6); l.name = 'kingyo-light'; return l; });
  const placeLights = (pl, on = 1) => {
    for (const L of LIGHTS) L.dist = L.p.distanceTo(pl);
    const order = [...LIGHTS].sort((a, b) => a.dist - b.dist), k = lights.length;
    lights.forEach((l, i) => { const L = order[i], fade = i === k - 1 ? smoothstepJS(0, 3, order[k].dist - L.dist) : 1; l.color.copy(L.color); l.distance = L.d; l.intensity = L.i * fade * on; l.position.copy(L.p).add(group.position); });
  };

  const fish = new FishField({ group, env, q, rooms: ROOMS.length });
  const glows = [];   // animated colours: {set(color)}
  const causticAt = (g, c) => bCaus.add(g, c);
  const n = (a, b) => Math.round(hi ? a : b);

  // ---------- 0 · the 8F landing: escalator, ticket gate, floor card, a wall tank ----------
  const steps = [];
  {
    const stepGeo = new T.BoxGeometry(1.9, .08, .38), stepMat = new T.MeshStandardMaterial({ color: '#1a1716', metalness: .7, roughness: .35, envMap: env });
    const stepMesh = new T.InstancedMesh(stepGeo, stepMat, 11); stepMesh.name = 'kingyo-escalator-steps'; group.add(stepMesh); steps.push(stepMesh);
    const slope = Math.tan(Math.PI / 6);
    for (const s of [-1, 1]) {
      const a = new T.Vector3(s * 1.08, 1.0, 5.2), b = new T.Vector3(s * 1.08, 1.0 - 5 * slope, 10.2);
      K(M.lacquer, bar(a, b, .05, 8)); K(M.glass, bar(new T.Vector3(s * 1.05, .5, 5.4), new T.Vector3(s * 1.05, .5 - 4.6 * slope, 10), .01, 4));
      const panel = new T.PlaneGeometry(4.9, .9).rotateY(Math.PI / 2); const pz = panel.attributes.position; for (let i = 0; i < pz.count; i++) { const z = pz.getZ(i); pz.setY(i, pz.getY(i) + .5 - (z + 2.45) * slope); } panel.translate(s * 1.05, 0, 7.65); panel.computeVertexNormals(); K(M.glass, panel);
      K(M.strip, bar(new T.Vector3(s * .97, .06, 5.6), new T.Vector3(s * .97, .06 - 4.4 * slope, 10), .012, 4));
      K(M.lacquer, boxAt(s * 1.2, -1.3, 7.8, .2, 2.8, 4.6));
    }
    K(M.gold, boxAt(0, .01, 5.55, 2.1, .02, .3));
    const deep = new T.Mesh(new T.PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2).translate(0, -3, 9), glowMat('#ff9a3a')); group.add(deep);
    K(M.matte, boxAt(0, -3.05, 8, 2.4, .1, 5));
    solid(-1.3, 1.3, 5.6, 10.3);
    // the ticket gate: four lacquer cabinets, smoked flaps that open as you come
    const cab = [[-5.2, 1.6], [-1.6, .9], [1.6, .9], [5.2, 1.6]];
    for (const [x, w] of cab) { K(M.lacquer, boxAt(x, .52, .5, w, 1.04, 1.4)); K(M.gold, boxAt(x, 1.05, .5, w + .02, .02, 1.42)); K(M.strip, boxAt(x, 1.065, .1, Math.min(.5, w * .5), .01, .16)); solid(x - w / 2, x + w / 2, -.2, 1.2); }
  }
  const flaps = [];
  {
    const flapMat = new T.MeshPhysicalMaterial({ color: '#3a1216', roughness: .15, transparent: true, opacity: .62, clearcoat: 1, emissive: '#5a0a14', emissiveIntensity: .35, envMap: env, depthWrite: false, side: T.DoubleSide });
    for (const [l, r] of [[-4.4, -2.05], [-1.15, 1.15], [2.05, 4.4]]) {
      const w = (r - l) / 2, cx = (l + r) / 2;
      for (const [hx, dir] of [[l, 1], [r, -1]]) { const pivot = new T.Group(); pivot.position.set(hx, .82, .5); const f = new T.Mesh(new T.BoxGeometry(w - .03, .5, .025), flapMat); f.position.x = dir * (w / 2); pivot.add(f); group.add(pivot); flaps.push({ pivot, dir, cx, open: 0 }); }
    }
  }
  {
    const signMat = t => new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: .7, roughness: .4, envMap: env });
    const sign = new T.Mesh(new T.PlaneGeometry(1.6, .5), signMat(signTex('8F'))); sign.position.set(0, 3.33, -1.72); group.add(sign);
    const panel = new T.Mesh(new T.PlaneGeometry(2.7, 1.62), signMat(signTex('panel'))); panel.position.set(-3.85, 1.95, -1.79); group.add(panel);
    K(M.lacquer, boxAt(-3.85, 1.95, -1.84, 2.84, 1.76, .06)); K(M.gold, boxAt(-3.85, 1.95, -1.81, 2.76, 1.68, .01));
    // the floor card on its stand [ph: the card's words live in dream-kingyo.js]
    K(M.lacquer, boxAt(3.6, .55, 3.4, .12, 1.1, .12)); K(M.lacquer, boxAt(3.6, .02, 3.4, .5, .04, .5));
    const card = new T.Mesh(new T.PlaneGeometry(.46, .58), new T.MeshStandardMaterial({ map: cardTex(), roughness: .5, emissive: '#ffffff', emissiveIntensity: .35 }));
    card.material.emissiveMap = card.material.map; card.position.set(3.6, 1.22, 3.47); card.rotation.x = -.45; group.add(card);
    const proxy = new T.Mesh(new T.BoxGeometry(.6, 1.4, .5)); proxy.position.set(3.6, .8, 3.4); proxy.visible = false; group.add(proxy); proxies.push(proxy);
    interact.push({ id: 'card', kind: 'card', label: 'Read the floor card', x: 3.6, z: 3.4, reach: 1.5, proxy }); proxy.userData.item = interact.at(-1);
    interact.push({ id: 'down', kind: 'exit', label: 'Ride the escalator down · Tokyo', x: 0, z: 5.1, reach: 1.1 });   // [ph]
    // the wall tank, set into the lacquer
    K(M.lacquer, boxAt(-5.78, 1.25, 3.2, .3, .8, 3.4)); K(M.gold, boxAt(-5.6, 1.25, 3.2, .04, .66, 3.2));
    const tankM = new T.Matrix4().makeTranslation(-5.55, 1.25, 3.2);
    K(M.glass, boxAt(-5.55, 1.25, 3.2, .42, .56, 3.0)); bWater.add(boxAt(-5.55, 1.25, 3.2, .4, .5, 2.96), '#3fb8c8');
    causticAt(new T.PlaneGeometry(.4, 2.96).rotateX(-Math.PI / 2).translate(-5.55, .99, 3.2), '#5fd0d8');
    const school = fish.add(new School({ id: 'wall', kind: 'box', matrix: tankM, ext: new T.Vector3(.16, .2, 1.4), top: .2, count: n(16, 9), pick: pickW([5, 3, 2, 0, 1]), size: [.07, .11], glow: '#1e4f55', rng: rnd }), 0);
    const item = { id: 'wall', kind: 'tank', label: 'Feed the wall tank', x: -5.2, z: 3.2, reach: 1.9, school }; item.proxy = hidden(boxAt(-5.55, 1.25, 3.2, .42, .56, 3.0), item); interact.push(item);
  }

  // ---------- 1 · the flower hall ----------
  const flowerMat = (hang, emis) => {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: T.DoubleSide, emissive: '#ffffff', emissiveIntensity: emis, envMap: env, envMapIntensity: .25 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, shared); s.uniforms.uHang = { value: hang };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uSway; uniform vec3 uPlayer; uniform float uHang;')
        .replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
  vec3 anchor = instanceMatrix[3].xyz; float sc = length(instanceMatrix[1].xyz);
#else
  vec3 anchor = vec3(0.0); float sc = 1.0;
#endif
float depth = uHang > 0.5 ? clamp(-position.y, 0.0, 1.2) * sc : 0.18;
float ph = anchor.x * 1.3 + anchor.z * 0.7;
vec2 sway = vec2(sin(uTime * 0.9 + ph), cos(uTime * 0.67 + ph * 1.3)) * 0.06 * uSway;
vec2 away = anchor.xz - uPlayer.xz; float dd = length(away) + 0.001;
float brush = uHang > 0.5 ? smoothstep(1.3, 0.3, dd) * smoothstep(2.7, 2.1, anchor.y - sc) : 0.0;
mvPosition.xz += (sway + away / dd * brush * 0.35) * depth * depth;
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;');
    };
    m.customProgramCacheKey = () => 'kingyo-flower-' + hang;
    return m;
  };
  const bloomMat = flowerMat(0, .32), hangMat = flowerMat(1, .36), leafMat = flowerMat(0, .08);
  const GEO = { chrys: chrysanthemum(), peony: peony(), orchid: orchid(), wist: wisteria(q), leaf: leaf() };
  const COL = {   // bloom colours from the reference room: pink, white, yellow, red, with lilac strands
    chrys: ['#f8f1ea', '#f6c936', '#f08fb0', '#d8283a', '#fff7d0'], peony: ['#f37aa5', '#b5132e', '#fbe9ee', '#ff8f7a', '#ffb7cf'], orchid: ['#fbf6fb', '#e1559b', '#f7e26a', '#f4b6d8'],
    wist: ['#b9a0e8', '#f4a6c8', '#f6eef0', '#f2e28a', '#d9b8f0'], leaf: ['#2f5a2a', '#3d6b2d', '#24461f'], canopy: ['#ffffff', '#f4e6ee', '#ffe9d6'],
  };
  const inst = (name, geo, mat, list) => {   // list of [x,y,z,yaw,pitch,scale,colorIndex]
    const mesh = new T.InstancedMesh(geo, mat, list.length), m = new T.Matrix4(), c = new T.Color(); mesh.name = 'kingyo-' + name;
    list.forEach(([x, y, z, yaw, pitch, s, ci, qq], i) => { m.compose(new T.Vector3(x, y, z), qq ?? new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ')), new T.Vector3(s, s, s)); mesh.setMatrixAt(i, m); c.set(COL[name][ci % COL[name].length]); c.offsetHSL(0, 0, (rnd() - .5) * .06); mesh.setColorAt(i, c); });
    mesh.computeBoundingSphere(); mesh.userData.noMirror = name !== 'canopy'; mesh.userData.room = 1; group.add(mesh); return mesh;
  };
  const blooms = { chrys: [], peony: [], orchid: [], leaf: [] }, strands = [];
  const kinds = ['chrys', 'chrys', 'peony', 'orchid'];
  // The ceiling, after reference 1: a solid mass of flowers lit from below. A painted canopy closes every gap
  // (the ceiling itself and overlapping cards under it), 3D blooms hang from it in masses, wisteria cascades through.
  const H1 = ROOMS[1].h, Y = new T.Vector3(0, 1, 0);
  const canopyTex = canvasTex(512, 512, (x, w, h) => blossoms(x, w, h, false)), ceilTex = canvasTex(512, 512, (x, w, h) => blossoms(x, w, h, true));
  ceilTex.wrapS = ceilTex.wrapT = T.RepeatWrapping; ceilTex.repeat.set(9, 14);
  M.canopyCeil = new T.MeshStandardMaterial({ map: ceilTex, emissiveMap: ceilTex, emissive: '#ffffff', emissiveIntensity: .32, roughness: .9 });
  const canopyMat = new T.MeshStandardMaterial({ map: canopyTex, emissiveMap: canopyTex, emissive: '#ffffff', emissiveIntensity: .38, roughness: .85, alphaTest: .45, side: T.DoubleSide });
  const canopy = [];
  for (let i = 0; i < n(420, 200); i++) canopy.push([(rnd() * 2 - 1) * 8.6, H1 - .12 - rnd() * .6, -2.4 - rnd() * 27.2, rnd() * 6.28, Math.PI / 2 + (rnd() - .5) * .7, 1.2 + rnd() * 1.1, (rnd() * 3) | 0]);
  for (const sx of [-1, 1]) for (let i = 0; i < n(60, 26); i++) canopy.push([sx * (8.75 - rnd() * .25), H1 - .4 - rnd() * 1.6, -2.4 - rnd() * 27.2, sx * Math.PI / 2 + (rnd() - .5) * .4, (rnd() - .5) * .5, 1 + rnd() * .9, (rnd() * 3) | 0]);
  inst('canopy', new T.PlaneGeometry(1, 1), canopyMat, canopy);
  K(M.canopyCeil, new T.PlaneGeometry(18, 28).rotateX(Math.PI / 2).translate(0, H1, -16));
  const onSphere = (c, r, k) => { const d = new T.Vector3(rnd() * 2 - 1, -.35 - rnd() * .9, rnd() * 2 - 1).normalize(); const q = new T.Quaternion().setFromUnitVectors(Y, d).multiply(new T.Quaternion().setFromAxisAngle(Y, rnd() * 6.28)); return [c.x + d.x * r, c.y + d.y * r * .8, c.z + d.z * r, 0, 0, k, (rnd() * 9) | 0, q]; };
  for (let i = 0; i < n(72, 28); i++) {   // hanging masses: blooms on the lower half of a round cluster, facing out and down
    const c = new T.Vector3((rnd() * 2 - 1) * 8, H1 - .45 - rnd() * .35, -3 - rnd() * 26), r = .45 + rnd() * .4;
    for (let k = 0; k < n(14, 9); k++) { const kind = kinds[(i + k) % 4], e = onSphere(c, r, (kind === 'orchid' ? 2.4 : 2) + rnd() * 1); blooms[kind].push(e); }
    for (let k = 0; k < n(5, 2); k++) blooms.leaf.push(onSphere(c, r * 1.05, 2 + rnd()));
  }
  for (let i = 0; i < n(200, 70); i++) { const k = kinds[i % 4]; blooms[k].push([(rnd() * 2 - 1) * 8.6, H1 - .2 - rnd() * .4, -2.4 - rnd() * 27.2, rnd() * 6.28, Math.PI - .3 + rnd() * .6, 1.8 + rnd() * 1.1, (rnd() * 9) | 0]); }
  for (let i = 0; i < n(480, 190); i++) { const x = (rnd() * 2 - 1) * 8.6, z = -2.6 - rnd() * 26.8, centre = Math.abs(x) < 2 ? .75 : 1; strands.push([x, H1 - .15 - rnd() * .3, z, rnd() * 6.28, 0, (.8 + rnd() * 1.0) * centre, (rnd() * 10) | 0]); }
  // the bowls, each on a black pedestal inside a mound of flowers
  const bowls = [];
  const smallProfile = [[0, 0], [.2, 0], [.26, .03], [.4, .12], [.49, .28], [.5, .42], [.45, .56], [.36, .65], [.33, .7]];
  const flare = (r0, y0, dr, dy, wob, petals_, seg = 48) => {   // a scalloped, flared rim band
    const P = [], I = [], rows = 6;
    for (let v = 0; v <= rows; v++) for (let j = 0; j <= seg; j++) { const a = j / seg * 6.283, t = v / rows, sc = Math.cos(a * petals_), r = r0 + dr * Math.pow(t, 1.3) + wob * t * sc, y = y0 + dy * t - dy * .2 * t * t + wob * .7 * t * sc; P.push(Math.cos(a) * r, y, Math.sin(a) * r); }
    for (let v = 0; v < rows; v++) for (let j = 0; j < seg; j++) { const a = v * (seg + 1) + j, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const lathe = (pts, k = 1, seg = 40) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r * k, y * k)), seg);
  const bowlGlass = merge([lathe(smallProfile), flare(.33, .7, .14, .12, .022, 8)]);
  const waterProfile = smallProfile.filter(([, y]) => y <= .58).map(([r, y]) => [r * .95, y + .01]).concat([[.45 * .95, .58]]);
  const waterGeo = lathe(waterProfile); const surfGeo = new T.CircleGeometry(.43, 32).rotateX(-Math.PI / 2);
  for (const [x, z] of [[-4.2, -8], [4.2, -8], [-4.2, -15], [4.2, -15], [-4.2, -22], [4.2, -22]]) {
    K(M.lacquer, boxAt(x, .45, z, .95, .9, .95)); K(M.gold, boxAt(x, .905, z, .97, .012, .97)); solid(x - .75, x + .75, z - .75, z + .75);
    const i = bowls.length, color = new T.Color(PALETTE[i % 2 ? 1 : 0][1]);
    K(M.bowlGlass, bowlGlass.clone().translate(x, .91, z));
    const parts = [[bWater.add(waterGeo.clone().translate(x, .91, z), color), 1], [bSurf.add(surfGeo.clone().translate(x, .91 + .58, z), color), 1], [bCaus.add(new T.CircleGeometry(.3, 24).rotateX(-Math.PI / 2).translate(x, .925, z), color), 1],
      [bPool.add(new T.CircleGeometry(1.1, 32).rotateX(-Math.PI / 2).translate(x, .935, z), color.clone().multiplyScalar(.5)), .5], [bPool.add(new T.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2).translate(x, .012, z), color.clone().multiplyScalar(.3)), .3]];
    const school = fish.add(new School({ id: 'bowl' + i, kind: 'sphere', matrix: new T.Matrix4().makeTranslation(x, .91 + .3, z), ext: new T.Vector3(.4, .27, .4), top: .25, count: n(9, 5), pick: pickW([3, 3, 1, 1, 3]), size: [.07, .1], speed: .8, glow: color.clone().multiplyScalar(.35), rng: rnd }), 1);
    const bowl = { id: 'bowl' + i, kind: 'bowl', label: 'Change this bowl’s light', x, z, reach: 1.75, school, index: i % 2 ? 1 : 0, color: color.clone(), target: color.clone(), parts, glowK: .35 };
    bowl.proxy = hidden(new T.SphereGeometry(.55, 12, 8).translate(x, 1.3, z), bowl); bowls.push(bowl); interact.push(bowl);
    // the mound: blooms around the bowl's foot on the pedestal, and a deeper ring on the floor
    for (let k = 0; k < n(34, 14); k++) { const a = rnd() * 6.283, r = .48 + rnd() * .14; blooms[kinds[k % 4]].push([x + Math.cos(a) * r, .93 + rnd() * .1, z + Math.sin(a) * r, rnd() * 6.28, rnd() * .5, .9 + rnd() * .6, (rnd() * 9) | 0]); }
    for (let k = 0; k < n(60, 22); k++) { const a = rnd() * 6.283, r = .62 + rnd() * .45; blooms[kinds[k % 4]].push([x + Math.cos(a) * r, .05 + rnd() * (1 - (r - .62) / .45) * .5, z + Math.sin(a) * r, rnd() * 6.28, rnd() * .6, 1 + rnd() * .8, (rnd() * 9) | 0]); }
    for (let k = 0; k < n(14, 6); k++) { const a = rnd() * 6.283, r = .6 + rnd() * .5; blooms.leaf.push([x + Math.cos(a) * r, .04 + rnd() * .3, z + Math.sin(a) * r, rnd() * 6.28, -.3 + rnd() * .6, 1.2 + rnd(), (rnd() * 3) | 0]); }
  }
  for (const k of Object.keys(blooms)) inst(k, GEO[k], k === 'leaf' ? leafMat : bloomMat, blooms[k]);
  const strandMesh = inst('wist', GEO.wist, hangMat, strands);
  // the checkered back wall
  {
    const z = ROOMS[1].z1 + .17, H = ROOMS[1].h, half = ROOMS[1].w / 2;
    const piece = (x0, x1, y0, y1) => { const w = x1 - x0, h = y1 - y0, g = new T.PlaneGeometry(w, h).translate((x0 + x1) / 2, (y0 + y1) / 2, z); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ((uv.getX(i) * w + x0) / 2.2), ((uv.getY(i) * h + y0) / 2.2)); K(M.checker, g); };
    piece(-half, -DOOR - .24, 0, H); piece(DOOR + .24, half, 0, H); piece(-DOOR - .24, DOOR + .24, DOOR_H + .24, H);
  }
  // red candle cubes: at the pedestals' corners, along the checker wall, by the card and around the great bowl
  const candles = [];
  for (const b of bowls) for (const [dx, dz] of [[-.62, -.62], [.62, -.62], [-.62, .62], [.62, .62]]) candles.push([b.x + dx, .055, b.z + dz]);
  for (let i = 0; i < 10; i++) { const x = -8 + i * 1.78; if (Math.abs(x) > 2) candles.push([x, .055, -29.5]); }
  candles.push([3.2, .055, 3.9], [4, .055, 3.9], [-3.3, .055, -1.2], [3.3, .055, -1.2]);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; candles.push([Math.cos(a) * 2.05, .055, -58.5 + Math.sin(a) * 2.05]); }
  const candleMesh = new T.InstancedMesh(new T.BoxGeometry(.11, .11, .11), M.candle, candles.length), flameMesh = new T.InstancedMesh(new T.SphereGeometry(.022, 8, 6).scale(1, 1.6, 1), M.flame, candles.length);
  { const m = new T.Matrix4(); candles.forEach(([x, y, z], i) => { candleMesh.setMatrixAt(i, m.makeTranslation(x, y, z)); flameMesh.setMatrixAt(i, m.makeTranslation(x, y + .005, z)); flameMesh.setColorAt(i, new T.Color('#ffb060')); }); }
  candleMesh.name = 'kingyo-candles'; flameMesh.name = 'kingyo-flames'; candleMesh.computeBoundingSphere(); flameMesh.computeBoundingSphere(); group.add(candleMesh, flameMesh);
  const flick = candles.map(() => rnd() * 10);
  // falling petals that settle on the floor and lift again when you walk through them
  const petalN = n(170, 60), petalGeo = petals([{ m: new T.Matrix4().makeTranslation(-.016, 0, 0), len: .032, wid: .022, curl: .4, b0: .9, b1: 1 }], 1);
  const petalMesh = new T.InstancedMesh(petalGeo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .6, emissive: '#ffffff', emissiveIntensity: .25 }), petalN);
  petalMesh.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;'); }; petalMesh.material.customProgramCacheKey = () => 'kingyo-petal';
  petalMesh.name = 'kingyo-petals'; petalMesh.frustumCulled = false; petalMesh.userData.room = 1; group.add(petalMesh);
  const petalCols = ['#f6b6cf', '#fff3f6', '#e8c8f4', '#f48aa8', '#fff0c0'];
  const P = []; for (let i = 0; i < petalN; i++) { const p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: rnd() * 6, ry: rnd() * 6, spin: 1 + rnd() * 2, rest: rnd() * 12, landed: rnd() < .6 }; P.push(p); petalMesh.setColorAt(i, new T.Color(petalCols[i % 5])); }
  const dropPetal = (p, high = true) => { p.x = (rnd() * 2 - 1) * 8.4; p.z = -2.6 - rnd() * 26.8; p.y = high ? H1 - .4 - rnd() * .4 : .004; p.vx = p.vz = 0; p.vy = -.3; p.landed = !high; p.rest = 8 + rnd() * 14; };
  for (const p of P) dropPetal(p, !p.landed);

  // ---------- 2 · the prism tank on woven bamboo ----------
  // KT, 22 Dec: closer to reference 2. A big, deep, clear tank of blue-green water, bright facet edges and streaks of
  // light on the acrylic, bubbles and caustics, cradled in thick, wide, glossy bamboo strips woven in sweeping bands.
  // Bamboo strips are flat slabs with a little thickness; a band is several laid side by side, weaving over and under.
  const slabBuf = () => ({ P: [], C: [], I: [] });
  const tv = new T.Vector3(), nv = new T.Vector3();
  function slab(buf, pts, across, w, th, col, weave = null) {
    const n = pts.length, base = buf.P.length / 3;
    for (let i = 0; i < n; i++) {
      tv.subVectors(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)]).normalize(); const a = across[i]; nv.crossVectors(tv, a).normalize();
      const off = weave ? Math.sin(i * weave.f + weave.ph) * th * 3.5 : 0,   // over and under, a strip's width apart
        shade = .86 + .14 * Math.sin(i * .37 + col.g * 11);
      for (const [sa, sn] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { const p = pts[i], o = th * sn + off; buf.P.push(p.x + a.x * w * sa + nv.x * o, p.y + a.y * w * sa + nv.y * o, p.z + a.z * w * sa + nv.z * o); const k = sn > 0 ? shade : shade * .76; buf.C.push(col.r * k, col.g * k, col.b * k); }
    }
    for (let i = 0; i < n - 1; i++) { const a0 = base + i * 4, b0 = a0 + 4; for (let f = 0; f < 4; f++) { const f2 = (f + 1) % 4; buf.I.push(a0 + f, b0 + f, a0 + f2, a0 + f2, b0 + f, b0 + f2); } }
  }
  // a band: count strips side by side across the curve, each strip weaving the other way to its neighbour
  function band(buf, N, at, count, w, gap, th, cols, weaveF = .55) {
    const pts = Array.from({ length: N + 1 }, (_, i) => at(i / N));
    for (let k = 0; k < count; k++) {
      const shift = (k - (count - 1) / 2) * (w + gap), ps = [], ac = [];
      for (const { p, across } of pts) { const q = p.clone().addScaledVector(across, shift); q.y = Math.max(.04, q.y); ps.push(q); ac.push(across); }   // nothing dips under the floor
      slab(buf, ps, ac, w, th, cols[(k + (rnd() * 3 | 0)) % cols.length], { f: weaveF, ph: k * Math.PI });
    }
  }
  const finishBamboo = (buf, name, room) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(buf.P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(buf.C, 3)); g.setIndex(buf.I); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new T.Mesh(g, M.bambooGloss); m.name = name; m.userData.room = room; group.add(m); return m; };
  M.bambooGloss = vEmit(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .8, clearcoatRoughness: .16, envMap: env, envMapIntensity: .42, emissive: '#ffffff', emissiveIntensity: .3, side: T.DoubleSide }), 'kingyo-bamboo-gloss');   // each strip glows faintly in its own colour
  M.edgeBright = new T.MeshBasicMaterial({ color: new T.Color('#e6f6ff').multiplyScalar(1.5), toneMapped: false, transparent: true, opacity: .85 });
  const streakTex = canvasTex(64, 8, (x, w) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, 8); }, false);
  M.streak = new T.MeshBasicMaterial({ color: '#bfe9ff', map: streakTex, transparent: true, opacity: .28, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide });
  // Clear water: blue-green, denser toward the glass edges (a longer path through it), lit from inside.
  const bClear = new Batch(vEmit(new T.MeshStandardMaterial({ vertexColors: true, color: '#6fe6f0', roughness: .08, transparent: true, depthWrite: false, emissive: '#ffffff', emissiveIntensity: .95, envMap: env, envMapIntensity: .3 }), 'kingyo-clear'), 'kingyo-clear-water');
  bClear.mat.onBeforeCompile = (sh => s2 => { sh(s2); s2.fragmentShader = s2.fragmentShader.replace('#include <opaque_fragment>', 'float kf = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\ndiffuseColor.a = mix(.05, .62, pow(kf, 1.5));\n#include <opaque_fragment>'); })(bClear.mat.onBeforeCompile);
  bClear.mat.customProgramCacheKey = () => 'kingyo-clear-1';
  const WATER = '#0fb8cc', WATER_GLOW = new T.Color('#06161a');   // a faint glow only: cyan added to red greys it
  // One layer only (it thickens toward the glass); a second, back-face layer frosted the water and greyed the fish.
  const clearWater = (geo, inner, m) => { bClear.add(geo.clone().scale(inner, inner, inner).applyMatrix4(m), WATER); };
  const bubblers = [];
  const bamboo2 = slabBuf(), honey = ['#f2b948', '#e8a338', '#f7cd68', '#de9c3a', '#f9d985', '#d4902c'].map(c => new T.Color(c));
  const PC = new T.Vector3(0, 0, -40);
  let prism;
  {
    // the tank: about 3x the old one, sheared into a rhombic prism and tipped, resting on its bamboo bed
    const HX = 2.5, HY = 1.75, HZ = 2.15;
    const S = new T.Matrix4().set(1, .3, 0, 0, 0, 1, 0, 0, 0, .16, 1, 0, 0, 0, 0, 1), R = new T.Matrix4().makeRotationFromEuler(new T.Euler(.08, .55, -.2, 'YXZ'));
    const local = R.clone().multiply(S);
    const corners = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push(new T.Vector3(x * HX, y * HY, z * HZ).applyMatrix4(local));
    const lift = .55 - Math.min(...corners.map(c => c.y));
    const Mx = new T.Matrix4().makeTranslation(PC.x, lift, PC.z).multiply(local);
    const box = new T.BoxGeometry(HX * 2, HY * 2, HZ * 2);
    const gm = new T.Mesh(box.clone().applyMatrix4(Mx), M.bowlGlass); gm.name = 'kingyo-prism'; group.add(gm);   // the clearer glass, so the fish keep their colour
    clearWater(box.clone(), .97, Mx);

    const cs = corners.map(c => c.clone().add(new T.Vector3(PC.x, lift, PC.z)));
    const E = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) { const d = (i ^ j); if (d === 1 || d === 2 || d === 4) E.push(bar(cs[i], cs[j], .026)); }
    K(M.edgeBright, merge(E));
    // light streaking down three faces of the acrylic
    for (const [axis, sgn, ang, off] of [['z', 1, .55, -.6], ['z', 1, .62, .9], ['x', 1, -.5, .2], ['y', 1, .3, 0], ['x', -1, .45, -.4]]) {
      const g = new T.PlaneGeometry(.16 + rnd() * .12, 4.6); g.rotateZ(ang); g.translate(off, 0, 0);
      if (axis === 'x') g.rotateY(Math.PI / 2).translate(sgn * (HX + .01), 0, 0); else if (axis === 'y') g.rotateX(Math.PI / 2).translate(0, sgn * (HY + .01), 0); else g.translate(0, 0, sgn * (HZ + .01));
      K(M.streak, g.applyMatrix4(Mx));
    }
    causticAt(new T.PlaneGeometry(HX * 2 * .96, HZ * 2 * .96).rotateX(-Math.PI / 2).translate(0, -HY * .97, 0).applyMatrix4(Mx), '#7fe8ff');
    causticAt(new T.CircleGeometry(5.2, 48).rotateX(-Math.PI / 2).translate(PC.x, .006, PC.z), '#2f7f86');
    bPool.add(new T.CircleGeometry(4.6, 40).rotateX(-Math.PI / 2).translate(PC.x, .008, PC.z), new T.Color('#c07a20').multiplyScalar(.4));
    const school = fish.add(new School({ id: 'prism', kind: 'box', matrix: Mx, ext: new T.Vector3(HX - .25, HY - .2, HZ - .25), top: HY - .18, count: n(170, 70), pick: pickW([7, 4, 1, 0, 1]), size: [.18, .3], speed: 1.6, glow: WATER_GLOW, rng: rnd }), 2);
    prism = { id: 'prism', kind: 'tank', label: 'Feed the prism tank', x: PC.x, z: PC.z, reach: 6.5, school, proxy: gm }; gm.userData.item = prism; interact.push(prism); proxies.push(gm);
    for (const [bx, bz] of [[-1.2, -.6], [.4, .9], [1.3, -1.1], [-.2, .2]]) bubblers.push({ s: school, x: bx, z: bz, every: .22, t: rnd() });
    // The bed, after reference 2: two flared rings cradle the bottom quarter of the tank; five arcs rise out of the
    // floor beside it, sweep up and over its back and come down again. Every band leans outward, and every strip end
    // rests on the floor. (You look in from the doorway, +z; "behind" is -z.)
    const out = th => new T.Vector3(Math.cos(th), 0, Math.sin(th)), lean = (th, l) => new T.Vector3(0, Math.cos(l), 0).addScaledVector(out(th), Math.sin(l)).normalize();
    for (let r = 0; r < 2; r++) {
      const ra = 3.45 + r * .5, rb = ra * .82, cy = .5 + r * .34, A = .2 + r * .12, ph = rnd() * 6.28, l = .45 + r * .25;
      band(bamboo2, n(120, 64), t => { const th = t * 6.283; return { p: new T.Vector3(Math.cos(th) * ra, cy + A * Math.sin(2 * th + ph), Math.sin(th) * rb).add(PC), across: lean(th, l) }; }, n(5, 3), .16, .06, .022, honey);
    }
    for (let r = 0; r < 5; r++) {
      const ra = 3.3 + r * .3, rb = ra * (.75 + rnd() * .12), c = -Math.PI / 2 + (r - 2) * .55 + (rnd() - .5) * .3, span = 3.0 + rnd() * 1.2, H = 1.5 + rnd() * 1.6, l = (r % 2 ? 1 : -1) * (.4 + rnd() * .4);
      band(bamboo2, n(110, 60), t => { const th = c - span / 2 + span * t; return { p: new T.Vector3(Math.cos(th) * ra, .05 + H * Math.pow(Math.sin(Math.PI * t), .85), Math.sin(th) * rb).add(PC), across: lean(th, l) }; }, n(5, 3), .16, .06, .022, honey);
    }
    solid(-4.9, 4.9, PC.z - 4.2, PC.z + 4.2);
  }
  finishBamboo(bamboo2, 'kingyo-bamboo-prism', 2);

  // ---------- 3 · the great lantern bowl in the red room ----------
  let great;
  {
    const C = new T.Vector3(0, 0, -58.5), base = .55;
    K(M.lacquer, new T.CylinderGeometry(1.75, 1.85, .3, 64).translate(C.x, .15, C.z)); K(M.lacquer, new T.CylinderGeometry(1.5, 1.55, .25, 64).translate(C.x, .42, C.z));
    K(M.gold, new T.CylinderGeometry(1.765, 1.765, .03, 64, 1, true).translate(C.x, .29, C.z)); K(M.gold, new T.CylinderGeometry(1.51, 1.51, .025, 64, 1, true).translate(C.x, .53, C.z));
    solid(-1.9, 1.9, C.z - 1.9, C.z + 1.9);
    const prof = [[0, 0], [.55, 0], [.62, .05], [.9, .25], [1.15, .55], [1.28, .9], [1.3, 1.15], [1.22, 1.45], [1.05, 1.7], [.92, 1.85], [.9, 1.95]];
    const glassG = merge([lathe(prof, 1, 72), flare(.9, 1.95, .52, .34, .075, 9, 96)]).translate(C.x, base, C.z);
    K(M.bowlGlass, glassG);
    const color = new T.Color('#ff3324');
    const wProf = prof.filter(([, y]) => y <= 1.62).map(([r, y]) => [r * .965, y + .015]).concat([[1.065, 1.62]]);
    K(M.glass, new T.SphereGeometry(1.3, 64, 14, 0, 6.283, 0, Math.PI / 2).scale(1, .42, 1).translate(C.x, base + 2.36, C.z));
    const parts = [[bWater.add(lathe(wProf, 1, 64).translate(C.x, base, C.z), color), 1], [bSurf.add(new T.CircleGeometry(1.06, 64).rotateX(-Math.PI / 2).translate(C.x, base + 1.62, C.z), color), 1],
      [bCaus.add(new T.CircleGeometry(.55, 40).rotateX(-Math.PI / 2).translate(C.x, base + .02, C.z), color), 1], [bPool.add(new T.PlaneGeometry(7, 7).rotateX(-Math.PI / 2).translate(C.x, .011, C.z), color.clone().multiplyScalar(.45)), .45]];
    K(M.gold, new T.TorusGeometry(1.3, .012, 6, 96).rotateX(Math.PI / 2).translate(C.x, base + 2.36, C.z));
    const school = fish.add(new School({ id: 'great', kind: 'sphere', matrix: new T.Matrix4().makeTranslation(C.x, base + .95, C.z), ext: new T.Vector3(1.05, .64, 1.05), top: .6, count: n(70, 32), pick: pickW([3, 3, 1, 2, 4]), size: [.12, .19], speed: .9, glow: color.clone().multiplyScalar(.4), rng: rnd }), 3);
    great = { id: 'great', kind: 'bowl', label: 'Change the great bowl’s light', x: C.x, z: C.z, reach: 2.9, school, index: 3, color: color.clone(), target: color.clone(), parts, glowK: .4 };
    great.proxy = hidden(new T.SphereGeometry(1.4, 16, 10).translate(C.x, base + 1.1, C.z), great); bowls.push(great); interact.push(great);
    // three line-art panels of our own behind it, and red folding screens either side
    const neon = neonTex(), panelMat = new T.MeshStandardMaterial({ map: neon, emissiveMap: neon, emissive: '#ffffff', emissiveIntensity: 1.5, roughness: .35, envMap: env });
    const panel = (u0, x, z, w, h, yaw) => { const g = new T.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (u0 + uv.getX(i)) / 3); g.rotateY(yaw).translate(x, 2.45, z); K(panelMat, g); K(M.lacquer, boxAt(0, 0, 0, w + .12, h + .12, .06).rotateY(yaw).translate(x - Math.sin(yaw) * .04, 2.45, z - Math.cos(yaw) * .04)); };
    panel(1, 0, -67.6, 2.6, 2.17, 0); panel(0, -3.1, -67.0, 2.2, 1.83, .38); panel(2, 3.1, -67.0, 2.2, 1.83, -.38);
    const sTex = screenTex();
    for (const s of [-1, 1]) {
      const leaves = []; for (let i = 0; i < 6; i++) { const z0 = -51.5 - i * .8, yaw = (i % 2 ? .45 : -.45) * s; const g = new T.PlaneGeometry(.82, 2.1).rotateY(s * Math.PI / 2 + yaw).translate(s * 5.9, 1.12, z0 - .4); leaves.push(g); }
      const m = new T.Mesh(merge(leaves), new T.MeshPhysicalMaterial({ map: sTex, roughness: .3, clearcoat: .8, side: T.DoubleSide, envMap: env, envMapIntensity: .6 })); group.add(m);
      solid(s > 0 ? 5.4 : -6.4, s > 0 ? 6.4 : -5.4, -56.5, -51);
    }
  }

  // ---------- 4 · the bamboo spiral, with prism tanks hung in it ----------
  // KT, 22 Dec: closer to reference 4. Chunky glossy strips in green, gold and teal wound densely round the room and
  // over it, and twice-size diamond and hexagon tanks of clear blue-green water hung low, near eye level, some inside
  // the spirals. Warm gold comes up from the floor; teal comes through the water.
  const hanging = [], bamboo4 = slabBuf();
  const grove = ['#8cc04a', '#b5d660', '#e8b23e', '#f2cd6a', '#36c2b0', '#62dccb', '#d9a03a', '#9fd06a'].map(c => new T.Color(c));
  {
    const H4 = ROOMS[4].h;
    const tankDefs = [['diamond', -4.3, 2.45, -72.6], ['hex', 4.1, 1.85, -73.6], ['hex', -5.4, 1.75, -78.8], ['diamond', 3.4, 2.5, -79.6], ['diamond', -3.6, 2.4, -85.2], ['hex', 5.3, 1.8, -85.6], ['hex', -4.9, 1.9, -89.6]];
    const inSpiral = new Set([0, 3, 4]);
    const wire = [];
    tankDefs.slice(0, hi ? 7 : 6).forEach(([kind, x, y, z], i) => {
      const tilt = (rnd() - .5) * .3;
      const Mx = new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt, rnd() * 3, tilt * .6)));
      const geo = kind === 'diamond' ? new T.OctahedronGeometry(1, 0).scale(1.15, 1.5, 1.15) : new T.CylinderGeometry(1.1, 1.1, 1.6, 6);
      K(M.bowlGlass, geo.clone().applyMatrix4(Mx)); clearWater(geo.clone(), .95, Mx);
      const vs = []; { const pos = geo.attributes.position; for (let k = 0; k < pos.count; k++) vs.push(new T.Vector3().fromBufferAttribute(pos, k).applyMatrix4(Mx)); }
      const eg = new T.EdgesGeometry(geo, 20), ea = eg.attributes.position, bars = []; for (let k = 0; k < ea.count; k += 2) bars.push(bar(new T.Vector3().fromBufferAttribute(ea, k).applyMatrix4(Mx), new T.Vector3().fromBufferAttribute(ea, k + 1).applyMatrix4(Mx), .02));
      K(M.edgeBright, merge(bars));
      { const g = new T.PlaneGeometry(.14, kind === 'diamond' ? 2.2 : 1.5).rotateZ(.5).translate(.2, 0, kind === 'diamond' ? .62 : 1.0); K(M.streak, g.applyMatrix4(Mx)); }
      const topY = Math.max(...vs.map(v => v.y)); wire.push(bar(new T.Vector3(x, topY, z), new T.Vector3(x, H4, z), .005, 4));
      causticAt(new T.CircleGeometry(2.1, 32).rotateX(-Math.PI / 2).translate(x, .008, z), new T.Color('#3fd8c6').multiplyScalar(.75));
      bPool.add(new T.CircleGeometry(2.6, 32).rotateX(-Math.PI / 2).translate(x, .006, z), new T.Color('#ffb347').multiplyScalar(.5));   // warm gold up from the floor
      const ext = kind === 'diamond' ? new T.Vector3(.92, 1.2, .92) : new T.Vector3(.84, .66, .84);
      const school = fish.add(new School({ id: 'hang' + i, kind: kind === 'diamond' ? 'diamond' : 'cyl', matrix: Mx, ext, top: kind === 'diamond' ? 1.0 : .64, count: n(26, 9), pick: pickW([6, 3, 2, 0, 1]), size: [.1, .16], speed: 1.2, glow: WATER_GLOW, rng: rnd }), 4);
      const item = { id: 'hang' + i, kind: 'tank', label: 'Feed the hanging tank', x, z, reach: 2.4, school }; item.proxy = hidden(geo.clone().applyMatrix4(Mx), item); interact.push(item); hanging.push(item);
      bubblers.push({ s: school, x: 0, z: 0, every: .5, t: rnd() });
      solid(x - 1.25, x + 1.25, z - 1.25, z + 1.25);
      if (inSpiral.has(i)) {   // a spiral wound round this tank, floor to ceiling
        const dir = i % 2 ? -1 : 1, r0 = 1.85, turns = 1.8;
        band(bamboo4, n(170, 90), t => { const th = dir * t * turns * 6.283, r = r0 * (1 - t * .25); return { p: new T.Vector3(x + Math.cos(th) * r, .15 + t * (H4 - .5), z + Math.sin(th) * r), across: new T.Vector3(0, 1, 0) }; }, n(5, 3), .13, .02, .024, grove, .5);
        solid(x - r0 - .15, x + r0 + .15, z - r0 - .15, z + r0 + .15);
      }
    });
    // arches overhead, leaning different ways, each a wide woven band; their feet stand against the walls
    for (let a = 0; a < n(8, 5); a++) {
      const yaw = -.5 + a * (1 / (n(8, 5) - 1)) + (rnd() - .5) * .1, z0 = -71.5 - a * (17 / (n(8, 5) - 1)), span = 8.3, nrm = new T.Vector3(-Math.sin(yaw), 0, Math.cos(yaw));
      band(bamboo4, n(110, 64), t => { const th = Math.PI * t; return { p: new T.Vector3(-Math.cos(th) * span, Math.sin(th) * (H4 - .35) * (.93 + .05 * Math.sin(a)), 0).applyAxisAngle(new T.Vector3(0, 1, 0), -yaw).add(new T.Vector3(0, 0, z0)), across: nrm }; }, n(4, 3), .15, .02, .022, grove, .45);
    }
    // two long sweeps low along the walls, so the strips frame the view at eye height too
    for (const sx of [-1, 1]) band(bamboo4, n(120, 60), t => ({ p: new T.Vector3(sx * (7.6 - .5 * Math.sin(t * 6.283)), .5 + 1.6 * Math.sin(t * Math.PI) * (.6 + .4 * Math.sin(t * 9)), -69 - t * 22), across: new T.Vector3(0, 1, 0) }), n(4, 3), .14, .02, .022, grove, .5);
    K(new T.MeshStandardMaterial({ color: '#c9c2b0', metalness: .8, roughness: .3 }), merge(wire));
  }
  finishBamboo(bamboo4, 'kingyo-bamboo-spiral', 4);

  // ---------- 5 · the spider-lily room: low tanks seen from above, under paper lanterns ----------
  const lilyTanks = []; let lanternRig = null;
  {
    const moss = [], blades = [], stems = [], heads = [], lanterns = [];
    const plinthTop = .5, W = 1.6, D = 1.1, H = .42;
    for (const x of [-5.2, -2.6, 2.6, 5.2]) for (const z of [-97.5, -104.5]) {
      K(M.lacquer, boxAt(x, plinthTop / 2, z, W + .1, plinthTop, D + .1)); solid(x - W / 2 - .1, x + W / 2 + .1, z - D / 2 - .1, z + D / 2 + .1);
      const cy = plinthTop + H / 2; K(M.glass, boxAt(x, cy, z, W, H, D));
      const color = new T.Color('#b8e4dc');
      bWater.add(boxAt(x, cy - .02, z, W - .04, H - .06, D - .04), '#6fb9a8'); bSurf.add(new T.PlaneGeometry(W - .04, D - .04).rotateX(-Math.PI / 2).translate(x, cy + H / 2 - .06, z), '#7fd0c0');
      K(M.sand, boxAt(x, plinthTop + .012, z, W - .04, .02, D - .04));
      causticAt(new T.PlaneGeometry(W - .06, D - .06).rotateX(-Math.PI / 2).translate(x, plinthTop + .025, z), color);
      for (let k = 0; k < n(26, 12); k++) { const mx = x + (rnd() - .5) * (W - .2), mz = z + (rnd() - .5) * (D - .2); moss.push([mx, plinthTop + .03, mz, rnd() * 6, 0, .04 + rnd() * .06]); }
      for (let k = 0; k < n(30, 12); k++) blades.push([x + (rnd() - .5) * (W - .2), plinthTop + .02, z + (rnd() - .5) * (D - .2), rnd() * 6, (rnd() - .5) * .5, .6 + rnd() * .8]);
      for (let k = 0; k < 3; k++) { const lx = x + (k - 1) * .42 + (rnd() - .5) * .1, lz = z + (rnd() - .5) * .5, h = .75 + rnd() * .55; stems.push([lx, plinthTop + .03, lz, h]); heads.push([lx, plinthTop + .03 + h, lz, rnd() * 6]); }
      const Mx = new T.Matrix4().makeTranslation(x, cy - .03, z);
      const school = fish.add(new School({ id: 'lily' + lilyTanks.length, kind: 'box', matrix: Mx, ext: new T.Vector3(.72, .13, .48), top: .1, count: n(18, 8), pick: pickW([2, 6, 1, 0, 3]), size: [.08, .13], speed: .8, glow: '#20302c', rng: rnd }), 5);
      const item = { id: 'lily' + lilyTanks.length, kind: 'tank', label: 'Feed the lily tank', x, z, reach: 1.5, school }; item.proxy = hidden(boxAt(x, cy, z, W, H, D), item); interact.push(item); lilyTanks.push(item);
    }
    // KT, 22 Dec: a quiet door in the back corner, behind the lantern-lit plinths, leads down to Lantern Tide.
    // Low red lacquer, a gold ring pull, moss at its foot and the temple's green light leaking under it.
    { const dx = 7.62, dz = -109.4;   // stands .2 m proud of the wall (x 7.8), so nothing z-fights and the skirting stays behind it
      solid(dx - .2, dx + .3, dz - .7, dz + .7);   // you stop at the door instead of pushing your face through it
      K(M.lacquer, boxAt(dx + .1, .95, dz, .32, 1.9, 1.34));   // the frame's back sits inside the wall
      K(M.gold, boxAt(dx - .065, 1.9, dz, .015, .03, 1.38)); for (const s of [-1, 1]) K(M.gold, boxAt(dx - .065, .95, dz + s * .685, .015, 1.9, .03));   // a thin gold edge so the door reads against the velvet
      K(M.doorRed ??= new T.MeshPhysicalMaterial({ color: '#a3141c', emissive: '#3a0508', emissiveIntensity: .7, roughness: .35, clearcoat: 1, clearcoatRoughness: .15, envMap: M.lacquerRed.envMap, envMapIntensity: .6 }), boxAt(dx - .1, .85, dz, .06, 1.6, 1.0)); K(M.gold, boxAt(dx - .14, 1.66, dz, .02, .02, 1.04));   // the panel has its own brighter red, so the door reads against the velvet
      K(M.gold, new T.TorusGeometry(.055, .009, 6, 20).rotateY(Math.PI / 2).translate(dx - .16, .95, dz - .3));
      bPool.add(new T.PlaneGeometry(1.4, 1.1).rotateX(-Math.PI / 2).translate(dx - .55, .007, dz), new T.Color('#2f8a6a'));
      for (let k = 0; k < n(10, 5); k++) moss.push([dx - .12 - rnd() * .25, .01, dz + (rnd() - .5) * 1.1, rnd() * 6, 0, .03 + rnd() * .05]);
      const item = { id: 'tide', kind: 'tide', label: 'Go down to Lantern Tide', x: dx - .7, z: dz, reach: 1.25 };   // [ph]
      item.proxy = hidden(boxAt(dx - .08, .85, dz, .1, 1.7, 1.1), item); interact.push(item); }
    const mossMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1).scale(1, .45, 1), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .95 }), moss.length), m = new T.Matrix4(), c = new T.Color();
    moss.forEach(([x, y, z, a, , s], i) => { mossMesh.setMatrixAt(i, m.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a), new T.Vector3(s, s, s))); mossMesh.setColorAt(i, c.set(['#4e7a2a', '#6b8f32', '#3c6526', '#7d9a3a'][i % 4])); });
    mossMesh.name = 'kingyo-moss'; mossMesh.computeBoundingSphere(); group.add(mossMesh);
    const bladeGeo = petals([{ m: new T.Matrix4().makeRotationZ(Math.PI / 2), len: .2, wid: .014, curl: -.25, b0: .55, b1: 1, point: true }], 3);
    const bladeMesh = new T.InstancedMesh(bladeGeo, new T.MeshStandardMaterial({ vertexColors: true, color: '#5e9a3a', side: T.DoubleSide, roughness: .7 }), blades.length);
    blades.forEach(([x, y, z, a, tilt, s], i) => bladeMesh.setMatrixAt(i, m.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(tilt, a, 0)), new T.Vector3(s, s, s))));
    bladeMesh.name = 'kingyo-blades'; bladeMesh.computeBoundingSphere(); group.add(bladeMesh);
    const stemMesh = new T.InstancedMesh(new T.CylinderGeometry(.005, .007, 1, 5).translate(0, .5, 0), M.stem, stems.length);
    stems.forEach(([x, y, z, h], i) => stemMesh.setMatrixAt(i, m.compose(new T.Vector3(x, y, z), new T.Quaternion(), new T.Vector3(1, h, 1))));
    stemMesh.name = 'kingyo-lily-stems'; stemMesh.computeBoundingSphere(); group.add(stemMesh);
    const headMesh = new T.InstancedMesh(lilyHead(), new T.MeshStandardMaterial({ vertexColors: true, color: '#e0141c', side: T.DoubleSide, roughness: .45, emissive: '#5a0004', emissiveIntensity: .6 }), heads.length);
    heads.forEach(([x, y, z, a], i) => headMesh.setMatrixAt(i, m.compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a), new T.Vector3(1.15, 1.15, 1.15))));
    headMesh.name = 'kingyo-lily-heads'; headMesh.computeBoundingSphere(); group.add(headMesh);
    // paper lanterns
    const H5 = ROOMS[5].h;
    for (const x of [-3.9, 0, 3.9]) for (const z of [-95, -101, -107]) lanterns.push([x + (rnd() - .5) * .4, 2.55 + rnd() * .5, z + (rnd() - .5) * .6]);
    const paper = paperTex(), lp = []; for (let i = 0; i <= 12; i++) { const t = i / 12, y = -.3 + t * .6; lp.push(new T.Vector2(.08 + .22 * Math.sin(Math.PI * t), y)); }
    const lanternMesh = new T.InstancedMesh(new T.LatheGeometry(lp, 24), new T.MeshStandardMaterial({ map: paper, emissiveMap: paper, emissive: '#ff9a4a', emissiveIntensity: 1.5, roughness: .85, side: T.DoubleSide }), lanterns.length);
    const capMesh = new T.InstancedMesh(new T.CylinderGeometry(.1, .1, .05, 16), M.lacquer, lanterns.length * 2);
    const tasselMesh = new T.InstancedMesh(new T.CylinderGeometry(.008, .03, .32, 8).translate(0, -.16, 0), new T.MeshStandardMaterial({ color: '#a00d14', roughness: .8 }), lanterns.length);
    const cords = [];
    lanterns.forEach(([x, y, z]) => cords.push(bar(new T.Vector3(x, y + .32, z), new T.Vector3(x, H5, z), .004, 4)));
    K(M.lacquer, merge(cords));
    lanternMesh.name = 'kingyo-lanterns'; capMesh.name = 'kingyo-lantern-caps'; tasselMesh.name = 'kingyo-tassels';
    for (const o of [lanternMesh, capMesh, tasselMesh, mossMesh, bladeMesh, stemMesh, headMesh]) { o.userData.room = 5; if (o.instanceMatrix.usage !== T.DynamicDrawUsage && o !== mossMesh && o !== bladeMesh && o !== stemMesh && o !== headMesh) o.instanceMatrix.setUsage(T.DynamicDrawUsage); if (!o.parent) { o.frustumCulled = false; group.add(o); } }
    lanternRig = { lanterns, lanternMesh, capMesh, tasselMesh };
    interact.push({ id: 'out', kind: 'exit', label: 'Take the lift down · Tokyo', x: 0, z: -111, reach: 1.4 });   // [ph]
    const glow = new T.Mesh(new T.PlaneGeometry(3.2, 3).translate(0, 1.5, -111.88), glowMat('#ffb070')); group.add(glow);
    K(M.lacquer, boxAt(0, 1.5, -112.1, 3.2, 3, .05));
  }

  // ---------- photo marks ----------
  const SPOTS = [   // where to stand, and what the shot looks at
    { x: -2.4, z: 3.2, look: [0, 1.7, -9] }, { x: 0, z: -4.2, look: [0, 2.2, -18] }, { x: 2.2, z: -32.6, look: [0, 2.1, -40] },
    { x: 0, z: -51.6, look: [0, 1.7, -58.5] }, { x: -.2, z: -70.4, look: [-1.4, 2.1, -79] }, { x: 0, z: -100.6, look: [-2.6, .55, -98.6] },
  ];
  const spotMesh = new T.InstancedMesh(new T.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: spotTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#c99242', toneMapped: false }), SPOTS.length);
  SPOTS.forEach((s, i) => { spotMesh.setMatrixAt(i, new T.Matrix4().makeTranslation(s.x, .008, s.z)); interact.push({ id: 'spot' + i, kind: 'spot', label: 'Frame the shot', x: s.x, z: s.z, reach: .62, spot: s }); });
  spotMesh.name = 'kingyo-photo-marks'; spotMesh.computeBoundingSphere(); group.add(spotMesh);

  // ---------- merge the kit and the caustics ----------
  for (const [mat, list] of kit) { const m = new T.Mesh(merge(list), mat); m.name = 'kingyo-kit'; group.add(m); }
  for (const b of [bWater, bClear, bSurf, bCaus, bPool]) b.finish();
  fish.finish();

  // ---------- behaviour ----------
  const tmp = new T.Vector3(), tmp2 = new T.Vector3(), mtx = new T.Matrix4(), qt = new T.Quaternion(), e = new T.Euler(), sv = new T.Vector3();
  const live = room => s => Math.abs(s.room - room) <= 1;
  let stepT = 0;
  function cycle(bowl) {
    bowl.index = (bowl.index + 1) % PALETTE.length; bowl.target.set(PALETTE[bowl.index][1]);
    bowl.school.excite = 1.6; bowl.school.excitePoint.set(0, 0, 0);
    return PALETTE[bowl.index][0];
  }
  function feed(item, hallPoint) {
    const s = item.school; const local = hallPoint ? s.toLocal(hallPoint, tmp) : tmp.set(0, s.top, 0);
    return fish.feed(s, local, item.kind === 'tank' ? 9 : 6);
  }
  // Room culling: a mesh that belongs to one room is drawn only from that room or the next (walls hide the rest).
  const roomMeshes = group.children.filter(o => o.userData.room !== undefined);
  function update(dt, t, { player, speed, quiet }) {
    shared.uTime.value = t; shared.uSway.value = quiet ? 0 : 1; shared.uPlayer.value.copy(player);
    const room = roomAt(player.z);
    for (const o of roomMeshes) o.visible = Math.abs(o.userData.room - room) <= 1;
    // fish: the glass you stand at draws them; a fast move past it scatters them
    for (const s of fish.schools) {
      if (Math.abs(s.room - room) > 1) continue;
      const d = Math.hypot(player.x - s.center.x, player.z - s.center.z) - s.radius;
      s.toLocal(player, tmp2);
      const w = smoothstepJS(2.6, .5, d);
      if (w > 0) { if (!s.target) s.target = new T.Vector3(); s.target.copy(tmp2); const len = Math.hypot(tmp2.x / s.ext.x, tmp2.z / s.ext.z) || 1; s.target.set(tmp2.x / len * s.ext.x * .78, Math.min(s.top - .06, Math.max(-s.ext.y * .6, tmp2.y)), tmp2.z / len * s.ext.z * .78); }
      s.targetW = w;
      if (speed > 4.2 && d < 3) { s.fright = 1.3; s.fleeFrom.copy(tmp2); }
    }
    fish.update(dt, t, live(room), quiet);
    // bubbles rise in the clear tanks
    for (const b of bubblers) {
      if (Math.abs(b.s.room - room) > 1 || (b.t -= dt) > 0) continue;
      b.t = b.every * (.6 + rnd() * .8); b.top ??= b.s.toHall(0, b.s.top, 0).y;
      fish.bubble(b.s.toHall(b.x + (rnd() - .5) * .2, -b.s.ext.y * .85, b.z + (rnd() - .5) * .2, tmp), b.top, 1.6 + rnd() * 1.4);
    }
    // bowls ease toward their new light
    const fc = new T.Color();
    for (const b of bowls) {
      if (b.color.equals(b.target)) continue;
      b.color.lerp(b.target, Math.min(1, dt * 3)); if (Math.abs(b.color.r - b.target.r) + Math.abs(b.color.g - b.target.g) + Math.abs(b.color.b - b.target.b) < .004) b.color.copy(b.target);
      for (const [[batch, i], k] of b.parts) batch.set(i, fc.copy(b.color).multiplyScalar(k));
      fish.setGlow(b.school, b.color, b.glowK);
    }
    // candles breathe
    for (let i = 0; i < candles.length; i++) { const f = quiet ? .9 : .75 + .25 * Math.sin(t * 9 + flick[i]) * Math.sin(t * 3.7 + flick[i] * 2); flameMesh.setColorAt(i, fc.setRGB(1.6 * f, .75 * f, .32 * f)); }
    flameMesh.instanceColor.needsUpdate = true;
    // petals: fall, settle, lift around your feet
    if (room <= 2) {
      const moving = speed > .5;
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        const dx = p.x - player.x, dz = p.z - player.z, d = Math.hypot(dx, dz);
        if (moving && d < .85 && p.y < 1.6) { const k = (.85 - d) / .85 * Math.min(1.6, speed * .35); p.vx += dx / (d + .01) * k * 2.2; p.vz += dz / (d + .01) * k * 2.2; if (p.landed) { p.landed = false; p.vy = .6 + k; } }
        if (p.landed) { p.rest -= dt; if (p.rest < 0 && !quiet) dropPetal(p, true); }
        else {
          p.vy += (p.y > .02 ? -1.2 : 0) * dt; p.vy = Math.max(p.vy, quiet ? -.25 : -.42);
          const flutter = quiet ? 0 : Math.sin(t * 2.3 + i) * .25;
          p.x += (p.vx + flutter) * dt; p.z += (p.vz + Math.cos(t * 1.9 + i) * .12 * (quiet ? 0 : 1)) * dt; p.y += p.vy * dt;
          p.vx *= 1 - dt * 1.2; p.vz *= 1 - dt * 1.2;
          p.rx += dt * p.spin * (quiet ? .2 : 1); p.ry += dt * p.spin * .7;
          if (p.y <= .004) { p.y = .004; p.vy = 0; p.landed = true; p.rest = 10 + rnd() * 16; p.rx = Math.PI / 2 * 0; }
          p.x = Math.max(-8.6, Math.min(8.6, p.x)); p.z = Math.max(-29.6, Math.min(-2.3, p.z));
        }
        e.set(p.landed ? 0 : p.rx, p.ry, p.landed ? 0 : p.rx * .6); qt.setFromEuler(e); mtx.compose(sv.set(p.x, p.y, p.z), qt, tmp.set(1, 1, 1)); petalMesh.setMatrixAt(i, mtx);
      }
      petalMesh.instanceMatrix.needsUpdate = true;
    }
    // the gate opens for you
    for (const f of flaps) { const d = Math.hypot(player.x - f.cx, player.z - .5); const want = d < 2.2 ? 1 : 0; f.open += (want - f.open) * Math.min(1, dt * 5); f.pivot.rotation.y = f.dir * f.open * 1.45; }
    // the escalator keeps arriving
    if (!quiet) stepT += dt * .42;
    { const slope = Math.tan(Math.PI / 6), u = stepT % .38; for (let k = 0; k < 11; k++) { const along = k * .38 + .38 - u; steps[0].setMatrixAt(k, mtx.makeTranslation(0, -.04 - Math.max(0, along - .3) * slope, 5.7 + along)); } steps[0].instanceMatrix.needsUpdate = true; }
    // the lanterns turn a little on their cords
    if (room >= 4) placeLanterns(t, quiet);
    spotMesh.material.opacity = .55 + .35 * Math.sin(t * 2.2) * (quiet ? 0 : 1);
    placeLights(player, 1);
  }
  function placeLanterns(t, quiet) {
    {
      const { lanterns, lanternMesh, capMesh, tasselMesh } = lanternRig;
      lanterns.forEach(([x, y, z], i) => {
        const sw = quiet ? 0 : Math.sin(t * .6 + i * 1.7) * .03, tw = quiet ? 0 : t * .1 + i;
        qt.setFromEuler(e.set(sw, tw, sw * .7));
        lanternMesh.setMatrixAt(i, mtx.compose(sv.set(x, y, z), qt, tmp.set(1, 1, 1)));
        capMesh.setMatrixAt(i * 2, mtx.compose(sv.set(x, y + .31, z), qt, tmp)); capMesh.setMatrixAt(i * 2 + 1, mtx.compose(sv.set(x, y - .31, z), qt, tmp));
        tasselMesh.setMatrixAt(i, mtx.compose(sv.set(x, y - .33, z), qt, tmp));
      });
      lanternMesh.instanceMatrix.needsUpdate = capMesh.instanceMatrix.needsUpdate = tasselMesh.instanceMatrix.needsUpdate = true;
    }
  }
  placeLanterns(0, true);
  update(0, 0, { player: new T.Vector3(0, 1.6, 4), speed: 0, quiet: true });
  return { group, colliders, interact, proxies, lights, fish, bowls, lilyTanks, hanging, prism, great, spots: SPOTS, env, cycle, feed, update, placeLights, strandMesh, petals: P, get sway() { return shared.uSway.value; } };
}
function smoothstepJS(a, b, v) { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }
