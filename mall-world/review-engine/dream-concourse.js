// The Concourse: a night plaza with an open escalator going down, and the level under it.
// Loosely after the public record of LA's 1970s plaza malls (open escalators from a street plaza,
// brick walkways, escalator bays striped in bright subway tile and mirror, a food court, a lower level
// later turned to parking). Not a copy of any one building. Below the food court, P2 is not parking.
// Every room is one entry in ROOMS: walls, doorways, the YOU ARE HERE board and the minimap all come from it.
import * as T from 'three';
import { EYE } from '@mall/world';
import { material } from '@mall/dream-models';
import { surf } from './dream-surfaces.js?v=look8';
import { dressPools, POOL_H, POOL_ENTRY, inPools } from './dream-poolhall.js?v=look8';

export const PLAZA = [708, -230];   // well south of Mission Beach (x 690, z -22..110)
const HALL = 3.2, H = HALL;   // ceiling height below ground (a room can set its own h)
const BRICK = '#8c3b2e', CREAM = '#e4d6c3';
export const ROOMS = [
  { id: 'bay', name: 'Escalator Bay', x0: 684, x1: 696, z0: -306, z1: -296, floor: BRICK, wall: 'tile' },
  { id: 'north', name: 'Lower Concourse', x0: 686.5, x1: 693.5, z0: -334, z1: -306, floor: BRICK, wall: CREAM, shops: true },
  { id: 'food', name: 'Food Court', x0: 679, x1: 701, z0: -350, z1: -334, floor: '#d9cfc0', wall: CREAM, food: true },
  { id: 'poolway', name: 'To the Pools', x0: 701, x1: 706, z0: -344, z1: -340, floor: '#cfe3df', wall: '#dff0ec', pool: true },
  { id: 'pools', name: 'Poolrooms', x0: 706, x1: 736, z0: -356, z1: -324, floor: '#cfe3df', wall: '#dff0ec', pool: true, h: POOL_H },
  { id: 'south', name: 'Lower Concourse · South', x0: 686.5, x1: 693.5, z0: -366, z1: -350, floor: BRICK, wall: CREAM, shops: true },
  { id: 'service', name: 'Service Corridor', x0: 693.5, x1: 725, z0: -362, z1: -358, floor: '#77746f', wall: '#9c9a94', pipes: true },
  { id: 'ramp', name: 'Ramp to P2', x0: 721, x1: 725, z0: -398, z1: -362, floor: '#5d5b57', wall: '#7d7a74', pipes: true, dim: true },
  { id: 'p2', name: 'P2 · Parking', zone: 'P2 · this is not parking', x0: 705, x1: 737, z0: -424, z1: -398, floor: '#a8935a', wall: '#cdb862', yellow: true },
];
const SHOPS = ['KEY & HEEL', 'PHOTO · 1 HOUR', 'FLOWERS', 'CARDS · GIFTS', 'TRAVEL', 'SHOE SHINE', 'OPTICAL', 'WATCH REPAIR', 'BAKERY', 'NEWS · CANDY'];
const BOUNDS = { x0: 676, x1: 740, z0: -428, z1: -292 };
const SEEN_KEY = 'mw-concourse-v1';
const ROOM_IDS = new Set(ROOMS.map(room => room.id));
export function readConcourseSeen(storage) {
  try {
    // This map is optional. Reject damaged or newer-shaped data without touching any other save.
    const value = JSON.parse((storage ?? globalThis.localStorage).getItem(SEEN_KEY) || '[]');
    return new Set(Array.isArray(value) ? value.filter(id => ROOM_IDS.has(id)) : []);
  } catch { return new Set(); }
}
const BAY_TOP = [PLAZA[0], PLAZA[1] - 3.2], BAY_FOOT = [690, -303.6], NOCLIP = [721, -423.4];

