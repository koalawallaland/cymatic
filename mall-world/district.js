// A real-map district of Mall World at night: the streets, buildings, parks and water of one real place from
// OpenStreetMap, the USGS aerial under the US ones, scanned street furniture, and the place's public art to find.
// One file draws any district: district.html?a=shibuya. Static geometry is merged per 160 m cell and material.
import * as D from './district-data.js?v=2';
import { Walls, inPoly, makeCar } from './hillsdale-world.js?v=look8';
import { makeTex, label } from './hillsdale-tex.js?v=3';
import { placeProps, CREDIT as PROP_CREDIT } from './hillsdale-props.js?v=1';
import { mountHud } from './mw-hud.js?v=web14-mk1';
import { mountKT } from './kt-body.js?v=walk1';
import { SEEN } from './mw-state.js?v=web14-mk1';
import { makeLook } from './look.js?v=look10';
import { contact, trace, wet } from './maps-look.js?v=look8';
let mwHud, speedAcc = 0;

const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search), debug = qs.has('debug');
const id = D.allIds().includes(qs.get('a')) ? qs.get('a') : 'shibuya';
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
const store = (() => { try { return localStorage; } catch { return null; } })();
const rnd = (seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; });
const EYE = 1.65, R = .35, CELL = 160;
let fogD = .0032, T, R3, scene, cam, comp, rp, map, walls, car, st = D.load(store);
const me = { x: 0, z: 0, y: 0, yaw: 0, pitch: 0, inCar: false };
const carS = { x: 0, z: 0, yaw: 0, v: 0, steer: 0 };
const keys = new Set(); let joy = { x: 0, y: 0, on: false }, lookTouch = null, started = false, paused = false, overview = false;
const lamps = [], lights = [], artObjs = [];

// ---------- textures ----------
function windowTex(kind, seed) {
  // 8 bays by 8 floors of windows; each bay is 4 m wide and each floor 3.4 m, so the pattern repeats every 32 x 27 m.
  const c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = e.width = 256; c.height = e.height = 256;
  const x = c.getContext('2d'), y = e.getContext('2d'), r = rnd(seed);
  const wall = { home: '#6d655c', shop: '#4c5560', works: '#59595a', sacred: '#7a5a3c', civic: '#6b6a64', other: '#5d5a55' }[kind] || '#5d5a55';
  x.fillStyle = wall; x.fillRect(0, 0, 256, 256); y.fillStyle = '#000'; y.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) { x.fillStyle = `rgba(0,0,0,${r() * .06})`; x.fillRect(r() * 256, r() * 256, 2 + r() * 6, 2 + r() * 6); }
  const litP = { home: .32, shop: .45, works: .08, sacred: .15, civic: .25, other: .22 }[kind] ?? .2, warm = ['#ffd49a', '#ffc77a', '#ffe3b8'], cool = ['#d6e6ff', '#bcd4ff', '#e8f0ff'];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const wx = i * 32 + 7, wy = j * 32 + 8, ww = kind === 'works' ? 18 : 18, wh = kind === 'shop' ? 18 : 15;
    const lit = r() < litP; x.fillStyle = lit ? '#2a2620' : '#101317'; x.fillRect(wx, wy, ww, wh);
    if (lit) { const col = (kind === 'shop' || kind === 'civic') && r() < .6 ? cool[(r() * 3) | 0] : warm[(r() * 3) | 0]; y.fillStyle = col; y.globalAlpha = .55 + r() * .45; y.fillRect(wx, wy, ww, wh); y.globalAlpha = 1; x.fillStyle = col; x.globalAlpha = .5; x.fillRect(wx, wy, ww, wh); x.globalAlpha = 1; }
    x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(wx - 1, wy + wh, ww + 2, 2);
  }
  const mk = (cv, color) => { const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = T.SRGBColorSpace; return t; };
  return { map: mk(c, true), emissiveMap: mk(e, true) };
}

