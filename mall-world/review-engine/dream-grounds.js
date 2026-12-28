// dream-grounds.js — what the open-air places and the plane were missing (KT, 28 Dec 2026: "They all need the new look dude").
// Lamp posts, paper lanterns, palms, umbrellas and loungers, one InstancedMesh for each kind in each place, plus the ceiling
// strips in the plane. dream-look.js hangs its cones under LAMPS and paints its mirrors with WET.
import * as T from 'three';
import { surf } from './dream-surfaces.js?v=look8';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const posts = (x, z, list) => list.map(([a, b]) => [x + a, 2.92, z + b]);
const ROW = [[-10.5, -3], [10.5, -3], [-10.5, 6], [10.5, 6], [-10.5, 14], [10.5, 14]];   // both sides of a pool terrace
const DEL = { victorian: [510, 0], cabanas: [510, 72], views: [510, 144], village: [510, 216], shore: [510, 288] };
export const LAMPS = {
  standard: posts(330, 0, [[-9.5, -1], [-9.5, -12.5], [14.5, -1], [14.5, -12.5], [-5, 9], [6, 9]]),
  delgrounds: posts(510, 360, [[-6, 4], [6, 4], [-6, -4], [6, -4], [-14, -14], [14, -14]]),
  jiufen: [2, 4, 6, 8, 10, 12].flatMap(i => [-1, 1].map(s => [600 + s * 2.25, 1.86 + i * .07, -4 - i * .84])).concat([[-2.6, 2], [2.6, 2], [-2.6, 6], [2.6, 6]].map(([x, z]) => [600 + x, 2.3, z])),
  catalina: [-3, 3, 9].flatMap(z => [-1, 1].map(s => [780 + s * 2.1, 2.92, z])).concat([[-8, 2.92, -9], [6, 2.92, -9]].map(([x, y, z]) => [780 + x, y, z])),
};
for (const k in DEL) LAMPS[k] = posts(...DEL[k], k === 'victorian' ? [[-8, -3.6], [8, -3.6], ...ROW.slice(2)] : ROW);

// Where the ground is wet, drawn from above in metres: the pool is all mirror, the paving holds thin water and a few puddles.
const grey = v => `rgb(${v},${v},${v})`;
function puddles(x, cx, cz, w, d, seed, thin, deep, n = 16) {
  let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647; x.fillStyle = grey(thin); x.fillRect(cx - w / 2, cz - d / 2, w, d);
  for (let i = 0; i < n; i++) { const px = cx + (r() - .5) * w * .86, pz = cz + (r() - .5) * d * .86, a = 1.1 + r() * 2.6; for (let k = 5; k >= 0; k--) { x.fillStyle = grey(Math.round(thin + (deep - thin) * (1 - k / 6))); x.beginPath(); x.ellipse(px, pz, a * (.55 + k * .1), a * (.3 + k * .07), r() * .5, 0, 7); x.fill(); } }
}
const pool = (cx, cz, w, d) => x => { x.fillStyle = grey(255); x.fillRect(cx - w / 2, cz - d / 2, w, d); };
export const WET = {
  standard: x => { puddles(x, 330, 0, 46, 42, 71, 60, 150); pool(333, -7, 20, 10)(x); },
  victorian: x => puddles(x, 510, 0, 46, 42, 29, 70, 190, 20),
  delgrounds: x => { puddles(x, 510, 360, 46, 42, 53, 70, 180); pool(510, 335, 84, 12)(x); },
  jiufen: x => puddles(x, 600, 0, 46, 42, 17, 150, 255, 22),
  aircraft: x => puddles(x, 150, 78, 46, 42, 41, 110, 230),
};
for (const k of ['cabanas', 'views', 'village', 'shore']) { const [cx, cz] = DEL[k]; WET[k] = x => { puddles(x, cx, cz, 46, 42, 31 + cz, 60, 170); pool(cx, cz - 8, k === 'shore' ? 24 : 17, 8)(x); }; }

