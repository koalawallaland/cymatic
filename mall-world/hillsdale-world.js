// The Receiving Level's world: the real streets and buildings around Hillsdale Shopping Center (OpenStreetMap), the truck
// ramp in the south lot, the long drive under the mall lined with lighted loading docks, and the mall itself after closing.
// Static geometry is merged by material so a phone can draw it. Collision is 2D: circles against wall segments.
import { makeTex, label } from './hillsdale-tex.js?v=3';
import { parse, heightOf, ATTRIBUTION } from './hillsdale-osm.js?v=1';
import { DRIVE, ORIGIN } from './hillsdale-game.js?v=2';

export { ATTRIBUTION };
const rnd = (seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; });

// ---------- layout ----------
// The drive's own frame: x across (west dock side is -x), z along, from the top of the ramp. It sits in the real south lot
// off Hillsdale Boulevard and runs north-west under the mall along its long axis (placement is approximate; the CIA sheet
// gives directions, not a plan).
export const RAMP = 56, SPAN = 240, END = RAMP + SPAN; // drive built 240 m long; the loop period is DRIVE.len
export const FRAME = { x: 22, z: 226, yaw: Math.atan2(-0.606, -0.797) }; // yaw so local +z points along (-0.606, -0.797)
const HW = DRIVE.width / 2, PLAT = DRIVE.platform, BACK = HW + 4, CEIL = 5.6;
export const floorAt = z => z <= 0 ? 0 : z >= RAMP ? DRIVE.y : DRIVE.y * smooth(z / RAMP);
function smooth(t) { return t * t * (3 - 2 * t) * .35 + t * .65; }
export function toLocal(x, z) { const dx = x - FRAME.x, dz = z - FRAME.z, c = Math.cos(FRAME.yaw), s = Math.sin(FRAME.yaw); return [dx * c - dz * s, dx * s + dz * c]; }
export function toWorld(lx, lz) { const c = Math.cos(FRAME.yaw), s = Math.sin(FRAME.yaw); return [FRAME.x + lx * c + lz * s, FRAME.z - lx * s + lz * c]; }

// The stitched aerial photo's exact corners (tools/stitch_aerial.py) and the same local metres the OSM data uses.
export const AERIAL = { img: 'assets/aerial/hillsdale.jpg', bounds: [37.53150992479081, -122.310791015625, 37.54457732085582, -122.288818359375] };
export const llToXZ = (lat, lon) => [(lon - ORIGIN.lon) * 111320 * Math.cos(ORIGIN.lat * Math.PI / 180), -(lat - ORIGIN.lat) * 110574];
export const DIM = { HW: DRIVE.width / 2, PLAT: DRIVE.platform, BACK: DRIVE.width / 2 + 4, CEIL: 5.6 };

// ---------- merged geometry ----------
class Kit {
  constructor(T) { this.T = T; this.parts = new Map(); this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.v = new T.Vector3(); this.s = new T.Vector3(); }
  add(key, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    this.e.set(rx, ry, rz); this.q.setFromEuler(this.e); this.m.compose(this.v.set(x, y, z), this.q, this.s.set(sx, sy, sz));
    const g = geo.clone().applyMatrix4(this.m); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new this.T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const geoNI = g.index ? g.toNonIndexed() : g;
    (this.parts.get(key) || this.parts.set(key, []).get(key)).push(geoNI);
  }
  box(key, x, y, z, w, h, d, ry = 0, uvScale = 0) { const g = new this.T.BoxGeometry(w, h, d); if (uvScale) boxUV(g, w, h, d, uvScale); this.add(key, g, x, y, z, ry); }
  build(group, mats, merge) {
    for (const [key, list] of this.parts) { const g = merge(list, false); if (!g) continue; g.computeBoundingSphere(); const mesh = new this.T.Mesh(g, mats[key]); mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.name = key; group.add(mesh); }
    this.parts.clear();
  }
}
// World-scaled UVs on a box (1 texture repeat per `s` metres).
function boxUV(g, w, h, d, s) {
  const uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const [a, b] = ax > .5 ? [d, h] : ay > .5 ? [w, d] : [w, h];
    uv.setXY(i, uv.getX(i) * a / s, uv.getY(i) * b / s);
  }
}

// ---------- collision ----------
export class Walls {
  constructor(cell = 8) { this.cell = cell; this.grid = new Map(); this.all = []; }
  add(ax, az, bx, bz, tag = '') {
    const s = [ax, az, bx, bz, tag]; this.all.push(s);
    const c = this.cell, x0 = Math.floor(Math.min(ax, bx) / c), x1 = Math.floor(Math.max(ax, bx) / c), z0 = Math.floor(Math.min(az, bz) / c), z1 = Math.floor(Math.max(az, bz) / c);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i + ',' + j; (this.grid.get(k) || this.grid.set(k, []).get(k)).push(s); }
  }
  poly(pts, tag) { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; this.add(a[0], a[1], b[0], b[1], tag); } }
  rect(x0, z0, x1, z1, tag) { this.poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], tag); }
  near(x, z) { const c = this.cell, i = Math.floor(x / c), j = Math.floor(z / c), out = new Set(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of this.grid.get((i + a) + ',' + (j + b)) || []) out.add(s); return out; }
  // Push a circle out of every wall it overlaps; returns the hit count.
  resolve(p, r, skip) {
    let hits = 0;
    for (let it = 0; it < 3; it++) for (const s of this.near(p.x, p.z)) {
      if (skip && skip(s)) continue;
      const [ax, az, bx, bz] = s, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      let t = ((p.x - ax) * dx + (p.z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
      const cx = ax + dx * t, cz = az + dz * t, ox = p.x - cx, oz = p.z - cz, d = Math.hypot(ox, oz);
      if (d < r) { const nx = d > 1e-6 ? ox / d : -dz / Math.sqrt(L2), nz = d > 1e-6 ? oz / d : dx / Math.sqrt(L2); p.x = cx + nx * r; p.z = cz + nz * r; hits++; }
    }
    return hits;
  }
}
export function inPoly(x, z, pts) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }

