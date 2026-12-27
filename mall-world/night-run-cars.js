// night-run-cars.js — the cars in the Night Run.
// The neighbour's car: "Car Concept" by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH (Khronos glTF Sample Assets), CC BY 4.0,
// from Unity Fan's public-domain concept car. Logos and plate removed, repainted, slimmed (tools/car/bake.mjs).
// Traffic: ordinary cars lofted in code from a side profile, with real wheel arches, glass and lamps.
import * as T from 'three';
import { bend } from './night-run-street.js?v=night4';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const std = (color, roughness, metalness, more) => new T.MeshStandardMaterial({ color, roughness, metalness, ...more });
export async function loadLoaner(tailM, headM) {
  const g = await new GLTFLoader().loadAsync(new URL('./models/loaner.glb?v=1', import.meta.url).href), root = g.scene;
  const paint = new T.MeshPhysicalMaterial({ color: 0xcdbcf5, metalness: .35, roughness: .34, clearcoat: 1, clearcoatRoughness: .05, iridescence: .18, iridescenceIOR: 1.4, envMapIntensity: 1.6 });
  const M = { paint, trim: std(0x0b0a12, .25, .5, { envMapIntensity: 1.2 }), dark: std(0x08080c, .85, .1), glass: std(0x07060c, .06, .5, { envMapIntensity: 1.5 }), seat: std(0x5a2242, .7, 0), chrome: std(0xd8d2e6, .2, 1), rim: std(0xb9b2cc, .28, 1, { envMapIntensity: 1.4 }), tyre: std(0x0c0c10, .82, 0), disc: std(0x55525c, .35, 1), head: headM, tail: tailM, turn: std(0x3a1a06, .4, 0) };
  root.traverse(o => { if (o.isMesh) o.material = M[o.material.name] ?? M.dark; });
  // The back of the car: a slatted black panel around the plate and one thin light right across, drawn on the paint itself.
  const uCar = { value: new T.Matrix4() }; paint.onBeforeCompile = sh => { bend(sh); Object.assign(sh.uniforms, { uCar, uTail: { value: tailM.color } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uCar;varying vec3 vCar;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvCar=(uCar*modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTail;varying vec3 vCar;float gPanel;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float ax=abs(vCar.x),bx=.8-.9*max(0.,.62-vCar.y),e=fwidth(vCar.y)+.002;gPanel=step(1.75,vCar.z)*smoothstep(bx+e,bx-e,ax)*smoothstep(.43-e,.43+e,vCar.y)*smoothstep(.665+e,.665-e,vCar.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.01,.016)+.03*step(.62,fract(vCar.y*30.)),gPanel);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance+=uTail*step(1.75,vCar.z)*smoothstep(.86,.82,ax)*smoothstep(.013,.006,abs(vCar.y-.685));`)
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\nroughnessFactor=mix(roughnessFactor,.5,gPanel);'); };
  paint.customProgramCacheKey = () => 'loaner-paint';
  const by = n => root.getObjectByName(n), wheels = ['WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR'].map(by), body = by('body'), out = new T.Group(), shell = new T.Group(); out.add(shell); shell.add(body);
  // each wheel: a hub that steers, holding the wheel that rolls
  const hubs = wheels.map(w => { const h = new T.Group(); h.position.copy(w.position); w.position.set(0, 0, 0); w.rotation.order = 'YXZ'; h.add(w); out.add(h); return h; });
  return { track: () => { shell.updateWorldMatrix(true, false); uCar.value.copy(shell.matrixWorld).invert(); }, group: out, shell, wheels, hubs, paint, box: new T.Box3().setFromObject(body) };
}

/* ---------- traffic ---------- */
// Side profiles, nose to tail along z (metres from the front bumper as a share of the length): [z, belt height, roof height].
const KINDS = {
  sedan: { l: 4.75, w: 1.84, belt: [[0, .58], [.04, .7], [.27, .86], [.5, .93], [.8, .98], [.97, .93], [1, .72]], roof: [[.27, 0], [.43, 1.38], [.55, 1.45], [.7, 1.4], [.86, 0]], sill: .24 },
  suv: { l: 4.7, w: 1.92, belt: [[0, .68], [.04, .88], [.24, 1.06], [.5, 1.12], [.85, 1.15], [.98, 1.1], [1, .8]], roof: [[.24, 0], [.37, 1.66], [.55, 1.74], [.9, 1.7], [.985, 0]], sill: .32 },
  hatch: { l: 4.1, w: 1.78, belt: [[0, .58], [.05, .74], [.24, .9], [.5, .96], [.85, 1.02], [.98, .98], [1, .7]], roof: [[.24, 0], [.4, 1.43], [.56, 1.5], [.8, 1.44], [.96, 0]], sill: .24 },
  van: { l: 5.1, w: 1.98, belt: [[0, .7], [.03, .92], [.13, 1.1], [.5, 1.16], [.9, 1.18], [.99, 1.14], [1, .8]], roof: [[.12, 0], [.26, 1.9], [.45, 1.98], [.95, 1.96], [.995, 0]], sill: .3 },
};
const at = (pts, t) => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, y0] = pts[i - 1], [b, y1] = pts[i], k = (t - a) / (b - a), s = k * k * (3 - 2 * k); return y0 + (y1 - y0) * (k * .45 + s * .55); } return pts.at(-1)[1]; };
const cache = {};
function shape(kind) {
  if (cache[kind]) return cache[kind]; const K = KINDS[kind], N = 60, R = .36, axle = [K.l * .19, K.l * .79], parts = { paint: [], glass: [], dark: [] };
  const half = t => K.w / 2 * (1 - .13 * Math.pow(Math.max(0, 1 - t / .13), 2) - .08 * Math.pow(Math.max(0, (t - .9) / .1), 2));
  const ring = t => { const z = t * K.l, w = half(t), b = at(K.belt, t); let s = K.sill + .12 * Math.pow(Math.max(0, 1 - t / .06), 2); for (const a of axle) { const d = Math.abs(z - a); if (d < R + .07) s = Math.max(s, R + Math.sqrt((R + .07) ** 2 - d * d)); } s = Math.min(s, b - .06);
    return [[w * .95, s], [w, s + (b - s) * .3], [w * .985, s + (b - s) * .72], [w * .93, b - .02], [w * .85, b + .015], [w * .45, b + .05], [0, b + .06]].map(([x, y]) => [x, y, z - K.l / 2]); };
  const quad = (list, a, b, c, d) => list.push(a, b, c, a, c, d), mir = p => [-p[0], p[1], p[2]];
  const strip = (list, A, B, from = 0, to = A.length - 1) => { for (let i = from; i < to; i++) { quad(list, A[i], A[i + 1], B[i + 1], B[i]); quad(list, mir(A[i]), mir(B[i]), mir(B[i + 1]), mir(A[i + 1])); } };
  // stations fall exactly on the arch edges, so the wheel openings are round
  const st = new Set(Array.from({ length: N + 1 }, (_, i) => i / N)); for (const a of axle) for (let i = -8; i <= 8; i++) st.add((a + Math.sin(i / 8 * Math.PI / 2) * (R + .069)) / K.l); const S = [...st].sort((a, b) => a - b);
  for (let i = 0; i < S.length - 1; i++) strip(parts.paint, ring(S[i]), ring(S[i + 1]));
  for (const [t, f] of [[0, 1], [1, 0]]) { const r = ring(t), c = [0, .5, r[0][2]]; for (let i = 0; i < r.length - 1; i++) for (const [p, q] of f ? [[r[i + 1], r[i]], [mir(r[i]), mir(r[i + 1])]] : [[r[i], r[i + 1]], [mir(r[i + 1]), mir(r[i])]]) parts[i < 1 ? 'dark' : 'paint'].push(c, p, q); }
  const r0 = K.roof[0][0], r1 = K.roof.at(-1)[0], cab = t => { const z = t * K.l - K.l / 2, b = at(K.belt, t) + .01, y = Math.max(b, at(K.roof, t)), w = half(t) * .87, k = Math.max(0, Math.min(1, (y - b) / .4)), n = w - .2 * k; return [[w, b, z], [n + .02, y - .1 * k, z], [n - .1 * k, y - .015 * k, z], [0, y + .015, z]]; };
  const C = 34, p = [K.roof[1][0], K.roof.at(-2)[0]]; for (let i = 0; i < C; i++) { const t0 = r0 + (r1 - r0) * i / C, t1 = r0 + (r1 - r0) * (i + 1) / C, A = cab(t0), B = cab(t1), m = (t0 + t1) / 2, top = m > p[0] - .01 && m < p[1] + .01, pillar = [p[0], (p[0] + p[1]) / 2, p[1]].some(v => Math.abs(m - v) < .009);
    strip(parts[pillar ? 'paint' : 'glass'], A, B, 0, 1); strip(parts[top ? 'paint' : 'glass'], A, B, 1, 2); strip(parts[top ? 'paint' : 'glass'], A, B, 2, 3); }
  // floor and wheel wells: one dark box inside the body
  const z0 = -K.l / 2 + .1, z1 = K.l / 2 - .1, x = K.w / 2 * .84, y0 = K.sill, y1 = .72, V = [[-x, y0, z0], [x, y0, z0], [x, y0, z1], [-x, y0, z1], [-x, y1, z0], [x, y1, z0], [x, y1, z1], [-x, y1, z1]];
  for (const [a, b, c, d] of [[0, 1, 2, 3], [1, 5, 6, 2], [4, 0, 3, 7], [0, 4, 5, 1], [3, 2, 6, 7]]) quad(parts.dark, V[a], V[b], V[c], V[d]);
  const geo = {}; for (const k in parts) { const q = new Map(), pos = [], idx = []; for (const v of parts[k]) { const key = v.map(n => n.toFixed(4)).join(); let i = q.get(key); if (i == null) { i = pos.length / 3; pos.push(...v); q.set(key, i); } idx.push(i); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); geo[k] = g; }
  return cache[kind] = { geo, K, axle: axle.map(a => a - K.l / 2), R };
}
const tyreG = new T.CylinderGeometry(.35, .35, .23, 26).rotateZ(Math.PI / 2), hubG = (() => { const g = new T.CylinderGeometry(.235, .235, .235, 10).rotateZ(Math.PI / 2); return g; })();
const tyreM = std(0x0b0b0f, .85, 0), hubM = std(0x8d8998, .35, .9), darkM = std(0x07070b, .9, 0), glassT = std(0x08070d, .08, .4, { envMapIntensity: 1.3 }), plateM = new T.MeshBasicMaterial({ color: new T.Color(.5, .5, .48) }), headT = new T.MeshBasicMaterial({ color: new T.Color(4.2, 4.1, 3.7) });
export function trafficCar(kind, color, tailM) {
  const { geo, K, axle } = shape(kind), g = new T.Group(), paint = std(color, .32, .45, { envMapIntensity: 1.1 }); g.add(new T.Mesh(geo.paint, paint), new T.Mesh(geo.glass, glassT), new T.Mesh(geo.dark, darkM));
  const wheels = []; for (const [i, z] of axle.entries()) for (const s of [-1, 1]) { const w = new T.Group(); w.add(new T.Mesh(tyreG, tyreM), new T.Mesh(hubG, hubM)); w.position.set(s * (K.w / 2 - .13), .35, z); g.add(w); wheels.push(w); }
  const back = K.l / 2, b = at(K.belt, .985), tall = kind === 'van' || kind === 'suv', lamp = new T.BoxGeometry(tall ? .13 : .34, tall ? .42 : .13, .06), nose = new T.BoxGeometry(.32, .11, .06);
  for (const s of [-1, 1]) { const t = new T.Mesh(lamp, tailM); t.position.set(s * (K.w / 2 - (tall ? .16 : .27)), b - (tall ? .2 : .1), back - .02); t.rotation.y = s * .12; g.add(t); const h = new T.Mesh(nose, headT); h.position.set(s * (K.w / 2 - .32), at(K.belt, .03) - .08, -back + .02); g.add(h); }
  const plate = new T.Mesh(new T.PlaneGeometry(.34, .16), plateM); plate.position.set(0, .56, back + .012); const bump = new T.Mesh(new T.BoxGeometry(K.w * .88, .16, .12), darkM); bump.position.set(0, .36, back - .02); g.add(plate, bump);
  return { group: g, wheels, paint, back, lampY: b - .12, lampX: K.w / 2 - .25 };
}
export const TRAFFIC_KINDS = Object.keys(KINDS);