function edges(r) {
  return [{ axis: 'z', at: r.z0, a: r.x0, b: r.x1, side: -1 }, { axis: 'z', at: r.z1, a: r.x0, b: r.x1, side: 1 },
          { axis: 'x', at: r.x0, a: r.z0, b: r.z1, side: -1 }, { axis: 'x', at: r.x1, a: r.z0, b: r.z1, side: 1 }];
}
// A doorway is wherever another room's opposite edge lies on the same line.
function wallRuns(r, e) {
  const holes = [];
  for (const o of ROOMS) if (o !== r) for (const f of edges(o)) {
    if (f.axis !== e.axis || f.side !== -e.side || Math.abs(f.at - e.at) > .01) continue;
    const a = Math.max(e.a, f.a), b = Math.min(e.b, f.b);
    if (b - a > .5) holes.push([a, b]);
  }
  holes.sort((p, q) => p[0] - q[0]);
  const runs = []; let s = e.a;
  for (const [a, b] of holes) { if (a > s) runs.push([s, a]); s = Math.max(s, b); }
  if (e.b > s) runs.push([s, e.b]);
  return runs;
}
const roomAt = (x, z) => ROOMS.find(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);

function tileTexture() {   // bright striped subway tile with mirror bands
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  const bands = ['#f26b3a', '#e83f6f', '#c0409c', '#7b4fc9', '#3f7ad9', '#b9c3cf', '#f2b43a'];
  bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 256 / bands.length, 256, 256 / bands.length + 1); });
  g.strokeStyle = '#ffffff55'; g.lineWidth = 2;
  for (let y = 0; y <= 256; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  for (let y = 0; y < 256; y += 18) for (let x = (y / 18) % 2 ? 0 : 18; x < 256; x += 36) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 18); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 1);
  return t;
}