// ---------- geometry helpers ----------
class Chunks {
  constructor() { this.cells = new Map(); }
  push(key, x, z, pos, nor, uv) { const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; const c = this.cells.get(k) || this.cells.set(k, new Map()).get(k); const b = c.get(key) || c.set(key, { p: [], n: [], u: [] }).get(key); b.p.push(...pos); b.n.push(...nor); b.u.push(...uv); }
  build(group, mats) {
    for (const c of this.cells.values()) for (const [key, b] of c) {
      if (!b.p.length || !mats[key]) continue; const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.computeBoundingSphere();
      const m = new T.Mesh(g, mats[key]); m.matrixAutoUpdate = false; group.add(m);
    }
  }
}
// order a triangle's corners so it faces up (+y)
function up(pts, [a, b, c]) { const [ax, az] = pts[a], [bx, bz] = pts[b], [cx, cz] = pts[c]; return (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0 ? [a, b, c] : [a, c, b]; }
function area2(pts) { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j][0] - pts[i][0]) * (pts[j][1] + pts[i][1]); return a / 2; }
function building(ch, b, key) {
  let pts = b.pts; { const [ax, az] = pts[0], [bx, bz] = pts[1], L = Math.hypot(bx - ax, bz - az) || 1; if (inPoly((ax + bx) / 2 - (bz - az) / L * .05, (az + bz) / 2 + (bx - ax) / L * .05, pts)) pts = pts.slice().reverse(); } // wall winding faces out
  const h = Math.max(3, b.h), cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const P = [], N = [], U = []; let u = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue;
    const nx = -(bz - az) / L, nz = (bx - ax) / L, u0 = u / 32, u1 = (u + L) / 32, v1 = h / 27.2;
    P.push(ax, 0, az, bx, 0, bz, bx, h, bz, ax, 0, az, bx, h, bz, ax, h, az); for (let k = 0; k < 6; k++) N.push(nx, 0, nz);
    U.push(u0, 0, u1, 0, u1, v1, u0, 0, u1, v1, u0, v1); u += L;
  }
  ch.push(key, cx, cz, P, N, U);
  const tri = T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[1])), []); const RP = [], RN = [], RU = [];
  for (const t of tri) for (const k of up(pts, t)) { RP.push(pts[k][0], h, pts[k][1]); RN.push(0, 1, 0); RU.push(pts[k][0] / 8, pts[k][1] / 8); }
  ch.push('roof', cx, cz, RP, RN, RU);
}
function ribbon(ch, key, pts, w, y, uScale = 8) {
  const P = [], N = [], U = []; let u = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (!L) continue; const nx = -(bz - az) / L * w / 2, nz = (bx - ax) / L * w / 2;
    P.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, ax - nx, y, az - nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz);
    for (let k = 0; k < 6; k++) N.push(0, 1, 0); U.push(0, u / uScale, 0, (u + L) / uScale, w / uScale, u / uScale, w / uScale, u / uScale, 0, (u + L) / uScale, w / uScale, (u + L) / uScale); u += L;
    // round joint
    const seg = 8; for (let k = 0; k < seg; k++) { const a0 = k / seg * 6.283, a1 = (k + 1) / seg * 6.283, r = w / 2; P.push(bx, y - .002, bz, bx + Math.cos(a1) * r, y - .002, bz + Math.sin(a1) * r, bx + Math.cos(a0) * r, y - .002, bz + Math.sin(a0) * r); for (let q = 0; q < 3; q++) N.push(0, 1, 0); U.push(0, 0, 0, 0, 0, 0); }
  }
  ch.push(key, pts[0][0], pts[0][1], P, N, U);
}
function flatPoly(ch, key, pts, y, s = 8) {
  const tri = T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[1])), []); const P = [], N = [], U = [];
  for (const t of tri) for (const k of up(pts, t)) { P.push(pts[k][0], y, pts[k][1]); N.push(0, 1, 0); U.push(pts[k][0] / s, pts[k][1] / s); }
  const cx = pts.reduce((q, p) => q + p[0], 0) / pts.length, cz = pts.reduce((q, p) => q + p[1], 0) / pts.length; ch.push(key, cx, cz, P, N, U);
}
function along(pts, step, fn) { let acc = 0; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (!L) continue; const nx = -(bz - az) / L, nz = (bx - ax) / L; for (let t = step - acc; t < L; t += step) fn(ax + (bx - ax) * t / L, az + (bz - az) * t / L, nx, nz); acc = (acc + L) % step; } }