// ---------- vehicles ----------
export function makeTruck(T, { livery = 'PACIFIC LINEN', body = '#e9e6df', cab = '#f2f2ef', stripe = '#2f5d8a', len = 8.2 } = {}) {
  const g = new T.Group();
  const paint = new T.MeshPhysicalMaterial({ color: cab, roughness: .32, metalness: .1, clearcoat: .8, clearcoatRoughness: .15 });
  const boxM = new T.MeshStandardMaterial({ color: body, roughness: .6, metalness: .05 });
  const dark = new T.MeshStandardMaterial({ color: '#141516', roughness: .7 });
  const glass = new T.MeshPhysicalMaterial({ color: '#0b1218', roughness: .05, metalness: .3, transmission: 0, clearcoat: 1 });
  const chrome = new T.MeshStandardMaterial({ color: '#d9dde2', roughness: .15, metalness: 1 });
  const rubber = new T.MeshStandardMaterial({ color: '#111', roughness: .9 });
  const tail = new T.MeshStandardMaterial({ color: '#600', emissive: '#ff2414', emissiveIntensity: 1.6 });
  const amber = new T.MeshStandardMaterial({ color: '#630', emissive: '#ffae2c', emissiveIntensity: 1.2 });
  const boxL = len - 2.6;
  const bx = new T.Mesh(new T.BoxGeometry(2.5, 2.9, boxL), boxM); bx.position.set(0, 2.35, -1.1 - boxL / 2 + 1.2); g.add(bx);
  const side = label(T, livery, { w: 1024, h: 256, bg: body, fg: stripe, font: '800 120px "Inter Tight",system-ui,sans-serif' });
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.PlaneGeometry(boxL * .86, 1.4), new T.MeshStandardMaterial({ map: side, roughness: .6 })); p.position.set(s * 1.255, 2.5, bx.position.z); p.rotation.y = s * Math.PI / 2; g.add(p); }
  const rear = new T.Mesh(new T.PlaneGeometry(2.36, 2.7), new T.MeshStandardMaterial({ map: makeRollTex(T), roughness: .5, metalness: .6 })); rear.position.set(0, 2.32, bx.position.z - boxL / 2 - .01); rear.rotation.y = Math.PI; g.add(rear);
  const cabM = new T.Mesh(new T.BoxGeometry(2.4, 2.1, 2.2), paint); cabM.position.set(0, 1.95, 1.9); g.add(cabM);
  const hood = new T.Mesh(new T.BoxGeometry(2.36, 1.0, .9), paint); hood.position.set(0, 1.35, 3.25); g.add(hood);
  const ws = new T.Mesh(new T.PlaneGeometry(2.2, .95), glass); ws.position.set(0, 2.45, 3.01); ws.rotation.x = -.18; g.add(ws);
  for (const s of [-1, 1]) { const sw = new T.Mesh(new T.PlaneGeometry(1.4, .8), glass); sw.position.set(s * 1.205, 2.45, 2.0); sw.rotation.y = s * Math.PI / 2; g.add(sw);
    const mir = new T.Mesh(new T.BoxGeometry(.08, .45, .22), chrome); mir.position.set(s * 1.42, 2.4, 2.8); g.add(mir); }
  const bump = new T.Mesh(new T.BoxGeometry(2.45, .32, .22), chrome); bump.position.set(0, .72, 3.72); g.add(bump);
  const grille = new T.Mesh(new T.PlaneGeometry(1.5, .6), dark); grille.position.set(0, 1.25, 3.71); g.add(grille);
  const frame = new T.Mesh(new T.BoxGeometry(1.1, .3, len), dark); frame.position.set(0, .82, -1.1 - len / 2 + 4.9); g.add(frame);
  const wheel = new T.CylinderGeometry(.5, .5, .34, 20); wheel.rotateZ(Math.PI / 2);
  for (const z of [2.6, -boxL + 1.4, -boxL + 2.5]) for (const s of [-1, 1]) { const w = new T.Mesh(wheel, rubber); w.position.set(s * 1.08, .5, z); g.add(w); const hub = new T.Mesh(new T.CylinderGeometry(.24, .24, .36, 12).rotateZ(Math.PI / 2), chrome); hub.position.copy(w.position); g.add(hub); }
  for (const s of [-1, 1]) { const t = new T.Mesh(new T.BoxGeometry(.18, .32, .04), tail); t.position.set(s * 1.05, 1.05, bx.position.z - boxL / 2 - .05); g.add(t); const a = new T.Mesh(new T.BoxGeometry(.08, .08, .04), amber); a.position.set(s * 1.2, 3.75, bx.position.z - boxL / 2 - .05); g.add(a); }
  for (const s of [-1, 1]) { const hl = new T.Mesh(new T.CircleGeometry(.14, 16), new T.MeshStandardMaterial({ color: '#ddd', emissive: '#fff1d6', emissiveIntensity: .3 })); hl.position.set(s * .9, 1.32, 3.72); g.add(hl); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.look = 'truck'; } });
  g.userData.size = [2.6, len]; return g;
}
function makeRollTex(T) { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); for (let y = 0; y < 256; y += 10) { x.fillStyle = y % 20 ? '#b8bcc2' : '#8b9096'; x.fillRect(0, y, 128, 10); } x.fillStyle = '#333'; x.fillRect(58, 0, 12, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

export function makeForklift(T) {
  const g = new T.Group();
  const yel = new T.MeshPhysicalMaterial({ color: '#e7a813', roughness: .4, clearcoat: .5 });
  const dark = new T.MeshStandardMaterial({ color: '#1a1a1a', roughness: .6, metalness: .3 });
  const steel = new T.MeshStandardMaterial({ color: '#5d6166', roughness: .35, metalness: .9 });
  const body = new T.Mesh(new T.BoxGeometry(1.15, .9, 1.9), yel); body.position.set(0, .75, 0); g.add(body);
  const cw = new T.Mesh(new T.BoxGeometry(1.15, .75, .5), dark); cw.position.set(0, .85, -1.05); g.add(cw);
  for (const [x, z] of [[-.5, -.6], [.5, -.6], [-.5, .6], [.5, .6]]) { const p = new T.Mesh(new T.CylinderGeometry(.04, .04, 2.0, 8), dark); p.position.set(x, 2.1, z * .9 - .1); g.add(p); }
  const roof = new T.Mesh(new T.BoxGeometry(1.15, .06, 1.3), dark); roof.position.set(0, 3.1, -.1); g.add(roof);
  const seat = new T.Mesh(new T.BoxGeometry(.5, .5, .5), dark); seat.position.set(0, 1.4, -.3); g.add(seat);
  const mast = new T.Mesh(new T.BoxGeometry(.9, 2.6, .12), steel); mast.position.set(0, 1.5, 1.1); g.add(mast);
  for (const s of [-1, 1]) { const f = new T.Mesh(new T.BoxGeometry(.12, .06, 1.15), steel); f.position.set(s * .3, .2, 1.72); g.add(f); }
  const wheel = new T.CylinderGeometry(.3, .3, .24, 16).rotateZ(Math.PI / 2);
  for (const [x, z] of [[-.55, .6], [.55, .6], [-.55, -.7], [.55, -.7]]) { const w = new T.Mesh(wheel, dark); w.position.set(x, .3, z); g.add(w); }
  const pal = makePallet(T, true); pal.position.set(0, .26, 1.72); g.add(pal);
  g.traverse(o => { if (o.isMesh) o.userData.look = 'truck'; });
  return g;
}
export function makePallet(T, loaded = false, seed = 1) {
  const g = new T.Group(); const wood = new T.MeshStandardMaterial({ color: '#a9875a', roughness: .85 });
  for (let i = 0; i < 5; i++) { const b = new T.Mesh(new T.BoxGeometry(1.2, .03, .14), wood); b.position.set(0, .14, -.5 + i * .25); g.add(b); }
  for (const x of [-.55, 0, .55]) { const b = new T.Mesh(new T.BoxGeometry(.1, .11, 1.0), wood); b.position.set(x, .07, 0); g.add(b); }
  if (loaded) { const r = rnd(seed); const card = new T.MeshStandardMaterial({ color: '#b99566', roughness: .9 }); const wrapM = new T.MeshPhysicalMaterial({ color: '#dfe6ea', roughness: .25, transparent: true, opacity: .35, clearcoat: 1 });
    const n = 2 + (r() * 3 | 0); for (let i = 0; i < n; i++) { const h = .4 + r() * .3; const b = new T.Mesh(new T.BoxGeometry(1.1, h, .95), card); b.position.set(0, .16 + h / 2 + i * .02 + (i ? .45 * i : 0), 0); g.add(b); }
    const w = new T.Mesh(new T.BoxGeometry(1.16, .45 * n + .3, 1.0), wrapM); w.position.set(0, .18 + (.45 * n + .3) / 2, 0); g.add(w); }
  return g;
}
// The player's car: a dark sedan with working headlights and brake lights.
export function makeCar(T, { color = '#1b2a3a' } = {}) {
  const g = new T.Group();
  const paint = new T.MeshPhysicalMaterial({ color, roughness: .28, metalness: .55, clearcoat: 1, clearcoatRoughness: .06 });
  const glass = new T.MeshPhysicalMaterial({ color: '#0a0f14', roughness: .04, metalness: .5, clearcoat: 1 });
  const rubber = new T.MeshStandardMaterial({ color: '#0d0d0d', roughness: .85 });
  const rim = new T.MeshStandardMaterial({ color: '#b7bcc3', roughness: .22, metalness: 1 });
  // body from a side profile, extruded and bevelled
  const sh = new T.Shape(); const P = [[-2.35, .32], [-2.38, .78], [-2.1, .98], [-1.2, 1.02], [-.45, 1.42], [.75, 1.44], [1.35, 1.04], [2.25, .92], [2.42, .66], [2.36, .32]];
  sh.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) sh.lineTo(p[0], p[1]); sh.closePath();
  const bodyG = new T.ExtrudeGeometry(sh, { depth: 1.7, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 4, curveSegments: 6 });
  bodyG.translate(0, 0, -.85); bodyG.rotateY(-Math.PI / 2); const body = new T.Mesh(bodyG, paint); g.add(body);
  const gl = new T.Shape(); const Q = [[-1.05, 1.04], [-.42, 1.38], [.72, 1.4], [1.22, 1.05]]; gl.moveTo(Q[0][0], Q[0][1]); for (const p of Q.slice(1)) gl.lineTo(p[0], p[1]); gl.closePath();
  const glG = new T.ExtrudeGeometry(gl, { depth: 1.86, bevelEnabled: false }); glG.translate(0, 0, -.93); glG.rotateY(-Math.PI / 2); const gm = new T.Mesh(glG, glass); gm.scale.set(1, 1, 1); g.add(gm);
  const wheel = new T.CylinderGeometry(.36, .36, .26, 24).rotateZ(Math.PI / 2), rimG = new T.CylinderGeometry(.24, .24, .27, 10).rotateZ(Math.PI / 2);
  g.userData.wheels = [];
  for (const [x, z] of [[-.86, 1.45], [.86, 1.45], [-.86, -1.45], [.86, -1.45]]) { const w = new T.Group(); w.add(new T.Mesh(wheel, rubber)); w.add(new T.Mesh(rimG, rim)); w.position.set(x, .36, z); g.add(w); g.userData.wheels.push(w); }
  const head = new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff4e0', emissiveIntensity: 2.4 });
  const tail = new T.MeshStandardMaterial({ color: '#400', emissive: '#ff1a10', emissiveIntensity: .9 });
  for (const s of [-1, 1]) { const h = new T.Mesh(new T.BoxGeometry(.42, .1, .06), head); h.position.set(s * .62, .8, 2.44); g.add(h); const t = new T.Mesh(new T.BoxGeometry(.5, .1, .06), tail); t.position.set(s * .6, .88, -2.42); g.add(t); }
  g.userData.tail = tail;
  return g;
}

// ---------- the world ----------
export function buildWorld(T, { renderer, mobile, merge }) {
  const tex = makeTex(T, renderer, { mobile });
  const M = mats(T, tex);
  const world = { scene: new T.Scene(), mallScene: new T.Scene(), surface: new Walls(), under: new Walls(), mallWalls: [new Walls(4), new Walls(4)], lookables: [], doors: [], docks: [], lightSpots: [], mallSpots: [], inter: [], anim: [], M, tex };
  const osm = parse(); world.osm = osm;
  buildExterior(T, world, osm, merge, mobile);
  buildDrive(T, world, merge, mobile);
  buildMall(T, world, merge, mobile);
  return world;
}