function drawMap(g, size, { here = null, px = null, pz = null, yaw = 0, seen = null, title = true }) {
  const pad = size * .08, w = BOUNDS.x1 - BOUNDS.x0, d = BOUNDS.z1 - BOUNDS.z0, k = (size - pad * 2) / Math.max(w, d);
  const ox = pad + (size - pad * 2 - w * k) / 2, oz = pad;
  const X = x => ox + (x - BOUNDS.x0) * k, Z = z => oz + (BOUNDS.z1 - z) * k;   // north (toward the plaza) is up
  g.fillStyle = '#1d1b26ee'; g.fillRect(0, 0, size, size);
  for (const r of ROOMS) {
    const known = !seen || seen.has(r.id);
    g.fillStyle = !known ? '#3a364422' : r.id === here ? '#f2b43a' : r.yellow ? '#cdb862aa' : '#d9cfc0aa';
    g.fillRect(X(r.x0), Z(r.z1), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k);
    if (known) { g.strokeStyle = '#2a2530'; g.lineWidth = Math.max(1, size / 260); g.strokeRect(X(r.x0), Z(r.z1), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k); }
    if (title && known) {
      g.fillStyle = '#2a2530'; g.font = `${Math.round(size / 34)}px sans-serif`; g.textAlign = 'center';
      const tall = r.z1 - r.z0 > r.x1 - r.x0;
      g.save(); g.translate(X((r.x0 + r.x1) / 2), Z((r.z0 + r.z1) / 2));
      if (tall && (r.x1 - r.x0) < 8) g.rotate(-Math.PI / 2);
      g.fillText(r.name.toUpperCase(), 0, size / 90); g.restore();
    }
  }
  if (px != null) {
    g.fillStyle = '#ff3b6b'; g.beginPath(); g.arc(X(px), Z(pz), size / 40, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ff3b6b'; g.lineWidth = size / 120; g.beginPath(); g.moveTo(X(px), Z(pz));
    g.lineTo(X(px) - Math.sin(yaw) * size / 14, Z(pz) - Math.cos(yaw) * size / 14); g.stroke();
  }
}

export function mountConcourse({ scene, world, player, morning, camera }) {
  const B = world.box;
  const below = new T.Group(); scene.add(below);
  const meshes = [];
  const add = m => { scene.remove(m); below.add(m); meshes.push(m); return m; };
  const lit = (c, s = .16) => material(c, { emissive: c, emissiveIntensity: s });
  // Scans: brick laid in a herringbone, polished stone in the food court, painted plaster, and bare concrete past EMPLOYEES ONLY.
  const FLOORS = { bay: ['herringbone_parquet', { size: 2, relief: .3, picture: .7 }], north: ['herringbone_parquet', { size: 2, relief: .3, picture: .7 }], south: ['herringbone_parquet', { size: 2, relief: .3, picture: .7 }], food: ['marble_01', { size: 2.8 }], service: ['garage_floor', { size: 3, picture: .7, relief: .35 }], ramp: ['garage_floor', { size: 3, picture: .7, relief: .35 }], p2: ['garage_floor', { size: 3.4, picture: .45, relief: .25 }] };
  const lamps = [];   // the ceiling panels that work: dream-look.js hangs a little light under them
  const panel = new T.MeshBasicMaterial({ color: '#f4f7e8' }), dead = new T.MeshBasicMaterial({ color: '#5d5f58' });
  const tile = new T.MeshStandardMaterial({ map: tileTexture(), roughness: .25, emissive: '#ffffff', emissiveIntensity: .35 }); tile.emissiveMap = tile.map;
  const mirror = new T.MeshStandardMaterial({ color: '#cfd8e6', metalness: .9, roughness: .08, emissive: '#55607a', emissiveIntensity: .35 });
  const steel = material('#8b8f97', { metalness: .6, roughness: .35 }), tread = material('#2b2a30', { metalness: .4 });
  const glass = new T.MeshStandardMaterial({ color: '#9fe7c8', transparent: true, opacity: .28, roughness: .05 });
  const green = new T.MeshBasicMaterial({ color: '#58f2a6' });
  const comb = new T.MeshBasicMaterial({ color: '#f2c43a' });

  // ---- the plaza, on the surface ----
  const [PX, PZ] = PLAZA, granite = surf(lit('#3b3a42', .08), 'concrete_pavement', { size: 3.4 }), planter = lit('#4b4652', .1);
  B(PX, -.02, PZ + 6.5, 34, .04, 21, granite);              // south of the pit
  B(PX, -.02, PZ - 15.5, 34, .04, 3, granite);              // north of the pit
  B(PX - 10.5, -.02, PZ - 9, 13, .04, 10, granite); B(PX + 10.5, -.02, PZ - 9, 13, .04, 10, granite);
  // the pit and its two escalators going down into the green light
  B(PX - 4, -3, PZ - 9, .3, 6, 10, tile); B(PX + 4, -3, PZ - 9, .3, 6, 10, tile); B(PX, -3, PZ - 14, 8, 6, .3, tile);
  B(PX, -6, PZ - 9, 8, .1, 10, lit('#8c3b2e', .1));
  B(PX, -4.3, PZ - 13.8, 3.2, 2.4, .05, green);             // the glass doors at the foot, lit green
  world.batch(() => { for (const s of [-1.1, 1.1]) for (let i = 0; i < 16; i++) {
    const t = i / 15;
    B(PX + s, -t * 6 + .02, PZ - 4.6 - t * 9.2, 1.6, .12, .62, steel);
    B(PX + s, -t * 6 + .085, PZ - 4.32 - t * 9.2, 1.6, .012, .06, comb);   // yellow step edges
  } }, { touch: false });
  for (const s of [-2, 0, 2]) { const rail = B(PX + s, -2.0, PZ - 9.2, .14, .5, 11.2, steel); rail.rotation.x = -Math.atan2(6, 9.2); }
  // glass rails around the pit; the escalator's mouth is roped off, you ride it with the button
  B(PX - 4, .55, PZ - 9, .06, 1.1, 10, glass, true); B(PX + 4, .55, PZ - 9, .06, 1.1, 10, glass, true); B(PX, .55, PZ - 14, 8, 1.1, .06, glass, true);
  B(PX, .45, PZ - 4.05, 8, .9, .06, glass, true); B(PX, .92, PZ - 4.05, 8, .06, .06, steel);
  // a canopy of green glass over the mouth, and lamps
  B(PX, 3.6, PZ - 7, 9, .04, 8, new T.MeshStandardMaterial({ color: '#2f6b55', transparent: true, opacity: .45, roughness: .1 })); for (const s of [-4.3, 4.3]) for (const z of [-3.2, -10.8]) B(PX + s, 1.8, PZ + z, .12, 3.6, .12, steel);
  for (const [x, z] of [[-12, -12], [12, -12], [-12, 10], [12, 10], [0, 14]]) {
    B(PX + x, 2, PZ + z, .14, 4, .14, steel, true);
    const bulb = new T.Mesh(new T.SphereGeometry(.28, 12, 8), new T.MeshBasicMaterial({ color: '#f6efd0' })); bulb.position.set(PX + x, 4.1, PZ + z); scene.add(bulb);
  }
  for (const [x, z] of [[-9, 4], [9, 4], [-9, -15.5], [9, -15.5]]) { B(PX + x, .4, PZ + z, 3.2, .8, 1.4, planter, true); world.plant(PX + x, PZ + z); }
  world.sign('CONCOURSE ↓  SHOPS · FOOD COURT', PX, 4.25, PZ - 3, 0, 6);

  // ---- the level below ----
  const seen = readConcourseSeen();
  const flick = [];
  let shopIndex = 0;
  for (const r of ROOMS) {
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, w = r.x1 - r.x0, d = r.z1 - r.z0;
    const rough = r.pipes, wallMat = r.wall === 'tile' ? tile : r.pool ? lit(r.wall, .07) : surf(lit(r.wall, r.yellow ? .3 : .07), rough ? 'concrete_wall_008' : 'white_plaster_02', { size: rough ? 3.2 : 2.4, relief: rough ? .8 : .45 }), H = r.h ?? HALL;
    const floorMat = lit(r.floor, r.yellow ? .2 : .1); if (FLOORS[r.id]) surf(floorMat, ...FLOORS[r.id]);
    add(B(cx, -.02, cz, w, .04, d, floorMat));
    add(B(cx, H + .05, cz, w, .1, d, lit(r.yellow ? '#d8cf9a' : '#cfcac2', r.dim ? .04 : .12)));
    for (const e of edges(r)) for (const [a, b] of wallRuns(r, e)) {
      const m = (a + b) / 2, len = b - a;
      add(e.axis === 'z' ? B(m, H / 2, e.at, len, H, .2, wallMat, true) : B(e.at, H / 2, m, .2, H, len, wallMat, true));
    }
    if (r.pool) continue;   // dressed by dream-poolhall.js
    // fluorescent panels on a grid; a few flicker, a few are dead
    const step = r.dim ? 8 : r.yellow ? 4 : 4.5;
    world.batch(() => { for (let x = r.x0 + step / 2; x < r.x1; x += step) for (let z = r.z0 + step / 2; z < r.z1; z += step) {
      const roll = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      const off = roll < (r.dim ? .35 : .06), p = add(B(x, H - .01, z, r.yellow ? 1.2 : .7, .04, r.yellow ? .6 : 1.4, off ? dead : panel));
      if (roll > .9) { flick.push(p); world.gathering.pop(); }   // the ones that flicker change their paint, so they stay themselves
      else if (!off && !r.yellow && !r.dim) lamps.push([x, H - .06, z]);
    } }, { touch: false });
    if (r.shops) world.batch(() => {   // shutters down along both long walls
      for (const side of [-1, 1]) for (let z = r.z0 + 3.5; z < r.z1 - 2; z += 6) {
        const x = side < 0 ? r.x0 + .14 : r.x1 - .14, name = SHOPS[shopIndex++ % SHOPS.length];
        add(B(x, 1.25, z, .06, 2.5, 4.6, steel));
        for (let y = .2; y < 2.5; y += .22) add(B(x - side * .04, y, z, .02, .03, 4.6, tread));
        world.sign(name, x - side * .06, 2.8, z, side < 0 ? Math.PI / 2 : -Math.PI / 2, 3.6); add(scene.children.at(-1));
      }
    });
    if (r.food) {
      const top = lit('#e7dccb', .1), seat = lit('#c0409c', .15);
      world.batch(() => { for (let i = 0; i < 6; i++) {
        const x = r.x0 + 4 + (i % 3) * 7, z = r.z0 + 5 + Math.floor(i / 3) * 6;
        add(B(x, .74, z, 1.3, .06, 1.3, top, true)); add(B(x, .37, z, .12, .74, .12, steel));
        for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) add(B(x + dx, .45, z + dz, .42, .06, .42, seat));
      } });
      world.sign('FOOD COURT · CLOSED', r.x0 + .14, 2.7, (r.z0 + r.z1) / 2, Math.PI / 2, 5); add(scene.children.at(-1));
      add(B(r.x1 - .14, 1.9, r.z0 + 13, .06, 1.2, 5, lit('#202022', .02)));   // a dead menu board
    }
    if (r.id === 'service') { world.sign('EMPLOYEES ONLY', 695, 2.85, -360, -Math.PI / 2, 3.4); add(scene.children.at(-1)); }
    if (r.pipes) {
      const long = w > d, len = long ? w : d;
      for (const o of [-.9, -.3, .6]) {
        const pipe = new T.Mesh(new T.CylinderGeometry(.09, .09, len, 8), steel);
        if (long) { pipe.rotation.z = Math.PI / 2; pipe.position.set(cx, H - .35, cz + o * (d / 2 - .4)); } else { pipe.rotation.x = Math.PI / 2; pipe.position.set(cx + o * (w / 2 - .4), H - .35, cz); }
        below.add(pipe); meshes.push(pipe);
      }
    }
    if (r.yellow) {   // pillars, seeded so P2 is the same every night
      let seed = 17;
      const pillar = surf(lit(r.wall, .26), 'white_plaster_02', { size: 2.4, relief: .45 }), rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      world.batch(() => { for (let i = 0; i < 22; i++) {
        const x = r.x0 + 2 + rnd() * (w - 4), z = r.z0 + 2 + rnd() * (d - 6);
        if (Math.abs(x - 723) < 3 && z > r.z1 - 6) continue;   // keep the way in clear
        if (Math.abs(x - NOCLIP[0]) < 2.5 && z < r.z0 + 4) continue;
        add(B(x, H / 2, z, .8, H, .8, pillar, true));
      } });
      world.sign('P2 ↓  PARKING', 723, 2.85, -396, 0, 3.4); add(scene.children.at(-1));
      add(B(NOCLIP[0], 1.1, r.z0 + .12, 1.1, 2.2, .04, new T.MeshBasicMaterial({ color: '#0b0a08' })));   // a gap in the wall
    }
  }
  const pools = dressPools({ group: below, world, add });
  // the escalator bay: the up escalator, mirrored columns, the YOU ARE HERE board
  for (const s of [-1.1, 1.1]) for (let i = 0; i < 12; i++) { const t = i / 11; add(B(690 + s, t * (H - .3) + .06, -302 + t * 5.6, 1.6, .12, .55, tread)); }
  add(B(690, H / 2, -299.2, 4.6, H, 5.6, glass, true));
  for (const x of [685.4, 694.6]) for (const z of [-304.6, -297.6]) add(B(x, H / 2, z, .6, H, .6, mirror, true));
  const board = document.createElement('canvas'); board.width = board.height = 512;
  drawMap(board.getContext('2d'), 512, { here: 'bay', px: BAY_FOOT[0], pz: BAY_FOOT[1], yaw: 0 });
  const bctx = board.getContext('2d'); bctx.fillStyle = '#ff3b6b'; bctx.font = 'bold 22px sans-serif'; bctx.textAlign = 'left'; bctx.fillText('YOU ARE HERE', 18, 34);
  const btex = new T.CanvasTexture(board); btex.colorSpace = T.SRGBColorSpace;
  const boardMesh = new T.Mesh(new T.PlaneGeometry(2.3, 2.3), new T.MeshBasicMaterial({ map: btex }));
  boardMesh.position.set(684.13, 1.6, -301.5); boardMesh.rotation.y = Math.PI / 2; below.add(boardMesh);

  // ---- minimap, only below ground; rooms fill in as you walk into them ----
  const mini = document.createElement('canvas'); mini.width = mini.height = 300; mini.id = 'concourse-map';
  mini.style.cssText = 'position:fixed;inset:auto;right:10px;top:150px;width:150px;height:150px;z-index:6;border:1px solid #bfa5bf;border-radius:10px;pointer-events:none';
  mini.hidden = true; mini.setAttribute('aria-hidden', 'true'); document.body.append(mini);
  const fade = document.createElement('div');
  fade.style.cssText = 'position:fixed;inset:0;background:#05040a;opacity:0;pointer-events:none;transition:opacity .45s;z-index:20';
  document.body.append(fade);

  let hum = null, busy = false, here = null, t = 0;
  const startHum = () => {
    const ac = morning.sound.ctx; if (!ac || hum) return;
    const g = ac.createGain(); g.gain.value = 0; g.connect(ac.destination);
    for (const [hz, v] of [[60, .5], [120, .35], [180, .12]]) { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = hz; og.gain.value = v; o.connect(og).connect(g); o.start(); }
    hum = { g, ac };
  };
  const inside = () => player.pos.x > BOUNDS.x0 && player.pos.x < BOUNDS.x1 && player.pos.z > BOUNDS.z0 && player.pos.z < BOUNDS.z1;
  const go = (x, z, yaw, line) => {
    if (busy) return; busy = true; fade.style.opacity = '1';
    if (morning.sound.ctx) { const n = morning.sound.now; for (let i = 0; i < 10; i++) morning.sound.tone(220 - i * 9, n + i * .09, .08, .012, 'triangle'); }
    setTimeout(() => {
      player.pos.set(x, EYE, z); player.vel.set(0, 0, 0); player.keys.clear(); player.yaw = yaw; player.pitch = 0;
      fade.style.opacity = '0'; busy = false; if (line) morning.say(line, 6);
    }, 650);
  };

  morning.hooks.push(({ active, dt }) => {
    t += dt;
    const under = inside();
    below.visible = under || Math.abs(player.pos.x - 705) < 90 && player.pos.z < -262;
    mini.hidden = !under || !active;
    const r = under ? roomAt(player.pos.x, player.pos.z) : null;
    if (r && !seen.has(r.id)) {
      seen.add(r.id); try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seen])); } catch {}
      if (r.yellow) morning.say('The P2 sign is right. Nothing else down here is.', 6);
      else if (r.id !== 'bay') morning.say('Mapped · ' + r.name + ' · ' + seen.size + '/' + ROOMS.length, 3);
    }
    here = r?.id ?? here;
    if (under) {
      if (active) startHum();
      pools.update(t);
      const g = mini.getContext('2d'); g.clearRect(0, 0, 300, 300);
      drawMap(g, 300, { here: r?.id, px: player.pos.x, pz: player.pos.z, yaw: player.yaw, seen, title: false });
      g.fillStyle = '#eee3df'; g.font = '15px monospace'; g.textAlign = 'center'; g.fillText((r?.zone ?? r?.name ?? '').toUpperCase(), 150, 290);
      for (const p of flick) p.material = Math.sin(t * 23 + p.position.x) > .7 || Math.random() < .02 ? dead : panel;
    }
    if (hum) hum.g.gain.setTargetAtTime(under && active ? (r?.yellow ? .03 : r?.pool ? .004 : .012) : 0, hum.ac.currentTime, .4);
    if (!active || busy || player.seat) return null;
    const near = (p, d) => Math.hypot(player.pos.x - p[0], player.pos.z - p[1]) < d;
    if (near(BAY_TOP, 3.4)) return { label: 'Ride the escalator down', run: () => go(BAY_FOOT[0], BAY_FOOT[1], 0, 'The escalator is still running. Nobody has turned it off since 1972.') };
    if (under && near([690, -303.4], 2.6)) return { label: 'Ride the escalator up', run: () => go(PX, PZ - 1, Math.PI, 'Back up. The plaza is exactly as empty as you left it.') };
    if (under && near(NOCLIP, 2.4)) return { label: 'Noclip into Level 0', run: () => { fade.style.opacity = '1'; setTimeout(() => { location.href = '../backrooms/level-zero/'; }, 600); } };
    return null;
  });

  return {
    get inside() { return inside(); },
    get label() { const r = roomAt(player.pos.x, player.pos.z); return 'THE CONCOURSE · ' + (r?.zone ?? r?.name ?? 'below').toUpperCase(); },
    get inPools() { return inPools(player.pos.x, player.pos.z); }, poolEntry: POOL_ENTRY,
    get seen() { return [...seen]; },
    rooms: ROOMS, lamps, skylights: pools.skylights,
  };
}
