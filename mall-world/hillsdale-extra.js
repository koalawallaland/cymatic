// Three additions to the Receiving Level's mall, after KT's references (19 Dec). All are original designs drawn in code:
//  · OCULUS, an after-hours club behind the far end of the concourse: raw concrete, round portholes, a ceiling grid of light
//    panels that pulse to the beat, curtained booths, tiled cubes, a DJ booth. (Reference: the mood of Duro, Milan, by
//    Velvet Studio, 2026. Nothing is copied: layout, shapes and colours here are our own.)
//  · YOZAKURA 夜桜, a sushi bar in a ground-floor shop: glass partitions etched with blossoms and dew, a lit glass floor,
//    an amber counter where you can sit. (Reference: the mood of Omakase, Shanghai, by Hip-Pop Design, 2019.)
//  · The vision: when the drive under the mall opens, a field of seated, glowing figures with crown lights, eye glyphs and
//    a spine of light, reflected in a dark floor. (Reference: an uncredited reel KT sent.)
import { MALL } from './hillsdale-world.js?v=look8';

const rnd = (seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; });
const L = MALL.len;
export const CLUB = { x0: 0, x1: 26, z0: L, z1: L + 30, h: 7, door: [9.5, 12.5], floor: [[6, L + 10], [20, L + 24]], booth: [22.4, L + 27] };
export const SUSHI = { x0: 9, x1: 21, z0: 112, z1: 122, counter: [[13.2, 113.4], [13.2, 120.6]] };

function canvasTex(T, w, h, draw, { rep = [1, 1], color = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); if (color) t.colorSpace = T.SRGBColorSpace; return t;
}
function panelTex(T, label) {
  return canvasTex(T, 1024, 192, (x, w, h) => { x.fillStyle = '#fff'; x.font = '300 132px Michroma,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#fff'; x.shadowBlur = 26; x.fillText(label, w / 2, h / 2 + 6); });
}

