// dream-depths-mall.js — the rest of the lower floor (KT, 18 Dec 2026: "there's no real mall stuff aside from one
// measly room"). Two wings open off the concourse built in dream-depths.js, through doorways either side of the dry
// fountain: a food court to the south and, to the north, an arcade and the front of a department store.
// Nothing here is a task and nothing tells you what to do (Astra's rule for this floor): it is a place to walk through.
// The shop and stall names are Claude's placeholders, in the voice of DEPTHS_COPY.signs, until Astra or KT rewrites them.
import * as T from 'three';
import { surf } from './dream-surfaces.js?v=look8';

export const WING = { door: [.6, 4.4], near: 10, far: 30, half: 14, cx: 2.5, h: 4.4 };   // offsets from the concourse centre
export const WING_COPY = {
  food: ['NOODLE NOODLE', 'ORANGE DRINK', 'PIZZA, ROUND', 'CORN DOG CASTLE'],
  over: ['FOOD COURT', 'GAMES · DEPARTMENT STORE'],
  arcade: 'TOKENS ONLY', store: 'THE DEPARTMENT STORE', booth: 'PHOTOS · 4 POSES', bin: 'THANK YOU', here: 'YOU ARE HERE',
  directory: ['CASSETTES', 'PHOTO · 1 HR', 'SOFT WARES', 'PRETZEL TIME?', 'SHOES SHOES', 'THE GLOBE ROOM', 'FOOD COURT', 'GAMES', 'THE DEPARTMENT STORE'],
};
// True inside either wing or its doorway passage. dx, dz are measured from the concourse centre.
export const inWings = (dx, dz) => { const a = Math.abs(dz); return a >= 6 && a < WING.far + .5 && (a < WING.near ? dx > WING.door[0] - .3 && dx < WING.door[1] + .3 : Math.abs(dx - WING.cx) < WING.half + .5); };