function mats(T, tex) {
  const cf = tex.concreteFloor(), cw = tex.concreteWall(), yp = tex.yellowPaint(), hz = tex.hazard(), rd = tex.rollDoor(), as = tex.asphalt(), tz = tex.terrazzo();
  const st = tex.stucco(), stD = tex.named('precast_concrete_wall'), pv = tex.named('concrete_pavement'), cl = cw;
  for (const t of [tz.map, tz.normalMap, tz.roughnessMap]) t.repeat.set(1.5, 1.5);
  const std = (o) => new T.MeshStandardMaterial(o);
  return {
    floor: std({ map: cf.map, normalMap: cf.normalMap, roughnessMap: cf.roughnessMap, color: '#d4d3cf', normalScale: new T.Vector2(.6, .6) }),
    wall: std({ map: cw.map, normalMap: cw.normalMap, roughnessMap: cw.roughnessMap, color: '#d0cec8' }),
    ceil: std({ map: cl.map, normalMap: cl.normalMap, roughnessMap: cl.roughnessMap, color: '#6d6b66' }),
    yellow: std({ map: yp.map, normalMap: yp.normalMap, roughnessMap: yp.roughnessMap }),
    hazard: std({ map: hz.map, roughnessMap: hz.roughnessMap }),
    door: std({ map: rd.map, normalMap: rd.normalMap, roughnessMap: rd.roughnessMap, metalness: .6, color: '#c9ccd0' }),
    steel: std({ color: '#7d8187', roughness: .45, metalness: .85 }),
    darkSteel: std({ color: '#33363a', roughness: .5, metalness: .7 }),
    rubber: std({ color: '#151515', roughness: .92 }),
    pipeGray: std({ color: '#8a8f94', roughness: .5, metalness: .6 }),
    pipeRed: std({ color: '#a4231c', roughness: .45, metalness: .3 }),
    pipeWrap: std({ color: '#d9d4c7', roughness: .85 }),
    duct: std({ color: '#a7abaf', roughness: .38, metalness: .9 }),
    tube: std({ color: '#fff', emissive: '#eef4ff', emissiveIntensity: 2.2 }),
    tubeDim: std({ color: '#ccc', emissive: '#c8d6ff', emissiveIntensity: .25 }),
    sodium: std({ color: '#fff', emissive: '#ffb46a', emissiveIntensity: 3 }),
    warmGlow: std({ color: '#2a1d10', emissive: '#ffcf8a', emissiveIntensity: 1.1 }),
    paintWhite: std({ color: '#e8e6df', roughness: .6, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    paintYellow: std({ color: '#e0b42a', roughness: .6, transparent: true, opacity: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    asphalt: std({ map: as.map, normalMap: as.normalMap, roughnessMap: as.roughnessMap, color: '#9a9aa2' }),
    sidewalk: std({ map: pv.map, normalMap: pv.normalMap, roughnessMap: pv.roughnessMap, color: '#c9c6be' }),
    grass: std({ color: '#2f3d26', roughness: 1 }),
    stucco: std({ map: st.map, normalMap: st.normalMap, roughnessMap: st.roughnessMap, color: '#d9ccb6' }),
    stuccoDark: std({ map: stD.map, normalMap: stD.normalMap, roughnessMap: stD.roughnessMap, color: '#a39886' }),
    garage: std({ map: cw.map, normalMap: cw.normalMap, color: '#b9b7b0', roughness: .9 }),
    roof: std({ color: '#55575a', roughness: .95 }),
    terrazzo: new T.MeshPhysicalMaterial({ map: tz.map, normalMap: tz.normalMap, normalScale: new T.Vector2(.3, .3), color: '#e6ddd0', roughness: .35, clearcoat: .8, clearcoatRoughness: .08 }),
    glassRail: new T.MeshPhysicalMaterial({ color: '#cfe3e6', roughness: .05, metalness: 0, transparent: true, opacity: .18, side: T.DoubleSide, depthWrite: false }),
    brass: std({ color: '#b08a4a', roughness: .3, metalness: 1 }),
    chrome: std({ color: '#d4d8dd', roughness: .12, metalness: 1 }),
    plaster: std({ color: '#e7dfd2', roughness: .9 }),
    tileDark: std({ color: '#2a2622', roughness: .55 }),
    planter: std({ color: '#6c5a48', roughness: .8 }),
    leaf: std({ color: '#29452a', roughness: .8, side: T.DoubleSide }),
    water: new T.MeshPhysicalMaterial({ color: '#2b5560', roughness: .02, metalness: .1, transmission: .0, transparent: true, opacity: .82, clearcoat: 1 }),
    grille: std({ color: '#9da2a8', roughness: .35, metalness: .9, transparent: true, alphaTest: .5, side: T.DoubleSide }),
    shopDark: std({ color: '#0d0c0b', roughness: .9 }),
  };
}

// ---------- exterior: real buildings, lots and roads ----------
function buildExterior(T, W, osm, merge, mobile) {
  const S = W.scene, M = W.M, kit = new Kit(T), r = rnd(19);
  const ext = new T.Group(); ext.name = 'exterior'; S.add(ext); W.exterior = ext;
  // Ground: grass base, then lots and roads as flat shapes slightly above it.
  const ground = new T.Mesh(new T.PlaneGeometry(3200, 3200), M.grass); ground.rotation.x = -Math.PI / 2; ground.position.y = -.06; ext.add(ground);
  // The real neighbourhood from above (USGS orthoimagery, public domain), darkened to night, under everything OSM draws.
  { const [s0, w0, n0, e0] = AERIAL.bounds, [ax0, az0] = llToXZ(n0, w0), [ax1, az1] = llToXZ(s0, e0);
    const t = new T.TextureLoader().load(new URL('./assets/aerial/hillsdale.jpg', import.meta.url).href); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const air = new T.Mesh(new T.PlaneGeometry(ax1 - ax0, az1 - az0), new T.MeshStandardMaterial({ map: t, color: '#59606c', roughness: .95 }));
    air.rotation.x = -Math.PI / 2; air.position.set((ax0 + ax1) / 2, -.03, (az0 + az1) / 2); ext.add(air); W.aerial = air; }
  const flat = (pts, y = 0) => { const sh = new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1]))); const g = new T.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); worldUV(g, 8); return g; };
  for (const l of osm.land) kit.add(l.tag === 'retail' ? 'asphalt' : l.tag === 'railway' ? 'sidewalk' : 'grass', flat(l.pts, .005));
  for (const p of osm.parking) if (p.tag !== 'multi-storey') { kit.add('asphalt', flat(p.pts, .02)); stripes(T, kit, p.pts, r); }
  // The asphalt from above, for the wet-road mirror: fill(canvas in metres, trace(canvas, points, closed)).
  W.wetGround = (x, trace) => { for (const p of [...osm.land.filter(l => l.tag === 'retail'), ...osm.parking.filter(q => q.tag !== 'multi-storey')]) { trace(x, p.pts); x.fill(); } for (const rd of osm.roads) { x.lineWidth = roadW[rd.tag] || 6; trace(x, rd.pts, false); x.stroke(); } };
  const roadW = { primary: 16, primary_link: 8, secondary: 13, tertiary: 10, residential: 8, service: 6, living_street: 6 };
  for (const rd of osm.roads) { const w = roadW[rd.tag] || 6; ribbon(T, kit, rd.pts, w, .03, 'asphalt'); if (w >= 10) { ribbon(T, kit, rd.pts, w + 4.4, .0, 'sidewalk'); dashes(T, kit, rd.pts, rd.tag === 'primary' ? 'paintYellow' : 'paintWhite'); } }
  // Buildings: extruded footprints with real heights where OSM has them.
  for (const b of osm.buildings) {
    const h = heightOf(b), mall = /Hillsdale Shopping Center|Macy's$|Nordstrom/.test(b.name) || b.garage;
    const sh = new T.Shape(b.pts.map(p => new T.Vector2(p[0], p[1]))); for (const hole of b.holes || []) sh.holes.push(new T.Path(hole.map(p => new T.Vector2(p[0], p[1]))));
    const g = new T.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, h, 0); wallUV(g, b.garage ? 6 : 10);
    const key = b.garage ? 'garage' : /Macy's$|Nordstrom/.test(b.name) ? 'stuccoDark' : mall ? 'stucco' : /residential|apartments|terrace/.test(b.tag) ? 'res' : /office|commercial/.test(b.tag) ? 'office' : 'stucco';
    kit.add(key, g);
    W.surface.poly(b.pts, 'building');
    if (b.garage) for (let lv = 1; lv < (b.levels || 4); lv++) { const band = new T.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: false }); band.rotateX(Math.PI / 2); band.translate(0, lv * 3.1 + .2, 0); band.scale(1.003, 1, 1.003); kit.add('darkBand', band); }
    if (b.name && !b.garage && h > 6) signFor(T, ext, b, h);
    if (mall && !b.garage) for (let i = 0; i < b.pts.length; i++) { const [ax, az] = b.pts[i], [bx, bz] = b.pts[(i + 1) % b.pts.length], L = Math.hypot(bx - ax, bz - az); if (L < 4) continue;
      const g = new T.BoxGeometry(L, .18, .25); kit.add('band', g, (ax + bx) / 2, h - .6, (az + bz) / 2, -Math.atan2(bz - az, bx - ax)); kit.add('band', g, (ax + bx) / 2, 4.6, (az + bz) / 2, -Math.atan2(bz - az, bx - ax)); }
    if (b.garage) for (let i = 0; i < b.pts.length; i++) { const [ax, az] = b.pts[i], [bx, bz] = b.pts[(i + 1) % b.pts.length], L = Math.hypot(bx - ax, bz - az); if (L < 6) continue; for (let lv = 0; lv < (b.levels || 4); lv++) kit.add('garageGlow', new T.BoxGeometry(L - 1, .9, .1), (ax + bx) / 2, lv * 3.1 + 1.7, (az + bz) / 2, -Math.atan2(bz - az, bx - ax)); }
  }
  // Lamp posts in the lots: tall, sodium heads; and trees along the big roads.
  const lamps = [];
  for (const p of osm.parking) if (p.tag !== 'multi-storey') { const [x0, z0, x1, z1] = bbox(p.pts); for (let x = x0 + 12; x < x1; x += 30) for (let z = z0 + 12; z < z1; z += 30) if (inPoly(x, z, p.pts)) lamps.push([x, z]); }
  const poleG = new T.CylinderGeometry(.09, .14, 9, 8), headG = new T.BoxGeometry(.9, .18, .45), lensG = new T.BoxGeometry(.7, .04, .32);
  for (const [x, z] of lamps) { kit.add('darkSteel', poleG, x, 4.5, z); kit.add('darkSteel', headG, x, 9, z + .2); kit.add('sodium', lensG, x, 8.89, z + .2); W.lightSpots.push({ x, y: 8.6, z, kind: 'sodium', level: 'surface' }); W.surface.add(x - .15, z, x + .15, z, 'pole'); }
  const trunkG = new T.CylinderGeometry(.14, .22, 3.4, 7), crownG = new T.IcosahedronGeometry(2.2, 1);
  for (const rd of osm.roads) if (['primary', 'secondary'].includes(rd.tag)) alongPath(rd.pts, 24, (x, z, nx, nz) => { for (const s of [-1, 1]) { const tx = x + nx * s * 10.5, tz = z + nz * s * 10.5; if (osm.buildings.some(b => inPoly(tx, tz, b.pts))) continue; kit.add('trunk', trunkG, tx, 1.7, tz); kit.add('leaf', crownG, tx, 4.6, tz, r() * 6, 0, 0, 1 + r() * .4, .9 + r() * .3, 1 + r() * .4); } });
  // Street furniture from scanned models (placed later by hillsdale-props.js): hydrants and lamps along the real roads,
  // utility boxes at the ramp mouth, planters and shrubs at the mall entrance, a car under a cover in the south lot.
  W.frame = FRAME; const ES = W.extSpots = [], blocked = (x, z) => osm.buildings.some(b => inPoly(x, z, b.pts));
  for (const rd of osm.roads) { const w = roadW[rd.tag] || 6; if (w < 10) continue;
    alongPath(rd.pts, 140, (x, z, nx, nz) => { const tx = x + nx * (w / 2 + 1.1), tz = z + nz * (w / 2 + 1.1); if (!blocked(tx, tz)) { ES.push({ name: 'fire_hydrant', x: tx, y: 0, z: tz, ry: Math.atan2(nx, nz) }); W.surface.add(tx - .2, tz, tx + .2, tz, 'hydrant'); } });
    alongPath(rd.pts, 36, (x, z, nx, nz) => { for (const s of [-1, 1]) { const tx = x + nx * s * (w / 2 + 1.6), tz = z + nz * s * (w / 2 + 1.6); if (!blocked(tx, tz) && Math.hypot(tx - FRAME.x, tz - FRAME.z) < 420) { ES.push({ name: 'street_lamp_01', x: tx, y: 0, z: tz, ry: Math.atan2(-nx * s, -nz * s), s: 1.25 }); W.surface.add(tx - .15, tz, tx + .15, tz, 'pole'); } } }); }
  for (const [lx, lz, n] of [[-6.6, -4, 'utility_box_01'], [-6.6, -2.4, 'utility_box_02'], [6.8, -3.5, 'utility_box_01']]) { const [x, z] = toWorld(lx, lz); ES.push({ name: n, x, y: 0, z, ry: FRAME.yaw + Math.PI / 2 }); W.surface.add(x - .5, z, x + .5, z, 'box'); }
  { const a = [42, 159], b = [105, 102], mx = (a[0] + b[0]) / 2 + 2.6, mz = (a[1] + b[1]) / 2 + 2.6, dx = (b[0] - a[0]) / 85, dz = (b[1] - a[1]) / 85;
    for (const t of [-9, -5, 5, 9]) { const x = mx + dx * t + 3.4 * .7, z = mz + dz * t + 3.4 * .7; ES.push({ name: 'planter_box_01', x, y: 0, z, ry: -Math.atan2(dz, dx) }); ES.push({ name: 'potted_plant_01', x, y: .35, z, ry: t, s: .8 }); W.surface.add(x - .8, z, x + .8, z, 'planter'); } }
  { let n = 0; for (const p of osm.parking) if (p.tag !== 'multi-storey' && n < 3) { const [x0, z0, x1, z1] = bbox(p.pts), x = (x0 + x1) / 2 + 9, z = (z0 + z1) / 2 + 5; if (inPoly(x, z, p.pts) && Math.hypot(x - FRAME.x, z - FRAME.z) > 30) { ES.push({ name: 'covered_car', x, y: 0, z, ry: n * 2.1 }); W.surface.add(x - 1, z - 2, x + 1, z + 2, 'car'); n++; } } }
  // Parked cars scattered in the lots near the mall (simple massing, instanced).
  const parkedPos = [];
  for (const p of osm.parking) if (p.tag !== 'multi-storey') { const [x0, z0, x1, z1] = bbox(p.pts); for (let i = 0; i < 26; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (inPoly(x, z, p.pts) && Math.hypot(x - FRAME.x, z - FRAME.z) > 26 && r() < .55) parkedPos.push([x, z, r() < .5 ? 0 : Math.PI]); } }
  W.parked = parkedPos.slice(0, mobile ? 40 : 90);
  const carBody = new T.BoxGeometry(1.8, .8, 4.4), carTop = new T.BoxGeometry(1.6, .6, 2.3);
  const palette = ['#1c1d20', '#c9c9c6', '#6f7378', '#2a3b52', '#6b1f1f', '#e8e6e0', '#3d4a3a'];
  const inst = (geo, n) => { const m = new T.InstancedMesh(geo, new T.MeshPhysicalMaterial({ roughness: .3, metalness: .5, clearcoat: 1 }), n); m.instanceMatrix.setUsage(T.StaticDrawUsage); return m; };
  const bodies = inst(carBody, W.parked.length), tops = inst(carTop, W.parked.length); const m4 = new T.Matrix4(), q = new T.Quaternion(), col = new T.Color();
  W.parked.forEach(([x, z, ry], i) => { q.setFromAxisAngle(new T.Vector3(0, 1, 0), ry + Math.PI / 4); m4.compose(new T.Vector3(x, .7, z), q, new T.Vector3(1, 1, 1)); bodies.setMatrixAt(i, m4); m4.compose(new T.Vector3(x, 1.35, z - .2), q, new T.Vector3(1, 1, 1)); tops.setMatrixAt(i, m4); col.set(palette[i % palette.length]); bodies.setColorAt(i, col); tops.setColorAt(i, col.multiplyScalar(.5)); W.surface.add(x - 1, z - 1, x + 1, z + 1, 'car'); W.surface.add(x + 1, z - 1, x - 1, z + 1, 'car'); });
  ext.add(bodies, tops);
  const extra = { res: new T.MeshStandardMaterial({ map: W.tex.windows('home').map, emissiveMap: W.tex.windows('home').emissive, emissive: '#ffffff', emissiveIntensity: .7, roughness: .8 }),
    office: new T.MeshStandardMaterial({ map: W.tex.windows('office').map, emissiveMap: W.tex.windows('office').emissive, emissive: '#ffffff', emissiveIntensity: .8, roughness: .4, metalness: .3 }),
    darkBand: new T.MeshStandardMaterial({ color: '#4b4b48', roughness: .9 }), band: new T.MeshStandardMaterial({ color: '#332211', emissive: '#ffc98a', emissiveIntensity: 1.6 }), garageGlow: new T.MeshStandardMaterial({ color: '#111', emissive: '#e8f0d8', emissiveIntensity: .32, transparent: true, opacity: .9 }), trunk: new T.MeshStandardMaterial({ color: '#3b2d22', roughness: 1 }) };
  { const a = [42, 159], b = [105, 102], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ang = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    const glass = new T.Mesh(new T.PlaneGeometry(9, 3.6), new T.MeshStandardMaterial({ color: '#1a1410', emissive: '#ffd59a', emissiveIntensity: .9, roughness: .1, metalness: .4 })); glass.position.set(mx + 1.4, 1.8, mz + 1.4); glass.rotation.y = ang + Math.PI; ext.add(glass);
    const can = new T.Mesh(new T.BoxGeometry(12, .5, 3), M.stuccoDark); can.position.set(mx + 2.6, 3.9, mz + 2.6); can.rotation.y = ang; ext.add(can);
    W.lightSpots.push({ x: mx + 4, y: 3, z: mz + 4, kind: 'mall', level: 'surface' }); }
  kit.build(ext, { ...M, ...extra }, merge);
}
function bbox(pts) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return [x0, z0, x1, z1]; }
function worldUV(g, s) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); }
function wallUV(g, s) { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ny = Math.abs(n.getY(i)); if (ny > .5) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); else { const ax = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)); uv.setXY(i, (ax ? p.getZ(i) : p.getX(i)) / s, p.getY(i) / s); } } }
function alongPath(pts, step, fn) { let acc = 0; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (!L) continue; const nx = -(bz - az) / L, nz = (bx - ax) / L; for (let t = step - acc; t < L; t += step) fn(ax + (bx - ax) * t / L, az + (bz - az) * t / L, nx, nz, (bx - ax) / L, (bz - az) / L); acc = (acc + L) % step; } }
function ribbon(T, kit, pts, w, y, key) {
  const pos = [], uv = []; let u = 0;
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (!L) continue; const nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2;
    const a1 = [ax + nx, y, az + nz], a2 = [ax - nx, y, az - nz], b1 = [bx + nx, y, bz + nz], b2 = [bx - nx, y, bz - nz];
    pos.push(...a1, ...b1, ...a2, ...a2, ...b1, ...b2); uv.push(0, u / 8, 0, (u + L) / 8, w / 8, u / 8, w / 8, u / 8, 0, (u + L) / 8, w / 8, (u + L) / 8); u += L;
    // round the joint
    const cg = new T.CircleGeometry(w / 2, 10); cg.rotateX(-Math.PI / 2); cg.translate(bx, y - .001, bz); kit.add(key, cg); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); kit.add(key, g);
}
function dashes(T, kit, pts, key) { const g = new T.PlaneGeometry(.14, 3); g.rotateX(-Math.PI / 2); alongPath(pts, 9, (x, z, nx, nz, dx, dz) => kit.add(key, g, x, .05, z, Math.atan2(dx, dz))); }
function stripes(T, kit, pts, r) {
  const [x0, z0, x1, z1] = bbox(pts), g = new T.PlaneGeometry(.12, 5.2); g.rotateX(-Math.PI / 2);
  for (let z = z0 + 6; z < z1 - 3; z += 16) for (let x = x0 + 2; x < x1; x += 2.7) if (inPoly(x, z, pts) && inPoly(x, z + 2.6, pts) && inPoly(x, z - 2.6, pts)) kit.add('paintWhite', g, x, .04, z);
}
function signFor(T, group, b, h) {
  const [x0, z0, x1, z1] = bbox(b.pts); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; let best = null, bd = 1e9;
  for (let i = 0; i < b.pts.length; i++) { const [ax, az] = b.pts[i], [bx, bz] = b.pts[(i + 1) % b.pts.length]; const L = Math.hypot(bx - ax, bz - az); if (L < 14) continue; const mx = (ax + bx) / 2, mz = (az + bz) / 2; const d = Math.hypot(mx - FRAME.x, mz - FRAME.z); if (d < bd) { bd = d; best = { mx, mz, ax, az, bx, bz, L }; } }
  if (!best) return; const name = /Hillsdale/.test(b.name) ? 'HILLSDALE' : b.name.toUpperCase();
  const t = label(T, name, { w: 1024, h: 160, fg: '#fff3dc', glow: 22, font: '600 104px "Inter Tight",system-ui,sans-serif' });
  const w = Math.min(best.L * .7, name.length * 1.5 + 4); const m = new T.Mesh(new T.PlaneGeometry(w, w * .156), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  const nx = -(best.bz - best.az) / best.L, nz = (best.bx - best.ax) / best.L; const out = inPoly(best.mx + nx, best.mz + nz, b.pts) ? -1 : 1;
  m.position.set(best.mx + nx * out * .15, h - 2.2, best.mz + nz * out * .15); m.rotation.y = Math.atan2(nx * out, nz * out); group.add(m);
}

// ---------- the drive ----------
function buildDrive(T, W, merge, mobile) {
  const M = W.M, kit = new Kit(T), r = rnd(7), G = new T.Group(); G.name = 'drive';
  G.position.set(FRAME.x, 0, FRAME.z); G.rotation.y = FRAME.yaw; W.scene.add(G); W.drive = G;
  const U = W.under, wallL = (ax, az, bx, bz, tag) => U.add(ax, az, bx, bz, tag); // collision in the drive's own frame
  // Ramp: floor in 2 m strips, trench walls, curbs, portal. Surface collision keeps cars and walkers out of the trench sides.
  const RW = 4.8;
  for (let z = 0; z < RAMP; z += 2) {
    const y0 = floorAt(z), y1 = floorAt(z + 2), len = Math.hypot(2, y1 - y0), ang = Math.atan2(y0 - y1, 2);
    kit.add('floor', uvBox(T, RW * 2, .3, len, 4), 0, (y0 + y1) / 2 - .15, z + 1, 0, ang);
    for (const s of [-1, 1]) { const top = .95, bot = Math.min(y0, y1) - .1; kit.add('wall', uvBox(T, .4, top - bot, 2.02, 3), s * (RW + .2), (top + bot) / 2, z + 1); kit.add('yellow', uvBox(T, .3, .18, 2.02, 1), s * (RW - .15), (y0 + y1) / 2 + .09, z + 1, 0, ang); }
    if (z % 8 === 0 && z > 6) { const stripe = new T.PlaneGeometry(RW * 1.6, .25); stripe.rotateX(-Math.PI / 2 + ang); kit.add('paintYellow', stripe, 0, (y0 + y1) / 2 + .02, z + 1); }
  }
  wallL(-RW, -2, -RW, RAMP, 'ramp'); wallL(RW, -2, RW, RAMP, 'ramp');
  // The surface sees the trench as a hole you can only drive into from the open end.
  const tr = [[-RW - .4, 0], [-RW - .4, RAMP + 30], [RW + .4, RAMP + 30], [RW + .4, 0]].map(p => toWorld(p[0], p[1]));
  for (let i = 0; i < 3; i++) W.surface.add(tr[i][0], tr[i][1], tr[i + 1][0], tr[i + 1][1], 'trench');
  W.trench = tr;
  // Portal over the ramp, with its signs.
  const PZ = 40, py = floorAt(PZ) + 4.15;
  kit.add('wall', uvBox(T, RW * 2 + 1.6, -py + 1.6, 1.2, 3), 0, (py + 1.6) / 2, PZ);
  kit.add('hazard', uvBox(T, RW * 2, .5, 1.22, 2), 0, py + .25, PZ);
  const sign = (text, w, h, x, y, z, ry = 0, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: label(T, text, { w: 1024, h: Math.round(1024 * h / w), ...o }), roughness: .6, ...(o.emit ? { emissive: '#fff', emissiveMap: null, emissiveIntensity: 0 } : {}) })); m.position.set(x, y, z); m.rotation.y = ry; G.add(m); return m; };
  sign('SHIPPING & RECEIVING', 8.6, 1.0, 0, py + 1.0, PZ - .62, Math.PI, { bg: '#1d3b5c', fg: '#f4f1e8', font: '800 120px "Inter Tight",system-ui,sans-serif' });
  sign("TRUCKS ONLY · CLEARANCE 13'6\"", 6.4, .5, 0, py + .25, PZ - .63, Math.PI, { bg: '#d6ad1a', fg: '#151515', font: '800 64px "Inter Tight",system-ui,sans-serif' });
  // headache bar on chains before the portal
  const bar = new T.Mesh(new T.CylinderGeometry(.08, .08, RW * 2, 10).rotateZ(Math.PI / 2), M.hazard); bar.position.set(0, floorAt(26) + 4.15, 26); G.add(bar);
  // The drive proper.
  const Z0 = RAMP, Z1 = END, L = Z1 - Z0, mid = (Z0 + Z1) / 2;
  kit.add('floor', uvBox(T, HW * 2, .4, L + 2, 6), 0, DRIVE.y - .2, mid);
  kit.add('ceil', uvBox(T, BACK * 2 + 1, .5, L + 2, 6), 0, DRIVE.y + CEIL + .25, mid);
  // ramp ceiling from the portal down
  for (let z = PZ; z < RAMP; z += 2) kit.add('ceil', uvBox(T, RW * 2 + .8, .5, 2.02, 6), 0, DRIVE.y + CEIL + .25 + Math.max(0, (RAMP - z - 1) * 0) , z + 1);
  kit.add('wall', uvBox(T, BACK * 2 + 1, CEIL, .5, 4), 0, DRIVE.y + CEIL / 2, Z1 + .25); // end wall
  wallL(-BACK, Z1, BACK, Z1, 'end');
  // lane paint
  const line = (w, l) => { const g = new T.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); return g; };
  for (let z = Z0 + 2; z < Z1; z += 6) { kit.add('paintYellow', line(.12, 3.2), -.11, DRIVE.y + .01, z); kit.add('paintYellow', line(.12, 3.2), .11, DRIVE.y + .01, z); }
  for (let z = Z0 + 20; z < Z1 - 10; z += 48) { const t = label(T, '5 MPH', { w: 512, h: 256, fg: '#ece9e0', font: '900 170px "Inter Tight",system-ui,sans-serif' }); const m = new T.Mesh(line(2.6, 1.3), new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .7, polygonOffset: true, polygonOffsetFactor: -3 })); m.position.set(-2.2, DRIVE.y + .012, z); m.rotation.y = Math.PI; G.add(m); }
  // speed humps
  for (let z = Z0 + 34; z < Z1; z += 72) { const h = new T.CylinderGeometry(.6, .6, HW * 2, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(0); h.scale(1, .18, 1); kit.add('yellow', h, 0, DRIVE.y, z, 0, 0, 0); }
  // docks both sides, every 12 m; content repeats every 12 docks so the loop is seamless
  const ndock = Math.floor(L / DRIVE.dockEvery);
  const pillar = uvBox(T, .7, CEIL, .7, 2);
  for (let i = 0; i < ndock; i++) {
    const zc = Z0 + DRIVE.dockEvery * (i + .5), zb = Z0 + DRIVE.dockEvery * i, k = i % 12;
    for (const side of [0, 1]) {
      const s = side ? 1 : -1, px = s * (HW + 2);
      kit.add('wall', uvBox(T, 4, PLAT, DRIVE.dockEvery, 3), px, DRIVE.y + PLAT / 2, zc); // platform
      kit.add('yellow', uvBox(T, .06, PLAT, DRIVE.dockEvery, 1.5), s * (HW + .02), DRIVE.y + PLAT / 2, zc); // painted curb face
      kit.add('steel', uvBox(T, .12, .1, DRIVE.dockEvery, 2), s * (HW + .05), DRIVE.y + PLAT - .05, zc); // edge angle
      kit.add('wall', uvBox(T, .4, CEIL, DRIVE.dockEvery, 4), s * (BACK + .2), DRIVE.y + CEIL / 2, zc); // back wall
      for (const dz of [-1.9, 1.9]) kit.add('rubber', new T.BoxGeometry(.18, .5, .28), s * (HW + .09), DRIVE.y + .9, zc + dz); // bumpers
      kit.add('steel', new T.BoxGeometry(2.2, .04, 1.9), s * (HW + 1.0), DRIVE.y + PLAT + .02, zc); // leveler plate
      kit.add('pillar', pillar, s * (HW + .45), DRIVE.y + CEIL / 2, zb); kit.add('hazard', uvBox(T, .74, 1.2, .74, 1), s * (HW + .45), DRIVE.y + .6, zb);
      U.rect(s * (HW + .1) - .35, zb - .35, s * (HW + .1) + .35, zb + .35, 'pillar');
      // door frame and dock light
      kit.add('darkSteel', new T.BoxGeometry(.1, 3.2, .16), s * (BACK - .02), DRIVE.y + PLAT + 1.6, zc - 1.7); kit.add('darkSteel', new T.BoxGeometry(.1, 3.2, .16), s * (BACK - .02), DRIVE.y + PLAT + 1.6, zc + 1.7);
      kit.add('darkSteel', new T.BoxGeometry(.5, .5, 3.6), s * (BACK - .2), DRIVE.y + PLAT + 3.45, zc);
      kit.add('darkSteel', new T.CylinderGeometry(.03, .03, 1.2, 6), s * (BACK - .5), DRIVE.y + PLAT + 2.9, zc + 2.3, 0, 0, s * .9);
      kit.add('sodium', new T.SphereGeometry(.13, 10, 6), s * (BACK - 1.0), DRIVE.y + PLAT + 2.55, zc + 2.3);
      W.lightSpots.push({ lx: s * (BACK - 1.0), ly: DRIVE.y + PLAT + 2.4, lz: zc + 2.3, kind: 'dock', level: 'under' });
      // roll-up door (animated) and the room behind it
      const door = new T.Mesh(new T.PlaneGeometry(3.3, 3.1), M.door); door.position.set(s * (BACK - .04), DRIVE.y + PLAT + 1.55, zc); door.rotation.y = -s * Math.PI / 2; door.userData.look = 'dock'; G.add(door);
      const open0 = (k * 7 + side * 3) % 5 === 0;
      const room = new T.Mesh(new T.BoxGeometry(5, 3.1, 3.4), new T.MeshStandardMaterial({ color: '#2b241c', emissive: '#ffcf8a', emissiveIntensity: .35, side: T.BackSide, roughness: .9 })); room.position.set(s * (BACK + 2.5), DRIVE.y + PLAT + 1.55, zc); G.add(room);
      if (open0 || k === 3) { for (let n = 0; n < 2; n++) { const p = makePallet(T, true, i * 3 + side + n); p.position.set(s * (BACK + 1.3 + n * 1.4), DRIVE.y + PLAT, zc + (n ? 1 : -.8)); p.rotation.y = r() * .4; G.add(p); } }
      const dock = { side, i, k, door, open: open0 ? 1 : 0, target: open0 ? 1 : 0, zc, s };
      W.docks.push(dock); W.inter.push({ kind: 'door', dock, level: 'under', lx: s * HW, lz: zc, r: 3.2, label: () => dock.target ? 'Close door' : 'Open door' });
      // number stencil (updated on each loop)
      const num = new T.Mesh(new T.PlaneGeometry(1.4, .7), new T.MeshStandardMaterial({ transparent: true, roughness: .7 })); num.position.set(s * (BACK - .06), DRIVE.y + PLAT + 3.95, zc); num.rotation.y = -s * Math.PI / 2; G.add(num); dock.num = num;
      // ramp side bumper stripes on the floor at each dock
      const bay = line(.15, 2.8); kit.add('paintWhite', bay, s * (HW - 2.8), DRIVE.y + .012, zc - 3.8); kit.add('paintWhite', bay, s * (HW - 2.8), DRIVE.y + .012, zc + 3.8);
      U.add(s * HW, zb, s * HW, zb + DRIVE.dockEvery, 'platform');
    }
    // ceiling: beams across, fluorescent pairs between them
    for (const dz of [0, 6]) { kit.add('ceil', uvBox(T, BACK * 2, .55, .45, 3), 0, DRIVE.y + CEIL - .27, zb + dz);
      for (const lx of [-2.2, 2.2]) { const lit = !((i * 5 + dz + (lx > 0 ? 3 : 0)) % 9 === 4); kit.add('darkSteel', new T.BoxGeometry(.32, .08, 2.5), lx, DRIVE.y + CEIL - .62, zb + dz + 3); kit.add(lit ? 'tube' : 'tubeDim', new T.BoxGeometry(.2, .05, 2.4), lx, DRIVE.y + CEIL - .68, zb + dz + 3); if (lit && (dz === 0)) W.lightSpots.push({ lx, ly: DRIVE.y + CEIL - 1, lz: zb + dz + 3, kind: 'tube', level: 'under' }); } }
  }
  // pipes along the whole drive (the sheet's pipes)
  const pipeRun = (key, rad, x, y, seg = 12) => { const g = new T.CylinderGeometry(rad, rad, L, seg, 1, true).rotateX(Math.PI / 2); kit.add(key, g, x, DRIVE.y + y, mid); for (let z = Z0 + 3; z < Z1; z += 6) kit.add('darkSteel', new T.TorusGeometry(rad + .02, .02, 4, 12), x, DRIVE.y + y, z); };
  pipeRun('duct', .42, -5.2, CEIL - 1.0, 18); pipeRun('pipeRed', .08, -3.6, CEIL - .55); pipeRun('pipeGray', .12, 3.7, CEIL - .6); pipeRun('pipeWrap', .2, 4.6, CEIL - .75); pipeRun('pipeGray', .05, 5.4, CEIL - .45); pipeRun('pipeGray', .05, 5.6, CEIL - .45);
  for (let z = Z0 + 4; z < Z1; z += 12) kit.add('darkSteel', new T.BoxGeometry(.6, .1, .1), 0, DRIVE.y + CEIL - .2, z);
  // invisible look-targets for the perception mechanic
  const lookBox = (look, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData.look = look; G.add(m); W.lookables.push(m); return m; };
  lookBox('pipes', 12, 1.2, L, 0, DRIVE.y + CEIL - .8, mid);
  for (const s of [-1, 1]) lookBox('curb', .6, PLAT + .2, L, s * (HW + .1), DRIVE.y + PLAT / 2, mid);
  lookBox('end', 6, 4, 2, 0, DRIVE.y + 2.5, Z1 - 3);
  W.docks.forEach(d => W.lookables.push(d.door));
  // pillars as look targets (one long proxy per side keeps the raycast cheap)
  for (const s of [-1, 1]) for (let i = 0; i <= ndock; i += 1) lookBox('pillar', .8, CEIL - 1.5, .8, s * (HW + .45), DRIVE.y + 2.6, Z0 + DRIVE.dockEvery * i);
  // trucks backed against the platforms, a forklift, pallets, a dumpster and a compactor. Positions repeat every 12 docks.
  const liveries = [['PACIFIC LINEN', '#2f5d8a'], ['BAYSIDE PRODUCE', '#3d7a3a'], ['PENINSULA PAPER CO', '#8a2f2f'], ['GOLDEN GATE DAIRY', '#c79a1a']];
  const placeTruck = (dockI, side, n) => { const t = makeTruck(T, { livery: liveries[n % 4][0], stripe: liveries[n % 4][1], body: n % 2 ? '#e7e4dd' : '#f3f1ec' }); const s = side ? 1 : -1; t.position.set(s * (HW - 1.45), DRIVE.y, Z0 + DRIVE.dockEvery * (dockI + .5)); t.rotation.y = 0; G.add(t); W.lookables.push(...t.children.filter(c => c.isMesh)); const x0 = s * (HW - 2.75), x1 = s * (HW - .15), z0 = t.position.z - 6.2, z1 = t.position.z + 3.9; U.rect(Math.min(x0, x1), z0, Math.max(x0, x1), z1, 'truck'); return t; };
  for (const base of [0, 12]) { if (base + 2 < ndock) placeTruck(base + 2, 0, base ? 2 : 0); if (base + 6 < ndock) placeTruck(base + 6, 1, base ? 3 : 1); if (base + 9 < ndock) placeTruck(base + 9, 0, base ? 0 : 2); }
  for (const base of [0, 12]) if (base + 4 < ndock) { const f = makeForklift(T); f.position.set(-(HW + 1.9), DRIVE.y + PLAT, Z0 + DRIVE.dockEvery * (base + 4.5)); f.rotation.y = .3; G.add(f); W.lookables.push(...f.children.filter(c => c.isMesh)); }
  for (let i = 0; i < ndock; i++) if (i % 12 === 7 || i % 12 === 11) { const p = makePallet(T, i % 2 === 1, i); p.position.set(HW + 1.2, DRIVE.y + PLAT, Z0 + DRIVE.dockEvery * i + 2.5); G.add(p); }
  const dump = new T.Mesh(new T.BoxGeometry(1.9, 1.3, 1.2), new T.MeshStandardMaterial({ color: '#2c4a36', roughness: .6, metalness: .4 })); dump.position.set(-(HW - .7), DRIVE.y + .65, Z0 + 12 * 8 + 2); G.add(dump); U.rect(-HW, dump.position.z - .7, -(HW - 1.7), dump.position.z + .7, 'dump');
  const dump2 = dump.clone(); dump2.position.z += 144; G.add(dump2); U.rect(-HW, dump2.position.z - .7, -(HW - 1.7), dump2.position.z + .7, 'dump');
  // the stair door at the true end: dark until the drive has been perceived
  const stair = new T.Group(); stair.position.set(0, DRIVE.y, Z1 - .02); G.add(stair);
  const sd = new T.Mesh(new T.PlaneGeometry(1.8, 2.4), new T.MeshStandardMaterial({ color: '#4b5560', metalness: .6, roughness: .4, emissive: '#000' })); sd.position.set(0, 1.2, 0); sd.rotation.y = Math.PI; stair.add(sd);
  const sl = new T.Mesh(new T.PlaneGeometry(3.2, .5), new T.MeshBasicMaterial({ map: label(T, 'STAIR B · MALL LEVEL', { w: 1024, h: 160, fg: '#7dffb0', glow: 24, font: '700 96px "Inter Tight",system-ui,sans-serif' }), transparent: true, toneMapped: false })); sl.position.set(0, 2.85, -.02); sl.rotation.y = Math.PI; stair.add(sl);
  stair.visible = false; W.stair = stair; W.inter.push({ kind: 'stair', level: 'under', lx: 0, lz: Z1 - 1.5, r: 2.6, label: () => 'Go up to the mall', when: () => stair.visible });
  // side walls between ramp and drive start, and blockers at the ramp bottom corners
  wallL(-RW, RAMP, -HW, RAMP, 'corner'); wallL(RW, RAMP, HW, RAMP, 'corner');
  kit.add('wall', uvBox(T, HW - RW + .4, CEIL, .4, 3), -(RW + HW) / 2, DRIVE.y + CEIL / 2, RAMP); kit.add('wall', uvBox(T, HW - RW + .4, CEIL, .4, 3), (RW + HW) / 2, DRIVE.y + CEIL / 2, RAMP);
  // signs on the drive
  const hang = (text, z, bg = '#1d3b5c', fg = '#f4f1e8') => { const m = sign(text, 4.2, .55, 0, DRIVE.y + CEIL - 1.3, z, Math.PI, { bg, fg, font: '800 64px "Inter Tight",system-ui,sans-serif' }); const b = m.clone(); b.rotation.y = 0; b.position.z += .02; G.add(b); };
  hang('RECEIVING · ALL TENANTS', Z0 + 9); hang('HEADLIGHTS ON', Z0 + 57, '#d6ad1a', '#151515'); hang('NO IDLING · NO PARKING', Z0 + 105); hang('RECEIVING · ALL TENANTS', Z0 + 153); hang('HEADLIGHTS ON', Z0 + 201, '#d6ad1a', '#151515');
  kit.build(G, { ...M, pillar: M.wall }, merge);
}
function uvBox(T, w, h, d, s) { const g = new T.BoxGeometry(w, h, d); boxUV(g, w, h, d, s); return g; }