// ---------- boot ----------
async function boot() {
  T = await import('three');
  const res = await fetch(`districts/${id}.json`); map = D.decode(await res.json());
  st = D.visit(st, id); D.save(store, st);
  document.title = `${D.NAMES[id] || map.name} · Mall World`;
  $('placeName').textContent = D.NAMES[id] || map.name; $('placeFull').textContent = map.name; $('placeNote').textContent = D.NOTES[id] || '';
  R3 = new T.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' });
  R3.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2)); R3.setSize(innerWidth, innerHeight);
  R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1.1; R3.outputColorSpace = T.SRGBColorSpace; $('view').append(R3.domElement);
  cam = new T.PerspectiveCamera(mobile ? 72 : 66, innerWidth / innerHeight, .1, 2600); cam.rotation.order = 'YXZ';
  scene = new T.Scene(); const asia = map.origin[1] > 60;
  scene.background = new T.Color('#05070d'); fogD = mobile ? .0042 : .0032; scene.fog = new T.FogExp2(asia ? '#2b1d40' : '#262034', fogD);
  const tex = makeTex(T, R3, { mobile });
  const ph = n => tex.named(n), as = tex.asphalt(), pv = ph('concrete_pavement'), cw = tex.concreteWall();
  const std = o => new T.MeshStandardMaterial(o);
  const mats = { roof: std({ color: '#3a3b3e', roughness: .9 }), road: std({ map: as.map, normalMap: as.normalMap, roughnessMap: as.roughnessMap, color: '#8c8c94' }),
    walk: std({ map: pv.map, normalMap: pv.normalMap, color: '#9d9a92', roughness: .9 }), line: std({ color: '#d8d4c8', roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }),
    park: std({ color: '#1f2c1d', roughness: 1 }), water: new T.MeshPhysicalMaterial({ color: '#0e2230', roughness: .05, metalness: .2, clearcoat: 1 }),
    plaza: std({ map: pv.map, normalMap: pv.normalMap, color: '#b7b2a8', roughness: .8 }), parking: std({ map: as.map, color: '#6a6a70', roughness: .9 }),
    apron: std({ map: cw.map, color: '#8a8884', roughness: .85 }), sand: std({ color: '#7a6d58', roughness: 1 }), military: std({ color: '#2a2c26', roughness: 1 }),
    rail: std({ color: '#3a3430', roughness: .9 }), steel: std({ color: '#8b9096', roughness: .3, metalness: .9 }), river: new T.MeshPhysicalMaterial({ color: '#0d2430', roughness: .06, clearcoat: 1 }) };
  for (const k of ['home', 'shop', 'works', 'sacred', 'civic', 'other']) { const t = windowTex(k, k.length * 7 + id.length); mats[k] = std({ map: t.map, emissiveMap: t.emissiveMap, emissive: '#ffffff', emissiveIntensity: asia ? 1.1 : .85, roughness: .75 }); }
  // ground: the aerial (US) or a dark plain, and a big plain beyond
  const [W2, H2] = [map.size[0] / 2, map.size[1] / 2];
  const base = new T.Mesh(new T.PlaneGeometry(9000, 9000), std({ color: '#121410', roughness: 1 })); base.rotation.x = -Math.PI / 2; base.position.y = -.08; scene.add(base);
  if (map.aerial) { const [s0, w0, n0, e0] = map.aerial.bounds, ll = (lat, lon) => [(lon - map.origin[1]) * 111320 * Math.cos(map.origin[0] * Math.PI / 180), -(lat - map.origin[0]) * 110574];
    const [ax0, az0] = ll(n0, w0), [ax1, az1] = ll(s0, e0), t = new T.TextureLoader().load(map.aerial.img); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const air = new T.Mesh(new T.PlaneGeometry(ax1 - ax0, az1 - az0), std({ map: t, color: '#5a616d', roughness: .95 })); air.rotation.x = -Math.PI / 2; air.position.set((ax0 + ax1) / 2, -.04, (az0 + az1) / 2); scene.add(air); }
  else { const g = new T.Mesh(new T.PlaneGeometry(W2 * 2 + 400, H2 * 2 + 400), std({ color: '#1b1c1e', roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.y = -.05; scene.add(g); }
  // static city
  const ch = new Chunks(); walls = new Walls(16);
  const order = { military: 0, apron: 1, sand: 1, park: 2, parking: 3, plaza: 4, water: 5 };
  for (const a of map.areas.slice().sort((p, q) => (order[p.kind] ?? 0) - (order[q.kind] ?? 0))) { if (a.pts.length < 3) continue; flatPoly(ch, a.kind, a.pts, .004 + (order[a.kind] ?? 0) * .004, a.kind === 'parking' ? 6 : 10); if (a.kind === 'water' && Math.abs(area2(a.pts)) < 400000) walls.poly(a.pts, 'water'); }
  for (const l of map.lines) { if (l.kind === 'rail') { ribbon(ch, 'rail', l.pts, 3, .03); ribbon(ch, 'steel', l.pts.map(p => p), .12, .1); } else ribbon(ch, 'river', l.pts, l.kind === 'river' ? 14 : l.kind === 'canal' ? 10 : 4, .035); }
  for (const r of map.roads) {
    const foot = ['footway', 'path', 'cycleway', 'steps', 'pedestrian'].includes(r.cls);
    ribbon(ch, foot ? 'walk' : (r.cls === 'runway' || r.cls === 'taxiway') ? 'apron' : 'road', r.pts, r.w, foot ? .045 : .05);
    if (!foot && r.w >= 10) { ribbon(ch, 'walk', r.pts, r.w + 5, .03); along(r.pts, 9, (x, z, nx, nz) => { const dx = -nz, dz = nx; ch.push('line', x, z, [x - dx * 1.5 - nx * .07, .07, z - dz * 1.5 - nz * .07, x + dx * 1.5 - nx * .07, .07, z + dz * 1.5 - nz * .07, x + dx * 1.5 + nx * .07, .07, z + dz * 1.5 + nz * .07, x - dx * 1.5 - nx * .07, .07, z - dz * 1.5 - nz * .07, x + dx * 1.5 + nx * .07, .07, z + dz * 1.5 + nz * .07, x - dx * 1.5 + nx * .07, .07, z - dz * 1.5 + nz * .07], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); }); }
    if (!foot && r.w >= 7) along(r.pts, mobile ? 52 : 38, (x, z, nx, nz) => { for (const s of [-1, 1]) lamps.push({ x: x + nx * s * (r.w / 2 + 1.4), z: z + nz * s * (r.w / 2 + 1.4), ry: Math.atan2(-nx * s, -nz * s) }); });
  }
  for (const b of map.buildings) { if (b.pts.length < 3) continue; building(ch, b, b.kind in mats ? b.kind : 'other'); if (Math.abs(area2(b.pts)) > 3) walls.poly(b.pts, 'building'); }
  const m4b = new T.Matrix4(); const city = new T.Group(); ch.build(city, mats); scene.add(city);
  // neon: vertical signs on shopfronts near the centre (dense in the Asian districts, a few elsewhere)
  { const r = rnd(id.length * 31), pal = asia ? ['#ff3d7f', '#36e0ff', '#ffd23d', '#b46bff', '#5dff9a', '#ff7a2e'] : ['#ff5a4a', '#ffd23d', '#36e0ff'], signs = [];
    for (const b of map.buildings) { if (b.h < 7 || !(b.kind === 'shop' || (asia && b.kind !== 'home'))) continue; const [x0, z0] = b.pts[0]; if (Math.hypot(x0, z0) > 520 || r() > (asia ? .55 : .12)) continue;
      const [x1, z1] = b.pts[1], L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / L, nz = (x1 - x0) / L, o = inPoly((x0 + x1) / 2 + nx * .3, (z0 + z1) / 2 + nz * .3, b.pts) ? -1 : 1, t = .2 + r() * .6;
      const h = Math.min(b.h - 2, 3 + r() * 7); signs.push({ x: x0 + (x1 - x0) * t + nx * o * .7, z: z0 + (z1 - z0) * t + nz * o * .7, y: 3 + h / 2 + r() * Math.max(0, b.h - h - 5), h, ry: Math.atan2(x1 - x0, z1 - z0), c: pal[(r() * pal.length) | 0] }); }
    if (signs.length) { const im = new T.InstancedMesh(new T.BoxGeometry(.18, 1, .9), new T.MeshBasicMaterial({ toneMapped: false }), signs.length), q = new T.Quaternion(), col = new T.Color(), up = new T.Vector3(0, 1, 0);
      signs.forEach((g, i) => { q.setFromAxisAngle(up, g.ry); m4b.compose(new T.Vector3(g.x, g.y, g.z), q, new T.Vector3(1, g.h, 1)); im.setMatrixAt(i, m4b); im.setColorAt(i, col.set(g.c).multiplyScalar(1.6)); });
      im.computeBoundingSphere(); scene.add(im); } }
  const inB = (x, z) => map.buildings.some(b => Math.abs(b.pts[0][0] - x) < 120 && Math.abs(b.pts[0][1] - z) < 120 && inPoly(x, z, b.pts));
  // street lamps (scanned) nearest the centre, and the light pool that follows the player
  const L = lamps.filter(l => !inB(l.x, l.z)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, mobile ? 60 : 120); lamps.length = 0; lamps.push(...L);
  for (const l of lamps) walls.add(l.x - .12, l.z, l.x + .12, l.z, 'pole');
  placeProps(T, lamps.map(l => ({ name: 'street_lamp_01', parent: scene, x: l.x, y: 0, z: l.z, ry: l.ry, s: 1.25 }))).catch(() => {});
  const glowG = new T.SphereGeometry(.22, 10, 8), glowM = new T.MeshBasicMaterial({ color: '#ffd8a0' }), glows = new T.InstancedMesh(glowG, glowM, Math.max(1, lamps.length)); const m4 = new T.Matrix4();
  lamps.forEach((l, i) => { m4.makeTranslation(l.x, 4.05, l.z); glows.setMatrixAt(i, m4); }); scene.add(glows);
  for (let i = 0; i < (mobile ? 5 : 9); i++) { const pl = new T.PointLight('#ffd2a0', 0, 22, 1.6); scene.add(pl); lights.push(pl); }
  // public art: a ring of light on the ground, a soft beam, a label
  const beamG = new T.CylinderGeometry(.5, .9, 18, 16, 1, true), beamM = new T.MeshBasicMaterial({ color: '#b98cff', transparent: true, opacity: .14, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
  const ringG = new T.TorusGeometry(1.4, .07, 8, 48); ringG.rotateX(Math.PI / 2);
  map.art.forEach((a, i) => {
    const g = new T.Group(); g.position.set(a.x, 0, a.z); const seen = (st.seen[id] || []).includes(i);
    const ring = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: seen ? '#7dffb0' : '#d6b8ff' })); ring.position.y = .12; g.add(ring);
    const beam = new T.Mesh(beamG, beamM); beam.position.y = 9; g.add(beam);
    const t = label(T, a.name, { w: 1024, h: 160, fg: seen ? '#7dffb0' : '#efe4ff', glow: 18, font: '600 84px "Inter Tight",system-ui,sans-serif' });
    const sp = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); sp.scale.set(6.4, 1, 1); sp.position.y = 3.2; g.add(sp);
    scene.add(g); artObjs.push({ g, ring, sp, a, i });
  });
  // sky, moon, environment
  scene.add(new T.HemisphereLight('#4d5288', '#2a1a14', .72)); const moon = new T.DirectionalLight('#b3c3ff', 1.7); moon.position.set(-420, 330, -260); scene.add(moon);
  const sky = new T.Mesh(new T.SphereGeometry(2400, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { tint: { value: new T.Color(asia ? '#2a1238' : '#2a160c') } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 tint; varying vec3 v; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); } void main(){ float y = max(v.y, 0.); vec3 c = mix(tint * .7, vec3(.02,.03,.07), pow(y, .45)); c += tint * pow(1. - y, 6.); float s = step(.9975, h(floor(v * 900.))); c += vec3(s) * smoothstep(.1, .5, y) * .8; gl_FragColor = vec4(c, 1.); }' }));
  sky.renderOrder = -1; scene.add(sky);
  const env = new T.Scene(); env.background = new T.Color('#0c0e14'); for (const [c, x, y, z, s] of [['#ffe1b0', 0, 10, 0, 8], ['#8fa8ff', 10, 3, 0, 6], ['#ffb46a', -10, 2, 4, 6], ['#3a4155', 0, -10, 0, 20]]) { const m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }
  const pm = new T.PMREMGenerator(R3); scene.environment = pm.fromScene(env, .04).texture; pm.dispose();
  // spawn on the road point nearest the centre (or the first artwork), with the car beside you
  let best = null, bd = 1e9; const target = map.art[0] && Math.hypot(map.art[0].x, map.art[0].z) < 400 ? [map.art[0].x, map.art[0].z + 12] : [0, 0];
  for (const r of map.roads) if (r.w >= 6 && !['runway', 'taxiway'].includes(r.cls)) for (let i = 0; i < r.pts.length - 1; i++) { const [x, z] = r.pts[i], d = Math.hypot(x - target[0], z - target[1]); if (d < bd && !inB(x, z)) { bd = d; best = { x, z, yaw: Math.atan2(-(r.pts[i + 1][0] - x), -(r.pts[i + 1][1] - z)), w: r.w }; } }
  best ||= { x: 0, z: 0, yaw: 0, w: 6 };
  Object.assign(me, { x: best.x, z: best.z, yaw: best.yaw }); Object.assign(carS, { x: best.x + Math.cos(best.yaw) * Math.min(3, best.w / 3), z: best.z - Math.sin(best.yaw) * Math.min(3, best.w / 3), yaw: best.yaw });
  car = makeCar(T, { color: asia ? '#e8e6e0' : '#1b2a3a' }); car.add(contact()); scene.add(car);
  const hl = new T.SpotLight('#fff3dc', 0, 80, .5, .45, 1.4); hl.position.set(0, .8, 2.3); hl.target.position.set(0, -.5, 14); car.add(hl, hl.target); car.userData.hl = hl;
  // The finish: the roads are still wet, so lamps and windows lie in them, and light hangs under every street lamp.
  fin = makeLook({ renderer: R3, scene, mobile, still: matchMedia('(prefers-reduced-motion:reduce)').matches }); { const S = mobile ? 1200 : 2000, DRY = new Set(['footway', 'path', 'cycleway', 'steps', 'pedestrian', 'runway', 'taxiway']);
    road = wet(fin.floor({ x: me.x, z: me.z, w: S, d: S, y: .052, strength: .5, rough: 1, blur: 2, tint: asia ? '#f1ecff' : '#fff2e2', when: () => !overview }), x => { for (const r of map.roads) if (!DRY.has(r.cls)) { x.lineWidth = Math.max(1.5, r.w - .5); trace(x, r.pts, false); x.stroke(); } }, mobile ? 1024 : 2048);
    fin.beams(lamps.map(l => [l.x, 4, l.z]), { color: '#ffd2a0', opacity: .26, r0: .2, r1: 1.9, length: 3.9, near: [2, 6] }); }
  // postprocessing
  try { const P = await import('postprocessing');
    comp = new P.EffectComposer(R3, { frameBufferType: T.HalfFloatType, multisampling: mobile ? 0 : 4 }); rp = new P.RenderPass(scene, cam); comp.addPass(rp);
    comp.addPass(new P.EffectPass(cam, new P.BloomEffect({ intensity: 1.1, luminanceThreshold: .6, luminanceSmoothing: .35, mipmapBlur: true }), new P.VignetteEffect({ darkness: .5, offset: .32 }), fin.grade(P, 'night')));
  } catch { comp = null; }
  addEventListener('resize', () => { R3.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); comp?.setSize(innerWidth, innerHeight); });
  $('attr').textContent = `${map.attribution}.${map.aerial ? ' Aerial: USGS (public domain).' : ''} Public art: OpenStreetMap and Wikidata. ${PROP_CREDIT}.`;
  if (!map.art.length) $('placeHow').textContent = 'The streets, buildings, parks and water here are real, from OpenStreetMap. No public art is mapped here yet, so there are no rings to find: walk or drive and look around.';
  buildPlaces(); hud();
  mwHud = mountHud({ here: D.NAMES[id] || map.name, hidden: true, avoid: ['.top'], minTop: () => innerWidth < 560 ? 200 : 172, onOpen: () => { paused = true; }, onClose: () => { if ($('art').hidden && $('menu').hidden) { paused = false; lock(); } } });
  $('loading').hidden = true; $('title').hidden = false;
  const pt = { x: 0, z: 0 }, low = s => s[4] !== 'building'; kt = mountKT({ cam, menuRow: $('resume').parentElement, dist: 3, at: () => ({ x: me.x, y: 0, z: me.z, yaw: me.yaw, pitch: me.pitch, show: !me.inCar && !overview, dim: 1.45, scene }), blocked: (x, y, z) => { const a = x - carS.x, b = z - carS.z, s = Math.sin(carS.yaw), c = Math.cos(carS.yaw); if (y < 2.1 && Math.abs(a * c - b * s) < 1.3 && Math.abs(a * s + b * c) < 2.9) return true; pt.x = x; pt.z = z; return walls.resolve(pt, .3, low) > 0; } });
  if (debug) window.__dt = { kt, map, me, carS, st: () => st, step: (n, dt) => { for (let i = 0; i < n; i++) frame(dt || 1 / 30); }, render, place: (x, z) => Object.assign(me, { x, z, inCar: false }), look: (y, p) => { me.yaw = y; me.pitch = p; }, near, use, toggleCar, keys, overview: v => { overview = v; } };
  let last = performance.now();
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (started && !paused) frame(dt); render(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

// ---------- per frame ----------
let lightT = 0;
function frame(dt) {
  kt?.tick(dt); const k = c => keys.has(c);
  let f = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0), s = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
  if (joy.on) { f = -joy.y; s = joy.x; }
  if (me.inCar) driveCar(dt, f, s);
  else { const sp = (k('ShiftLeft') || k('ShiftRight') || Math.hypot(joy.x, joy.y) > .9 ? 6.2 : 3.4), sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), go = kt.glide((-sin * f + cos * s) * sp, (-cos * f - sin * s) * sp, dt, 3.4, 2.1);
    const p = { x: me.x + go.x * dt, z: me.z + go.z * dt }, want = Math.hypot(p.x - me.x, p.z - me.z); walls.resolve(p, R); clampIn(p); noclip(dt, want, Math.hypot(p.x - me.x, p.z - me.z)); me.x = p.x; me.z = p.z; }
  // lights follow you to the nearest lamps
  if ((lightT -= dt) < 0) { lightT = .25; const near = lamps.map(l => [l, (l.x - me.x) ** 2 + (l.z - me.z) ** 2]).sort((a, b) => a[1] - b[1]); lights.forEach((pl, i) => { const l = near[i]?.[0]; if (!l) { pl.intensity = 0; return; } pl.position.set(l.x, 3.8, l.z); pl.intensity = 26; }); }
  for (const o of artObjs) { const d = Math.hypot(o.a.x - me.x, o.a.z - me.z); o.sp.visible = d < 140; o.ring.rotation.y += dt * .6; }
  hud();
}
// Noclip: lean into a wall long enough and you fall through into the Backrooms (backrooms.html).
let clipT = 0;
function noclip(dt, want, got) {
  clipT = want > .005 && got < want * .25 ? clipT + dt : Math.max(0, clipT - dt * 2);
  if (clipT > 1.2 && clipT - dt <= 1.2) toast('The wall feels thin.');
  if (clipT > 3) { clipT = -99; mwHud?.bump('noclip', `noclipped out of ${D.NAMES[id] || id}`); document.body.classList.add('noclip'); setTimeout(() => { location.href = `backrooms.html?from=${encodeURIComponent(id)}`; }, 650); }
}
function toast(t) { const el = $('say'); if (!el) return; el.textContent = t; clearTimeout(toast.t); toast.t = setTimeout(() => { el.textContent = ''; }, 2200); }
function clampIn(p) { const [w, h] = map.size; p.x = Math.max(-w / 2 - 150, Math.min(w / 2 + 150, p.x)); p.z = Math.max(-h / 2 - 150, Math.min(h / 2 + 150, p.z)); }
function driveCar(dt, f, s) {
  const acc = f > 0 ? 10 : f < 0 ? (carS.v > .5 ? -18 : -7) : -Math.sign(carS.v) * Math.min(Math.abs(carS.v), 3 * dt) / dt;
  carS.v = Math.max(-7, Math.min(30, carS.v + acc * dt)); carS.steer += (s * .55 - carS.steer) * Math.min(1, dt * 6); carS.yaw -= carS.steer * carS.v * dt / 2.9;
  const p = { x: carS.x - Math.sin(carS.yaw) * carS.v * dt, z: carS.z - Math.cos(carS.yaw) * carS.v * dt }, ox = carS.x, oz = carS.z;
  walls.resolve(p, 1.3, s => s[4] === 'pole'); clampIn(p); carS.x = p.x; carS.z = p.z;
  if (Math.hypot(carS.x - ox, carS.z - oz) < Math.abs(carS.v) * dt * .5 && Math.abs(carS.v) > 2) carS.v *= .5;
  if (carS.v > 25) { speedAcc += SEEN.speeding * dt; if (speedAcc >= 2) { mwHud?.bump(speedAcc, `speeding · ${D.NAMES[id] || map.name}`); speedAcc = 0; } }
  me.x = carS.x; me.z = carS.z; car.userData.tail.emissiveIntensity = f < 0 ? 3 : .9;
  for (const w of car.userData.wheels) w.children.forEach(c => c.rotation.x -= carS.v * dt / .36);
}
function place(dt = 1 / 30) {
  car.position.set(carS.x, 0, carS.z); car.rotation.set(0, carS.yaw + Math.PI, 0);
  scene.fog.density = overview ? .0006 : fogD;
  if (overview) { cam.position.set(me.x, 520, me.z + 90); cam.lookAt(me.x, 0, me.z); return; }
  if (me.inCar) { const tx = carS.x + Math.sin(carS.yaw) * 7.5, tz = carS.z + Math.cos(carS.yaw) * 7.5, a = Math.min(1, dt * 6);
    cam.position.x += (tx - cam.position.x) * a; cam.position.z += (tz - cam.position.z) * a; cam.position.y += (2.9 - cam.position.y) * a;
    cam.lookAt(carS.x - Math.sin(carS.yaw) * 4, 1.2, carS.z - Math.cos(carS.yaw) * 4); car.userData.hl.intensity = 90; return; }
  car.userData.hl.intensity = 0; cam.position.set(me.x, EYE, me.z); cam.rotation.set(me.pitch, me.yaw, 0);
}
let kt = null; let fin = null, road = null; const paint = () => { road?.follow?.(me.x, me.z, mobile ? 250 : 600); fin?.draw(cam); if (comp) comp.render(); else R3.render(scene, cam); };
function render() { place(); if (kt) kt.draw(paint); else paint(); }