// Pool water: light wobbling on the tiles below, in the world's own metres.
export const waterTime = { value: 0 };
export function poolWater(m) {
  m.onBeforeCompile = s => {
    s.uniforms.wT = waterTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;uniform float wT;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {vec2 q=wP.xz*1.15;float v=0.;for(int i=0;i<3;i++){float f=float(i);q+=vec2(sin(q.y*1.4+wT*.7+f*1.9),cos(q.x*1.3-wT*.6+f*2.3))*.55;v+=abs(sin(q.x+q.y*.8+f));}v=pow(clamp(1.-v/3.,0.,1.),2.4)*5.;
      vec2 t=abs(fract(wP.xz*1.6)-.5);float grout=smoothstep(.46,.5,max(t.x,t.y));
      totalEmissiveRadiance+=vec3(.05,.34,.40)*(.55+v)-vec3(.02,.09,.1)*grout;}`);
  };
  m.customProgramCacheKey = () => 'pool-water'; return m;
}

export function mountGrounds({ scene, world }) {
  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .7, ...o });
  const iron = std('#3a3344', { roughness: .45, metalness: .5 }), bulb = std('#fff0d4', { emissive: '#ffd092', emissiveIntensity: 2.1 }), paper = std('#f07fae', { emissive: '#ff5c9e', emissiveIntensity: .95, roughness: .8 });
  const bark = std('#7a5f58', { roughness: .95 }), leaf = std('#6fae7e', { side: T.DoubleSide, roughness: .7, emissive: '#274a38', emissiveIntensity: .55 }), cloth = std('#f4e3dc', { side: T.DoubleSide, roughness: .9, emissive: '#5a2f3a', emissiveIntensity: .25 }), rosy = std('#c9506e', { side: T.DoubleSide, roughness: .9 }), teak = std('#8a5a48');
  const lathe = p => new T.LatheGeometry(p.map(([r, y]) => new T.Vector2(r, y)), 14);
  const G = {
    post: lathe([[.001, 0], [.17, 0], [.17, .1], [.08, .22], [.05, .34], [.04, 2.62], [.09, 2.66], [.03, 2.72]]), hood: lathe([[.26, 2.98], [.2, 3.08], [.06, 3.16], [.02, 3.26], [.001, 3.27]]), globe: new T.SphereGeometry(.17, 16, 12).translate(0, 2.86, 0),
    lantern: new T.SphereGeometry(.27, 18, 12).scale(1, 1.18, 1), cord: new T.CylinderGeometry(.012, .012, .5, 5).translate(0, .52, 0), cap: new T.CylinderGeometry(.13, .13, .06, 12),
    trunk: (() => { const g = new T.CylinderGeometry(.13, .24, 6, 9, 8).translate(0, 3, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y / 6 * 1.4) * .5); } g.computeVertexNormals(); return g; })(),
    frond: (() => { const g = new T.PlaneGeometry(.95, 2.7, 6, 10).rotateX(-Math.PI / 2).translate(0, 0, 1.35), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), u = z / 2.7, w = Math.sin(Math.min(1, u * .9 + .12) * Math.PI) ** .7 * (.75 + .25 * Math.abs(Math.sin(z * 9))), x = p.getX(i) * w; p.setXYZ(i, x, .5 * Math.sin(u * 2.2) - u * u * 1.5 - Math.abs(x) * .45, z * .95); } g.computeVertexNormals(); return g; })(),
    shade: new T.ConeGeometry(1.55, .55, 12, 1, true).translate(0, 2.35, 0), pole: new T.CylinderGeometry(.03, .03, 2.4, 8).translate(0, 1.2, 0),
    seat: new T.BoxGeometry(.66, .09, 1.35).translate(0, .34, .2), back: new T.BoxGeometry(.66, .09, .8).rotateX(.75).translate(0, .6, -.68), frame: new T.BoxGeometry(.72, .06, 1.9).translate(0, .25, 0), leg: new T.BoxGeometry(.6, .24, .06).translate(0, .12, .75),
  };
  const o = new T.Object3D(); o.rotation.order = 'YXZ';
  const many = (g, m, at) => { const k = new T.InstancedMesh(g, m, at.length); at.forEach(([x, y, z, turn = 0, size = 1], i) => { o.position.set(x, y, z); o.rotation.set(0, turn, 0); o.scale.setScalar(size); o.updateMatrix(); k.setMatrixAt(i, o.matrix); }); k.computeBoundingSphere(); k.name = 'grounds'; scene.add(k); return k; };
  const solid = (x, z, r) => world.colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  for (const k in LAMPS) {
    if (k === 'jiufen') { const own = LAMPS[k].map(([x, y, z]) => [x, y + .16, z]); many(G.lantern, paper, own); many(G.cap, iron, own.flatMap(([x, y, z]) => [[x, y + .32, z], [x, y - .32, z]])); many(G.cord, iron, own); many(new T.BoxGeometry(.72, .04, .04), iron, own.slice(0, 12).map(([x, y, z]) => [x + Math.sign(x - 600) * .3, y + .77, z]));   // an arm from each house wall
      const front = own.slice(12); many(new T.CylinderGeometry(.035, .05, 3.4, 8).translate(0, 1.7, 0), iron, front.map(([x, , z]) => [x + Math.sign(x - 600) * .6, 0, z])); many(new T.BoxGeometry(.72, .045, .045), iron, front.map(([x, y, z]) => [x + Math.sign(x - 600) * .28, y + .78, z])); for (const [x, , z] of front) solid(x + Math.sign(x - 600) * .6, z, .1); continue; }
    const at = LAMPS[k].map(([x, y, z]) => [x, y - 2.92, z]); many(G.post, iron, at); many(G.hood, iron, at); many(G.globe, bulb, at); for (const [x, , z] of at) solid(x, z, .14);
  }
  const palms = (x, z, list) => { const at = list.map(([a, b], i) => [x + a, 0, z + b, i * 2.1, .92 + (i * 7 % 5) * .06]); many(G.trunk, bark, at); many(G.frond, leaf, at.flatMap(([px, , pz, a, s]) => Array.from({ length: 11 }, (_, i) => [px + Math.cos(a) * .49 * s, 5.98 * s, pz - Math.sin(a) * .49 * s, i / 11 * Math.PI * 2 + a, s * (.86 + (i * 5 % 4) * .07)]))); for (const [px, , pz] of at) solid(px, pz, .24); };
  const lounge = (x, z, list) => { const at = list.map(([a, b, t = 0]) => [x + a, 0, z + b, t]); many(G.frame, teak, at); many(G.leg, teak, at); many(G.seat, cloth, at); many(G.back, cloth, at); for (const [px, , pz] of at) solid(px, pz, .5); };
  const parasol = (x, z, list, m) => { const at = list.map(([a, b]) => [x + a, 0, z + b]); many(G.pole, teak, at); many(G.shade, m, at); for (const [px, , pz] of at) solid(px, pz, .1); };
  for (const [k, [x, z]] of Object.entries(DEL)) {
    palms(x, z, k === 'victorian' ? [[-19, 3], [19, 3], [-19, 12], [19, 12]] : [[-13.5, -14.5], [13.5, -14.5], [-19, 2], [19, 2], [-19, 11], [19, 11]]);
    if (k !== 'victorian') { const e = k === 'shore' ? 14.2 : 11.6; lounge(x, z, [-1, 1].flatMap(s => [[s * e, -10.2, -s * Math.PI / 2], [s * e, -7.2, -s * Math.PI / 2]])); parasol(x, z, [[-e - .5, -8.7], [e + .5, -8.7]], k === 'views' || k === 'shore' ? rosy : cloth); }
  }
  palms(510, 360, [[-20, -12], [20, -10], [-20, 4], [20, 14]]); palms(330, 0, [[-13, 6], [17, 6], [18.5, -9]]);
  palms(780, -13, [[-12, 4], [9, 4]]);
  const legs = (x, z, h, w) => [-1, 1].map(s => [x + s * w, h / 2, z - .1]);   // the signs stand on something
  many(new T.BoxGeometry(.12, 3.5, .12), iron, [...Object.values(DEL).flatMap(([x, z]) => legs(x, z - 13, 3.5, 6.6)), ...legs(510, 352, 3.5, 6.2), ...legs(330, -16, 3.5, 5.2)]);
  // ---- the terminal's ceiling: a grid of ribs, with a lit strip in every other bay ----
  many(new T.BoxGeometry(.16, .2, 29), std('#cbb4c4', { roughness: .6 }), Array.from({ length: 10 }, (_, i) => [127.5 + i * 5, 3.6, 4])); many(new T.BoxGeometry(46, .16, .16), std('#cbb4c4', { roughness: .6 }), [-8, -2, 4, 10, 16].map(z => [150, 3.62, z]));
  many(new T.BoxGeometry(.3, .05, 4.6), std('#fff1e2', { emissive: '#ffd6bd', emissiveIntensity: 1.7 }), [-1, 0, 1, 2, 3].flatMap((_, r) => Array.from({ length: 9 }, (_, i) => [130 + i * 5, 3.66, -5 + r * 6]).filter((_, i) => (i + r) % 2 === 0)));
  // ---- Avalon: the fronts and the Casino get lit windows ----
  const pane = std('#ffdcae', { emissive: '#ffb870', emissiveIntensity: 1.05 }), frame = std('#f3e4dc');
  const wins = [0, 1, 2, 3, 4].flatMap(i => [-1.8, 0, 1.8].flatMap(d => [1.3, 3].map(y => [762 + i * 7 + d, y, -16.97]))); many(new T.BoxGeometry(.95, 1.15, .06), frame, wins); many(new T.BoxGeometry(.75, .95, .1), pane, wins); many(new T.BoxGeometry(.05, .95, .13), frame, wins); many(new T.BoxGeometry(.75, .05, .13), frame, wins);
  // ---- The Standard: windows lit in the towers, a bar in the hut, cushions in the pods ----
  const lit = []; for (let i = 0; i < 16; i++) { const h = 3 + i * 13 % 20; for (let y = 0; y < h - 7.6; y += .85) for (let k = 0; k < 4; k++) if ((i * 7 + k * 5 + Math.round(y / .85) * 3) % 5 > 1) lit.push([298 + i * 4 - 1.12 + k * .75, y + .5, -27.98 - i % 3 * 5]); } many(new T.BoxGeometry(.4, .46, .06), pane, lit);
  many(new T.BoxGeometry(5, 1.25, .08), pane, [[320, 1.75, -9.48]]); many(new T.BoxGeometry(5.3, .12, .5), teak, [[320, 1.06, -9.3]]); many(new T.BoxGeometry(6.4, .14, 1.5), rosy, [[320, 2.75, -9]]); many(new T.BoxGeometry(.07, 1.25, .12), iron, [-2.5, -1.25, 0, 1.25, 2.5].map(d => [320 + d, 1.75, -9.46])); many(new T.CylinderGeometry(.06, .08, .34, 8), std('#c9506e', { emissive: '#ff5c9e', emissiveIntensity: .5 }), Array.from({ length: 9 }, (_, i) => [318 + i * .5, 1.29, -9.3]));
  many(new T.CylinderGeometry(.2, .2, .08, 14).translate(0, .72, 0), rosy, [-1.8, -.6, .6, 1.8].map(d => [320 + d, 0, -8.6])); many(new T.CylinderGeometry(.03, .12, .7, 10).translate(0, .35, 0), iron, [-1.8, -.6, .6, 1.8].map(d => [320 + d, 0, -8.6]));
  const pods = [323, 327, 331]; many(new T.SphereGeometry(1, 28, 14).scale(1.2, .42, .9), cloth, pods.map(x => [x, .95, 2.5])); many(new T.TorusGeometry(1, .05, 8, 40).rotateX(Math.PI / 2).scale(1.22, 1, .93), std('#ffe1ea', { emissive: '#ff8dbb', emissiveIntensity: 1.3 }), pods.map(x => [x, .98, 2.5])); many(new RoundedBoxGeometry(.75, .2, .42, 4, .09), rosy, pods.map(x => [x, 1.36, 2.1]));
  // ---- the plane's cabin: walls with windows in them, seats with cushions, ceiling strips ----
  const shell = surf(std('#e6d3d6', { roughness: .55 }), 'white_plaster_02', { size: 4, picture: .2 }), fabric = surf(std('#8c5f9a', { roughness: .9 }), 'velour_velvet', { size: .7, picture: .7 }), trim = std('#d8c2cc', { roughness: .45 }), rows = Array.from({ length: 7 }, (_, i) => 68 + i * 1.45), both = f => rows.flatMap(z => [-1, 1].map(q => f(q, z)));
  many(new T.BoxGeometry(.1, 1.4, 16), shell, [[147.42, .7, 72.5], [152.58, .7, 72.5]]); many(new T.BoxGeometry(.1, .86, 16), shell, [[147.42, 2.43, 72.5], [152.58, 2.43, 72.5]]);
  many(new T.BoxGeometry(.1, .62, .74), shell, [-1, 1].flatMap(q => [67.275, ...rows.map(z => z + .725)].map(z => [150 + q * 2.58, 1.7, z]))); many(new T.BoxGeometry(5.1, 2.9, .12), shell, [[150, 1.45, 64.55], [150, 1.45, 80.5]]); many(new T.BoxGeometry(.7, .3, 14.6), trim, [[147.85, 2.42, 72.6], [152.15, 2.42, 72.6]]);
  for (const z of [64.55, 80.5]) world.colliders.push({ minX: 147.4, maxX: 152.6, minZ: z - .1, maxZ: z + .1 });
  many(new RoundedBoxGeometry(1.06, .24, .62, 4, .09), fabric, both((q, z) => [150 + q * 1.63, .56, z + .04])); many(new RoundedBoxGeometry(1.06, .86, .2, 4, .09), fabric, both((q, z) => [150 + q * 1.63, 1.02, z + .36])); many(new RoundedBoxGeometry(.6, .24, .2, 4, .08), trim, both((q, z) => [150 + q * 1.63, 1.42, z + .33]));
  many(new RoundedBoxGeometry(.09, .16, .6, 3, .04), trim, rows.flatMap(z => [1.08, 2.18].flatMap(d => [-1, 1].map(q => [150 + q * d, .74, z + .02])))); many(new T.BoxGeometry(.9, .42, .4), iron, both((q, z) => [150 + q * 1.63, .23, z + .06]));
  many(new T.BoxGeometry(.1, .04, 15.4), std('#fff4e6', { emissive: '#ffd9c0', emissiveIntensity: 1.6 }), [[149.1, 2.8, 72.5], [150.9, 2.8, 72.5]]);   // the plane's ceiling strips
}
