// shrine-place.js — the Pink Shrine's buildings, trees, petals and deer (KT, 22 Dec 2026: "Add Nara's pink temple and
// use it for our shrine so we can make it more immersive"). Inspired by the pink tahoto (many-jewelled pagoda) of
// Tsubosaka-dera (Minami-Hokke-ji) in Takatori, Nara, seen through cherry blossoms. Everything here is built from
// scratch in code: no photos, no crest, no copy of the real temple's plan. A permanent spring afternoon, a refuge.
// Local coordinates: you arrive at (0, 6) facing -z; the pagoda stands at (0, -52). The floor is flat (y = 0).
import * as T from 'three';
import { haunt, ghostShared } from './shrine-ghost.js?v=3';

export const ARRIVAL = [0, 6];
export const BOUNDS = { minX: -30, maxX: 30, minZ: -82, maxZ: 12 };
export const PAGODA = [0, -52];
export const ZONES = [
  { name: 'THE APPROACH', z0: 12, z1: -30 },
  { name: 'THE WATER', z0: -30, z1: -38 },
  { name: 'THE PAGODA', z0: -38, z1: -82 },
];
export const zoneAt = z => { for (let i = 0; i < ZONES.length; i++) if (z <= ZONES[i].z0 && z > ZONES[i].z1) return i; return 0; };

const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(20261222);
const lerp = (a, b, k) => a + (b - a) * k;

// ---- small canvas textures, drawn once ----
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const grassTex = () => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#86b46a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const g = 110 + rnd() * 60; x.fillStyle = `rgba(${g - 40},${g + 40},${g - 60},.4)`; x.fillRect(rnd() * w, rnd() * h, 2, 5 + rnd() * 6); }
  for (let i = 0; i < 900; i++) { x.fillStyle = rnd() < .7 ? 'rgba(255,205,226,.85)' : 'rgba(255,240,246,.9)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 2.2, 1.4, rnd() * 3, 0, 6.3); x.fill(); }
}, [18, 20]);
const stoneTex = () => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#b8aca6'; x.fillRect(0, 0, w, h);
  let y = 0; while (y < h) { const rh = 48 + rnd() * 40; let xx = -rnd() * 60; while (xx < w) { const rw = 60 + rnd() * 70, v = 170 + rnd() * 30; x.fillStyle = `rgb(${v},${v - 10},${v - 14})`; x.fillRect(xx + 3, y + 3, rw - 6, rh - 6); xx += rw; } y += rh; }
  for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(255,200,222,.8)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 2, 1.3, rnd() * 3, 0, 6.3); x.fill(); }
}, [1, 6]);
const tileTex = () => canvasTex(256, 64, (x, w, h) => {
  x.fillStyle = '#6f7480'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0); g.addColorStop(0, '#585d68'); g.addColorStop(.5, '#a3a8b1'); g.addColorStop(1, '#585d68'); x.fillStyle = g; x.fillRect(i * 16, 0, 16, h); }
}, [36, 1]);

