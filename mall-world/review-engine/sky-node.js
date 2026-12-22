// sky-node.js — Sky Node · 45F [ph name, for Astra]: a gallery treated as a ship, 200 m over a night city.
// Inspired by YOSHIROTTEN's BEYOND EARTH at TOKYO NODE (45F, Toranomon Hills Station Tower). Every piece is our own:
// the lift and its floor display, the lobby over the city, the panel wall, the control room (sky-console.js), the banded
// orb, the red corridor of auras (sky-art.js), the window, and the city below (sky-city.js).
// Built once, on the first visit. Coordinates are local to the floor (metres; you arrive in the lift at z 3.4 and the
// rooms run toward -z; the floor is y 0 and the street is y -200).
import * as T from 'three';
import { makeKit, boxAt, bar, canvasTex, noise, glowTex, seeded, smooth } from './sky-kit.js?v=2';
import { buildCity } from './sky-city.js?v=3';
import { buildControlRoom } from './sky-console.js?v=3';
import { buildPanelWall, buildOrb, buildAuras } from './sky-art.js?v=2';

export const ROOMS = [   // [ph] room names
  { name: 'LIFT', z0: 4.6, z1: 2.0, w: 2.2, h: 2.6 },
  { name: '45F LOBBY', z0: 2.0, z1: -14, w: 20, h: 4.4 },
  { name: 'PANEL WALL', z0: -14, z1: -44, w: 18, h: 9 },
  { name: 'CONTROL ROOM', z0: -44, z1: -78, w: 24, h: 8.2 },
  { name: 'ORB', z0: -78, z1: -100, w: 20, h: 9.5 },
  { name: 'RED CORRIDOR', z0: -100, z1: -134, w: 6, h: 5 },
  { name: 'THE WINDOW', z0: -134, z1: -150, w: 18, h: 5.2 },
];
export const roomAt = (z, x = 0) => { if (z > 2.05 && Math.abs(x) < 1.2) return 0; for (let i = 1; i < ROOMS.length; i++) if (z <= ROOMS[i].z0 + (i === 1 ? 3 : 0) && z > ROOMS[i].z1) return i; return z > 0 ? 1 : ROOMS.length - 1; };
export const ARRIVAL = [0, 3.5];
export const BOUNDS = { minX: -12.6, maxX: 12.6, minZ: -150.6, maxZ: 4.7 };
export const FLOORS = 45;