// ---------- interaction ----------
function near() {
  const out = [];
  if (!me.inCar && Math.hypot(carS.x - me.x, carS.z - me.z) < 3.6) out.push({ kind: 'car', label: 'Get in the car' });
  if (me.inCar) out.push({ kind: 'car', label: 'Get out' });
  for (const o of artObjs) if (Math.hypot(o.a.x - me.x, o.a.z - me.z) < 6) out.push({ kind: 'art', o, label: `Read: ${o.a.name}` });
  return out;
}
function use() { const n = near().find(x => x.kind === 'art') || near()[0]; if (!n) return; if (n.kind === 'car') toggleCar(); else readArt(n.o); }
function toggleCar() {
  if (me.inCar) { me.inCar = false; const p = { x: carS.x + Math.cos(carS.yaw) * 2.3, z: carS.z - Math.sin(carS.yaw) * 2.3 }; walls.resolve(p, R); me.x = p.x; me.z = p.z; me.yaw = carS.yaw; me.pitch = 0; carS.v = 0; document.body.classList.remove('driving'); return; }
  if (Math.hypot(carS.x - me.x, carS.z - me.z) < 3.6) { me.inCar = true; document.body.classList.add('driving'); }
}
function readArt(o) {
  const fresh = D.see(st, id, o.i); D.save(store, st); if (fresh) mwHud?.bump('readArt', `read ${o.a.name}`);
  if (fresh) { o.ring.material.color.set('#7dffb0'); o.sp.material.map = label(T, o.a.name, { w: 1024, h: 160, fg: '#7dffb0', glow: 18, font: '600 84px "Inter Tight",system-ui,sans-serif' }); }
  $('artName').textContent = o.a.name; $('artNote').textContent = o.a.note || 'Public art at this spot.';
  const ll = D.toLatLon(map.origin, o.a.x, o.a.z); $('artWhere').textContent = `${ll.lat.toFixed(5)}°, ${ll.lon.toFixed(5)}° · ${D.NAMES[id] || map.name}`;
  $('artLink').href = o.a.link; $('artLink').textContent = /wikipedia/.test(o.a.link) ? 'Wikipedia' : /wikidata/.test(o.a.link) ? 'Wikidata' : 'OpenStreetMap';
  $('art').hidden = false; paused = true; document.exitPointerLock?.();
}
function hud() {
  const n = map.art.length, f = D.found(st, id);
  $('goal').textContent = n ? `Public art found: ${f} of ${n}` : 'No public art is mapped here. Explore.';
  const ll = D.toLatLon(map.origin, me.x, me.z); $('coords').textContent = `${Math.abs(ll.lat).toFixed(5)}°${ll.lat >= 0 ? 'N' : 'S'} ${Math.abs(ll.lon).toFixed(5)}°${ll.lon >= 0 ? 'E' : 'W'}`;
  const nb = near(), main = nb.find(x => x.kind === 'art') || nb[0]; $('use').hidden = !main; if (main) $('use').textContent = main.label;
}
function buildPlaces() {
  const box = $('places'); box.textContent = '';
  for (const [region, ids] of Object.entries(D.REGIONS)) {
    const h = document.createElement('h3'); h.textContent = region; box.append(h); const row = document.createElement('div'); row.className = 'plist';
    for (const pid of ids) { const a = document.createElement('a'); a.className = 'btn' + (pid === id ? ' here' : ''); a.href = D.urlFor(pid); a.textContent = D.NAMES[pid] + (st.visited.includes(pid) ? ' ✓' : ''); row.append(a); }
    box.append(row);
  }
}