// ---------- the mall after closing ----------
// One long concourse with a court in the middle. Ground floor at y 0, upper floor 5.5, roof 11. x across, z along.
export const MALL = { len: 150, half: 9, court: [62, 92], courtHalf: 16, upper: 5.5, roof: 11.5, voidHalf: 4.4, esc: { up: [-2.6, -1.2], down: [1.2, 2.6], z0: 60, z1: 72 }, bridge: [72, 77] };
function buildMall(T, W, merge, mobile) {
  const S = W.mallScene, M = W.M, kit = new Kit(T), r = rnd(31), A = MALL, G = new T.Group(); S.add(G); W.mall = G;
  const [W0, W1] = W.mallWalls; const L = A.len, mid = L / 2, [c0, c1] = A.court, H = A.half, CH = A.courtHalf;
  // floors
  kit.add('terrazzo', uvBox(T, CH * 2, .3, L, 6), 0, -.15, mid);
  const upperSlab = (x0, x1, z0, z1) => kit.add('plaster', uvBox(T, x1 - x0, .5, z1 - z0, 4), (x0 + x1) / 2, A.upper - .25, (z0 + z1) / 2);
  for (const s of [-1, 1]) { upperSlab(s > 0 ? A.voidHalf : -H, s > 0 ? H : -A.voidHalf, 0, c0); upperSlab(s > 0 ? A.voidHalf : -H, s > 0 ? H : -A.voidHalf, c1, L); upperSlab(s > 0 ? 12.4 : -CH, s > 0 ? CH : -12.4, c0, c1); }
  for (const s of [-1, 1]) { const g = uvBox(T, 1, .3, 1, 4); kit.add('terrazzo', uvBox(T, H - A.voidHalf, .1, c0, 6), s * (H + A.voidHalf) / 2, A.upper + .05, c0 / 2); kit.add('terrazzo', uvBox(T, H - A.voidHalf, .1, L - c1, 6), s * (H + A.voidHalf) / 2, A.upper + .05, (c1 + L) / 2); kit.add('terrazzo', uvBox(T, CH - 12.4, .1, c1 - c0, 6), s * (CH + 12.4) / 2, A.upper + .05, (c0 + c1) / 2); }
  // bridge across the court on the upper level, where the escalators arrive
  kit.add('plaster', uvBox(T, 24.8, .5, A.bridge[1] - A.bridge[0], 4), 0, A.upper - .25, (A.bridge[0] + A.bridge[1]) / 2); kit.add('terrazzo', uvBox(T, 24.8, .1, A.bridge[1] - A.bridge[0], 6), 0, A.upper + .05, (A.bridge[0] + A.bridge[1]) / 2);
  // connectors from the concourse balconies to the court balconies
  for (const s of [-1, 1]) for (const z of [c0, c1]) { kit.add('terrazzo', uvBox(T, 12.4 - H, .1, 4, 6), s * (12.4 + H) / 2, A.upper + .05, z + (z === c0 ? 2 : -2)); kit.add('plaster', uvBox(T, 12.4 - H, .5, 4, 4), s * (12.4 + H) / 2, A.upper - .25, z + (z === c0 ? 2 : -2)); }
  // roof, clerestory band and skylights
  kit.add('plaster', uvBox(T, CH * 2 + 2, .4, L, 6), 0, A.roof + .2, mid);
  const sky = new T.Mesh(new T.PlaneGeometry(A.voidHalf * 2 - .4, L - 8), new T.MeshBasicMaterial({ color: '#0d1830' })); sky.rotation.x = Math.PI / 2; sky.position.set(0, A.roof - .01, mid); G.add(sky);
  for (let z = 6; z < L - 4; z += 3) kit.add('darkSteel', new T.BoxGeometry(A.voidHalf * 2, .12, .12), 0, A.roof - .1, z);
  // moonlight shafts through the skylight
  const shaftM = new T.MeshBasicMaterial({ color: '#8fb3ff', transparent: true, opacity: .05, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  for (let z = 20; z < L - 10; z += 24) { const sh = new T.Mesh(new T.CylinderGeometry(2.6, 4.4, A.roof, 16, 1, true), shaftM); sh.position.set(.6, A.roof / 2, z); sh.rotation.z = .12; G.add(sh); }
  // balcony edges: glass rail on brass posts, fascia under
  const rail = (x, z0, z1) => { kit.add('plaster', uvBox(T, .3, .7, z1 - z0, 3), x, A.upper - .55, (z0 + z1) / 2); kit.add('brass', new T.BoxGeometry(.08, .08, z1 - z0), x, A.upper + 1.05, (z0 + z1) / 2); const gl = new T.Mesh(new T.PlaneGeometry(z1 - z0, 1.0), M.glassRail); gl.position.set(x, A.upper + .55, (z0 + z1) / 2); gl.rotation.y = Math.PI / 2; G.add(gl); for (let z = z0; z <= z1; z += 3) kit.add('brass', new T.CylinderGeometry(.03, .03, 1.05, 6), x, A.upper + .52, z); };
  const railZ = (z, x0, x1) => { kit.add('plaster', uvBox(T, x1 - x0, .7, .3, 3), (x0 + x1) / 2, A.upper - .55, z); kit.add('brass', new T.BoxGeometry(x1 - x0, .08, .08), (x0 + x1) / 2, A.upper + 1.05, z); const gl = new T.Mesh(new T.PlaneGeometry(x1 - x0, 1.0), M.glassRail); gl.position.set((x0 + x1) / 2, A.upper + .55, z); G.add(gl); };
  for (const s of [-1, 1]) { rail(s * A.voidHalf, 0, c0); rail(s * A.voidHalf, c1, L); rail(s * 12.4, c0 + 4, A.bridge[0]); rail(s * 12.4, A.bridge[1], c1 - 4); railZ(c0 + 4, s * H, s * 12.4); railZ(c1 - 4, s * H, s * 12.4); railZ(c0, s * A.voidHalf, s * H); railZ(c1, s * A.voidHalf, s * H); }
  railZ(A.bridge[1], -12.4, 12.4); railZ(A.bridge[0], -12.4, A.esc.up[0] - .2); railZ(A.bridge[0], A.esc.up[1] + .2, A.esc.down[0] - .2); railZ(A.bridge[0], A.esc.down[1] + .2, 12.4);
  // storefronts: both sides, both levels. Each bay 10 m: fascia sign, roll-down grille, a dim shop behind.
  const names = ['CASSETTE CITY', 'PHOTO 1 HR', 'SOFT WARES', 'PRETZEL TIME', 'SHOES SHOES', 'THE GLOBE ROOM', 'MIRROR MIRROR', 'KEY CUTTING', 'SUNGLASS STATION', 'B. DALTON-ISH BOOKS', 'GOLD & SILVER', 'ARCADE', 'BED & BATH', 'TOYS & GAMES', 'VIDEO RENTAL', 'CANDLE CORNER', 'HAT RACK', 'ORANGE JULEP', 'COOKIE JAR', 'RADIO HUT', 'CARD & PARTY', 'PIANO GALLERY', 'NUTRITION', 'EYE EXAM'];
  const fronts = []; let n = 0;
  for (const lvl of [0, 1]) for (const s of [-1, 1]) for (let z = 2; z < L - 2; z += 10) {
    const inCourt = z + 10 > c0 && z < c1; if (inCourt && lvl === 0 && z >= c0 - 2 && z < c1) continue;
    if (lvl === 0 && s === 1 && z === 112) continue; // the sushi bar's bay (hillsdale-extra.js)
    const fx = inCourt ? s * CH : s * H; const y = lvl ? A.upper : 0, nm = names[n++ % names.length];
    fronts.push({ s, z, lvl, fx, y, nm });
  }
  // court walls on the ground floor
  for (const s of [-1, 1]) { kit.add('plaster', uvBox(T, .4, A.roof, c1 - c0, 4), s * (CH + .2), A.roof / 2, (c0 + c1) / 2); }
  const grilleTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 5; for (let i = 0; i <= 128; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); } for (let j = 0; j <= 128; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(128, j); x.stroke(); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 2); return t; })();
  const grilleM = M.grille.clone(); grilleM.alphaMap = grilleTex; grilleM.color.set('#b8bdc3');
  for (const f of fronts) {
    const { s, z, fx, y, nm } = f, zc = z + 5;
    kit.add('plaster', uvBox(T, .4, 1.6, 10, 3), fx + s * .2, y + 4.6, zc); // fascia
    kit.add('tileDark', uvBox(T, .45, 3.8, .5, 2), fx + s * .2, y + 1.9, z + .25); // pilaster
    const sg = new T.Mesh(new T.PlaneGeometry(6.4, .9), new T.MeshBasicMaterial({ map: label(T, nm, { w: 1024, h: 144, fg: ['#ff7ab8', '#7dd8ff', '#ffd36b', '#b98cff', '#8affc2'][(zc | 0) % 5], glow: 30, font: '700 92px "Inter Tight",system-ui,sans-serif' }), transparent: true, toneMapped: false }));
    sg.position.set(fx - s * .02, y + 4.6, zc); sg.rotation.y = -s * Math.PI / 2; G.add(sg);
    const lit = r() < .3; const shop = new T.Mesh(new T.BoxGeometry(8, 3.8, 9.4), new T.MeshStandardMaterial({ color: lit ? '#3b3127' : '#0e0d0c', emissive: lit ? '#ffd9a3' : '#000', emissiveIntensity: lit ? .18 : 0, side: T.BackSide, roughness: .9 }));
    shop.position.set(fx + s * 4.1, y + 1.9, zc); G.add(shop);
    if (lit) for (let k = 0; k < 3; k++) { const shelf = new T.Mesh(new T.BoxGeometry(.6, 1.6 + r(), 2.2), new T.MeshStandardMaterial({ color: '#463a2e', roughness: .8 })); shelf.position.set(fx + s * (2 + k * 2), y + .9, zc + (r() - .5) * 5); G.add(shelf); }
    const gr = new T.Mesh(new T.PlaneGeometry(9.4, 3.8), grilleM); gr.position.set(fx + s * .05, y + 1.9, zc); gr.rotation.y = -s * Math.PI / 2; G.add(gr);
    kit.add('darkSteel', new T.BoxGeometry(.3, .35, 9.6), fx + s * .1, y + 3.95, zc); // grille housing
    const wl = W.mallWalls[f.lvl]; wl.add(fx, z, fx, z + 10, 'front');
    if (f.lvl === 1) kit.add('plaster', uvBox(T, .4, A.roof - A.upper - 5.6, 10, 3), fx + s * .2, A.upper + 5.4 + (A.roof - A.upper - 5.6) / 2, zc);
  }
  for (const s of [-1, 1]) { kit.add('plaster', uvBox(T, .4, A.upper, 0, 3), 0, 0, 0); }
  // ends of the concourse: the service door we arrive from (z 0) and a closed anchor (z L)
  kit.add('plaster', uvBox(T, CH * 2, A.roof, .4, 4), 0, A.roof / 2, -.2);
  // far end wall, with a doorway (x 9.5..12.5) through to the club
  kit.add('plaster', uvBox(T, 9.5 + CH, A.roof, .4, 4), (-CH + 9.5) / 2, A.roof / 2, L + .2); kit.add('plaster', uvBox(T, CH - 12.5, A.roof, .4, 4), (12.5 + CH) / 2, A.roof / 2, L + .2); kit.add('plaster', uvBox(T, 3, A.roof - 3.4, .4, 4), 11, 3.4 + (A.roof - 3.4) / 2, L + .2);
  for (const wl of W.mallWalls) wl.add(-CH, 0, CH, 0, 'end');
  W.mallWalls[1].add(-CH, L, CH, L, 'end'); W.mallWalls[0].add(-CH, L, 9.5, L, 'end'); W.mallWalls[0].add(12.5, L, CH, L, 'end');
  const svc = new T.Mesh(new T.PlaneGeometry(1.8, 2.4), new T.MeshStandardMaterial({ color: '#59616a', metalness: .6, roughness: .4 })); svc.position.set(-5, 1.2, .02); G.add(svc);
  const svcSign = new T.Mesh(new T.PlaneGeometry(2.4, .4), new T.MeshBasicMaterial({ map: label(T, 'EMPLOYEES ONLY', { w: 768, h: 128, fg: '#ff6262', glow: 18, font: '700 72px "Inter Tight",system-ui,sans-serif' }), transparent: true, toneMapped: false })); svcSign.position.set(-5, 2.75, .03); G.add(svcSign);
  const anchor = new T.Mesh(new T.PlaneGeometry(14, 2.2), new T.MeshBasicMaterial({ map: label(T, 'MERIDIAN · CLOSED', { w: 1536, h: 240, fg: '#f3ead8', glow: 26, font: '300 150px Michroma,system-ui,sans-serif' }), transparent: true, toneMapped: false })); anchor.position.set(0, 7.5, L - .02); anchor.rotation.y = Math.PI; G.add(anchor);
  const ag = new T.Mesh(new T.PlaneGeometry(14, 4.4), grilleM); ag.position.set(0, 2.2, L - .05); ag.rotation.y = Math.PI; G.add(ag);
  // void walls: ground floor sides under the balconies are open; the void itself is bounded by rails only above
  // escalators: two runs in the court, moving steps (animated texture)
  const stepTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#5d6166'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#2e3135'; for (let i = 0; i < 64; i += 8) x.fillRect(0, i, 64, 3); x.fillStyle = '#d8b02a'; x.fillRect(0, 0, 64, 4); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 14); return t; })();
  for (const [x0, x1, dir] of [[...A.esc.up, 1], [...A.esc.down, -1]]) {
    const w = x1 - x0, cx = (x0 + x1) / 2, len = Math.hypot(A.esc.z1 - A.esc.z0, A.upper), ang = Math.atan2(A.upper, A.esc.z1 - A.esc.z0);
    const steps = new T.Mesh(new T.PlaneGeometry(w - .2, len), new T.MeshStandardMaterial({ map: stepTex.clone(), metalness: .7, roughness: .35 })); steps.rotation.x = -Math.PI / 2 + ang; steps.position.set(cx, A.upper / 2 + .05, (A.esc.z0 + A.esc.z1) / 2); G.add(steps); W.anim.push({ kind: 'esc', tex: steps.material.map, dir });
    for (const sx of [x0, x1]) { const side = new T.Mesh(new T.BoxGeometry(.12, 1.0, len + 1.2), M.chrome); side.rotation.x = -ang; side.position.set(sx, A.upper / 2 + .55, (A.esc.z0 + A.esc.z1) / 2); G.add(side); const handrail = new T.Mesh(new T.BoxGeometry(.1, .06, len + 1.4), M.rubber); handrail.rotation.x = -ang; handrail.position.set(sx, A.upper / 2 + 1.08, (A.esc.z0 + A.esc.z1) / 2); G.add(handrail); }
    const under = new T.Mesh(new T.BoxGeometry(w + .2, .6, len), M.plaster); under.rotation.x = -ang; under.position.set(cx, A.upper / 2 - .3, (A.esc.z0 + A.esc.z1) / 2); G.add(under);
    W.mallWalls[0].add(x0, A.esc.z0 + .8, x0, A.esc.z1 + 2, 'esc'); W.mallWalls[0].add(x1, A.esc.z0 + .8, x1, A.esc.z1 + 2, 'esc');
  }
  // fountain in the court, coins under the water
  const fc = (c0 + c1) / 2 + 3; const basin = new T.Mesh(new T.CylinderGeometry(4.2, 4.4, .6, 48, 1, true), M.tileDark); basin.position.set(0, .3, fc + 6); G.add(basin);
  const rim = new T.Mesh(new T.TorusGeometry(4.3, .18, 8, 48), M.brass); rim.rotation.x = Math.PI / 2; rim.position.set(0, .6, fc + 6); G.add(rim);
  const water = new T.Mesh(new T.CircleGeometry(4.15, 48), M.water); water.rotation.x = -Math.PI / 2; water.position.set(0, .45, fc + 6); G.add(water); W.water = water;
  const bottom = new T.Mesh(new T.CircleGeometry(4.15, 48), new T.MeshStandardMaterial({ color: '#173238', roughness: .6 })); bottom.rotation.x = -Math.PI / 2; bottom.position.set(0, .05, fc + 6); G.add(bottom);
  const coinG = new T.CylinderGeometry(.06, .06, .01, 10), coinM = new T.MeshStandardMaterial({ color: '#c9a14a', metalness: 1, roughness: .3 });
  const coins = new T.InstancedMesh(coinG, coinM, 160); const m4 = new T.Matrix4(); for (let i = 0; i < 160; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 3.9; m4.makeTranslation(Math.cos(a) * d, .07, fc + 6 + Math.sin(a) * d); coins.setMatrixAt(i, m4); } G.add(coins); W.coins = coins; W.coinCount = 60; coins.count = 60;
  const jet = new T.Mesh(new T.CylinderGeometry(.05, .35, 2.4, 12, 1, true), new T.MeshBasicMaterial({ color: '#cfe9ff', transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false })); jet.position.set(0, 1.6, fc + 6); G.add(jet); W.jet = jet;
  W.mallWalls[0].poly(Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * 6.283) * 4.5, fc + 6 + Math.sin(i / 16 * 6.283) * 4.5]), 'fountain');
  W.inter.push({ kind: 'coin', level: 'mall0', x: 0, z: fc + 6, r: 5.6, label: () => 'Toss a coin' });
  // the directory: a lit kiosk with the real footprint and YOU ARE HERE
  const kz = c0 + 3; const kiosk = new T.Mesh(new T.BoxGeometry(1.8, 2.4, .5), M.tileDark); kiosk.position.set(-7, 1.2, kz); G.add(kiosk);
  const dirTex = new T.CanvasTexture(directoryCanvas(W.osm)); dirTex.colorSpace = T.SRGBColorSpace;
  for (const side of [-1, 1]) { const face = new T.Mesh(new T.PlaneGeometry(1.6, 2.0), new T.MeshBasicMaterial({ map: dirTex, toneMapped: false })); face.position.set(-7, 1.35, kz + side * .26); face.rotation.y = side < 0 ? Math.PI : 0; G.add(face); }
  W.mallWalls[0].rect(-7.95, kz - .3, -6.05, kz + .3, 'kiosk'); W.inter.push({ kind: 'directory', level: 'mall0', x: -7, z: kz, r: 2.8, label: () => 'Read the directory' });
  W.dirTex = dirTex;
  // planters with ficus, benches, payphones
  const potG = new T.CylinderGeometry(1.1, .95, .9, 18), leafG = new T.IcosahedronGeometry(.9, 1);
  for (let z = 14; z < L - 10; z += 22) for (const s of [-1, 1]) { if (z > c0 - 4 && z < c1 + 2) continue; const x = s * 6.6; kit.add('planter', potG, x, .45, z); kit.add('trunk', new T.CylinderGeometry(.08, .12, 2.2, 6), x, 1.9, z); for (let k = 0; k < 5; k++) kit.add('leaf', leafG, x + (r() - .5) * 1.4, 2.6 + r() * 1.4, z + (r() - .5) * 1.4, r() * 6, 0, 0, .8 + r() * .6, .7, .8 + r() * .6); W.mallWalls[0].rect(x - 1.1, z - 1.1, x + 1.1, z + 1.1, 'planter'); }
  const benchG = new T.BoxGeometry(.6, .45, 2.2);
  for (let z = 25; z < L - 10; z += 22) for (const s of [-1, 1]) { if (z > c0 - 4 && z < c1 + 2) continue; kit.add('planter', benchG, s * 6.6, .225, z); W.mallWalls[0].rect(s * 6.6 - .3, z - 1.1, s * 6.6 + .3, z + 1.1, 'bench'); }
  // ceiling lights: only every third one is on after closing
  for (let z = 5; z < L; z += 10) for (const s of [-1, 1]) { const on = (z / 10 | 0) % 3 === 0; kit.add(on ? 'tube' : 'tubeDim', new T.CylinderGeometry(.28, .28, .06, 18), s * 6.7, A.upper - .55, z); kit.add(on ? 'tube' : 'tubeDim', new T.CylinderGeometry(.28, .28, .06, 18), s * 6.7, A.roof - .1, z); if (on) W.mallSpots.push({ x: s * 6.7, y: A.upper - 1, z, kind: 'mall' }); }
  for (let z = c0 + 4; z < c1; z += 9) for (const s of [-1, 1]) W.mallSpots.push({ x: s * 10, y: 3.5, z, kind: 'court' });
  W.mallSpots.push({ x: 0, y: 2.4, z: fc + 6, kind: 'fountain' });
  kit.build(G, { ...M, trunk: new T.MeshStandardMaterial({ color: '#3b2d22', roughness: 1 }) }, merge);
  // walls for the upper level: void rails, court rails, bridge
  const U = W1; for (const s of [-1, 1]) { U.add(s * A.voidHalf, 0, s * A.voidHalf, c0); U.add(s * A.voidHalf, c1, s * A.voidHalf, L); U.add(s * A.voidHalf, c0, s * H, c0); U.add(s * A.voidHalf, c1, s * H, c1); U.add(s * 12.4, c0 + 4, s * 12.4, A.bridge[0]); U.add(s * 12.4, A.bridge[1], s * 12.4, c1 - 4); U.add(s * H, c0 + 4, s * 12.4, c0 + 4); U.add(s * H, c1 - 4, s * 12.4, c1 - 4); U.add(s * H, c0, s * H, c0 + 4); U.add(s * H, c1 - 4, s * H, c1); }
  U.add(-12.4, A.bridge[1], 12.4, A.bridge[1]); U.add(-12.4, A.bridge[0], A.esc.up[0], A.bridge[0]); U.add(A.esc.up[1], A.bridge[0], A.esc.down[0], A.bridge[0]); U.add(A.esc.down[1], A.bridge[0], 12.4, A.bridge[0]);
  // the court's upper storefronts sit at |x| = 16 between c0+4 and c1-4 but the balcony there is only 12.4..16 wide
  for (const s of [-1, 1]) { W0.add(s * CH, c0, s * H, c0, 'court'); W0.add(s * CH, c1, s * H, c1, 'court'); }
}
// The directory map: the real mall footprint from OSM, with the stores and YOU ARE HERE.
function directoryCanvas(osm) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 640; const x = c.getContext('2d');
  x.fillStyle = '#12161d'; x.fillRect(0, 0, 512, 640); x.fillStyle = '#e9e2d3'; x.font = '600 34px "Inter Tight",system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('HILLSDALE · DIRECTORY', 256, 46);
  x.font = '400 18px "Inter Tight",system-ui,sans-serif'; x.fillStyle = '#9aa3ad'; x.fillText('Upper and lower levels · after hours', 256, 72);
  const S = 1.55, ox = 256, oz = 360; const P = ([px, pz]) => [ox + px * S, oz + pz * S];
  const draw = (pts, fill, stroke) => { x.beginPath(); pts.forEach((p, i) => { const [a, b] = P(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.fillStyle = fill; x.fill(); if (stroke) { x.strokeStyle = stroke; x.lineWidth = 2; x.stroke(); } };
  for (const b of osm.buildings) { const mall = /Hillsdale Shopping Center|Macy's$|Nordstrom/.test(b.name); if (!mall && !b.garage) continue; draw(b.pts, b.garage ? '#2a313b' : mall && /Hillsdale/.test(b.name) ? '#c9a26b' : '#8c7a63', '#0b0d10'); }
  x.fillStyle = '#e9e2d3'; x.font = '600 16px "Inter Tight",system-ui,sans-serif';
  for (const b of osm.buildings) if (/Macy's$|Nordstrom/.test(b.name)) { const cx = b.pts.reduce((s, p) => s + p[0], 0) / b.pts.length, cz = b.pts.reduce((s, p) => s + p[1], 0) / b.pts.length; const [a, q] = P([cx, cz]); x.fillText('ANCHOR', a, q); }
  const [hx, hz] = P([FRAME.x, FRAME.z]); x.fillStyle = '#ff4d6d'; x.beginPath(); x.arc(hx, hz, 9, 0, 6.3); x.fill(); x.fillStyle = '#fff'; x.font = '700 18px "Inter Tight",system-ui,sans-serif'; x.fillText('RECEIVING ↓', hx, hz + 30);
  const [yx, yz] = P([-12, 40]); x.fillStyle = '#7dffb0'; x.beginPath(); x.arc(yx, yz, 10, 0, 6.3); x.fill(); x.fillStyle = '#7dffb0'; x.fillText('YOU ARE HERE', yx, yz - 18);
  x.fillStyle = '#6d7782'; x.font = '400 14px "Inter Tight",system-ui,sans-serif'; x.fillText('Footprints © OpenStreetMap contributors', 256, 620);
  return c;
}