export function mountDepthsMall({ scene, world, LX, LZ }) {
  const { door, near, far, half, cx, h } = WING, CX = LX + cx;
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...extra });
  const glowM = (color, k = 1) => new T.MeshStandardMaterial({ color: '#111', emissive: color, emissiveIntensity: k, roughness: .6 });
  const add = (geo, m, x, y, z, parent = scene) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const B = (...a) => world.box(...a), solid = (x, z, w, d) => world.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const tex = (w, hh, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sign = (text, x, y, z, ry, col, w = 2.6, hh = .65) => { const t = tex(512, 128, g => { g.fillStyle = '#1b1620'; g.fillRect(0, 0, 512, 128); g.fillStyle = col; g.font = '700 58px Georgia,serif'; g.textAlign = 'center'; g.shadowColor = col; g.shadowBlur = 22; g.fillText(text, 256, 84, 480); });
    const m = add(new T.PlaneGeometry(w, hh), new T.MeshBasicMaterial({ map: t }), x, y, z); m.rotation.y = ry; return m; };
  const wallM = surf(mat('#e7d3b3'), 'white_plaster_02', { size: 2.6, relief: .5 }), darkM = mat('#1f1a24'), steel = mat('#aab0b8', { metalness: .7, roughness: .35 }), cream = mat('#efe6da'), wood = mat('#7a4a2a', { roughness: .45 });
  const NEON = ['#ff5fa2', '#3fe0d0', '#ffd24a', '#b48cff', '#ff8a5c', '#7fd6ff'];

  // ---- the shell of one wing: a short passage from the concourse, then a wide room. s = +1 south, -1 north ----
  const shell = (s, floorM, ceilM) => {
    const zp = LZ + s * (6 + near) / 2, zr = LZ + s * (near + far) / 2, deep = far - near, pw = door[1] - door[0];
    B(LX + cx, -.12, zp, pw, .24, near - 6, floorM); B(LX + cx, 3.5, zp, pw, .2, near - 6, mat('#3a2a20'));
    for (const e of door) B(LX + e, 1.75, zp, .2, 3.5, near - 6, wallM, true);
    B(CX, -.12, zr, half * 2, .24, deep, floorM); B(CX, h + .1, zr, half * 2, .2, deep, ceilM);
    B(CX, h / 2, LZ + s * far, half * 2, h, .2, wallM, true); for (const e of [-1, 1]) B(CX + e * half, h / 2, zr, .2, h, deep, wallM, true);
    const seg = half - pw / 2; for (const e of [-1, 1]) B(CX + e * (pw / 2 + seg / 2), h / 2, LZ + s * near, seg, h, .2, wallM, true);
    B(CX, (h + 3.5) / 2, LZ + s * near, pw, h - 3.5, .2, wallM);                              // over the doorway, on the room side
    return { zr, z: d => LZ + s * d };
  };
  // the sign over each doorway, on the concourse side
  WING_COPY.over.forEach((text, i) => { const s = i ? -1 : 1; B(LX + cx, 3.05, LZ + s * 6, door[1] - door[0], .9, .22, darkM); sign(text, LX + cx, 3.05, LZ + s * 5.87, s > 0 ? Math.PI : 0, NEON[i ? 3 : 2], 3.5, .7); });

  // A floor directory: a slanted board with the plan of this floor, drawn from the same numbers the walls use.
  const directory = (x, z, ry) => { const g0 = new T.Group(); g0.position.set(x, 0, z); g0.rotation.y = ry; scene.add(g0);
    add(new T.BoxGeometry(.5, 1, .3), darkM, 0, .5, 0, g0);
    const t = tex(512, 512, (g, w) => { g.fillStyle = '#f3ead8'; g.fillRect(0, 0, w, w); const k = 7.2, ox = 256 - cx * k, oz = 256, R = (x0, z0, ww, dd, c) => { g.fillStyle = c; g.fillRect(ox + x0 * k, oz + z0 * k, ww * k, dd * k); };
      R(-22, -6, 44, 12, '#d9c8ee'); for (const s of [1, -1]) { R(door[0], s > 0 ? 6 : -near, door[1] - door[0], near - 6, '#d9c8ee'); R(cx - half, s > 0 ? near : -far, half * 2, far - near, s > 0 ? '#ffe3a8' : '#bfe9e4'); }
      g.fillStyle = '#2a2219'; g.font = '700 17px Georgia,serif'; g.textAlign = 'center'; g.fillText(WING_COPY.over[0], ox + cx * k, oz + 21 * k); g.fillText('GAMES', ox + (cx - 7) * k, oz - 19 * k); g.fillText('STORE', ox + (cx + 7) * k, oz - 19 * k);
      g.fillStyle = '#e0457f'; g.beginPath(); g.arc(ox + (x - LX) * k, oz + (z - LZ) * k, 7, 0, 7); g.fill(); g.font = '700 15px Georgia,serif'; g.fillStyle = '#2a2219'; g.fillText(WING_COPY.here, 256, 28);
      g.font = '12px Georgia,serif'; g.textAlign = 'left'; WING_COPY.directory.forEach((n, i) => g.fillText(n, 14 + (i % 3) * 170, 470 + Math.floor(i / 3) * 15)); });
    const board = add(new T.PlaneGeometry(1.25, 1.25), new T.MeshBasicMaterial({ map: t }), 0, 1.5, .08, g0); board.rotation.x = -.35; add(new T.BoxGeometry(1.35, 1.35, .06), darkM, 0, 1.49, .03, g0).rotation.x = -.35; solid(x, z, .9, .9); };

  // ================= south: the food court =================
  const tile = tex(128, 128, g => { for (let i = 0; i < 4; i++) { g.fillStyle = (i % 2) ^ (i > 1) ? '#e9e1d3' : '#58b7ae'; g.fillRect((i % 2) * 64, (i > 1) * 64, 64, 64); } g.strokeStyle = '#0002'; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64); }, 14, 10);
  const F = shell(1, new T.MeshStandardMaterial({ map: tile, roughness: .45 }), mat('#3a2a20'));
  // four stalls along the far wall: a counter, a dark kitchen, a menu board still lit, a name
  WING_COPY.food.forEach((name, i) => { const x = CX - 10.5 + i * 7, col = NEON[(i + 1) % 6];
    B(x, .52, F.z(far - 1.5), 6, 1.04, .8, mat(['#e0457f', '#f3c56b', '#3fc7c0', '#8a5fd0'][i], { roughness: .5 }), true); B(x, 1.07, F.z(far - 1.5), 6.1, .06, .9, steel);
    add(new T.PlaneGeometry(6.4, h - .2), darkM, x, h / 2, F.z(far - .12)).rotation.y = Math.PI;
    const menu = tex(256, 64, (g, w, hh) => { g.fillStyle = '#fff6e0'; g.fillRect(0, 0, w, hh); for (let k = 0; k < 3; k++) { g.fillStyle = ['#e0457f', '#f3a53b', '#3f8fc7'][(k + i) % 3]; g.fillRect(8 + k * 84, 6, 72, 26); g.fillStyle = '#2a2219'; for (let r = 0; r < 3; r++) g.fillRect(8 + k * 84, 38 + r * 8, 40 + ((k * 7 + r * 13 + i * 5) % 30), 3); } });
    add(new T.PlaneGeometry(5.2, 1.1), new T.MeshBasicMaterial({ map: menu }), x, 2.75, F.z(far - .2)).rotation.y = Math.PI;
    sign(name, x, 3.75, F.z(far - .22), Math.PI, col, 4.6, .62);
    for (let k = 0; k < 4; k++) add(new T.BoxGeometry(.3 + (k % 2) * .12, .14 + (k % 3) * .08, .24), mat(NEON[(k + i) % 6], { roughness: .5 }), x - 2.2 + k * 1.3 + ((i + k) % 2) * .3, 1.2 + (k % 3) * .04, F.z(far - 1.45)); });   // left on the counter
  // tables bolted to the floor, four seats each: instanced so sixty pieces cost three draws
  { const spots = []; for (const dx of [-10, -5, 5, 10]) for (const dz of [14, 19, 24]) spots.push([CX + dx, F.z(dz)]);
    const top = new T.InstancedMesh(new T.CylinderGeometry(.62, .62, .05, 20), mat('#f6efe2', { roughness: .4 }), spots.length), post = new T.InstancedMesh(new T.CylinderGeometry(.06, .22, .74, 10), steel, spots.length), seat = new T.InstancedMesh(new T.CylinderGeometry(.21, .19, .07, 14), mat('#e0457f', { roughness: .5 }), spots.length * 4), M = new T.Matrix4();
    spots.forEach(([x, z], i) => { top.setMatrixAt(i, M.makeTranslation(x, .76, z)); post.setMatrixAt(i, M.makeTranslation(x, .37, z)); for (let k = 0; k < 4; k++) seat.setMatrixAt(i * 4 + k, M.makeTranslation(x + Math.cos(k * Math.PI / 2 + .78) * .98, .46, z + Math.sin(k * Math.PI / 2 + .78) * .98)); solid(x, z, 1.1, 1.1);
      if (i % 3 !== 1) { add(new T.BoxGeometry(.42, .02, .3), mat('#b5552f', { roughness: .6 }), x + .1, .8, z - .12).rotation.y = i; add(new T.CylinderGeometry(.045, .035, .13, 10), mat(NEON[i % 6]), x + .2, .86, z - .1); } });   // a tray and a cup, left
    scene.add(top, post, seat); }
  // the middle of the court: a planter with a palm, and a bench round it
  const palm = (x, z, hh = 3.1) => { const g0 = new T.Group(); g0.position.set(x, 0, z); scene.add(g0); const leafM = mat('#3f8f5a', { roughness: .7, side: T.DoubleSide });
    add(new T.CylinderGeometry(.09, .14, hh, 8), mat('#6a4a32'), 0, hh / 2 + .5, 0, g0);
    for (let i = 0; i < 9; i++) { const l = add(new T.SphereGeometry(1, 8, 6), leafM, 0, hh + .5, 0, g0); l.scale.set(.16, .04, 1.05); l.rotation.set(-.5 - (i % 3) * .22, i * .7, 0); l.translateZ(.95); }
    return g0; };
  add(new T.CylinderGeometry(1.5, 1.6, .5, 28), cream, CX, .25, F.z(19)); add(new T.CylinderGeometry(1.25, 1.25, .08, 28), mat('#3b2a22'), CX, .5, F.z(19)); add(new T.TorusGeometry(1.95, .16, 8, 32), wood, CX, .44, F.z(19)).rotation.x = Math.PI / 2; solid(CX, F.z(19), 4.1, 4.1);
  const palms = [palm(CX, F.z(19)), palm(CX - 12.6, F.z(11.4), 2.4), palm(CX + 12.6, F.z(11.4), 2.4)]; solid(CX - 12.6, F.z(11.4), .8, .8); solid(CX + 12.6, F.z(11.4), .8, .8);
  for (const e of [-1, 1]) add(new T.CylinderGeometry(.42, .34, .5, 14), cream, CX + e * 12.6, .25, F.z(11.4));
  // a skylight with daylight in it, on a floor that has no sky; a mobile turning under it
  { const sky = tex(128, 128, g => { g.fillStyle = '#eaf6ff'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#8fa3b3'; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 128); g.moveTo(0, i * 32); g.lineTo(128, i * 32); g.stroke(); } });
    add(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ map: sky }), CX, h - .02, F.z(19)).rotation.x = Math.PI / 2; }
  const mobile = new T.Group(); mobile.position.set(CX, h - .1, F.z(19)); scene.add(mobile);
  [[T.ConeGeometry, [.28, .5, 3]], [T.SphereGeometry, [.24, 12, 8]], [T.TorusGeometry, [.24, .08, 8, 16]], [T.BoxGeometry, [.36, .36, .36]], [T.ConeGeometry, [.24, .44, 4]], [T.SphereGeometry, [.19, 12, 8]]].forEach(([G, a], i) => { const r = 1.1 + (i % 3) * .75, an = i * 1.05, drop = .7 + (i % 4) * .3;
    add(new T.CylinderGeometry(.008, .008, drop, 4), steel, Math.cos(an) * r, -drop / 2, Math.sin(an) * r, mobile); add(new G(...a), mat(NEON[i], { roughness: .4 }), Math.cos(an) * r, -drop - .2, Math.sin(an) * r, mobile); });
  // bins, gumball machines, a wall of zigzag stripes
  const bin = (x, z, ry) => { const g0 = new T.Group(); g0.position.set(x, 0, z); g0.rotation.y = ry; scene.add(g0); add(new T.BoxGeometry(.6, 1.05, .6), mat('#6a4a32', { roughness: .6 }), 0, .525, 0, g0); add(new T.BoxGeometry(.44, .2, .02), darkM, 0, .82, .31, g0);
    add(new T.PlaneGeometry(.4, .1), new T.MeshBasicMaterial({ map: tex(128, 32, g => { g.fillStyle = '#efe6da'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#2a2219'; g.font = '700 19px Georgia,serif'; g.textAlign = 'center'; g.fillText(WING_COPY.bin, 64, 23); }) }), 0, .63, .306, g0); solid(x, z, .7, .7); };
  bin(CX - 7.5, F.z(11), 0); bin(CX + 7.5, F.z(11), 0); bin(CX - 13.4, F.z(21), Math.PI / 2); bin(CX + 13.4, F.z(21), -Math.PI / 2);
  const gumball = (x, z, col) => { add(new T.CylinderGeometry(.05, .16, .8, 8), steel, x, .4, z); add(new T.BoxGeometry(.26, .22, .26), mat('#c9302c', { roughness: .4 }), x, .9, z); add(new T.SphereGeometry(.2, 14, 10), new T.MeshStandardMaterial({ color: col, transparent: true, opacity: .75, roughness: .1 }), x, 1.18, z); };
  [NEON[0], NEON[2], NEON[1]].forEach((c, i) => gumball(CX + 13.5, F.z(14.5 + i * .55), c)); solid(CX + 13.5, F.z(15.05), .5, 1.7);
  { const zig = tex(256, 128, (g, w, hh) => { g.fillStyle = '#f3ead8'; g.fillRect(0, 0, w, hh); [['#3fc7c0', 30], ['#e0457f', 62], ['#f3c56b', 94]].forEach(([c, y]) => { g.strokeStyle = c; g.lineWidth = 13; g.beginPath(); for (let x = -16; x <= w + 16; x += 32) g.lineTo(x, y + ((x / 32) % 2 ? -11 : 11)); g.stroke(); }); }, 4, 1);
    const m = add(new T.PlaneGeometry(far - near - 1, 1.9), new T.MeshBasicMaterial({ map: zig }), CX - half + .12, 2.5, F.zr); m.rotation.y = Math.PI / 2; }
  directory(LX + cx + 3.4, F.z(11.6), Math.PI);

  // ================= north: the arcade, and the department store =================
  const neonCarpet = tex(128, 128, g => { g.fillStyle = '#17132a'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 22; i++) { g.strokeStyle = NEON[i % 6]; g.lineWidth = 2.5; g.beginPath(); const x = (i * 47) % 128, y = (i * 71) % 128; if (i % 2) g.arc(x, y, 5 + (i % 4) * 2, 0, 4); else { g.moveTo(x, y); g.lineTo(x + 9, y + 5); g.lineTo(x + 2, y + 12); } g.stroke(); } }, 9, 7);
  const N = shell(-1, new T.MeshStandardMaterial({ map: neonCarpet, roughness: 1 }), mat('#17131c'));
  // cabinets: two rows back to back, screens still running their attract loops
  const screens = Array.from({ length: 5 }, (_, k) => { const t = tex(32, 32, g => { g.fillStyle = '#05060c'; g.fillRect(0, 0, 32, 32); for (let i = 0; i < 46; i++) { g.fillStyle = NEON[Math.floor(rnd() * 6)]; const s = 1 + Math.floor(rnd() * 3); g.fillRect(Math.floor(rnd() * 16) * 2, Math.floor(rnd() * 16) * 2, s * 2, 2); } g.fillStyle = '#fff'; g.fillRect(14, 26 - k * 2, 4, 2); }); t.magFilter = T.NearestFilter; return new T.MeshBasicMaterial({ map: t }); });
  const cabinets = [];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) for (const f of [-1, 1]) { const x = CX - 12.2 + i * 2.2, z = N.z(15.5 + r * 8) + f * .5, body = mat(['#2b2350', '#4a1f45', '#1f3a4a', '#3a2a1f'][(i + r) % 4], { roughness: .5 });
    add(new T.BoxGeometry(.82, 1.85, .9), body, x, .925, z); const scr = add(new T.PlaneGeometry(.6, .5), screens[(i + r * 2 + (f > 0)) % 5].clone(), x, 1.3, z + f * .455); scr.rotation.y = f > 0 ? 0 : Math.PI; scr.rotation.x = f > 0 ? -.18 : .18;
    add(new T.BoxGeometry(.82, .22, .06), glowM(NEON[(i * 2 + r + (f > 0)) % 6], 1.4), x, 1.76, z + f * .46); add(new T.BoxGeometry(.8, .08, .3), darkM, x, .98, z + f * .55); add(new T.SphereGeometry(.035, 8, 6), mat('#e0457f'), x - .15, 1.06, z + f * .6); cabinets.push(scr); }
  for (let r = 0; r < 2; r++) solid(CX - 7.8, N.z(15.5 + r * 8), 9.8, 2.1);
  sign(WING_COPY.arcade, CX - 7.5, 3.6, N.z(far - .15), 0, NEON[0], 5, .8);
  // the prize counter along the west wall: glass, and things nobody won
  B(CX - half + .7, .5, N.z(20), 1, 1, 9, mat('#2b2350', { roughness: .4 }), true); add(new T.BoxGeometry(1.02, .5, 9), new T.MeshStandardMaterial({ color: '#bfe9ff', transparent: true, opacity: .25, roughness: .1 }), CX - half + .7, 1.25, N.z(20));
  for (let i = 0; i < 16; i++) add(new T.SphereGeometry(.13 + (i % 3) * .04, 10, 8), mat(NEON[i % 6], { roughness: .9 }), CX - half + .6 + (i % 2) * .22, 1.16 + (i % 2) * .02, N.z(20) - 4 + i * .53);
  // a line of floor lamps between the arcade and the store, and the store's front along the far wall, east half
  const sx = CX + 7, sw = 12, glass = new T.MeshStandardMaterial({ color: '#0b0e16', metalness: .85, roughness: .12 });
  add(new T.PlaneGeometry(sw, 3.1), glass, sx, 1.75, N.z(far - .14)); for (let i = 0; i <= 4; i++) add(new T.BoxGeometry(.1, 3.3, .12), steel, sx - sw / 2 + i * sw / 4, 1.75, N.z(far - .2)); add(new T.BoxGeometry(sw + .2, .12, .14), steel, sx, 3.36, N.z(far - .2)); add(new T.BoxGeometry(sw + .2, .2, .3), steel, sx, .1, N.z(far - .25));
  sign(WING_COPY.store, sx, 3.85, N.z(far - .15), 0, '#fff0d8', 7.5, .72);
  const mannequins = []; for (let i = 0; i < 5; i++) { const g0 = new T.Group(); g0.position.set(sx - 4.4 + i * 2.2, 0, N.z(far - .75)); scene.add(g0); const m = mat('#d9d2c8', { roughness: .6, emissive: '#fff0d8', emissiveIntensity: .12 });
    add(new T.CylinderGeometry(.2, .2, .1, 12), m, 0, .25, 0, g0); add(new T.CylinderGeometry(.13, .1, .85, 10), m, 0, .72, 0, g0); add(new T.CylinderGeometry(.21, .14, .6, 10), m, 0, 1.45, 0, g0); add(new T.SphereGeometry(.12, 12, 10), m, 0, 1.92, 0, g0).scale.y = 1.2;
    add(new T.ConeGeometry(.34, .7, 12, 1, true), mat(NEON[i], { roughness: .7, side: T.DoubleSide }), 0, .92, 0, g0); g0.rotation.y = (i - 2) * .22; mannequins.push(g0); }
  solid(sx, N.z(far - .6), sw, 1.2);
  // a coin ride that still rocks: a small rocket on a spring base
  const ride = new T.Group(); ride.position.set(CX + 5.5, 0, N.z(14)); scene.add(ride); add(new T.BoxGeometry(1.3, .3, .8), mat('#2b6cb0', { roughness: .4 }), 0, .15, 0, ride); add(new T.BoxGeometry(.2, .6, .2), steel, .75, .45, .25, ride);
  const rocket = new T.Group(); rocket.position.y = .75; ride.add(rocket); { const red = mat('#e0457f', { roughness: .35 }), b = add(new T.CylinderGeometry(.3, .3, 1.1, 14), cream, 0, 0, 0, rocket); b.rotation.z = Math.PI / 2; const n = add(new T.ConeGeometry(.3, .5, 14), red, -.8, 0, 0, rocket); n.rotation.z = Math.PI / 2;
    for (const k of [0, 1, 2]) { const f = add(new T.BoxGeometry(.34, .3, .04), red, .5, 0, 0, rocket); f.rotation.x = k * 2.094; f.translateY(.32); } add(new T.BoxGeometry(.4, .12, .3), mat('#3b2a22'), -.05, .3, 0, rocket); }
  solid(CX + 5.5, N.z(14), 1.5, 1);
  // a photo booth with its curtain half drawn
  { const x = CX + half - .75, z = N.z(19); B(x, 1.05, z, 1.3, 2.1, 1.9, mat('#3a2a44', { roughness: .5 }), true); add(new T.BoxGeometry(.06, 1.5, .85), mat('#8a1f3c', { roughness: .9 }), x - .67, 1.1, z + .4); add(new T.BoxGeometry(.02, 1.5, .8), new T.MeshBasicMaterial({ color: '#05060c' }), x - .66, 1.1, z - .45);
    sign(WING_COPY.booth, x - .67, 2.35, z, -Math.PI / 2, NEON[2], 1.8, .34); add(new T.BoxGeometry(.04, .3, .22), glowM('#fff0d8', 1.2), x - .67, 1.5, z - .98); }
  const npalm = [palm(CX + 12.6, N.z(11.4), 2.4), palm(CX - 12.6, N.z(11.4), 2.4)]; for (const p of npalm) { add(new T.CylinderGeometry(.42, .34, .5, 14), cream, p.position.x, .25, p.position.z); solid(p.position.x, p.position.z, .8, .8); }
  for (let i = 0; i < 2; i++) { const x = CX + 1.5 + i * 7, z = N.z(22); B(x, .22, z, 2.4, .08, .6, wood, true); for (const e of [-1, 1]) add(new T.BoxGeometry(.08, .22, .5), steel, x + e * 1, .11, z); }   // two benches facing the store
  directory(LX + cx + 3.4, N.z(11.6), 0);

  // one lamp per wing, lit only while you are down here
  const lights = [new T.PointLight('#f2f8ff', 0, 30, 1.2), new T.PointLight('#c79cff', 0, 30, 1.2)]; lights[0].position.set(CX, h - .6, F.z(19)); lights[1].position.set(CX - 3, h - .8, N.z(19)); scene.add(...lights);
  return { lights, cabinets, mobile, rocket,
    update(on, time, quiet) { for (const l of lights) l.visible = on; if (!on) return; lights[0].intensity = 34; lights[1].intensity = 26;
      if (quiet) return; mobile.rotation.y = time * .12; rocket.rotation.z = Math.sin(time * 1.7) * .09; rocket.position.x = Math.sin(time * 1.7) * .05;
      const k = Math.floor(time * 3) % cabinets.length; cabinets[k].material.color.setScalar(.55 + .45 * Math.abs(Math.sin(time * 23))); } };
}
