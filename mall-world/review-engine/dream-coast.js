// dream-coast.js — Mission Beach strip, tension-driven flood, and a drivable car.
// Self-contained: reads the shared `amount` (insanity/tension) value, never writes it.
import * as T from 'three';
import { surf } from './dream-surfaces.js?v=look8';
import {dressModelY} from './dream-model-y.js?v=1';
import { EYE } from '@mall/world';

const CX = 690;                 // strip centre (x). Ocean is west (-x), bay is east (+x).
const Z0 = -22, Z1 = 110;       // strip runs north-south, like the real Mission Blvd.
const ROAD_X = 699;

export const coastDestinations = {
  missionbeach: ['Mission Beach · Boardwalk', CX, 0],
  missionmarket: ['Mission Beach · Mission Market', CX, 44],
  belmont: ['Belmont Park', CX, 88],
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function mountCoast({ scene, world, player, camera, mobile, renderer }) {
  const shade = !mobile && !!renderer;                        // real-time shadows on desktop only
  if (shade) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; }
  const B = (...a) => { const m = world.box(...a); m.castShadow = m.receiveShadow = shade; return m; };
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...extra });
  // A small painted sky for the paint to reflect — this is what makes the pearl shift colour as the car turns.
  const face = (top, mid, low) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, top); gr.addColorStop(.55, mid); gr.addColorStop(1, low); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; };
  const sky = new T.CubeTexture([face('#6a4bd0', '#ff8fb8', '#2a3c58'), face('#3a6fd8', '#58e0d0', '#2a3c58'), face('#b9a6ff', '#ffd9f0', '#fff'), face('#20222c', '#20222c', '#20222c'), face('#7b52c9', '#ffb07a', '#2a3c58'), face('#3f58c4', '#8be6c2', '#2a3c58')]);
  sky.colorSpace = T.SRGBColorSpace; sky.needsUpdate = true;
  // Mission Blvd is always a little wet: low roughness plus the painted sky gives sunset streaks on the road.
  const sand = mat('#e6d3b4'), walk = surf(mat('#cfc6c0', { roughness: .6 }), 'concrete_pavement', { size: 3.6 }), asphalt = surf(mat('#2c2b35', { roughness: .3, metalness: .15, envMap: sky, envMapIntensity: .6 }), 'asphalt_02', { size: 4, relief: .35 });
  const paint = mat('#f1e9c9', { emissive: '#6b6247', emissiveIntensity: .25 }), wallM = mat('#d9c7d6');
  const painted = c => surf(mat(c), 'white_plaster_02', { size: 3 }), stucco = painted('#f0e2d2'), teal = painted('#4aa7a3'), pink = painted('#e59ac0'), white = painted('#f7f2ee');
  const neon = (c) => mat(c, { emissive: c, emissiveIntensity: .9 });
  const sea = mat('#2f8fa6', { roughness: .12, metalness: .3, transparent: true, opacity: .86, envMap: sky, envMapIntensity: .7 });
  const midZ = (Z0 + Z1) / 2, len = Z1 - Z0;

  // ---- Ground: ocean | sand | seawall | boardwalk | shops | Mission Blvd | courts | bay ----
  B(CX - 14.5, -.12, midZ, 9, .24, len, sand);          // ocean beach  671..680
  B(CX - 7.5, -.10, midZ, 5, .24, len, walk);           // boardwalk    680..685
  B(CX, -.12, midZ, 10, .24, len, walk);                // shop row     685..695
  B(ROAD_X, -.11, midZ, 8, .24, len, asphalt);          // Mission Blvd 695..703
  B(CX + 16, -.12, midZ, 6, .24, len, walk);            // bay courts   703..709
  B(CX + 21, -.13, midZ, 4, .24, len, sand);            // bay beach    709..713
  world.batch(() => { for (let z = Z0 + 3; z < Z1; z += 6) B(ROAD_X, .012, z, .16, .01, 2.6, paint); }, { touch: false });
  const ocean = B(CX - 44, -.06, midZ, 50, .02, len + 80, sea);
  const bay = B(CX + 48, -.06, midZ, 50, .02, len + 80, sea);

  // Seawall with beach-access gaps (the real wall is what the tide tops first).
  for (let z = Z0; z < Z1; z += 22) B(CX - 10, .38, z + 9, .35, .76, 18, wallM, true);
  // Sand berms on the beach — they slump as the water rises.
  const berms = [];
  for (let z = Z0 + 8; z < Z1; z += 16) berms.push(B(CX - 15.5, .45, z, 3.2, 1.1, 11, sand));

  // Invisible bounds so nobody drives into the void.
  const bound = (minX, maxX, minZ, maxZ) => world.colliders.push({ minX, maxX, minZ, maxZ });
  bound(CX - 21, CX - 20, Z0, Z1); bound(CX + 22.5, CX + 23.5, Z0, Z1);
  bound(CX - 21, CX + 23, Z0 - 1, Z0); bound(CX - 21, CX + 23, Z1, Z1 + 1);

  // ---- Buildings on the shop row ----
  const trim = painted('#e9dcd0'), plinth = painted('#8a7580'), pane = mat('#33465c', { roughness: .12, metalness: .5, envMap: sky, envMapIntensity: .9 }), warmPane = mat('#6a4c34', { roughness: .3, emissive: '#ffb878', emissiveIntensity: .7 }), door = mat('#6b4a4e', { roughness: .5 });
  function shop(z, d, color, label, h = 4.2) {
    B(CX, h / 2, z, 8, h, d, color, true);
    world.batch(() => {                                         // a plinth, a cornice, and windows on all four sides, so an end wall isn't a blank box
      B(CX, .22, z, 8.12, .44, d + .12, plinth); B(CX, h - .1, z, 8.3, .3, d + .3, trim);
      for (const s of [-1, 1]) {
        const ez = z + s * d / 2, up = h > 4;
        for (const [dx, w, y, t, m] of [[-2.35, 1.5, 1.6, 1.5, pane], [2.35, 1.5, 1.6, 1.5, warmPane], ...(up ? [[-2.35, 1.2, 3.25, .8, warmPane], [0, 1.2, 3.25, .8, pane], [2.35, 1.2, 3.25, .8, pane]] : [])]) {
          B(CX + dx, y, ez + s * .03, w, t, .04, m); B(CX + dx, y - t / 2 - .06, ez + s * .08, w + .26, .1, .18, trim); B(CX + dx, y + t / 2 + .05, ez + s * .05, w + .2, .1, .1, trim); for (const e of [-1, 1]) B(CX + dx + e * (w / 2 + .05), y, ez + s * .05, .1, t, .1, trim); B(CX + dx, y, ez + s * .06, .05, t, .06, trim);
        }
        B(CX, 1.2, ez + s * .03, 1.05, 2.4, .06, door); for (const e of [-1, 1]) B(CX + e * .58, 1.24, ez + s * .06, .12, 2.48, .12, trim); B(CX, 2.5, ez + s * .06, 1.3, .12, .14, trim);   // a side door
        for (let i = 0, n = Math.max(2, Math.floor(d / 3)); i < n; i++) { const wz = z - d / 2 + d * (i + .5) / n; B(CX + s * 4.02, 1.45, wz, .06, 1.9, d / n - .9, i % 2 ? warmPane : pane); B(CX + s * 4.05, .46, wz, .14, .1, d / n - .7, trim); }   // shop windows under the awnings
      }
    });
    B(CX - 4.3, 2.75, z, .9, .12, d * .9, pink);               // boardwalk awning
    B(CX + 4.3, 2.75, z, .9, .12, d * .9, pink);               // street awning
    world.sign(label, CX - 4.1, 3.5, z, -Math.PI / 2, Math.min(7, d * .8));
    world.sign(label, CX + 4.1, 3.5, z, Math.PI / 2, Math.min(7, d * .8));
  }
  shop(-12, 12, stucco, 'SURF RENTALS');
  shop(6, 10, teal, 'TACOS / OPEN LATE', 3.6);
  // Mission Market — placeholder massing until KT supplies true-to-life details.
  shop(31, 16, white, 'MISSION MARKET', 4.8);
  B(CX - 4.6, .5, 27, .8, 1, 3, mat('#b9d08a'), true);          // produce stand
  B(CX - 4.6, .5, 35, .8, 1, 3, mat('#e7b35f'), true);
  B(CX + 4.3, 1.1, 31, .12, 1.6, 6, mat('#88b7c9', { transparent: true, opacity: .5 }));
  shop(62, 10, pink, 'SKATE SHOP', 3.8);
  for (let i = 0; i < 4; i++) B(CX - 4.5, .55, 59 + i * 1.6, .12, 1.0, .28, [teal, pink, white, sand][i]); // deck rack
  for (let z = Z0 + 6; z < Z1; z += 14) world.plant?.(CX + 16, z);

  // ---- Belmont Park: gate, coaster silhouette, spinning seashells ----
  const BZ = 92;
  B(CX - 3.5, 2.6, BZ - 9, .5, 5.2, .5, white, true); B(CX + 3.5, 2.6, BZ - 9, .5, 5.2, .5, white, true);
  B(CX, 5.4, BZ - 9, 8, .9, .4, neon('#ee7fb5'));
  world.sign('BELMONT PARK', CX, 5.4, BZ - 9.25, Math.PI, 7);
  world.sign('BELMONT PARK', CX, 5.4, BZ - 8.75, 0, 7);
  const timber = painted('#b7a49f');                             // weathered, not white: right beside you, white wood under the ride's light burned out
  world.batch(() => { for (let i = 0; i <= 22; i++) {                                // wooden coaster hills
    const z = BZ - 6 + i * 1.05, h = 3.2 + 2.6 * Math.sin(i * .62) + 1.2 * Math.sin(i * .21);
    B(CX - 3.2, h / 2, z, .14, h, .14, timber); B(CX - 3.2, h, z, .5, .1, 1.1, timber);
  } }, { touch: false });
  const ride = new T.Group(); ride.position.set(CX + 1.2, 0, BZ + 4); scene.add(ride);
  const deck = new T.Mesh(new T.CylinderGeometry(4, 4, .25, 28), pink); deck.position.y = .13; ride.add(deck);
  const shells = [];
  for (let i = 0; i < 6; i++) {
    const g = new T.Group(), a = i / 6 * Math.PI * 2; g.position.set(Math.cos(a) * 2.7, .25, Math.sin(a) * 2.7);
    const cup = new T.Mesh(new T.SphereGeometry(.85, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), i % 2 ? white : teal);
    cup.position.y = .85; g.add(cup);
    for (let r = 0; r < 7; r++) {                               // scallop ribs on the open back
      const rib = new T.Mesh(new T.BoxGeometry(.08, 1.1, .5), i % 2 ? pink : white);
      const ra = -.9 + r * .3; rib.position.set(Math.sin(ra) * .8, 1.1, -Math.cos(ra) * .8); rib.rotation.y = -ra; g.add(rib);
    }
    ride.add(g); shells.push(g);
  }
  world.colliders.push({ minX: CX + 1.2 - 4, maxX: CX + 1.2 + 4, minZ: BZ, maxZ: BZ + 8 });
  const rideLight = new T.PointLight('#ffb3d9', 16, 22); rideLight.position.set(CX + 1.2, 4, BZ + 4); scene.add(rideLight);
  // Street lamps down the bay side of the boulevard; every other one carries a real light.
  const bulbM = neon('#ffd9a8'), post = mat('#3b3a46'), lamps = [];
  world.batch(() => {
  for (let z = Z0 + 10, i = 0; z < Z1; z += 20, i++) {
    B(ROAD_X + 4.6, 2.4, z, .14, 4.8, .14, post); B(ROAD_X + 3.9, 4.75, z, 1.5, .1, .1, post); lamps.push([ROAD_X + 3.2, 4.55, z]);
    const bulb = new T.Mesh(new T.SphereGeometry(.2, 10, 8), bulbM); bulb.position.set(ROAD_X + 3.2, 4.62, z); scene.add(bulb);
    if (i % 2 === 0) { const l = new T.PointLight('#ffd2a0', 34, 26, 1.6); l.position.copy(bulb.position); scene.add(l); }
  } }, { touch: false });
  // A low sunset sun over the ocean. It follows you so shadows stay sharp, and it is off everywhere else in the mall.
  const sun = new T.DirectionalLight('#ffb48a', 2.4); sun.castShadow = shade; sun.visible = false; scene.add(sun, sun.target);
  if (shade) { sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -30; c.right = c.top = 30; c.near = 1; c.far = 120; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; }
  for (const o of [ride]) o.traverse(m => { if (m.isMesh) m.castShadow = shade; });

  // ---- Flood water: one sheet that rises from both the ocean and the bay ----
  const flood = B(CX + 1, 0, midZ, 44, .04, len, mat('#3fa0ad', { roughness: .06, metalness: .35, transparent: true, opacity: .62, depthWrite: false, envMap: sky, envMapIntensity: .9 }));
  flood.visible = false; flood.castShadow = ocean.castShadow = bay.castShadow = false; let level = 0;

  // ---- The car ----
  // KT's car: 2021 Model Y proportions (4.75 m long, 1.92 wide, 1.62 tall), charcoal pearl paint.
  const car = new T.Group();
  const D = T.DoubleSide;
  const bodyM = new T.MeshPhysicalMaterial({ color: '#2a2c33', roughness: .36, metalness: .42, clearcoat: 1, clearcoatRoughness: .07, iridescence: .5, iridescenceIOR: 1.5, iridescenceThicknessRange: [300, 460], envMap: sky, envMapIntensity: .42, side: D });
  const glassM = new T.MeshStandardMaterial({ color: '#07080c', roughness: .04, metalness: .92, envMap: sky, envMapIntensity: .75, side: D });
  const trimM = new T.MeshStandardMaterial({ color: '#0e0f13', roughness: .75, side: D });
  // The body is a loft: a rounded cross-section swept along the car's length, so paint shades smoothly.
  const HALF = 2.375, BELT = 1.03, NL = 84, NA = 128, E = .42;
  const roofPts = [[-2.375, .92], [-2.28, 1.06], [-2.05, 1.24], [-1.5, 1.46], [-.8, 1.585], [-.1, 1.62], [.4, 1.56], [.75, 1.42], [1.32, 1.04], [1.8, .95], [2.2, .82], [2.375, .66]];
  const roofCurve = new T.SplineCurve(roofPts.map(([x, y]) => new T.Vector2(x, y))).getPoints(240);
  const topAt = L => { let i = 1; while (i < roofCurve.length - 1 && roofCurve[i].x < L) i++; const p0 = roofCurve[i - 1], p1 = roofCurve[i], t = clamp((L - p0.x) / (p1.x - p0.x || 1), 0, 1); return p0.y + (p1.y - p0.y) * t; };
  const sp = v => Math.sign(v) * Math.abs(v) ** E;
  const ring = [];                                               // [station][angle] -> {x,y,L,cx,sy,h,low}
  for (let i = 0; i <= NL; i++) {
    const u = Math.sin(Math.PI / 2 * (i / NL * 2 - 1)), L = u * HALF, top = topAt(L), bottom = .3 + .16 * u ** 6;
    const W = .955 * Math.max(0, 1 - Math.abs(u) ** 6) ** .3, mid = (top + bottom) / 2, hh = (top - bottom) / 2, row = [];
    for (let j = 0; j < NA; j++) {
      const a = j / NA * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a); let x = W * sp(cx); const y = mid + hh * sp(sy);
      const h = (y - BELT) / Math.max(.05, top - BELT), low = (y - bottom) / Math.max(.05, BELT - bottom);
      if (h > 0 && top > BELT + .08) x *= 1 - .2 * h;             // tumblehome: the cabin leans in above the belt line
      if (low < .35) x *= 1 - .07 * (.35 - low) / .35;            // rocker tuck
      row.push({ x, y, L, cx, sy, h, low, top });
    }
    ring.push(row);
  }
  const hinge = new T.Group();
  hinge.name = 'driver-door'; hinge.position.set(-.91, 0, -.94); car.add(hinge);
  const onDoor = c => c.cx < -.67 && c.L >= -.19 && c.L <= .97 && c.low > .18 && c.h < .8;
  const skin = (m, keep, grow = 1) => {
    const pos = [], idx = [], doorIdx = [];
    for (const row of ring) for (const q of row) { const my = (q.top + .3) / 2; pos.push(q.x * grow, my + (q.y - my) * grow, -q.L * (1 + (grow - 1) * .5)); }
    for (let i = 0; i < NL; i++) for (let j = 0; j < NA; j++) {
      const j2 = (j + 1) % NA, A = ring[i][j], B2 = ring[i + 1][j2];
      const c = { L: (A.L + B2.L) / 2, cx: (A.cx + B2.cx) / 2, sy: (A.sy + B2.sy) / 2, h: (A.h + B2.h) / 2, low: (A.low + B2.low) / 2, top: (A.top + B2.top) / 2 };
      if (!keep(c)) continue;
      const a = i * NA + j, b = (i + 1) * NA + j, c2 = (i + 1) * NA + j2, d = i * NA + j2; (onDoor(c) ? doorIdx : idx).push(a, b, d, b, c2, d);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx.concat(doorIdx)); g.computeVertexNormals();
    if (doorIdx.length) {
      const panel = g.clone(); panel.setIndex(doorIdx); panel.translate(-hinge.position.x, 0, -hinge.position.z);
      hinge.add(new T.Mesh(panel, m));
    }
    g.setIndex(idx);
    const o = new T.Mesh(g, m); car.add(o); return o;
  };
  const cabin = c => c.top > BELT + .12;
  skin(bodyM, () => true);
  skin(glassM, c => cabin(c) && Math.abs(c.cx) > .7 && c.L > -1.66 && c.L < 1.1 && c.h > .1 + .55 * Math.max(0, (-c.L - .85) / .8) && c.h < .78, 1.006);   // side windows
  skin(glassM, c => cabin(c) && c.sy > .6 && Math.abs(c.cx) < .72 && c.L > -1.95 && c.L < 1.27, 1.006);                                               // windshield, glass roof, hatch glass
  skin(trimM, c => c.low < .2 && Math.abs(c.L) < 2.3, 1.008);                                                                                         // sills and lower bumpers
  skin(trimM, c => c.L > 2.05 && c.low > .2 && c.low < .52 && Math.abs(c.cx) < .55, 1.008);                                                            // lower intake
  const add = (geo, m, x, y, z, parent = car) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  for (const sx of [-1, 1]) {
    add(new T.BoxGeometry(.36, .055, .16), neon('#fff6e0'), sx * .56, .79, -2.2).rotation.set(.25, sx * -.5, 0);   // swept headlamps
    add(new T.BoxGeometry(.38, .1, .12), neon('#ff2b4e'), sx * .52, 1.0, 2.24).rotation.y = sx * .45;              // separate tail lamps (pre-2025 Model Y)
    const mirror = add(new T.BoxGeometry(.2, .1, .16), bodyM, sx * 1.0, 1.1, -.72);
    if (sx < 0) hinge.attach(mirror);                                               // mirrors
    add(new T.BoxGeometry(.012, .56, .012), trimM, sx * .955, .78, -.2);                                           // door shut lines
    add(new T.BoxGeometry(.012, .56, .012), trimM, sx * .955, .78, .95);
    const handle = add(new T.BoxGeometry(.025, .032, .2), glassM, sx * .962, .98, -.05);
    if (sx < 0) { handle.name = 'driver-handle'; hinge.attach(handle); }                                           // flush handles
    add(new T.BoxGeometry(.012, .03, .2), glassM, sx * .962, .98, 1.1);
  }
  add(new T.BoxGeometry(.54,.16,.55), trimM, -.48,.56,-.23);
  const backrest = add(new T.BoxGeometry(.54,.52,.13), trimM, -.48,.86,.04);
  backrest.rotation.x = .15;
  add(new T.BoxGeometry(1.64,.08,1.4), trimM, 0,.41,-.23);
  add(new T.BoxGeometry(.065,.46,.93), trimM, .075,.73,.53, hinge);
  add(new T.BoxGeometry(.3, .1, .02), mat('#f2efe6'), 0, .62, 2.36);                                               // plate
  const shadow = add(new T.CircleGeometry(1, 24), new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .32, depthWrite: false }), 0, .012, 0);
  shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1.15, 2.5, 1);
  const wheels = [], steerers = [];
  const tireM = mat('#121216', { roughness: .9 }), rimM = mat('#8d8f99', { metalness: .85, roughness: .3 });
  for (const [x, z] of [[-.88, -1.445], [.88, -1.445], [-.88, 1.445], [.88, 1.445]]) {
    const arch = add(new T.CylinderGeometry(.46, .46, .12, 24), trimM, x * 1.02, .42, z); arch.rotation.z = Math.PI / 2;
    const steer = new T.Group(); steer.position.set(x, .37, z); car.add(steer); if (z < 0) steerers.push(steer);
    const spin = new T.Group(); steer.add(spin); wheels.push(spin);
    add(new T.CylinderGeometry(.37, .37, .27, 24), tireM, 0, 0, 0, spin).rotation.z = Math.PI / 2;
    add(new T.CylinderGeometry(.25, .25, .285, 20), rimM, 0, 0, 0, spin).rotation.z = Math.PI / 2;
    for (let k = 0; k < 5; k++) { const sp5 = add(new T.BoxGeometry(.02, .46, .07), tireM, Math.sign(x) * .145, 0, 0, spin); sp5.rotation.x = k / 5 * Math.PI; }
  }
  queueMicrotask(() => dressModelY(car, { env: sky, paint: bodyM, plate: true }));   // KT's own car, once it has loaded; the coded one stays if it can't
  const beams = new T.SpotLight('#fff1d6', 60, 34, .5, .5); beams.position.set(0, .8, -2.2); beams.target.position.set(0, .2, -12); car.add(beams, beams.target);
  car.traverse(m => { if (m.isMesh && m !== shadow) m.castShadow = shade; });
  scene.add(car);
  const state = { x: ROAD_X + 2, z: 4, h: 0, v: 0, steer: 0 };
  const solid = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
  const park = () => { solid.minX = state.x - 1.1; solid.maxX = state.x + 1.1; solid.minZ = state.z - 2.4; solid.maxZ = state.z + 2.4; };
  park(); world.colliders.push(solid);
  let driving = false, camReady = false, wantToggle = false, padHeld = false;
  const camPos = new T.Vector3(), camAim = new T.Vector3();

  // ---- UI: one prompt/button + a tide readout, only on the coast ----
  const ui = document.createElement('button');
  ui.id = 'coast-drive';
  ui.style.cssText = 'position:fixed;z-index:6;left:50%;bottom:max(64px,env(safe-area-inset-bottom));transform:translateX(-50%);padding:12px 18px;border-radius:22px;border:1px solid #9e8c9a;background:#24232de8;color:#eee3df;font:13px system-ui';
  ui.hidden = true; ui.onclick = () => { wantToggle = true; }; document.body.append(ui);
  const tide = document.createElement('div');
  tide.style.cssText = 'position:fixed;z-index:4;right:12px;bottom:max(20px,env(safe-area-inset-bottom));font:11px monospace;letter-spacing:.12em;background:#23212bba;color:#cfe9ee;padding:8px 12px;pointer-events:none';
  tide.hidden = true; document.body.append(tide);
  addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat) wantToggle = true; if (driving && e.code === 'Space') e.preventDefault(); });

  function nearCar() { return Math.hypot(player.pos.x - state.x, player.pos.z - state.z) < 4.2; }
  function enterCar() {
    // The drive is its own scene now: out of Mission Beach and up the spiral road (KT, 23 Dec). The single-file preview has no other pages, so it keeps the short loop here.
    if (!window.MallWorldPreview) { location.href = 'coast-drive.html'; return; }
    driving = true; camReady = false; state.v = 0;
    solid.minX = solid.maxX = solid.minZ = solid.maxZ = 1e9;      // the car stops blocking itself
  }
  function exitCar() {
    driving = false; state.v = 0; park();
    const lx = -Math.cos(state.h) * 2.1, lz = Math.sin(state.h) * 2.1;   // step out on the driver's side
    player.pos.set(state.x + lx, EYE, state.z + lz); player.vel.set(0, 0, 0); player.yaw = state.h; player.pitch = 0;
  }
  function collide(axis, delta) {
    const r = 1.25;
    for (const b of world.colliders) {
      const nx = clamp(state.x, b.minX, b.maxX), nz = clamp(state.z, b.minZ, b.maxZ);
      if ((state.x - nx) ** 2 + (state.z - nz) ** 2 < r * r) {
        if (axis === 'x') state.x = delta > 0 ? b.minX - r : b.maxX + r; else state.z = delta > 0 ? b.minZ - r : b.maxZ + r;
        state.v *= .35;                                          // bump, don't stick
      }
    }
  }
  function readInput() {
    const k = player.keys; let t = 0, s = 0, brake = k.has('Space');
    t = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    s = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    if (player.touchInput) { t = player.touchInput.forward; s = player.touchInput.side; }
    const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
    if (pad) {                                                   // DualSense: R2 go, L2 reverse, stick steer, ✕ brake, △ in/out
      const go = pad.buttons[7]?.value ?? 0, back = pad.buttons[6]?.value ?? 0, ax = pad.axes[0] ?? 0;
      if (go || back) t = go - back; if (Math.abs(ax) > .12) s = ax; if (pad.buttons[0]?.pressed) brake = true;
      const tri = !!pad.buttons[3]?.pressed; if (tri && !padHeld) wantToggle = true; padHeld = tri;
    }
    return { t: clamp(t, -1, 1), s: clamp(s, -1, 1), brake };
  }

  return {
    get driving() { return driving; }, carModel: car, carPaint: bodyM,
    get floodLevel() { return level; }, lamps, road: [ROAD_X, midZ, 8, len],
    update(dt, time, amount, active, quiet) {
      const px = driving ? state.x : player.pos.x, pz = driving ? state.z : player.pos.z;
      const here = px > CX - 24 && px < CX + 26 && pz > Z0 - 4 && pz < Z1 + 4;

      // Flood: a slow king-tide cycle plus tension. Tension alone can put a metre of water in the street.
      const king = Math.max(0, Math.sin(time * Math.PI * 2 / 240) - .72) * .9;
      const target = clamp(king + smooth(.3, .9, amount) * .95, 0, 1.15);
      level += (target - level) * (1 - Math.exp(-.22 * dt));
      flood.visible = level > .015; flood.position.y = level - .03;
      ocean.position.y = bay.position.y = -.06 + level * .6;
      for (const b of berms) b.scale.y = clamp(1 - level * .8, .15, 1);
      if (!quiet) { ride.rotation.y = time * .5; for (const [i, s] of shells.entries()) s.rotation.y = -time * (1.3 + i * .11); }

      const { t, s, brake } = active ? readInput() : { t: 0, s: 0, brake: false };
      if (wantToggle) { wantToggle = false; if (active && here) { if (driving) exitCar(); else if (nearCar()) enterCar(); } }

      if (driving) {
        const wet = clamp(level / .7, 0, 1);                     // deep water bogs the car down
        if (active) {
          state.v += t * (t * state.v >= 0 ? 15 : 26) * (1 - wet * .8) * dt;
          state.v *= Math.exp(-(.55 + wet * 2.6 + (brake ? 4.5 : 0)) * dt);
          state.v = clamp(state.v, -8, 24 * (1 - wet * .7));
          state.steer += (s - state.steer) * (1 - Math.exp(-9 * dt));
          state.h -= state.steer * 1.9 * clamp(state.v / 7, -1, 1) * dt;
          const dx = -Math.sin(state.h) * state.v * dt, dz = -Math.cos(state.h) * state.v * dt;
          state.x += dx; collide('x', dx); state.z += dz; collide('z', dz);
        }
        player.pos.x = state.x; player.pos.z = state.z; player.vel.set(0, 0, 0);
        // GTA-style chase camera: behind and above, easing toward the car's heading.
        const fx = -Math.sin(state.h), fz = -Math.cos(state.h), pull = 7.2 + Math.abs(state.v) * .09;
        const wantPos = new T.Vector3(state.x - fx * pull, 2.9, state.z - fz * pull);
        const wantAim = new T.Vector3(state.x + fx * 2.5, 1.05, state.z + fz * 2.5);
        if (!camReady) { camPos.copy(wantPos); camAim.copy(wantAim); camReady = true; }
        camPos.lerp(wantPos, 1 - Math.exp(-5 * dt)); camAim.lerp(wantAim, 1 - Math.exp(-9 * dt));
        camera.position.copy(camPos); camera.lookAt(camAim);
      } else if (active && here && level > .2) {
        const drag = clamp(level * .55, 0, .6);                  // wading is slow
        player.vel.x *= 1 - drag; player.vel.z *= 1 - drag;
      }
      car.position.set(state.x, level > .7 ? (level - .7) * .5 : 0, state.z); car.rotation.y = state.h;
      car.rotation.z = level > .7 && !quiet ? Math.sin(time * 1.3) * .03 : 0;
      for (const w of wheels) w.rotation.x -= state.v * dt / .37;
      for (const w of steerers) w.rotation.y = -state.steer * .42;

      ui.hidden = !(active && here && (driving || nearCar()));
      if (!ui.hidden) ui.textContent = driving ? (mobile ? 'Exit car' : 'E · exit car   ·   Space · brake') : (mobile ? 'Drive' : 'E · drive');
      sun.visible = here; if (here) { sun.target.position.set(px, 0, pz); sun.position.set(px - 34, 20, pz + 10); }
      shadow.visible = !shade;                                   // the fake blob shadow is only for phones
      tide.hidden = !here;
      if (here) tide.textContent = 'TIDE ' + level.toFixed(2) + ' M' + (level > .6 ? ' · COASTAL FLOOD WARNING' : level > .2 ? ' · FLOOD ADVISORY' : '');
    }
  };
}