// ---------- input ----------
addEventListener('keydown', e => { if (e.target.matches?.('input,textarea')) return; keys.add(e.code); if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (!started || paused) return; if (e.code === 'KeyE' || e.code === 'Enter') use(); if (e.code === 'KeyF') toggleCar(); if (e.code === 'KeyM') overview = !overview; if (e.code === 'Escape') menu(true); });
addEventListener('keyup', e => keys.delete(e.code));
function lookBy(dx, dy) { if (me.inCar || overview) return; me.yaw -= dx * .0032; me.pitch = Math.max(-1.35, Math.min(1.25, me.pitch - dy * .0032)); }
addEventListener('mousemove', e => { if (document.pointerLockElement) lookBy(e.movementX, e.movementY); else if (e.buttons & 1 && e.target === R3?.domElement) lookBy(e.movementX * 1.4, e.movementY * 1.4); });
{ const pad = $('pad'), knob = $('knob'), v = $('touchlook');
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); joy.on = true; joy.id = e.pointerId; const r = pad.getBoundingClientRect(); joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; mv(e); });
  const mv = e => { if (!joy.on || e.pointerId !== joy.id) return; let dx = (e.clientX - joy.cx) / 50, dy = (e.clientY - joy.cy) / 50; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } joy.x = dx; joy.y = dy; knob.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; };
  pad.addEventListener('pointermove', mv); const end = e => { if (e.pointerId !== joy.id) return; joy.on = false; joy.x = joy.y = 0; knob.style.transform = ''; }; pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  v.addEventListener('pointerdown', e => { v.setPointerCapture(e.pointerId); lookTouch = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  v.addEventListener('pointermove', e => { if (!lookTouch || e.pointerId !== lookTouch.id) return; lookBy((e.clientX - lookTouch.x) * 1.5, (e.clientY - lookTouch.y) * 1.5); lookTouch.x = e.clientX; lookTouch.y = e.clientY; });
  const lend = e => { if (lookTouch?.id === e.pointerId) lookTouch = null; }; v.addEventListener('pointerup', lend); v.addEventListener('pointercancel', lend); }
function menu(show) { $('menu').hidden = !show; paused = show; if (show) document.exitPointerLock?.(); }
const lock = () => { if (!mobile) R3?.domElement.requestPointerLock?.(); };
$('start').onclick = () => { $('title').hidden = true; started = true; $('hud').hidden = false; mwHud?.show(); lock(); };
$('use').onclick = () => use(); $('carBtn').onclick = () => toggleCar(); $('mapBtn').onclick = () => { overview = !overview; };
$('menuBtn').onclick = () => menu(true); $('resume').onclick = () => { menu(false); lock(); };
$('artClose').onclick = () => { $('art').hidden = true; paused = false; lock(); };
for (const b of document.querySelectorAll('[data-hold]')) { const k = b.dataset.hold; b.addEventListener('pointerdown', () => keys.add(k)); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => keys.delete(k)); }
document.addEventListener('click', e => { if (started && !paused && e.target === R3?.domElement && !document.pointerLockElement) lock(); });
boot().catch(err => { console.error(err); $('loading').textContent = 'This place could not load. ' + (err?.message || ''); });
