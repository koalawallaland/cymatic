// sky-kit.js — small helpers shared by Sky Node · 45F [ph] (sky-node.js, sky-console.js, sky-city.js).
// Geometry merging, canvas textures, a seeded random, and the soft-glow texture. Nothing here is drawn by itself.
import * as T from 'three';

export const seeded = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Merge a list of geometries into one (non-indexed), keeping uv and vertex colour when any part has it.
export function merge(list) {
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
  out.computeBoundingSphere();
  return out;
}
export const tint = (g, c) => { const col = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
export const boxAt = (x, y, z, w, h, d) => new T.BoxGeometry(w, h, d).translate(x, y, z);
export function bar(a, b, r, seg = 6) {   // a thin cylinder between two points
  const d = new T.Vector3().subVectors(b, a), len = d.length();
  const g = new T.CylinderGeometry(r, r, len, seg, 1, true);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}
// A kit: static pieces collected per material, merged into one mesh each at the end (one draw per material).
export function makeKit(group, prefix) {
  const kit = new Map();
  const K = (mat, g, m4) => { if (m4) g.applyMatrix4(m4); if (!kit.has(mat)) kit.set(mat, []); kit.get(mat).push(g); return g; };
  K.finish = () => { const out = []; for (const [mat, list] of kit) { const m = new T.Mesh(merge(list), mat); m.name = prefix + '-kit'; group.add(m); out.push(m); } kit.clear(); return out; };
  return K;
}

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const noise = (x, w, h, n, a, c = '255,255,255') => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${c},${Math.random() * a})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
export const glowTex = () => canvasTex(128, 128, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }, false);

// Crumpled foil, as a tangent-space normal map: overlapping facets, each tipped a different way, with sharp creases.
export function crinkleTex(rnd, size = 512) {
  return canvasTex(size, size, (x, w) => {
    x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 700; i++) {
      const cx = rnd() * w, cy = rnd() * w, r = 14 + rnd() * 60, a0 = rnd() * 6.283, k = 3 + (rnd() * 3 | 0);
      const nx = 128 + (rnd() - .5) * 150, ny = 128 + (rnd() - .5) * 150;
      x.fillStyle = `rgba(${nx | 0},${ny | 0},${(230 + rnd() * 25) | 0},.55)`;
      x.beginPath(); for (let j = 0; j < k; j++) { const a = a0 + j / k * 6.283 + (rnd() - .5) * .8, rr = r * (.6 + rnd() * .7); if (j) x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill();
    }
    x.lineWidth = 1.6; for (let i = 0; i < 160; i++) { const v = rnd() > .5; x.strokeStyle = v ? 'rgba(200,128,255,.5)' : 'rgba(60,128,255,.5)'; x.beginPath(); let px = rnd() * w, py = rnd() * w; x.moveTo(px, py); for (let s = 0; s < 4; s++) { px += (rnd() - .5) * 60; py += (rnd() - .5) * 60; x.lineTo(px, py); } x.stroke(); }
  }, false);
}

// Fragment-shader colour output that agrees with the built-in materials (tone mapping and colour space).
export const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// A hash and value noise, for the hand-written shaders.
export const GLSL_NOISE = `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1,0)), u.x), mix(hash12(i + vec2(0,1)), hash12(i + vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float a = .5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;