// ---------- OCULUS ----------
export function buildClub(T, W) {
  const S = W.mallScene, M = W.M, G = new T.Group(); G.name = 'club'; S.add(G); const r = rnd(5);
  const { x0, x1, z0, z1, h } = CLUB, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  const concrete = M.wall.clone(); concrete.color.set('#8c8784');
  const ph = n => W.tex.named(n), vel = ph('velour_velvet'), mar = ph('marble_01');
  const velvet = new T.MeshPhysicalMaterial({ map: vel.map, normalMap: vel.normalMap, roughnessMap: vel.roughnessMap, color: '#a3405a', sheen: 1, sheenColor: new T.Color('#ff9ab0'), sheenRoughness: .5 });
  const marble = new T.MeshPhysicalMaterial({ map: mar.map, normalMap: mar.normalMap, roughness: .15, clearcoat: 1, clearcoatRoughness: .05, color: '#d8d2e8' });
  const box = (m, sx, sy, sz, x, y, z, ry = 0) => { const o = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, z); o.rotation.y = ry; G.add(o); return o; };
  // shell: floor (dark oak strips with lit squares), concrete walls, black ceiling
  const oak = canvasTex(T, 512, 512, (x, W2) => { for (let i = 0; i < 16; i++) { x.fillStyle = `hsl(18,${28 + r() * 12}%,${16 + r() * 8}%)`; x.fillRect(0, i * 32, W2, 32); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, i * 32 + 31, W2, 1); for (let k = 0; k < 3; k++) x.fillRect(r() * W2, i * 32, 1, 32); } }, { rep: [w / 6, d / 6] });
  const floor = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshPhysicalMaterial({ map: oak, roughness: .42, clearcoat: .5, clearcoatRoughness: .2 })); floor.rotation.x = -Math.PI / 2; floor.position.set(cx, .001, cz); G.add(floor);
  box(concrete, .5, h, d, x0 - .25, h / 2, cz); box(concrete, .5, h, d, x1 + .25, h / 2, cz); box(concrete, w + 1, h, .5, cx, h / 2, z1 + .25);
  box(new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: .9 }), w + 1, .3, d + 1, cx, h + .15, cz);
  // ceiling grid of light panels: their colours pulse with the music (animated in tick)
  const panelG = new T.BoxGeometry(1.5, .08, 1.5); const panels = []; const cols = ['#ffffff', '#ff7a6b', '#a98bff', '#ffffff'];
  for (let x = x0 + 2.5; x < x1 - 1; x += 3.2) for (let z = z0 + 2.5; z < z1 - 1; z += 3.2) {
    const m = new T.MeshStandardMaterial({ color: '#111', emissive: cols[(panels.length * 7) % cols.length], emissiveIntensity: 1.4 });
    const p = new T.Mesh(panelG, m); p.position.set(x, h - .1, z); G.add(p); panels.push({ m, x, z, base: m.emissive.clone() });
    box(new T.MeshStandardMaterial({ color: '#1a1a1c', roughness: .7 }), 1.8, .12, 1.8, x, h - .02, z);
  }
  // the dance floor: lit squares set into the oak
  const sq = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { if ((i + j) % 2) continue; const m = new T.MeshStandardMaterial({ color: '#222', emissive: '#d9cfff', emissiveIntensity: .5, roughness: .3 }); const s = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), m); s.rotation.x = -Math.PI / 2; s.position.set(CLUB.floor[0][0] + i * 2.8, .01, CLUB.floor[0][1] + j * 2.8); G.add(s); sq.push({ m, i, j }); }
  // a raised bar with porthole mirrors behind it, along the left wall
  const bar = box(new T.MeshStandardMaterial({ color: '#c9bfe8', roughness: .55 }), 2.2, 1.15, 12, x0 + 2.6, .575, z0 + 14); bar.userData.solid = true;
  box(marble, 2.4, .06, 12.2, x0 + 2.6, 1.18, z0 + 14);
  box(new T.MeshStandardMaterial({ color: '#000', emissive: '#ff6a3d', emissiveIntensity: 1.2 }), 2.25, .04, 12, x0 + 2.6, .04, z0 + 14);
  const mirror = new T.MeshPhysicalMaterial({ color: '#d7d9e0', metalness: 1, roughness: .05 });
  for (let k = 0; k < 3; k++) { const ring = new T.Mesh(new T.TorusGeometry(.75, .12, 12, 40), new T.MeshStandardMaterial({ color: '#c3c7cf', metalness: 1, roughness: .2 })); ring.position.set(x0 + .3, 2.6, z0 + 9 + k * 5); ring.rotation.y = Math.PI / 2; G.add(ring); const disc = new T.Mesh(new T.CircleGeometry(.72, 40), mirror); disc.position.copy(ring.position); disc.position.x += .02; disc.rotation.y = Math.PI / 2; G.add(disc); }
  // a mid wall with two big round openings, curtained booths behind it (the "voyeur" portholes)
  const wallZ = z0 + 21; const midM = new T.MeshStandardMaterial({ color: '#59446a', roughness: .8 });
  const shape = new T.Shape([new T.Vector2(0, 0), new T.Vector2(14, 0), new T.Vector2(14, h), new T.Vector2(0, h)]);
  for (const hx of [3.5, 10.5]) { const hole = new T.Path(); hole.absarc(hx, 2.6, 1.6, 0, Math.PI * 2, true); shape.holes.push(hole); }
  const mid = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .4, bevelEnabled: false }), midM); mid.position.set(x0 + 8, 0, wallZ - .2); G.add(mid);
  for (const hx of [3.5, 10.5]) { const rim = new T.Mesh(new T.TorusGeometry(1.6, .09, 10, 48), new T.MeshStandardMaterial({ color: '#ff5d4a', emissive: '#ff3b2a', emissiveIntensity: 2.2 })); rim.position.set(x0 + 8 + hx, 2.6, wallZ + .22); G.add(rim); }
  const curtainTex = canvasTex(T, 256, 64, (x, w2, h2) => { for (let i = 0; i < w2; i++) { const v = 90 + 70 * Math.sin(i * .35) ** 2; x.fillStyle = `rgb(${v * .55 | 0},${v * .12 | 0},${v * .16 | 0})`; x.fillRect(i, 0, 1, h2); } }, { rep: [4, 1] });
  const curtainM = new T.MeshStandardMaterial({ map: curtainTex, roughness: .9, side: T.DoubleSide });
  for (let k = 0; k < 3; k++) { const c = new T.Mesh(new T.PlaneGeometry(4.2, 4.6, 24, 1), curtainM); const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4) * .12); c.position.set(x0 + 9 + k * 4.4, 2.3, z1 - .4); G.add(c); }
  for (let k = 0; k < 3; k++) { const seat = box(velvet, 3.4, .5, 1.2, x0 + 9 + k * 4.4, .25, z1 - 1.6); seat.userData.solid = true; box(velvet, 3.4, 1.1, .3, x0 + 9 + k * 4.4, .85, z1 - .35); }
  // tiled cubes with light coming out from under them
  const tile = canvasTex(T, 256, 256, (x, w2) => { x.fillStyle = '#e8d9b8'; x.fillRect(0, 0, w2, w2); x.strokeStyle = '#3a2f22'; x.lineWidth = 3; for (let i = 0; i <= w2; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, w2); x.moveTo(0, i); x.lineTo(w2, i); x.stroke(); } });
  const cubes = [];
  for (const [x, z] of [[x0 + 6, z0 + 4], [x0 + 7.4, z0 + 4], [x1 - 3, z0 + 6], [x1 - 3, z0 + 16]]) { const c = box(new T.MeshStandardMaterial({ map: tile, roughness: .25 }), 1.2, 1.0, 1.2, x, .6, z); cubes.push(c); const glow = new T.Mesh(new T.PlaneGeometry(1.8, 1.8), new T.MeshBasicMaterial({ color: '#ffb64a', transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(x, .012, z); G.add(glow); }
  // DJ booth on a low stage at the far right corner
  box(new T.MeshStandardMaterial({ color: '#1c1b20', roughness: .6 }), 5, .5, 3, x1 - 3.5, .25, z1 - 6);
  const desk = box(new T.MeshStandardMaterial({ color: '#d8d2ea', roughness: .5 }), 3.2, 1.1, 1, x1 - 3.5, 1.05, z1 - 7.2);
  for (const s of [-1, 1]) { const dk = new T.Mesh(new T.CylinderGeometry(.32, .32, .05, 32), new T.MeshStandardMaterial({ color: '#111', metalness: .6, roughness: .3 })); dk.position.set(x1 - 3.5 + s * .9, 1.63, z1 - 7.2); G.add(dk); cubes.push(dk); }
  const djLight = new T.Mesh(new T.BoxGeometry(2.8, .04, .06), new T.MeshStandardMaterial({ color: '#000', emissive: '#7dffb0', emissiveIntensity: 2 })); djLight.position.set(x1 - 3.5, 1.62, z1 - 6.68); G.add(djLight);
  // the doorway from the concourse and the neon over it
  const sign = new T.Mesh(new T.PlaneGeometry(3.6, .6), new T.MeshBasicMaterial({ map: panelTex(T, 'OCULUS'), transparent: true, toneMapped: false, color: '#ff8a7a' })); sign.position.set(11, 4.0, L - .25); sign.rotation.y = Math.PI; G.add(sign);
  const portal = new T.Mesh(new T.TorusGeometry(1.9, .08, 8, 48, Math.PI), new T.MeshStandardMaterial({ color: '#000', emissive: '#ff5d4a', emissiveIntensity: 2 })); portal.position.set(11, 1.6, L - .22); G.add(portal);
  // collision: the club is part of the ground floor
  const wl = W.mallWalls[0];
  wl.add(x0, z0, x0, z1, 'club'); wl.add(x1, z0, x1, z1, 'club'); wl.add(x0, z1, x1, z1, 'club');
  wl.add(x0, z0, CLUB.door[0], z0, 'club'); wl.add(CLUB.door[1], z0, x1, z0, 'club');
  wl.rect(x0 + 1.5, z0 + 8, x0 + 3.7, z0 + 20, 'bar');
  wl.add(x0, wallZ, x0 + 8, wallZ, 'mid'); wl.add(x0 + 8, wallZ - .2, x0 + 22, wallZ - .2, 'mid'); wl.add(x0 + 8, wallZ + .2, x0 + 22, wallZ + .2, 'mid');
  wl.rect(x1 - 6, z1 - 7.8, x1, z1 - 4.5, 'dj');
  for (const [x, z] of [[x0 + 6, z0 + 4], [x0 + 7.4, z0 + 4], [x1 - 3, z0 + 6], [x1 - 3, z0 + 16]]) wl.rect(x - .65, z - .65, x + .65, z + .65, 'cube');
  // lights for the pool
  for (const [x, z, kind] of [[6, z0 + 6, 'clubR'], [18, z0 + 8, 'clubV'], [12, z0 + 16, 'clubW'], [x1 - 4, z1 - 6, 'clubG'], [x0 + 3, z0 + 14, 'clubR'], [14, z1 - 3, 'clubR']]) W.mallSpots.push({ x, y: h - 1.2, z, kind });
  W.inter.push({ kind: 'dj', level: 'mall0', x: x1 - 3.5, z: z1 - 8.6, r: 2.4, label: () => 'Change the record' });
  W.inter.push({ kind: 'booth', level: 'mall0', x: x0 + 13.4, z: z1 - 3, r: 3.4, label: () => 'Sit in the booth' });
  const club = { panels, sq, pattern: 0, beat: 0, bpm: 122 };
  club.tick = (t, near) => {
    const b = t * club.bpm / 60, ph = b % 1, kick = Math.exp(-ph * 7);
    panels.forEach((p, i) => { const wave = club.pattern === 0 ? Math.sin((p.x + p.z) * .35 - b * Math.PI) : club.pattern === 1 ? ((i + Math.floor(b)) % 4 === 0 ? 1 : -1) : Math.sin(p.z * .6 + b * 2.1);
      p.m.emissiveIntensity = near ? .35 + Math.max(0, wave) * 1.6 + kick * .5 : 1.0; });
    sq.forEach(s => { s.m.emissiveIntensity = near ? .25 + ((s.i + s.j + Math.floor(b)) % 3 === 0 ? 1.4 : .1) * (.6 + kick * .4) : .4; });
    return kick;
  };
  W.club = club; return club;
}

// ---------- YOZAKURA ----------
export function buildSushi(T, W) {
  const S = W.mallScene, G = new T.Group(); G.name = 'sushi'; S.add(G); const r = rnd(41);
  const { x0, x1, z0, z1 } = SUSHI, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, h = 3.8;
  const blossom = (x, cx0, cy0, s, a) => { x.save(); x.translate(cx0, cy0); x.rotate(a); for (let k = 0; k < 5; k++) { x.rotate(Math.PI * 2 / 5); x.beginPath(); x.ellipse(0, -s * .55, s * .32, s * .5, 0, 0, 6.3); x.fill(); } x.restore(); };
  const etch = canvasTex(T, 1024, 512, (x, W2, H2) => {
    const g = x.createLinearGradient(0, H2, 0, 0); g.addColorStop(0, 'rgba(255,120,190,.55)'); g.addColorStop(1, 'rgba(255,170,215,.18)'); x.fillStyle = g; x.fillRect(0, 0, W2, H2);
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,${200 + r() * 55 | 0},${225 + r() * 30 | 0},${.35 + r() * .5})`; blossom(x, r() * W2, r() * H2, 6 + r() ** 2 * 22, r() * 6); }
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,255,255,${.3 + r() * .6})`; x.beginPath(); x.arc(r() * W2, r() * H2, .6 + r() * 2.2, 0, 6.3); x.fill(); }
  });
  const glassM = new T.MeshPhysicalMaterial({ map: etch, emissiveMap: etch, emissive: '#ffffff', emissiveIntensity: .9, transparent: true, opacity: .92, roughness: .1, side: T.DoubleSide, depthWrite: false });
  // backlit glass floor tiles
  const floorTex = canvasTex(T, 512, 512, (x, W2) => { const t = W2 / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const g = x.createRadialGradient(i * t + t / 2, j * t + t / 2, 4, i * t + t / 2, j * t + t / 2, t * .7); g.addColorStop(0, '#ffd2ea'); g.addColorStop(1, '#c4457f'); x.fillStyle = g; x.fillRect(i * t + 3, j * t + 3, t - 6, t - 6); } }, { rep: [w / 3, d / 3] });
  const floor = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color: '#2a0d1a', emissive: '#ffffff', emissiveMap: floorTex, emissiveIntensity: .75, roughness: .15 })); floor.rotation.x = -Math.PI / 2; floor.position.set(cx, .012, cz); G.add(floor);
  const hb = W.tex.named('herringbone_parquet'); for (const t of [hb.map, hb.normalMap, hb.roughnessMap]) t.repeat.set(2, 2);
  const ceil = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: hb.map, normalMap: hb.normalMap, roughnessMap: hb.roughnessMap, color: '#4a2a1c' })); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, h, cz); G.add(ceil);
  // etched glass walls: back, sides, and two standing partitions you can see through
  const pane = (pw, x, z, ry) => { const p = new T.Mesh(new T.PlaneGeometry(pw, h - .05), glassM); p.position.set(x, h / 2, z); p.rotation.y = ry; G.add(p); return p; };
  pane(d, x1 - .02, cz, -Math.PI / 2); pane(w, cx, z0 + .02, 0); pane(w, cx, z1 - .02, Math.PI);
  for (const pz of [z0 + 3.2, z1 - 3.2]) pane(3.2, x1 - 2.4, pz, Math.PI / 2);
  // the amber counter along the back, chefs' side lit from within
  const amber = new T.MeshStandardMaterial({ color: '#c98a3a', emissive: '#ffb14a', emissiveIntensity: .55, roughness: .35 });
  const counter = new T.Mesh(new T.BoxGeometry(1.0, 1.05, 7.4), amber); counter.position.set(x0 + 4.2, .525, cz); G.add(counter);
  const top = new T.Mesh(new T.BoxGeometry(1.3, .08, 7.6), new T.MeshStandardMaterial({ color: '#e7b572', roughness: .25 })); top.position.set(x0 + 4.2, 1.09, cz); G.add(top);
  const plates = [];
  for (let k = 0; k < 4; k++) { const z = z0 + 2.6 + k * 1.6; const pl = new T.Mesh(new T.CylinderGeometry(.24, .24, .02, 28), new T.MeshStandardMaterial({ color: '#7d1022', roughness: .3 })); pl.position.set(x0 + 3.85, 1.15, z); G.add(pl); plates.push(pl); } // the stools are scanned bar chairs (hillsdale-props.js)
  // the amber private room in the corner
  const room = new T.Mesh(new T.BoxGeometry(3.2, 2.6, 3.2), new T.MeshStandardMaterial({ color: '#d79a4a', emissive: '#ffb75e', emissiveIntensity: .8, roughness: .5 })); room.position.set(x1 - 2.2, 1.3, cz); G.add(room);
  const grid = canvasTex(T, 256, 256, (x, W2) => { x.strokeStyle = '#4a2a12'; x.lineWidth = 6; for (let i = 0; i <= W2; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, W2); x.moveTo(0, i); x.lineTo(W2, i); x.stroke(); } });
  const shoji = new T.Mesh(new T.PlaneGeometry(3.1, 2.5), new T.MeshBasicMaterial({ map: grid, transparent: true })); shoji.position.set(x1 - 3.81, 1.3, cz); shoji.rotation.y = -Math.PI / 2; G.add(shoji);
  // sign over the opening
  const sign = new T.Mesh(new T.PlaneGeometry(6, .9), new T.MeshBasicMaterial({ map: panelTex(T, 'YOZAKURA 夜桜'), transparent: true, toneMapped: false, color: '#ffb3d9' })); sign.position.set(x0 - .03, 4.6, cz); sign.rotation.y = -Math.PI / 2; G.add(sign);
  // falling petals
  const N = 140, petals = new T.InstancedMesh(new T.PlaneGeometry(.06, .05), new T.MeshBasicMaterial({ color: '#ffc6e2', side: T.DoubleSide, transparent: true, opacity: .9 }), N);
  const P = Array.from({ length: N }, () => ({ x: x0 + 1 + r() * (w - 2), y: r() * h, z: z0 + .6 + r() * (d - 1.2), s: .2 + r() * .35, a: r() * 6, sp: .6 + r() })); G.add(petals);
  // collision: side and back walls, counter, private room
  const wl = W.mallWalls[0];
  wl.add(x0, z0, x1, z0, 'sushi'); wl.add(x0, z1, x1, z1, 'sushi'); wl.add(x1, z0, x1, z1, 'sushi');
  wl.rect(x0 + 3.7, z0 + 1.3, x0 + 4.7, z1 - 1.3, 'counter'); wl.rect(x1 - 3.8, cz - 1.6, x1 - .6, cz + 1.6, 'room');
  for (const pz of [z0 + 3.2, z1 - 3.2]) wl.add(x1 - 2.4, pz - 1.6, x1 - 2.4, pz + 1.6, 'pane');
  for (const [x, z] of [[x0 + 2, cz - 2], [x0 + 2, cz + 2], [x1 - 5, cz]]) W.mallSpots.push({ x, y: 3.2, z, kind: 'sakura' });
  W.inter.push({ kind: 'sushi', level: 'mall0', x: x0 + 2.6, z: cz, r: 3.2, label: () => 'Sit at the counter' });
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  const sushi = { plates, served: 0 };
  sushi.tick = (dt, near) => { if (!near) return; for (let i = 0; i < N; i++) { const p = P[i]; p.y -= p.s * dt; p.a += dt * p.sp; p.x += Math.sin(p.a) * dt * .15; if (p.y < 0) { p.y = h - .1; p.x = x0 + 1 + r() * (w - 2); } e.set(p.a, p.a * .7, 0); q.setFromEuler(e); m4.compose(v.set(p.x, p.y, p.z), q, one); petals.setMatrixAt(i, m4); } petals.instanceMatrix.needsUpdate = true; };
  sushi.serve = () => { const k = sushi.served % plates.length; sushi.served++; const pc = new T.Group(); const rice = new T.Mesh(new T.CapsuleGeometry(.04, .08, 4, 8), new T.MeshStandardMaterial({ color: '#f4efe6', roughness: .8 })); rice.rotation.z = Math.PI / 2; const fish = new T.Mesh(new T.BoxGeometry(.15, .015, .07), new T.MeshStandardMaterial({ color: ['#ff7a5c', '#e43a4f', '#ffd3a8'][sushi.served % 3], roughness: .3, emissive: '#ff6a50', emissiveIntensity: .08 })); fish.position.y = .05; pc.add(rice, fish); pc.position.copy(plates[k].position); pc.position.y += .05; pc.position.z += (sushi.served % 2 ? .07 : -.07); G.add(pc); return sushi.served; };
  W.sushi = sushi; return sushi;
}