// ---- a curved hip roof: four trapezoids that rise inward on a concave curve, corners lifted ----
function roofGeometry(outer, inner, yOut, yIn, lift, n = 28, m = 8) {
  const pos = [], uv = [], idx = [];
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), base = pos.length / 3;
    for (let j = 0; j <= m; j++) {
      const v = j / m, r = lerp(outer, inner, v), y0 = lerp(yOut, yIn, Math.pow(v, .62));
      for (let i = 0; i <= n; i++) {
        const s = i / n * 2 - 1, edge = Math.abs(s);
        const lx = s * r, lz = -r, y = y0 + lift * Math.pow(edge, 3) * Math.pow(1 - v, 1.6);
        pos.push(lx * ca - lz * sa, y, lx * sa + lz * ca); uv.push(i / n * 4, v);
      }
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const p = base + j * (n + 1) + i; idx.push(p, p + 1, p + n + 1, p + 1, p + n + 2, p + n + 1);
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// the outer edge of a roof as a band (the fascia), following the same lifted corners
function fasciaGeometry(outer, yOut, lift, depth, n = 28) {
  const pos = [], idx = [];
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const s = i / n * 2 - 1, lx = s * outer, lz = -outer, y = yOut + lift * Math.pow(Math.abs(s), 3);
      const wx = lx * ca - lz * sa, wz = lx * sa + lz * ca; pos.push(wx, y, wz, wx, y - depth, wz);
    }
    for (let i = 0; i < n; i++) { const p = base + i * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function buildPinkShrine({ renderer, q = 1 }) {
  const group = new T.Group(); group.name = 'pink-shrine';
  const colliders = [], interact = [], proxies = [], lights = [];
  const hi = q > .5;
  const solid = (x0, x1, z0, z1) => colliders.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) });
  const M = {
    grass: new T.MeshStandardMaterial({ map: grassTex(), roughness: .95 }),
    stone: new T.MeshStandardMaterial({ map: stoneTex(), roughness: .9 }),
    plainStone: new T.MeshStandardMaterial({ color: '#b9aea8', roughness: .85 }),
    pink: new T.MeshStandardMaterial({ color: '#f08fae', roughness: .55, emissive: '#6a1f3c', emissiveIntensity: .14 }),
    pinkDeep: new T.MeshStandardMaterial({ color: '#d9668c', roughness: .6 }),
    plaster: new T.MeshStandardMaterial({ color: '#f6efe9', roughness: .8 }),
    green: new T.MeshStandardMaterial({ color: '#2f8f86', roughness: .5 }),
    tile: new T.MeshStandardMaterial({ map: tileTex(), roughness: .5, metalness: .15, side: T.DoubleSide }),
    under: new T.MeshStandardMaterial({ color: '#f0b6c6', roughness: .7, side: T.DoubleSide, emissive: '#c4607f', emissiveIntensity: .25 }),
    tileEdge: new T.MeshStandardMaterial({ color: '#6f7480', roughness: .5, metalness: .1, side: T.DoubleSide }),
    rope: new T.MeshStandardMaterial({ color: '#d23c4a', roughness: .8 }),
    fascia: new T.MeshStandardMaterial({ color: '#f7f0ea', roughness: .7, side: T.DoubleSide }),
    bronze: new T.MeshStandardMaterial({ color: '#c09356', roughness: .4, metalness: .5 }),
    gold: new T.MeshStandardMaterial({ color: '#f1cf7a', roughness: .3, metalness: .45, emissive: '#5a3a00', emissiveIntensity: .2 }),
    bark: new T.MeshStandardMaterial({ color: '#6e5052', roughness: .95 }),
    water: new T.MeshStandardMaterial({ color: '#7fc7d0', roughness: .08, metalness: .2, transparent: true, opacity: .85 }),
    lamp: new T.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffcf8a', emissiveIntensity: .9 }),
    wood: new T.MeshStandardMaterial({ color: '#8a6a58', roughness: .8 }),
  };
  const box = (w, h, d, mat, x, y, z, parent = group) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  // ---- ground: grass sprinkled with petals, a stone path, the pagoda's stone court ----
  const ground = new T.Mesh(new T.PlaneGeometry(160, 180), M.grass); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -35); ground.receiveShadow = true; group.add(ground);
  const path = new T.Mesh(new T.PlaneGeometry(3.4, 46), M.stone); path.rotation.x = -Math.PI / 2; path.position.set(0, .012, -11); path.receiveShadow = true; group.add(path);
  const courtTex = stoneTex(); courtTex.repeat.set(4, 4);
  const court = new T.Mesh(new T.PlaneGeometry(22, 26), new T.MeshStandardMaterial({ map: courtTex, roughness: .9 })); court.rotation.x = -Math.PI / 2; court.position.set(0, .014, -51); court.receiveShadow = true; group.add(court);
  // the edges of the grounds: a low hedge of azaleas you can't pass, so the grounds feel bounded, not walled
  const hedgeMat = new T.MeshStandardMaterial({ color: '#7f9a6c', roughness: .95 });
  const hedgeAt = [], hedge = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 1.5); for (let i = 0; i <= n; i++) hedgeAt.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n)]); solid(Math.min(x0, x1) - .4, Math.max(x0, x1) + .4, Math.min(z0, z1) - .4, Math.max(z0, z1) + .4); };
  hedge(-30, 12, 30, 12); hedge(-30, -82, 30, -82); hedge(-30, 12, -30, -82); hedge(30, 12, 30, -82);
  { const azTex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#7fae64'; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { x.fillStyle = rnd() < .8 ? `rgba(60,${110 + rnd() * 60 | 0},50,.6)` : '#ff9cc4'; x.fillRect(rnd() * w, rnd() * h, 3, 3); } }, [3, 2]);
    hedgeMat.map = azTex; hedgeMat.color.set('#ffffff');
    const im = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), hedgeMat, hedgeAt.length); const dummy = new T.Object3D(); hedgeAt.forEach(([x, z], i) => { dummy.position.set(x, .25, z); dummy.rotation.set(0, rnd() * 3, 0); dummy.scale.set(1 + rnd() * .3, .65 + rnd() * .2, 1 + rnd() * .3); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    im.castShadow = true; im.receiveShadow = true; group.add(im); }   // squashed azalea mounds

  // ---- three pink gates on the approach (the shrine's own gates, carried over from the old Pink Shrine) ----
  for (const z of [-4, -10, -16]) {
    for (const s of [-1, 1]) { const post = new T.Mesh(new T.CylinderGeometry(.17, .2, 5.4, 12), M.pink); post.position.set(s * 1.95, 2.7, z); post.castShadow = true; group.add(post); solid(s * 1.95 - .25, s * 1.95 + .25, z - .25, z + .25); }
    box(5.2, .26, .42, M.pinkDeep, 0, 5.42, z);
    box(4.4, .14, .26, M.plaster, 0, 4.85, z);
    box(.22, .44, .2, M.pinkDeep, 0, 5.15, z);
  }

  // ---- stone lanterns, in pairs along the path ----
  const lanternAt = [];
  for (const z of [-7, -13, -22, -30, -42, -62]) for (const s of [-1, 1]) lanternAt.push([s * (z < -38 ? 8.5 : 3.1), z]);
  const parts = [
    [new T.CylinderGeometry(.34, .42, .22, 6), M.plainStone, .11], [new T.CylinderGeometry(.11, .14, .9, 8), M.plainStone, .66],
    [new T.CylinderGeometry(.36, .3, .16, 6), M.plainStone, 1.19], [new T.BoxGeometry(.38, .34, .38), M.lamp, 1.43],
    [new T.ConeGeometry(.52, .32, 6), M.plainStone, 1.76], [new T.SphereGeometry(.09, 8, 6), M.plainStone, 1.98],
  ];
  const dummy = new T.Object3D();
  for (const [geo, mat, y] of parts) {
    const im = new T.InstancedMesh(geo, mat, lanternAt.length); im.castShadow = true;
    lanternAt.forEach(([x, z], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, Math.PI / 6, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    group.add(im);
  }
  for (const [x, z] of lanternAt) solid(x - .4, x + .4, z - .4, z + .4);

  // ---- the water pavilion (for washing your hands) ----
  const WX = -6.2, WZ = -33;
  for (const [dx, dz] of [[-1.2, -.9], [1.2, -.9], [-1.2, .9], [1.2, .9]]) { const p = new T.Mesh(new T.CylinderGeometry(.09, .1, 2.95, 8), M.pink); p.position.set(WX + dx, 1.475, WZ + dz); group.add(p); }
  const pavRoof = new T.Mesh(roofGeometry(1.9, .3, 2.55, 3.2, .3, 12, 4), M.tile); pavRoof.position.set(WX, 0, WZ); group.add(pavRoof);
  const pavUnder = new T.Mesh(roofGeometry(1.9, .3, 2.45, 3.1, .3, 12, 4), M.under); pavUnder.position.set(WX, 0, WZ); group.add(pavUnder);
  const basinTex = stoneTex(); basinTex.repeat.set(1, 1); const basinStone = box(1.8, .62, .9, new T.MeshStandardMaterial({ map: basinTex, roughness: .85 }), WX, .31, WZ); basinStone.name = 'shrine-basin';
  const basinWater = box(1.56, .02, .66, M.water, WX, .62, WZ); basinWater.userData.keep = true;
  for (let i = 0; i < 3; i++) { const ladle = new T.Mesh(new T.CylinderGeometry(.012, .012, .9, 5), M.wood); ladle.rotation.x = Math.PI / 2; ladle.position.set(WX - .5 + i * .5, .66, WZ); group.add(ladle); const cup = new T.Mesh(new T.CylinderGeometry(.06, .05, .1, 10), M.wood); cup.position.set(WX - .5 + i * .5, .69, WZ + .4); group.add(cup); }
  solid(WX - 1.3, WX + 1.3, WZ - .7, WZ + .7);
  basinStone.userData.item = { id: 'wash', kind: 'wash', label: 'Wash your hands', x: WX, z: WZ + 1.3, reach: 1.6 }; proxies.push(basinStone); interact.push(basinStone.userData.item);

  // ---- the tahoto ----
  const pagoda = new T.Group(); pagoda.position.set(PAGODA[0], 0, PAGODA[1]); group.add(pagoda);
  box(9, .34, 9, M.plainStone, 0, .17, 0, pagoda); solid(PAGODA[0] - 4.6, PAGODA[0] + 4.6, PAGODA[1] - 4.6, PAGODA[1] + 4.6);
  // lower storey: twelve pink posts, white plaster above, green doors in the middle bay of each side
  const H1 = 3.05, half = 2.7;
  const postGeo = new T.CylinderGeometry(.16, .17, H1, 12), posts = new T.InstancedMesh(postGeo, M.pink, 12); let pi = 0;
  for (const s of [-1, -1 / 3, 1 / 3, 1]) for (const t of [-1, 1]) { if (pi >= 12) break; dummy.rotation.set(0, 0, 0); dummy.position.set(s * half, .34 + H1 / 2, t * half); dummy.updateMatrix(); posts.setMatrixAt(pi++, dummy.matrix); if (Math.abs(s) < 1 && pi < 12) { dummy.position.set(t * half, .34 + H1 / 2, s * half); dummy.updateMatrix(); posts.setMatrixAt(pi++, dummy.matrix); } }
  posts.castShadow = true; pagoda.add(posts);
  box(half * 2 - .1, H1 - .05, half * 2 - .1, M.plaster, 0, .34 + H1 / 2, 0, pagoda);
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2, g = new T.Group(); g.rotation.y = a; pagoda.add(g);
    for (const dx of [-.45, .45]) box(.84, 2.1, .06, M.green, dx, .34 + 1.15, half - .02, g);
    box(2.0, .12, .1, M.pinkDeep, 0, .34 + 2.26, half, g); for (const dx of [-.92, 0, .92]) box(.1, 2.2, .1, M.pinkDeep, dx, .34 + 1.15, half, g);
    for (const dx of [-1.8, 1.8]) {
      box(1.2, .9, .05, M.green, dx, .34 + 1.6, half - .02, g); box(1.36, .1, .1, M.pinkDeep, dx, .34 + 2.1, half, g); box(1.36, .1, .1, M.pinkDeep, dx, .34 + 1.1, half, g);
      for (let k = -2; k <= 2; k++) box(.035, .86, .04, M.plaster, dx + k * .22, .34 + 1.6, half + .02, g);   // the lattice
    }
    box(half * 2 + .3, .2, .14, M.pinkDeep, 0, .34 + H1 - .15, half + .02, g);
    box(half * 2 + .3, .14, .12, M.pinkDeep, 0, .34 + 2.35, half + .02, g);
  }
  // brackets: tiers of small blocks under each roof, pink and white with green ends
  const bracketRing = (inset, y, count, tiers, scale) => {
    const geo = new T.BoxGeometry(.26 * scale, .18 * scale, .5 * scale), ims = [new T.InstancedMesh(geo, M.pink, count * tiers), new T.InstancedMesh(geo, M.plaster, count * tiers), new T.InstancedMesh(new T.BoxGeometry(.14 * scale, .14 * scale, .14 * scale), M.green, count * tiers)];
    let k = 0;
    for (let tier = 0; tier < tiers; tier++) for (let i = 0; i < count; i++) {
      const u = i / count, side = Math.floor(u * 4), f = u * 4 - side, s = f * 2 - 1, r = inset + tier * .28 * scale, a = side * Math.PI / 2;
      const lx = s * r, lz = -r; dummy.position.set(lx * Math.cos(a) - lz * Math.sin(a), y + tier * .2 * scale, lx * Math.sin(a) + lz * Math.cos(a)); dummy.rotation.set(0, -a, 0); dummy.updateMatrix();
      ims[tier % 2].setMatrixAt(k, dummy.matrix); ims[(tier + 1) % 2].setMatrixAt(k, new T.Matrix4().makeScale(0, 0, 0));
      dummy.translateZ(-.28 * scale); dummy.updateMatrix(); ims[2].setMatrixAt(k, dummy.matrix); k++;
    }
    for (const im of ims) pagoda.add(im);
  };
  box(half * 2 - .1, .95, half * 2 - .1, M.pinkDeep, 0, .34 + H1 + .45, 0, pagoda);   // the frieze between the wall and the lower roof
  bracketRing(2.85, .34 + H1 + .05, 40, 2, 1);
  // the hip ridges: grey rolls from the top of each roof down its diagonal to the lifted corner
  const hips = (outer, inner, yOut, yIn, lift) => {
    for (let side = 0; side < 4; side++) {
      const a = side * Math.PI / 2, pts = [];
      for (let j = 0; j <= 10; j++) { const v = 1 - j / 10, r = lerp(outer, inner, v), y = lerp(yOut, yIn, Math.pow(v, .62)) + lift * Math.pow(1 - v, 1.6) + .07;
        pts.push(new T.Vector3(r * Math.cos(a) + r * Math.sin(a), y, r * Math.sin(a) - r * Math.cos(a))); }
      const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, .1, 6), M.tileEdge); tube.castShadow = true; pagoda.add(tube);
    }
  };
  // the lower roof (the skirt roof), its pink underside and white edge
  const R1o = 5.3, R1i = 2.9, y1o = 3.55, y1i = 4.35;
  const roof1 = new T.Mesh(roofGeometry(R1o, R1i, y1o, y1i, .5), M.tile); roof1.castShadow = true; pagoda.add(roof1);
  pagoda.add(new T.Mesh(roofGeometry(R1o - .05, R1i, y1o - .22, y1i - .25, .5), M.under));
  pagoda.add(new T.Mesh(fasciaGeometry(R1o, y1o, .5, .16), M.tileEdge)); pagoda.add(new T.Mesh(fasciaGeometry(R1o - .02, y1o - .16, .5, .14), M.fascia));
  hips(R1o, R1i, y1o, y1i, .5);
  // the white dome (the "turtle belly") and the round core above it
  const domePts = []; for (let i = 0; i <= 14; i++) { const k = i / 14; domePts.push(new T.Vector2(lerp(1.7, 2.8, Math.sqrt(Math.max(0, 1 - k * k))), y1i - .1 + k * 1.8)); }   // the white 'turtle belly', round-shouldered
  const dome = new T.Mesh(new T.LatheGeometry(domePts, 40), M.plaster); dome.castShadow = true; pagoda.add(dome);
  const core = new T.Mesh(new T.CylinderGeometry(1.62, 1.7, 1.2, 32), M.pink); core.position.y = y1i + 2.3; pagoda.add(core);
  const coreBand = new T.Mesh(new T.CylinderGeometry(1.75, 1.75, .16, 32), M.pinkDeep); coreBand.position.y = y1i + 1.8; pagoda.add(coreBand);
  // a dense crown of brackets ringing the core: the pagoda's busiest detail, as in the reel
  const crown = (r, y, n, mat, sx, sy, sz) => { const im = new T.InstancedMesh(new T.BoxGeometry(sx, sy, sz), mat, n); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; dummy.position.set(Math.sin(a) * r, y, Math.cos(a) * r); dummy.rotation.set(0, a, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); } pagoda.add(im); return im; };
  const yc = y1i + 2.95;
  { const neck = new T.Mesh(new T.CylinderGeometry(1.65, 1.65, 1.8, 32), M.pink); neck.position.y = yc + .8; pagoda.add(neck); }   // closes the crown up to the upper roof
  crown(1.95, yc, 36, M.pink, .22, .18, .7); crown(2.3, yc + .2, 44, M.plaster, .2, .16, .7); crown(2.65, yc + .4, 52, M.pink, .2, .15, .7); crown(2.95, yc + .58, 60, M.green, .12, .12, .14);
  // the upper roof: bigger, deeper, with a stronger lift at the corners
  const R2o = 4.9, R2i = 1.0, y2o = yc + .7, y2i = yc + 2.1;
  const roof2 = new T.Mesh(roofGeometry(R2o, R2i, y2o, y2i, .55), M.tile); roof2.castShadow = true; pagoda.add(roof2);
  pagoda.add(new T.Mesh(roofGeometry(R2o - .05, R2i + .6, y2o - .24, y2i - .5, .55), M.under));
  pagoda.add(new T.Mesh(fasciaGeometry(R2o, y2o, .55, .16), M.tileEdge)); pagoda.add(new T.Mesh(fasciaGeometry(R2o - .02, y2o - .16, .55, .16), M.fascia));
  hips(R2o, R2i, y2o, y2i, .55);
  // rafters under the upper eaves
  { const n = 30 * 4, im = new T.InstancedMesh(new T.BoxGeometry(.07, .07, 1.1), M.pinkDeep, n); let k = 0;
    for (let side = 0; side < 4; side++) for (let i = 0; i < 30; i++) { const s = (i + .5) / 30 * 2 - 1, a = side * Math.PI / 2, r = R2o - .85, lx = s * r, lz = -r; dummy.position.set(lx * Math.cos(a) - lz * Math.sin(a), y2o + .14 + .42 * Math.pow(Math.abs(s), 3), lx * Math.sin(a) + lz * Math.cos(a)); dummy.rotation.set(0, -a, 0); dummy.rotateX(-.35); dummy.updateMatrix(); im.setMatrixAt(k++, dummy.matrix); }
    pagoda.add(im); }
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, len = (R2o - R2i) * Math.SQRT2 * .95, beam = new T.Mesh(new T.BoxGeometry(.16, .16, len), M.pinkDeep);
    beam.position.set(Math.sin(a) * (R2i * Math.SQRT2 + len / 2), y2o + .55, Math.cos(a) * (R2i * Math.SQRT2 + len / 2)); beam.rotation.y = a; beam.rotateX(-.18); pagoda.add(beam); }   // corner beams under the eaves
  // the spire: a bronze base, nine rings, the flame and the jewel on top
  const spire = new T.Group(); spire.position.y = y2i; pagoda.add(spire);
  const add = (geo, mat, y) => { const m = new T.Mesh(geo, mat); m.position.y = y; m.castShadow = true; spire.add(m); return m; };
  add(new T.CylinderGeometry(.55, .7, .4, 16), M.bronze, .2); add(new T.SphereGeometry(.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.bronze, .4);
  add(new T.CylinderGeometry(.07, .08, 5.4, 10), M.bronze, 3.1);
  for (let i = 0; i < 9; i++) add(new T.TorusGeometry(.42 - i * .015, .07, 8, 24), M.gold, 1.2 + i * .42).rotation.x = Math.PI / 2;
  add(new T.ConeGeometry(.3, .9, 12), M.gold, 5.3); add(new T.SphereGeometry(.2, 14, 10), M.gold, 5.95);
  // chains from high on the spire to the four upper corners, each corner with a bell that swings in the wind
  const bells = [];
  const chainMat = new T.LineBasicMaterial({ color: '#7a6340' });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, cx = Math.sin(a) * R2o * Math.SQRT2, cz = Math.cos(a) * R2o * Math.SQRT2, cy = y2o + .55;
    const pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push(new T.Vector3(lerp(0, cx, u), lerp(y2i + 4.6, cy, u) - Math.sin(u * Math.PI) * .9, lerp(0, cz, u))); }
    pagoda.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), chainMat));
    for (const [rr, yy] of [[R2o * Math.SQRT2, y2o + .55], [R1o * Math.SQRT2, y1o + .5]]) {
      const pivot = new T.Group(); pivot.userData.keep = true; pivot.position.set(Math.sin(a) * rr, yy - .05, Math.cos(a) * rr); pagoda.add(pivot);
      const bell = new T.Mesh(new T.CylinderGeometry(.06, .12, .26, 10, 1, true), M.bronze); bell.position.y = -.2; pivot.add(bell);
      const plate = new T.Mesh(new T.BoxGeometry(.1, .14, .01), M.gold); plate.position.y = -.42; pivot.add(plate);
      bells.push({ pivot, phase: rnd() * 6.3, amp: .12 + rnd() * .08 });
    }
  }
  // a bell rope at the front doors
  const ropeG = new T.Group(); ropeG.userData.keep = true; ropeG.position.set(0, 0, half + .35); pagoda.add(ropeG);
  const suzu = new T.Mesh(new T.SphereGeometry(.18, 14, 10), M.gold); suzu.position.y = 2.75; ropeG.add(suzu);
  const rope = new T.Mesh(new T.CylinderGeometry(.08, .08, 2.2, 8), M.rope); rope.position.y = 1.55; ropeG.add(rope);
  const ropeHit = new T.Mesh(new T.CylinderGeometry(.35, .35, 2.6, 8), new T.MeshBasicMaterial({ visible: false })); ropeHit.position.y = 1.5; ropeG.add(ropeHit);
  ropeHit.userData.item = { id: 'bell', kind: 'bell', label: 'Ring the bell', x: PAGODA[0], z: PAGODA[1] + half + 1.5, reach: 1.7 }; proxies.push(ropeHit); interact.push(ropeHit.userData.item);
  // a little offering box before the doors
  box(1.3, .55, .55, M.wood, 0, .62, half + .9, pagoda); box(1.42, .06, .67, M.pinkDeep, 0, .92, half + .9, pagoda); const slat = new T.MeshStandardMaterial({ color: '#3d2a22' }); for (let k = -4; k <= 4; k++) box(.05, .04, .5, slat, k * .13, .95, half + .9, pagoda); solid(PAGODA[0] - .7, PAGODA[0] + .7, PAGODA[1] + half + .6, PAGODA[1] + half + 1.2);

  // ---- cherry trees: dark trunks and branches, clouds of blossom, two big ones framing the pagoda ----
  const trees = [[7.5, -36, 1.0], [-9, -46, 1.5], [9.5, -57, 1.45], [-11, -62, 1.2], [11, -44, 1.1],
    [-5.6, -2, .95], [5.8, -8, 1], [-6, -19, 1.05], [6.4, -25, .95], [-14, -30, 1.1], [14.5, -18, 1.15], [-15, -6, .9], [15, 4, .9],
    [-20, -50, 1.3], [21, -66, 1.3], [-22, -74, 1.2], [20, -36, 1.1], [0, -74, 1.35]];
  // three more rings far out past the hedge, so blossom fills the horizon whichever way you look
  for (let i = 0; i < (hi ? 34 : 18); i++) { const a = i / (hi ? 34 : 18) * Math.PI * 2, r = 46 + rnd() * 14; trees.push([Math.sin(a) * r * .7, -35 + Math.cos(a) * r, 1.4 + rnd() * .6, true]); }
  const trunkGeos = [], blossomAt = [];
  for (const [x, z, s, far] of trees) {
    const h = 2.6 * s; const tg = new T.CylinderGeometry(.12 * s, .22 * s, h, 7); tg.translate(x, h / 2, z); trunkGeos.push(tg);
    const nb = far ? 3 : 5;
    for (let b = 0; b < nb; b++) {
      const a = b / nb * Math.PI * 2 + rnd(), len = (1.4 + rnd()) * s, tilt = .7 + rnd() * .35, hb = h * (.75 + rnd() * .2);
      const bg = new T.CylinderGeometry(.04 * s, .09 * s, len, 5); bg.translate(0, len / 2, 0); bg.rotateZ(tilt); bg.rotateY(a); bg.translate(x, hb, z); trunkGeos.push(bg);
      // where that branch ends: up along y, tipped by tilt toward -x, then turned by a about y
      const tipX = x - Math.sin(tilt) * len * Math.cos(a), tipY = hb + Math.cos(tilt) * len, tipZ = z + Math.sin(tilt) * len * Math.sin(a);
      for (let c = 0; c < (far ? 2 : 3); c++) blossomAt.push([tipX + (rnd() - .5) * s, tipY + (rnd() - .3) * s * .8, tipZ + (rnd() - .5) * s, (1 + rnd() * .6) * s]);
    }
    blossomAt.push([x, h + .6 * s, z, 1.6 * s]);
    if (!far) solid(x - .3 * s, x + .3 * s, z - .3 * s, z + .3 * s);
  }
  const trunks = new T.Mesh(mergeGeometries(trunkGeos), M.bark); trunks.castShadow = true; group.add(trunks);
  const blossomGeo = hi ? new T.SphereGeometry(1, 18, 12) : new T.SphereGeometry(1, 12, 8);   // indexed, so the lumps shade smooth
  { const p = blossomGeo.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const v = new T.Vector3().fromBufferAttribute(p, i), n = .8 + .12 * Math.sin(v.x * 5.1 + v.y * 3.7) * Math.cos(v.z * 4.3) + .08 * Math.sin(v.x * 11 + v.z * 9); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); const w = .5 + .5 * v.y; col.push(lerp(.97, 1, w), lerp(.55, .84, w), lerp(.68, .9, w)); }
    blossomGeo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); blossomGeo.computeVertexNormals(); }
  const coreTex = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#ffe6ef'; x.fillRect(0, 0, w, h); x.fillStyle = '#e98aac';
    for (let i = 0; i < 260; i++) { x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 5, 2 + rnd() * 3, rnd() * 3, 0, 6.3); x.fill(); }   // the deeper pink gaps
    for (let n = 0; n < 70; n++) { const cx = rnd() * w, cy = rnd() * h, r = 7 + rnd() * 6; x.fillStyle = rnd() < .5 ? '#fff4f8' : '#ffd6e5';
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + n; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * .5, cy + Math.sin(a) * r * .5, r * .48, r * .34, a, 0, 6.3); x.fill(); }
      x.fillStyle = '#d94f7f'; x.beginPath(); x.arc(cx, cy, r * .16, 0, 6.3); x.fill(); }
  }, [4, 2]);
  const blossomMat = new T.MeshStandardMaterial({ map: coreTex, vertexColors: true, roughness: .9, emissive: '#ff8fbd', emissiveIntensity: .2 });
  const blossoms = new T.InstancedMesh(blossomGeo, blossomMat, blossomAt.length); blossoms.castShadow = hi;
  blossomAt.forEach(([x, y, z, s], i) => { dummy.position.set(x, y, z); dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); dummy.scale.set(s * .88, s * .7, s * .88); dummy.updateMatrix(); blossoms.setMatrixAt(i, dummy.matrix); });
  group.add(blossoms); dummy.scale.set(1, 1, 1);
  // flower cards over each lump: alpha-cut clusters of five-petal blossom (drawn here, our own), so the edges break up
  const flowerTex = canvasTex(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    for (let n = 0; n < 9; n++) {
      const cx = 40 + rnd() * 176, cy = 40 + rnd() * 176, r = 16 + rnd() * 12, tint = rnd();
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + n; x.fillStyle = `rgb(255,${Math.round(196 + tint * 40)},${Math.round(216 + tint * 26)})`;
        x.beginPath(); x.ellipse(cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55, r * .5, r * .36, a, 0, 6.3); x.fill(); }
      x.fillStyle = '#d94f7f'; x.beginPath(); x.arc(cx, cy, r * .18, 0, 6.3); x.fill();
    }
  });
  const cardsPer = hi ? 6 : 3, cards = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: flowerTex, alphaTest: .5, side: T.DoubleSide, roughness: .9, emissive: '#ff9cc4', emissiveIntensity: .22 }), blossomAt.length * cardsPer);
  { let k = 0; const dir = new T.Vector3();
    for (const [x, y, z, sc] of blossomAt) for (let c = 0; c < cardsPer; c++) {
      dir.set(rnd() * 2 - 1, rnd() * 1.4 - .4, rnd() * 2 - 1).normalize();
      dummy.position.set(x + dir.x * sc * .95, y + dir.y * sc * .74, z + dir.z * sc * .95); dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); dummy.scale.setScalar(sc * (.9 + rnd() * .5)); dummy.updateMatrix(); cards.setMatrixAt(k++, dummy.matrix);
    } }
  dummy.scale.set(1, 1, 1); group.add(cards);
  // low hills past the far trees (the real temple sits on a hillside), soft in the fog
  const hillMats = [new T.MeshStandardMaterial({ color: '#a9b8dc', roughness: 1, fog: false }), new T.MeshStandardMaterial({ color: '#c6c4e6', roughness: 1, fog: false })];
  for (const [x, z, r, h] of [[-70, -120, 60, 18], [40, -135, 70, 24], [95, -60, 55, 16], [-100, -30, 60, 14]]) { const hill = new T.Mesh(new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hillMats[r > 58 ? 1 : 0]); hill.scale.set(r, h, r * .7); hill.position.set(x, -1, z); group.add(hill); }

  // ---- falling petals ----
  const NP = hi ? 900 : 380;
  const petalGeo = new T.CircleGeometry(.05, 7); petalGeo.scale(1, .7, 1); const petalMat = new T.MeshStandardMaterial({ color: '#ffd3e4', side: T.DoubleSide, roughness: .8, emissive: '#ff9cc2', emissiveIntensity: .2 });
  const petals = new T.InstancedMesh(petalGeo, petalMat, NP); petals.frustumCulled = false; group.add(petals);
  const P = Array.from({ length: NP }, () => ({ x: (rnd() - .5) * 50, y: rnd() * 9, z: -40 + (rnd() - .5) * 90, s: rnd() * 6.3, v: .35 + rnd() * .5, spin: (rnd() - .5) * 6 }));

  // ---- two deer of Nara, who wander the grounds and bow back if you bow to them ----
  const deer = [], ghost = ghostShared(), ktWorld = new T.Vector3();   // the deer are ghosts (KT, 22 Dec): see-through, an aura, a third eye
  // the body is one Meshy model KT approved (22 Dec), straightened and given bones by tools/rig_deer.mjs: neck, head, four
  // legs with knees, and a socket for the third eye. It loads after the place is built; deerReady settles either way.
  for (const [x, z] of [[-4.5, -12], [-6, -44]]) {
    const g = new T.Group(); g.userData.keep = true; g.position.set(x, 0, z); group.add(g);
    const hit = new T.Mesh(new T.BoxGeometry(1.3, 1.5, .7), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .8; g.add(hit);
    const item = { id: 'deer' + deer.length, kind: 'deer', label: 'Bow to the deer', x, z, reach: 2.4, proxy: hit, deer: deer.length }; hit.userData.item = item; proxies.push(hit); interact.push(item);
    deer.push({ g, neckPivot: new T.Object3D(), bones: null, ghost: null, home: [x, z], goal: [x, z], heading: rnd() * 6.3, wait: rnd() * 3, bow: 0, walk: 0, gait: 0, item });
  }
  const deerReady = (async () => {
    const [{ GLTFLoader }, { clone }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')]);
    const src = (await new GLTFLoader().loadAsync(new URL('../models/deer.glb?v=1', import.meta.url).href)).scene;
    for (const d of deer) {
      const o = clone(src), bones = {}; o.traverse(n => { if (n.name) bones[n.name] = n; }); d.g.add(o);
      d.ghost = haunt(o, { shared: ghost, eyeParent: bones.third_eye, eyeSize: .05, motes: hi ? 40 : 16 }); d.bones = bones;
    }
  })().catch(e => { console.warn('shrine deer did not load', e); for (const d of deer) { d.g.visible = false; d.item.x = 1e6; d.gone = true; } });

  // ---- a place to stand that frames the pagoda through the blossom, as in the reel ----
  const spotRing = new T.Mesh(new T.RingGeometry(.34, .44, 32), new T.MeshBasicMaterial({ color: '#ff8fd0', transparent: true, opacity: .7 })); spotRing.rotation.x = -Math.PI / 2; spotRing.position.set(5.5, .03, -31); group.add(spotRing);
  interact.push({ id: 'frame', kind: 'spot', label: 'Look up at the pagoda', x: 5.5, z: -31, reach: 1, spot: { x: 5.5, z: -31, look: [0, 7, -52] } });

  // ---- light: a pastel spring afternoon (a fixed pool, set once) ----
  const sun = new T.DirectionalLight('#fff1e0', 2.1); sun.position.set(18, 30, 10); sun.target.position.set(0, 0, -40); sun.castShadow = hi;
  if (hi) { sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 40, bottom: -40, near: 1, far: 90 }); sun.shadow.bias = -.0006; }
  lights.push(sun, sun.target);
  const lampLight = new T.PointLight('#ffd7a8', 0, 9, 2); lampLight.position.set(0, 2.4, -47); lights.push(lampLight);

  // ---- the sky: blue overhead, a warm blush at the horizon, soft clouds drifting ----
  const skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uTime;varying vec3 vP;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
      void main(){float y=max(vP.y,0.);vec3 top=vec3(.30,.55,.92),mid=vec3(.58,.76,.97),hor=vec3(1.,.82,.88);
        vec3 c=mix(hor,mid,smoothstep(0.,.18,y));c=mix(c,top,smoothstep(.18,.75,y));
        vec2 uv=vP.xz/(vP.y+.25)*1.6+vec2(uTime*.006,uTime*.002);float cl=smoothstep(.52,.78,fbm(uv))*smoothstep(.02,.25,y);
        c=mix(c,vec3(1.,.97,.98),cl*.75);gl_FragColor=vec4(pow(c,vec3(2.2))*.82,1.);}` });
  // inside the world's own dream sky (radius 150, which writes depth), so it follows the camera at 130 and writes none
  const sky = new T.Mesh(new T.SphereGeometry(130, 32, 16), skyMat); sky.renderOrder = -1; sky.frustumCulled = false; group.add(sky);

  // ---- motion ----
  const st = { gust: 0, rang: 0, washed: 0, bows: 0, ripple: 0 };
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3(1, 1, 1);
  // carry one deer's intent (neckPivot, walk, gait) onto its bones: the bend is shared down the neck, knees fold on the way forward
  const pose = (d, dt) => {
    const b = d.bones, n = d.neckPivot.rotation; if (!b) return;
    b.neck.rotation.set(n.x * .35, n.y * .55, n.z * 1.15); b.head.rotation.set(n.x * .9, n.y * .5, n.z < 0 ? n.z * .25 : 0);
    for (let i = 0; i < 4; i++) { const a = d.walk + [0, Math.PI, Math.PI * 1.5, Math.PI * .5][i], f = i < 2 ? 1 : -1;
      b['leg' + i].rotation.z = Math.sin(a) * .3 * d.gait; b['shin' + i].rotation.z = -Math.max(0, Math.cos(a)) * .6 * d.gait * (f > 0 ? 1 : .8); }
  };
  function update(dt, t, { player, quiet } = {}) {
    skyMat.uniforms.uTime.value = t;
    const calm = quiet ? .35 : 1;
    st.gust = Math.max(0, st.gust - dt * .5);
    const wind = (.4 + .25 * Math.sin(t * .23) + st.gust * 2.2) * calm;
    for (const b of bells) b.pivot.rotation.z = Math.sin(t * 1.7 + b.phase) * b.amp * (.6 + wind);
    // petals drift down and sideways, tumble, and start again above when they land
    const fall = quiet ? .5 : 1;
    for (let i = 0; i < NP; i++) {
      const p = P[i]; p.y -= p.v * dt * fall; p.x += (Math.sin(t * .7 + p.s) * .25 + wind * .6) * dt; p.z += Math.cos(t * .5 + p.s * 1.3) * .2 * dt;
      if (p.y < .02) { p.y = 6 + rnd() * 4; p.x = (rnd() - .5) * 50; p.z = -40 + (rnd() - .5) * 90; }
      e4.set(t * p.spin * .5 + p.s, t * p.spin + p.s * 2, p.s); q4.setFromEuler(e4); m4.compose(v4.set(p.x, p.y, p.z), q4, s4); petals.setMatrixAt(i, m4);
    }
    petals.instanceMatrix.needsUpdate = true;
    // the deer: wander to a nearby spot, graze, wander again; a bow dips the head twice
    ghost.uTime.value = t; ghost.uCalm.value = quiet ? 1 : 0;
    if (player) { ktWorld.set(player.x, 1.6, player.z); group.localToWorld(ktWorld); }
    for (const d of deer) {
      if (d.gone) continue;
      pose(d, dt);
      // the ghost part: they float a hand's width up, the third eye follows KT and shuts for a bow, the aura swells when she's near
      const near = player ? Math.hypot(player.x - d.g.position.x, player.z - d.g.position.z) : 99;
      d.g.position.y = .08 + Math.sin(t * 1.3 + d.home[0]) * (quiet ? .01 : .035);
      d.ghost?.eye.update(dt, player ? ktWorld : null, d.bow > 0 ? Math.sin((1 - d.bow / 1.6) * Math.PI) : 0, quiet);
      d.pulse = (d.pulse ?? 0) + ((near < 4 ? 1 : 0) - (d.pulse ?? 0)) * Math.min(1, dt * 1.5); ghost.uPulse.value = Math.max(ghost.uPulse.value * .98, d.pulse);
      // creepy cute: when KT is close and it isn't walking, it turns its head to her and tilts it, and holds the tilt a beat too long
      const watching = near < 4.5 && d.bow <= 0;
      const toKT = player ? Math.atan2(-(player.z - d.g.position.z), player.x - d.g.position.x) - d.heading : 0;
      const yaw = watching ? Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(toKT), Math.cos(toKT)))) : 0;
      d.neckPivot.rotation.y += (yaw - d.neckPivot.rotation.y) * Math.min(1, dt * 2.2);
      d.neckPivot.rotation.x += ((watching ? .38 : 0) - d.neckPivot.rotation.x) * Math.min(1, dt * (watching ? .9 : 2.5));
      if (watching) { d.wait = Math.max(d.wait, .5); d.gait += (0 - d.gait) * Math.min(1, dt * 5); d.neckPivot.rotation.z += (.05 - d.neckPivot.rotation.z) * Math.min(1, dt * 3); }
      if (d.bow > 0) { d.bow = Math.max(0, d.bow - dt); const k = 1 - d.bow / 1.6; d.neckPivot.rotation.z = -(Math.sin(k * Math.PI * 2) ** 2) * .75; continue; }
      d.wait -= dt;
      const dx = d.goal[0] - d.g.position.x, dz = d.goal[1] - d.g.position.z, dist = Math.hypot(dx, dz);
      if (d.wait > 0 || dist < .2) {
        if (d.wait <= 0) { d.wait = 3 + rnd() * 5; d.goal = [d.home[0] + (rnd() - .5) * 6, d.home[1] + (rnd() - .5) * 6]; }
        d.neckPivot.rotation.z += ((d.wait > 2 ? -.9 : 0) - d.neckPivot.rotation.z) * Math.min(1, dt * 2);
        d.gait += (0 - d.gait) * Math.min(1, dt * 5);
      } else {
        const want = Math.atan2(-dz, dx); let dh = want - d.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); d.heading += dh * Math.min(1, dt * 2.5);
        const sp = .55 * Math.min(1, dist); d.g.position.x += Math.cos(d.heading) * sp * dt; d.g.position.z -= Math.sin(d.heading) * sp * dt; d.walk += dt * sp * 7; d.gait += (1 - d.gait) * Math.min(1, dt * 4);
        d.neckPivot.rotation.z += (0 - d.neckPivot.rotation.z) * Math.min(1, dt * 3);
      }
      // keep clear of KT
      if (player) { const px = player.x - d.g.position.x, pz = player.z - d.g.position.z, pd = Math.hypot(px, pz); if (pd < 1.8 && pd > .01) { const k = (1.8 - pd) * Math.min(1, dt * 4); d.g.position.x -= px / pd * k; d.g.position.z -= pz / pd * k; } }
      d.g.rotation.y = d.heading;
      d.item.x = d.g.position.x; d.item.z = d.g.position.z;
    }
    st.ripple = Math.max(0, st.ripple - dt);
    basinWater.position.y = .62 + Math.sin(t * 9) * .004 * st.ripple;
    suzu.position.x = Math.sin(t * 14) * .04 * Math.max(0, st.rang - t + 2.2);
    lampLight.intensity = 0;
  }
  const ring = t => { st.rang = t + 2.2; st.gust = 1; };
  const wash = () => { st.ripple = 1.5; st.washed++; };
  const bowDeer = i => { const d = deer[i]; if (!d || d.bow > 0) return false; d.bow = 1.6; st.bows++; return true; };

  // bake every still mesh into one per material, so the shrine draws in a few dozen calls, not hundreds
  sky.userData.keep = true; ground.userData.keep = true;
  { group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), byMat = new Map(), drop = [];
    const walk = o => { for (const c of o.children) { if (c.userData.keep || c.userData.item || c.isInstancedMesh || c.isLine) continue;
      if (c.isMesh && c.geometry.index && c.geometry.attributes.normal) { const g = c.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, c.matrixWorld)); if (!byMat.has(c.material)) byMat.set(c.material, []); byMat.get(c.material).push(g); drop.push(c); }
      walk(c); } };
    walk(group);
    for (const c of drop) { c.removeFromParent(); c.geometry.dispose(); }
    for (const [mat, geos] of byMat) { const m = new T.Mesh(mergeGeometries(geos), mat); m.castShadow = true; m.receiveShadow = true; group.add(m); } }
  group.traverse(o => { if (o.isMesh && o !== sky) o.receiveShadow = true; });
  return { group, colliders, interact, proxies, lights, update, ring, wash, bowDeer, deer, deerReady, st, sky, sun, counts: { trees: trees.length, blossoms: blossomAt.length, petals: NP, lanterns: lanternAt.length } };
}

// merge plain geometries (positions, normals, uvs) into one, so the trees draw in one call
function mergeGeometries(geos) {
  let n = 0, ni = 0; for (const g of geos) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = new Uint32Array(ni); let o = 0, oi = 0;
  for (const g of geos) {
    const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    if (g.index) { for (let i = 0; i < g.index.count; i++) idx[oi + i] = g.index.array[i] + o; oi += g.index.count; } else { for (let i = 0; i < c; i++) idx[oi + i] = o + i; oi += c; }
    o += c; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(pos, 3)); m.setAttribute('normal', new T.BufferAttribute(nor, 3)); m.setAttribute('uv', new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