function brushedTex(rnd) { return canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#9da3a9'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '30,30,35'},${rnd() * .09})`; x.fillRect(0, rnd() * h, w, 1); } noise(x, w, h, 900, .05); }); }
function displayTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const draw = (floor, moving, arrived) => {
    const g = x.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#0b1a5e'); g.addColorStop(1, '#06113d'); x.fillStyle = g; x.fillRect(0, 0, 256, 160);
    x.strokeStyle = '#3f6cff'; x.lineWidth = 3; x.strokeRect(5, 5, 246, 150);
    x.fillStyle = '#eaf2ff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (moving) { x.beginPath(); x.moveTo(42, 40); x.lineTo(64, 66); x.lineTo(52, 66); x.lineTo(52, 104); x.lineTo(32, 104); x.lineTo(32, 66); x.lineTo(20, 66); x.closePath(); x.fill(); }
    x.font = 'bold 92px ui-monospace, Menlo, monospace'; x.fillText(String(floor), 160, 76);
    x.font = 'bold 18px ui-monospace, Menlo, monospace'; x.fillStyle = '#9fc0ff';
    x.fillText(arrived ? 'SKY NODE · 45F' : 'NEXT  45F', 128, 138);   // [ph]
    t.needsUpdate = true;
  };
  draw(1, false, false); return { t, draw };
}
function carPanelTex() {   // the car's button panel: generic floors, 45 lit
  return canvasTex(128, 512, (x, w, h) => {
    x.fillStyle = '#a9afb5'; x.fillRect(0, 0, w, h); x.strokeStyle = '#555'; x.lineWidth = 2; x.strokeRect(4, 4, w - 8, h - 8);
    x.font = 'bold 15px ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const fl = ['B1', '1', '2', '3', '4', '5', '30', '31', '32', '33', '40', '41', '42', '43', '44', '45'];
    fl.forEach((f, i) => { const cx = 36 + (i % 2) * 56, cy = 470 - Math.floor(i / 2) * 50; x.fillStyle = f === '45' ? '#ffd27a' : '#3b4046'; x.beginPath(); x.arc(cx, cy, 17, 0, 6.283); x.fill(); x.fillStyle = f === '45' ? '#3a2400' : '#e9edf2'; x.fillText(f, cx, cy + 1); });
    x.fillStyle = '#222'; x.fillRect(24, 30, 80, 46); x.fillStyle = '#7fa8ff'; x.font = 'bold 22px ui-monospace, monospace'; x.fillText('45', w / 2, 54);
  });
}
function signTex() {   // [ph] wording for Astra; the credit line is the real one
  return canvasTex(1024, 640, (x, w, h) => {
    x.fillStyle = '#07080d'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#eef2ff'; x.font = '200 190px Helvetica, Arial, sans-serif'; x.fillText('45F', w / 2, 170);
    x.font = '600 70px Helvetica, Arial, sans-serif'; x.fillStyle = '#ffffff'; x.fillText('SKY NODE', w / 2, 330);
    x.font = '28px ui-monospace, Menlo, monospace'; x.fillStyle = '#8fa6ff'; x.fillText('200 M · SIGNAL · LIGHT · CITY', w / 2, 410);
    const g = x.createLinearGradient(160, 0, w - 160, 0); for (const [o, c] of [[0, '#2f6bff'], [.25, '#2bff7a'], [.5, '#ffe23a'], [.75, '#ff2a3c'], [1, '#ff8a1e']]) g.addColorStop(o, c); x.fillStyle = g; x.fillRect(160, 452, w - 320, 4);
    x.fillStyle = '#c9cfe0'; x.font = 'italic 34px Georgia, serif'; x.fillText('Inspired by YOSHIROTTEN’s BEYOND EARTH', w / 2, 520); x.fillText('at TOKYO NODE', w / 2, 568);
  });
}
function cardFaceTex() { return canvasTex(256, 320, (x, w, h) => { x.fillStyle = '#0a0b12'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6f86ff'; x.lineWidth = 3; x.strokeRect(10, 10, w - 20, h - 20); ['#2f6bff', '#2bff7a', '#ffe23a', '#ff2a3c', '#ff8a1e'].forEach((c, i) => { x.strokeStyle = c; x.lineWidth = 3; x.beginPath(); x.ellipse(w / 2, h / 2, 40 + i * 14, 18 + i * 9, i * .5, 0, 6.283); x.stroke(); }); }); }

export function buildSkyNode({ renderer, q = 1 }) {
  const hi = q > .5, rnd = seeded(20261223), group = new T.Group(); group.name = 'sky-node';
  const colliders = [], interact = [], proxies = [];
  const shared = { uTime: { value: 0 }, uMotion: { value: 1 } };
  const solid = (minX, maxX, minZ, maxZ) => { const c = { minX, maxX, minZ, maxZ }; colliders.push(c); return c; };

  // An environment of our own for the steel, glass, foil and gloss: red walls, a blue strip, magenta, a white slit.
  // Two of them: a cool night one for the lobby, the glass and the window, and a warm one for the control room, whose
  // steel and foil should catch red walls, a warm soft light overhead, and copper and violet where the light hits.
  const makeEnv = (box, panels) => {
    try {
      const es = new T.Scene();
      es.add(new T.Mesh(new T.BoxGeometry(24, 9, 24), new T.MeshBasicMaterial({ color: box, side: T.BackSide })));
      for (const [c, k, x, y, z, w, h, d] of panels) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); es.add(m); }
      const pm = new T.PMREMGenerator(renderer), t = pm.fromScene(es, .02).texture; pm.dispose(); es.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
    } catch { return null; }
  };
  const env = makeEnv('#05040a', [['#ff2414', 1.8, -11.9, 3, 0, .1, 6, 20], ['#ff3a20', 1.6, 11.9, 3, 0, .1, 6, 20], ['#2f5cff', 2.6, 0, 4.4, -4, 18, .1, 3], ['#ff3a24', 1.6, 0, 4.4, 5, 14, .1, 3], ['#e8ecff', 1.6, 0, 2.5, -11.9, 10, .4, .1], ['#3a8cff', 1.2, 0, 2, 11.9, 12, 4, .1], ['#9a6cff', 1.2, 0, -4.4, 0, 16, .1, 16]]);
  const envWarm = makeEnv('#3a1a16', [['#ff2a1a', 2.4, -11.9, 3, 0, .1, 8, 24], ['#ff3a20', 2.2, 11.9, 3, 0, .1, 8, 24], ['#ff3424', 2, 0, 3, -11.9, 24, 8, .1], ['#ff4a2a', 1.8, 0, 3, 11.9, 24, 8, .1],
    ['#ffe6d0', 3.2, 0, 4.45, 0, 12, .1, 8], ['#ff9a4a', 2.4, -6, 4.45, -6, 6, .1, 4], ['#b07cff', 2.2, 6, 4.45, 5, 6, .1, 4], ['#e8eef8', 2.6, 0, 1.6, -11.85, 14, 1.4, .1], ['#5a1a14', 1, 0, -4.45, 0, 24, .1, 24]]);
  // the foil's own: a dark room with red walls and many small, very bright spots, so each facet either catches a glint
  // or goes dark, plus a copper and a violet band low down
  const glints = []; for (let i = 0; i < 40; i++) { const a = i * 2.4, e = (i % 5) / 5; glints.push(['#ffffff', 6 + (i % 3) * 2, Math.cos(a) * 11.5, -3 + e * 7.4, Math.sin(a) * 11.5, .7, .5, .7]); }
  const envFoil = makeEnv('#3a3944', [['#ff2a1a', 1.6, -11.9, 1, 0, .1, 4, 24], ['#ff3a20', 1.6, 11.9, 1, 0, .1, 4, 24], ['#fff2e6', 3, 0, 4.45, 0, 4, .1, 3],
    ['#ff8a30', 2.6, 0, -1.5, 11.9, 16, .8, .1], ['#9a5aff', 2.6, 0, -1.5, -11.9, 16, .8, .1], ...glints]);

  const loader = new T.TextureLoader(), scans = {};
  const scan = (name, kind, srgb, rx, ry) => { const key = name + kind; scans[key] ??= loader.load(new URL(`../assets/polyhaven/tex/${name}/${kind}.jpg`, import.meta.url).href, t => { t.needsUpdate = true; }); const t = scans[key].clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); if (srgb) t.colorSpace = T.SRGBColorSpace; scans[key].userData.clones = (scans[key].userData.clones || []).concat(t); return t; };
  const floorGloss = (color, map, nor, op, e = env) => new T.MeshStandardMaterial({ color, map, roughness: .14, metalness: .1, envMap: e, envMapIntensity: .2, normalMap: nor, normalScale: new T.Vector2(.15, .15), transparent: true, opacity: op });

  // ---------- material roles ----------
  const M = {
    blackFrame: new T.MeshStandardMaterial({ color: '#08080a', roughness: .5, metalness: .2, envMap: env, envMapIntensity: .3 }),
    steel: new T.MeshStandardMaterial({ color: '#b4bac0', roughness: .4, metalness: .45, envMap: env, envMapIntensity: .7 }),
    chrome: new T.MeshStandardMaterial({ color: '#d7dade', roughness: .18, metalness: 1, envMap: env, envMapIntensity: 1.1 }),
    lightbox: new T.MeshStandardMaterial({ color: '#fff4e2', emissive: '#fff0d8', emissiveIntensity: 1.6, roughness: .6 }),
    wallDark: new T.MeshStandardMaterial({ color: '#1e202c', roughness: .8, emissive: '#06070f', emissiveIntensity: 1 }),
    wallNavy: new T.MeshStandardMaterial({ color: '#0a0c1c', roughness: .8, emissive: '#05061a', emissiveIntensity: .6 }),
    wallRed: new T.MeshStandardMaterial({ color: '#b3170f', roughness: .85, emissive: '#6a0806', emissiveIntensity: .55 }),
    wallVivid: new T.MeshStandardMaterial({ color: '#e2371a', roughness: .8, emissive: '#8a1606', emissiveIntensity: .7 }),
    ceiling: new T.MeshStandardMaterial({ color: '#08080c', roughness: .95 }),
    slat: new T.MeshStandardMaterial({ color: '#d4ccc6', roughness: .65, emissive: '#4a1610', emissiveIntensity: .55 }),
    stripRed: new T.MeshBasicMaterial({ color: new T.Color('#ff2a2a').multiplyScalar(1.6), toneMapped: false }),
    stripBlue: new T.MeshBasicMaterial({ color: new T.Color('#3a5cff').multiplyScalar(1.8), toneMapped: false }),
    stripWhite: new T.MeshBasicMaterial({ color: new T.Color('#e8eeff').multiplyScalar(1.5), toneMapped: false }),
    stripWarm: new T.MeshBasicMaterial({ color: new T.Color('#ffa060').multiplyScalar(1.5), toneMapped: false }),
    glass: new T.MeshPhysicalMaterial({ color: '#8a96bc', roughness: .04, metalness: 0, transparent: true, opacity: .05, envMap: env, envMapIntensity: .3, depthWrite: false, side: T.DoubleSide }),
    mullion: new T.MeshStandardMaterial({ color: '#1a1c22', roughness: .4, metalness: .7, envMap: env, envMapIntensity: .6 }),
    floorBlack: floorGloss('#06060a', null, scan('marble_01', 'nor', false, 10, 10), .8, null),
    floorWood: floorGloss('#8a4a32', scan('herringbone_parquet', 'diff', true, 8, 10), scan('herringbone_parquet', 'nor', false, 8, 10), .86),
    floorPale: floorGloss('#c98f74', scan('herringbone_parquet', 'diff', true, 2, 10), scan('herringbone_parquet', 'nor', false, 2, 10), .86),
  };
  M.void = new T.MeshBasicMaterial({ color: '#000000' });
  M.floorWood.roughness = .32; M.floorPale.roughness = .36;
  M.carSteel = new T.MeshStandardMaterial({ map: brushedTex(rnd), roughness: .3, metalness: .85, envMap: env, envMapIntensity: .9 });
  const K = makeKit(group, 'sky');

  // ---------- reflections, cheap: emissive things drawn again upside down under a glossy, see-through floor ----------
  const mirrorGroup = new T.Group(); mirrorGroup.scale.y = -1; mirrorGroup.name = 'sky-reflections'; group.add(mirrorGroup);
  const twins = [];
  const mirror = src => {
    const tw = src.isInstancedMesh ? new T.InstancedMesh(src.geometry, src.material, src.count) : new T.Mesh(src.geometry, src.material);
    if (src.isInstancedMesh) { tw.instanceMatrix = src.instanceMatrix; tw.frustumCulled = false; }
    tw.matrixAutoUpdate = false; tw.renderOrder = -1; tw.name = src.name + '-reflection'; mirrorGroup.add(tw); twins.push([src, tw]); return tw;
  };

  // ---------- the shell: walls, floors, ceilings, cross walls ----------
  const wallMat = [M.carSteel, M.wallDark, M.wallNavy, M.wallRed, M.wallNavy, M.wallVivid, M.wallDark];
  const floorMat = [M.floorBlack, M.floorBlack, M.floorBlack, M.floorWood, M.floorBlack, M.floorPale, M.floorBlack];
  const glassWalls = { 1: [1], 6: [-1, 1] };   // rooms whose side walls are glass: lobby east, both sides of the window room
  ROOMS.forEach((r, i) => {
    if (i === 0) return;
    const half = r.w / 2, zc = (r.z0 + r.z1) / 2, len = r.z0 - r.z1;
    for (const s of [-1, 1]) {
      if (glassWalls[i]?.includes(s)) continue;
      K(wallMat[i], boxAt(s * (half + .1), r.h / 2, zc, .2, r.h, len)); solid(s * half - .15 + (s > 0 ? 0 : -.1), s * half + .15 + (s > 0 ? .1 : 0), r.z1, r.z0);
    }
    K(floorMat[i], new T.PlaneGeometry(r.w, len).rotateX(-Math.PI / 2).translate(0, 0, zc));
    // under the see-through floor: a black tub, so only the reflections show (and not our own facade or the city)
    K(M.void, new T.PlaneGeometry(r.w + .4, len + .4).rotateX(-Math.PI / 2).translate(0, -10.5, zc));
    for (const sx of [-1, 1]) K(M.void, new T.PlaneGeometry(len, 10.6).rotateY(-sx * Math.PI / 2).translate(sx * half, -5.25, zc));
    K(M.void, new T.PlaneGeometry(r.w, 10.6).rotateY(Math.PI).translate(0, -5.25, r.z0)); K(M.void, new T.PlaneGeometry(r.w, 10.6).translate(0, -5.25, r.z1));
    K(M.ceiling, boxAt(0, r.h + .1, zc, r.w + .4, .2, len));
  });
  function crossWall(z, a, b, door, doorH) {
    for (const [i, s] of [[a, 1], [b, -1]]) {
      const r = ROOMS[i], half = r.w / 2, zz = z + s * .1, mat = wallMat[i];
      if (half - door > .01) { K(mat, boxAt(-(half + door) / 2, r.h / 2, zz, half - door, r.h, .2)); K(mat, boxAt((half + door) / 2, r.h / 2, zz, half - door, r.h, .2)); }
      if (r.h - doorH > .01) K(mat, boxAt(0, (r.h + doorH) / 2, zz, door * 2, r.h - doorH, .2));
    }
    const half = Math.max(ROOMS[a].w, ROOMS[b].w) / 2; if (half - door > .01) { solid(-half - .3, -door, z - .22, z + .22); solid(door, half + .3, z - .22, z + .22); }
    if (door < Math.min(ROOMS[a].w, ROOMS[b].w) / 2 - .05) for (const s of [-1, 1]) K(M.blackFrame, boxAt(s * (door + .06), doorH / 2, z, .12, doorH, .46));
    if (door < Math.min(ROOMS[a].w, ROOMS[b].w) / 2 - .05) K(M.blackFrame, boxAt(0, doorH + .06, z, door * 2 + .24, .12, .46));
  }
  crossWall(-14, 1, 2, 2.0, 3.4); crossWall(-44, 2, 3, 2.2, 3.8); crossWall(-78, 3, 4, 1.8, 3.4); crossWall(-100, 4, 5, 3.0, 4.2); crossWall(-134, 5, 6, 3.0, 4.2);

  // ---------- 0 · the lift ----------
  const car = { minX: -1.1, maxX: 1.1, z0: 2.0, z1: 4.5, h: 2.6 };
  K(M.carSteel, boxAt(0, car.h / 2, car.z1 + .05, 2.3, car.h, .1)); solid(-1.3, 1.3, car.z1, car.z1 + .3);
  for (const s of [-1, 1]) { K(M.carSteel, boxAt(s * 1.15, car.h / 2, 3.25, .1, car.h, 2.6)); solid(s > 0 ? 1.1 : -1.4, s > 0 ? 1.4 : -1.1, 2.0, 4.6); }
  K(M.floorBlack, new T.PlaneGeometry(2.2, 2.5).rotateX(-Math.PI / 2).translate(0, 0, 3.25)); K(M.void, new T.PlaneGeometry(2.4, 2.7).rotateX(-Math.PI / 2).translate(0, -10.5, 3.25)); for (const sx of [-1, 1]) K(M.void, new T.PlaneGeometry(2.6, 10.6).rotateY(-sx * Math.PI / 2).translate(sx * 1.1, -5.25, 3.25)); K(M.void, new T.PlaneGeometry(2.2, 10.6).rotateY(Math.PI).translate(0, -5.25, 4.5));
  K(M.steel, boxAt(0, car.h + .05, 3.25, 2.3, .1, 2.6)); K(M.lightbox, new T.PlaneGeometry(1.6, 1.9).rotateX(Math.PI / 2).translate(0, car.h - .01, 3.3));
  K(M.chrome, bar(new T.Vector3(-1.04, .92, 4.42), new T.Vector3(1.04, .92, 4.42), .022, 10));
  for (const s of [-1, 1]) K(M.chrome, bar(new T.Vector3(s * 1.07, .92, 2.5), new T.Vector3(s * 1.07, .92, 4.3), .022, 10));
  K(M.carSteel, boxAt(0, 2.35, 2.1, 2.2, .5, .1));
  const disp = displayTex();
  const display = new T.Mesh(new T.PlaneGeometry(.52, .32), new T.MeshBasicMaterial({ map: disp.t, toneMapped: false })); display.position.set(0, 2.26, 2.16); display.name = 'sky-lift-display'; group.add(display);
  const cpMat = new T.MeshStandardMaterial({ map: carPanelTex(), roughness: .35, metalness: .6, emissive: '#ffffff', emissiveIntensity: .25, envMap: env }); cpMat.emissiveMap = cpMat.map;
  const carPanel = new T.Mesh(new T.PlaneGeometry(.22, .86).rotateY(-Math.PI / 2), cpMat); carPanel.position.set(1.085, 1.25, 2.55); group.add(carPanel);
  // the doors, inside the wall's thickness, and the lobby wall around them
  const doors = [];
  const doorGeo = new T.BoxGeometry(1.1, 2.1, .04);
  for (const s of [-1, 1]) { const d = new T.Mesh(doorGeo, M.carSteel); d.position.set(s * .55, 1.05, 2.05); d.name = 'sky-lift-door'; group.add(d); doors.push({ mesh: d, s }); }
  const doorCollider = solid(-1.1, 1.1, 1.95, 2.15);
  const lob = ROOMS[1];
  K(M.wallDark, boxAt(-(lob.w / 2 + 1.1) / 2, lob.h / 2, 2.05, lob.w / 2 - 1.1, lob.h, .2)); K(M.wallDark, boxAt((lob.w / 2 + 1.1) / 2, lob.h / 2, 2.05, lob.w / 2 - 1.1, lob.h, .2));
  K(M.wallDark, boxAt(0, (lob.h + 2.1) / 2, 2.05, 2.2, lob.h - 2.1, .2));
  solid(-10.3, -1.1, 1.9, 2.25); solid(1.1, 10.3, 1.9, 2.25);
  for (const s of [-1, 1]) K(M.chrome, boxAt(s * 1.16, 1.1, 1.93, .1, 2.2, .08)); K(M.chrome, boxAt(0, 2.16, 1.93, 2.42, .1, .08));
  // two more lift doors along the lobby wall, shut, with their own little displays
  const lanternMat = new T.MeshBasicMaterial({ color: '#203040', toneMapped: false });
  const lantern = new T.Mesh(new T.PlaneGeometry(.5, .14), lanternMat); lantern.position.set(0, 2.42, 1.94); lantern.rotation.y = Math.PI; group.add(lantern);
  for (const x of [-4.8, 4.8]) { K(M.carSteel, boxAt(x, 1.05, 1.93, 2.2, 2.1, .04)); K(M.blackFrame, boxAt(x, 1.05, 1.92, .01, 2.1, .02)); for (const s of [-1, 1]) K(M.chrome, boxAt(x + s * 1.16, 1.1, 1.93, .1, 2.2, .08)); K(M.chrome, boxAt(x, 2.16, 1.93, 2.42, .1, .08)); K(M.stripWhite, new T.PlaneGeometry(.36, .06).rotateY(Math.PI).translate(x, 2.42, 1.935)); }
  interact.push({ id: 'ride', kind: 'ride', label: 'Ride down · Tokyo', x: 0, z: 3.6, reach: 1.15 });   // [ph]

  // ---------- 1 · the lobby: glass to the east over the city, the sign, the floor card ----------
  {
    const r = ROOMS[1], x = r.w / 2;
    K(M.glass, new T.PlaneGeometry(r.z0 - r.z1, r.h).rotateY(-Math.PI / 2).translate(x, r.h / 2, (r.z0 + r.z1) / 2)); solid(x - .05, x + .3, r.z1, r.z0);
    for (let z = r.z0; z >= r.z1 - .01; z -= 2) K(M.mullion, boxAt(x, r.h / 2, z, .12, r.h, .08));
    K(M.mullion, boxAt(x, .05, (r.z0 + r.z1) / 2, .3, .1, r.z0 - r.z1)); K(M.mullion, boxAt(x, r.h - .06, (r.z0 + r.z1) / 2, .2, .12, r.z0 - r.z1));
    for (const xx of [-5, 0, 5]) K(M.stripWhite, new T.PlaneGeometry(.12, 14).rotateX(Math.PI / 2).translate(xx, r.h - .01, -6));
    const sm = new T.MeshStandardMaterial({ map: signTex(), emissive: '#ffffff', emissiveIntensity: .8, roughness: .4 }); sm.emissiveMap = sm.map;
    const sign = new T.Mesh(new T.PlaneGeometry(3.4, 2.125).rotateY(Math.PI / 2), sm); sign.position.set(-r.w / 2 + .03, 2.35, -6); sign.name = 'sky-sign'; group.add(sign);
    K(M.blackFrame, boxAt(-r.w / 2 + .01, 2.35, -6, .04, 2.25, 3.52));
    K(M.blackFrame, boxAt(-6.6, .55, -3.2, .1, 1.1, .1)); K(M.blackFrame, boxAt(-6.6, .02, -3.2, .5, .04, .5));
    const cm = new T.MeshStandardMaterial({ map: cardFaceTex(), roughness: .5, emissive: '#ffffff', emissiveIntensity: .45 }); cm.emissiveMap = cm.map;
    const card = new T.Mesh(new T.PlaneGeometry(.46, .58), cm); card.position.set(-6.6, 1.2, -3.13); card.rotation.x = -.45; group.add(card);
    const proxy = new T.Mesh(new T.BoxGeometry(.6, 1.4, .5)); proxy.position.set(-6.6, .8, -3.2); proxy.visible = false; group.add(proxy); proxies.push(proxy);
    interact.push({ id: 'card', kind: 'card', label: 'Read the floor card', x: -6.6, z: -2.6, reach: 1.4, proxy }); proxy.userData.item = interact.at(-1);
    // a soft wash over each lift door and a pool of light in front of it
    const glow = glowTex(); M.wash = new T.MeshBasicMaterial({ color: '#8fa6ff', map: glow, transparent: true, opacity: .3, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (const x of [-4.8, 0, 4.8]) { K(M.wash, new T.PlaneGeometry(3.2, 2.6).rotateY(Math.PI).translate(x, 3.0, 1.9)); K(M.wash, new T.PlaneGeometry(3, 3).rotateX(-Math.PI / 2).translate(x, .014, .4)); }
    K(M.wash, new T.PlaneGeometry(4.6, 3.2).rotateY(Math.PI / 2).translate(-r.w / 2 + .05, 2.35, -6));
    // light low along the walls, and a low bench by the glass
    K(M.stripBlue, new T.PlaneGeometry(.05, 15.6).rotateX(-Math.PI / 2).translate(-r.w / 2 + .3, .012, -6)); K(M.stripBlue, new T.PlaneGeometry(.05, 15.6).rotateX(-Math.PI / 2).translate(r.w / 2 - .35, .012, -6));
    K(M.stripWhite, new T.PlaneGeometry(8.4, .04).rotateX(-Math.PI / 2).translate(-5.8, .012, 1.75)); K(M.stripWhite, new T.PlaneGeometry(8.4, .04).rotateX(-Math.PI / 2).translate(5.8, .012, 1.75));
    K(M.blackFrame, boxAt(7.6, .23, -7, .55, .46, 3.2)); solid(7.3, 7.9, -8.6, -5.4);
  }

  // ---------- 2 · the panel wall ----------
  const panels = buildPanelWall({ group, K, M, rnd, shared, interact, x: -ROOMS[2].w / 2, z0: ROOMS[2].z0, z1: ROOMS[2].z1, mirror });
  K(M.stripBlue, new T.PlaneGeometry(.04, 29).rotateX(-Math.PI / 2).translate(ROOMS[2].w / 2 - .25, .012, -29));
  K(M.stripWhite, new T.PlaneGeometry(.06, 29).rotateX(Math.PI / 2).translate(2, ROOMS[2].h - .01, -29));

  // ---------- 3 · the control room ----------
  const control = buildControlRoom({ group, K, M, env: envWarm, envFoil, q, rnd, shared, interact, proxies, solid, mirror, room: ROOMS[3] });
  // the slatted ceiling (here, in the corridor and over the window), red and blue light between the slats
  const slats = [];
  for (const [i, gap] of [[3, .42], [5, .4], [6, .4]]) { const r = ROOMS[i]; for (let z = r.z0 - .3; z > r.z1 + .2; z -= gap) slats.push([r.w, r.h - .25, z]); }
  const slatMesh = new T.InstancedMesh(new T.BoxGeometry(1, .22, .07), M.slat, slats.length); slatMesh.name = 'sky-slats';
  slats.forEach(([w, y, z], i) => slatMesh.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(0, y, z), new T.Quaternion(), new T.Vector3(w, 1, 1)))); slatMesh.computeBoundingSphere(); group.add(slatMesh);
  { const r = ROOMS[3]; for (let k = 0; k < 6; k++) K(k % 2 ? M.stripWarm : M.stripRed, new T.PlaneGeometry(.3, r.z0 - r.z1).rotateX(Math.PI / 2).translate(-9 + k * 3.6, r.h - .02, (r.z0 + r.z1) / 2)); }
  for (const i of [5, 6]) { const r = ROOMS[i]; K(M.stripRed, new T.PlaneGeometry(.2, r.z0 - r.z1).rotateX(Math.PI / 2).translate(-1, r.h - .02, (r.z0 + r.z1) / 2)); K(M.stripWhite, new T.PlaneGeometry(.12, r.z0 - r.z1).rotateX(Math.PI / 2).translate(1.2, r.h - .02, (r.z0 + r.z1) / 2)); }

  // ---------- 4 · the orb ----------
  const orbAt = new T.Vector3(0, 4.75, -89.4);
  const orb = buildOrb({ group, center: orbAt, r: 3.5, hi, mirror });
  solid(-2.4, 2.4, orbAt.z - 2.4, orbAt.z + 2.4);
  orb.orb.userData.item = { id: 'orb', kind: 'orb' }; proxies.push(orb.orb);
  interact.push({ id: 'orb', kind: 'orb', label: 'Listen to the orb', x: 0, z: orbAt.z + 3.6, reach: 1.6 });   // [ph]
  K(M.stripBlue, new T.PlaneGeometry(.04, 20).rotateX(-Math.PI / 2).translate(-9.7, .012, -89)); K(M.stripBlue, new T.PlaneGeometry(.04, 20).rotateX(-Math.PI / 2).translate(9.7, .012, -89));

  // ---------- 5 · the red corridor ----------
  const auras = buildAuras({ group, K, M, shared, interact, z0: ROOMS[5].z0, z1: ROOMS[5].z1, half: ROOMS[5].w / 2, rnd, mirror });

  // ---------- 6 · the window ----------
  {
    const r = ROOMS[6], half = r.w / 2, zc = (r.z0 + r.z1) / 2;
    for (const s of [-1, 1]) { K(M.glass, new T.PlaneGeometry(r.z0 - r.z1, r.h).rotateY(s * Math.PI / 2).translate(s * half, r.h / 2, zc)); solid(s > 0 ? half - .05 : -half - .3, s > 0 ? half + .3 : -half + .05, r.z1, r.z0); for (let z = r.z0; z >= r.z1 - .01; z -= 2) K(M.mullion, boxAt(s * half, r.h / 2, z, .12, r.h, .08)); K(M.mullion, boxAt(s * half, .05, zc, .3, .1, r.z0 - r.z1)); }
    K(M.glass, new T.PlaneGeometry(r.w, r.h).translate(0, r.h / 2, r.z1)); solid(-half, half, r.z1 - .3, r.z1 + .05);
    for (let x = -half; x <= half + .01; x += 2.25) K(M.mullion, boxAt(x, r.h / 2, r.z1, .12, r.h, .12));
    K(M.mullion, boxAt(0, .05, r.z1, r.w, .1, .3)); K(M.mullion, boxAt(0, r.h - .06, r.z1, r.w, .12, .2));
    K(M.blackFrame, boxAt(0, .23, -138.6, 3.4, .46, .55)); solid(-1.75, 1.75, -138.9, -138.3);
  }
  const SPOTS = [{ id: 'spot-window', x: 0, z: -148.2, look: [0, -160, -320], label: 'Look down from 45F' }, { id: 'spot-lobby', x: 8.6, z: -10.2, look: [92, 40, -12], label: 'Look across at the tower' }];   // [ph]
  const spotTex = canvasTex(256, 256, (x, w) => { x.strokeStyle = '#a9c0ff'; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, w / 2, 70, 0, 6.283); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(w / 2, w / 2, 88, 0, 6.283); x.stroke(); x.fillStyle = '#a9c0ff'; x.beginPath(); x.arc(w / 2, w / 2, 8, 0, 6.283); x.fill(); });
  const spotMesh = new T.InstancedMesh(new T.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: spotTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#7f9cff', toneMapped: false }), SPOTS.length);
  SPOTS.forEach((s, i) => { spotMesh.setMatrixAt(i, new T.Matrix4().makeTranslation(s.x, .016, s.z)); interact.push({ id: s.id, kind: 'spot', label: s.label, x: s.x, z: s.z, reach: .62, spot: s }); });
  spotMesh.renderOrder = 3; spotMesh.computeBoundingSphere(); group.add(spotMesh);

  // ---------- the city, and our own tower under the floor ----------
  const footprint = { cx: 0, cz: -73, w: 25, d: 156 };
  const envelope = [[-8.9, 8.9, -149.9, 1.9]];
  const city = buildCity({ q, footprint, envelope });
  group.add(city.group);

  // ---------- lights: a small pool that takes the nearest settings as you walk ----------
  const LIGHTS = [['#c8d4ff', 6, 10, 0, 2.4, 3.6], ['#b4c4ff', 22, 16, -3, 3.9, -4], ['#8fa8ff', 14, 13, 6, 3.2, -9], ['#6d7cff', 11, 16, 3, 6, -22], ['#ff6a8a', 8, 14, 2, 5, -37],
    ['#ff3a1c', 30, 18, 0, 6.2, -46.5], ['#ff6a4a', 26, 12, 0, 2.4, -53.4], ['#ffc49a', 20, 10, 0, 7.2, -57.5], ['#ff3a10', 18, 15, 8, 5, -70], ['#ff6a2a', 12, 12, -8, 5, -63],
    ['#4a6dff', 16, 16, 0, 1.6, -82], ['#ff3fd0', 12, 14, 0, 8, -97], ['#ff5a20', 14, 12, 0, 4.2, -107], ['#ff4818', 14, 12, 0, 4.2, -125], ['#9ab0ff', 10, 14, 0, 4.4, -142]]
    .map(([c, i, d, x, y, z]) => ({ color: new T.Color(c), base: new T.Color(c), i, d, p: new T.Vector3(x, y, z), dist: 0 }));
  const lights = Array.from({ length: hi ? 4 : 3 }, () => { const l = new T.PointLight('#ffffff', 0, 12, 1.6); l.name = 'sky-light'; return l; });
  const placeLights = (pl, on = 1, tint = null) => {
    for (const L of LIGHTS) L.dist = L.p.distanceTo(pl);
    const order = [...LIGHTS].sort((a, b) => a.dist - b.dist), k = lights.length;
    lights.forEach((l, i) => { const L = order[i], fade = i === k - 1 ? smooth(0, 3, order[k].dist - L.dist) : 1; l.color.copy(L.color); if (tint && L.p.z < -44 && L.p.z > -78) l.color.lerp(tint.c, tint.k); l.distance = L.d; l.intensity = L.i * fade * on; l.position.copy(L.p).add(group.position); });
  };

  K.finish();

  // ---------- behaviour ----------
  const lift = { state: 'closed', t: 0, floor: 1, open: 0, onChime: null, onFloor: null, onArrive: null, rides: 0 };
  function ride() { lift.state = 'up'; lift.t = 0; lift.floor = 1; lift.open = 0; lift.rides++; disp.draw(1, true, false); lanternMat.color.set('#203040'); }
  function openNow() { lift.state = 'open'; lift.open = 1; lift.floor = FLOORS; disp.draw(FLOORS, false, true); }
  function reopen() { lift.state = 'opening'; lift.t = .55; lift.after = null; }
  function closeAndGo(cb) { lift.state = 'closing'; lift.t = 0; lift.after = cb; }
  const RIDE = 6.4;
  const tintC = { c: new T.Color('#b04aff'), k: 0 };
  const camQ = new T.Quaternion();
  function update(dt, t, { player, speed, quiet, cam }) {
    shared.uTime.value = t; shared.uMotion.value = quiet ? 0 : 1;
    const room = roomAt(player.z, player.x);
    // the lift
    if (lift.state === 'up') {
      lift.t += dt; const k = Math.min(1, lift.t / RIDE), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const f = Math.max(1, Math.min(FLOORS, 1 + Math.floor(e * (FLOORS - 1) + .0001)));
      if (f !== lift.floor) { lift.floor = f; disp.draw(f, true, false); lift.onFloor?.(f); }
      if (k >= 1) { lift.state = 'opening'; lift.t = 0; disp.draw(FLOORS, false, true); lanternMat.color.set('#4dff9a').multiplyScalar(1.6); lift.onChime?.(); }
    } else if (lift.state === 'opening') { lift.t += dt; if (lift.t > .55) { lift.open = Math.min(1, lift.open + dt / 1.3); if (lift.open >= 1) { lift.state = 'open'; lift.onArrive?.(); } } }
    else if (lift.state === 'closing') { lift.open = Math.max(0, lift.open - dt / 1.1); if (lift.open <= 0) { lift.state = 'closed'; const cb = lift.after; lift.after = null; cb?.(); } }
    const e = lift.open * lift.open * (3 - 2 * lift.open);
    for (const d of doors) d.mesh.position.x = d.s * (.55 + e * 1.08);
    if (lift.open > .7) { doorCollider.minX = 1e6; doorCollider.maxX = 1e6 + 1; } else { doorCollider.minX = -1.1; doorCollider.maxX = 1.1; }
    // the works
    panels.update(dt, player, quiet);
    control.update(dt, t, { player, quiet, inRoom: room === 3 || (room === 2 && player.z < -36) || (room === 4 && player.z > -84) });
    control.updateRings(dt, t, quiet, room === 3 ? 1 : 0);
    if (room >= 3 && room <= 5) orb.update(dt, t, player, cam.getWorldQuaternion(camQ), quiet);
    if (room >= 4) auras.update(dt, player);
    city.update(t, quiet);
    spotMesh.material.opacity = .55 + .35 * Math.sin(t * 2.2) * (quiet ? 0 : 1);
    // tuning the rings turns the control room's light violet for a while
    tintC.k = control.tuned * .75;
    placeLights(player, 1, tintC);
    for (const [src, tw] of twins) { if (!src.isInstancedMesh) { tw.matrix.copy(src.matrix); tw.visible = src.visible; } else { tw.count = src.count; tw.instanceColor = src.instanceColor; } }
  }
  update(0, 0, { player: new T.Vector3(...[ARRIVAL[0], 1.6, ARRIVAL[1]]), speed: 0, quiet: true, cam: new T.Object3D() });
  return { group, colliders, interact, proxies, lights, env, panels, control, orb, auras, city, lift, ride, openNow, closeAndGo, spots: SPOTS, placeLights, twins, mirrorGroup, display, doorCollider, update, reopen };
}