// ---------- the vision ----------
// A separate scene, played for a few seconds when the drive opens: rows of seated figures receding to a vanishing point,
// each with a crown light, a spine of light in the middle, eye glyphs in the dark, and the whole field mirrored in the floor.
export function buildVision(T, merge) {
  const S = new T.Scene(); S.background = new T.Color('#030208'); S.fog = new T.FogExp2('#05030c', .012); const r = rnd(108);
  // one seated figure: folded legs, torso, head, arms resting on the knees (merged into one geometry)
  const part = (g, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => { g.scale(sx, sy, sz); if (rx) g.rotateX(rx); g.translate(x, y, z); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; };
  const fig = merge([
    part(new T.SphereGeometry(1, 18, 10), 0, .16, .05, .62, .2, .44),
    part(new T.CapsuleGeometry(.2, .36, 6, 14), 0, .58, 0, 1, 1, .82),
    part(new T.SphereGeometry(.15, 16, 12), 0, 1.06, 0),
    part(new T.CylinderGeometry(.05, .07, .14, 10), 0, .92, 0),
    part(new T.TorusGeometry(.33, .065, 8, 20, Math.PI), 0, .42, .12, 1, 1, 1, Math.PI * .62),
  ]);
  const figM = new T.MeshStandardMaterial({ color: '#2a2150', emissive: '#a6b4ff', emissiveIntensity: .75, roughness: .35, metalness: .1 });
  const crownM = new T.MeshBasicMaterial({ color: '#ffe7b0', toneMapped: false });
  const ringM = new T.MeshBasicMaterial({ color: '#ff6a9a', transparent: true, opacity: .55, toneMapped: false, side: T.DoubleSide });
  const rows = 22, per = 9, gap = 3.4, n = rows * per * 2, m4 = new T.Matrix4(), q = new T.Quaternion(), s1 = new T.Vector3(1, 1, 1), sFlip = new T.Vector3(1, -1, 1);
  const figs = [new T.InstancedMesh(fig, figM, n * 2)], crowns = new T.InstancedMesh(new T.SphereGeometry(.09, 10, 8), crownM, n * 2), rings = new T.InstancedMesh(new T.RingGeometry(.55, .62, 40), ringM, n);
  let i = 0, k = 0;
  for (let row = 0; row < rows; row++) for (let c = 0; c < per; c++) for (const side of [-1, 1]) {
    const x = side * (2.6 + c * 2.2 + row * .05), z = -row * gap - 4, sc = .9 + r() * .2;
    for (const [flip, y] of [[false, 0], [true, 0]]) { m4.compose(new T.Vector3(x, y, z), q, flip ? sFlip.clone().multiplyScalar(sc) : s1.clone().multiplyScalar(sc)); for (const f of figs) f.setMatrixAt(i, m4); m4.compose(new T.Vector3(x, (flip ? -1.3 : 1.3) * sc, z), q, s1); crowns.setMatrixAt(i, m4); i++; }
    const rm = new T.Matrix4().makeRotationX(-Math.PI / 2); rm.setPosition(x, .005, z); rings.setMatrixAt(k++, rm);
  }
  figs.forEach(f => S.add(f)); S.add(crowns, rings);
  // the spine: a column of stacked lights in the middle distance, and a central seated figure in front of it
  const spine = new T.Group(); S.add(spine);
  for (let j = 0; j < 26; j++) { const b = new T.Mesh(new T.SphereGeometry(.12 + (j % 5 === 0 ? .14 : 0), 12, 8), new T.MeshBasicMaterial({ color: j % 5 === 0 ? '#ff7a4a' : '#9fb6ff', toneMapped: false })); b.position.set(0, j * .55, -58); spine.add(b); }
  const beam = new T.Mesh(new T.CylinderGeometry(.03, .03, 15, 8), new T.MeshBasicMaterial({ color: '#cfd8ff', toneMapped: false, transparent: true, opacity: .7 })); beam.position.set(0, 7.2, -58); spine.add(beam);
  for (let j = 0; j < 4; j++) { const ring = new T.Mesh(new T.TorusGeometry(1.2 + j * .9, .025, 6, 64), new T.MeshBasicMaterial({ color: '#ff9b6a', toneMapped: false, transparent: true, opacity: .6 - j * .12 })); ring.rotation.x = Math.PI / 2; ring.position.set(0, .02, -58); spine.add(ring); }
  // eye glyphs hanging in the dark
  const eyeTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#ffd9b8'; x.lineWidth = 6; x.shadowColor = '#ff9a6a'; x.shadowBlur = 16; x.beginPath(); x.moveTo(20, 64); x.quadraticCurveTo(128, -6, 236, 64); x.quadraticCurveTo(128, 134, 20, 64); x.stroke(); x.fillStyle = '#3f6bff'; x.beginPath(); x.arc(128, 64, 26, 0, 6.3); x.fill(); x.fillStyle = '#05030c'; x.beginPath(); x.arc(128, 64, 11, 0, 6.3); x.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const eyes = []; for (let j = 0; j < 12; j++) { const e = new T.Mesh(new T.PlaneGeometry(1.6, .8), new T.MeshBasicMaterial({ map: eyeTex, transparent: true, toneMapped: false, depthWrite: false, blending: T.AdditiveBlending })); e.position.set((j % 2 ? 1 : -1) * (4 + r() * 14), 3 + r() * 7, -10 - r() * 60); S.add(e); eyes.push(e); }
  // stars
  const sp = new Float32Array(3000 * 3); for (let j = 0; j < 3000; j++) { sp[j * 3] = (r() - .5) * 160; sp[j * 3 + 1] = (r() - .2) * 60; sp[j * 3 + 2] = -r() * 120; }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); S.add(new T.Points(sg, new T.PointsMaterial({ color: '#d7dcff', size: .08, transparent: true, opacity: .8 })));
  // a dark, faintly reflective floor plane (the mirrored figures do the real reflecting)
  const fl = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshBasicMaterial({ color: '#05030c', transparent: true, opacity: .72 })); fl.rotation.x = -Math.PI / 2; S.add(fl);
  S.add(new T.AmbientLight('#8a90ff', .6));
  const cam = new T.PerspectiveCamera(60, 1, .1, 300);
  const v = { scene: S, cam, t: 0, len: 9 };
  v.tick = (dt, aspect) => { v.t += dt; const k2 = Math.min(1, v.t / v.len), ease = k2 * k2 * (3 - 2 * k2); cam.aspect = aspect; cam.updateProjectionMatrix(); cam.position.set(Math.sin(v.t * .3) * .3, 2.1 + ease * 1.2, 3 - ease * 34); cam.lookAt(0, 1.6 + ease * 2.2, -58); for (const e of eyes) e.lookAt(cam.position); figM.emissiveIntensity = .7 + Math.sin(v.t * 2) * .15; return v.t >= v.len; };
  return v;
}
