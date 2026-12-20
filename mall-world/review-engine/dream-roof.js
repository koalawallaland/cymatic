// dream-roof.js — the roof of KT's building (KT, 18 Dec 2026: "yes please" to the egg ship up there, with rainbow light).
// A door marked ROOF in the lobby leads up. Something pale is hovering over the deck, and as KT walks toward it soft
// rainbows slide over the floor and over her. Optional: nothing on Chapter I's path needs it, and it keeps no save.
// The scene is only built the first time she gets near it. Words marked [ph] are Claude's placeholders for Astra.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EYE } from '@mall/world';
import { LOBBY } from './dream-lobby.js?v=roof1';
import { buildEggShip } from './egg-ship.js?v=1';
import { hasBox, load } from '../balcony-game.js?v=2';

export const ROOF = { x: 1460, z: 320, w: 18, d: 22, ship: [.6, -4.2], arrive: [-2.9, 6], stairs: [-6.7, 8.6], seat: [-4.6, 1.4] };
const DOOR = [LOBBY.x - 3.05, LOBBY.back];
const SAY = { first: 'That wasn’t here yesterday.', touch: 'Warm. The light comes over to you.', egg: 'The little one inside leans toward the one you’re holding. It could be the wind.' };   // [ph]

// Soft rainbow bands, as a 64 x 64 picture the light shines through. Exported for its test.
export function rainbow(out, n, t) {
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) {
    const u = x / n, v = y / n, d = v * 2.9 + u * 1.1 + .13 * Math.sin(u * 5 + t * .31) + .08 * Math.sin(v * 9 - t * .23 + u * 3) - t * .045, p = d * 1.6 - Math.floor(d * 1.6);
    const on = Math.min(1, 1.8 * Math.sin(Math.min(1, p / .78) * Math.PI)) ** 1.3, edge = Math.max(0, 1 - Math.hypot(u - .5, v - .5) * 2) ** .6, h = (p / .78 - .15) * .98;   // pink, red and on to violet, then a gap
    for (let c = 0; c < 3; c++) { const a = .5 + .5 * Math.cos(Math.PI * 2 * (h - [0, .33, .67][c])); out[i + c] = 255 * edge * on * (.03 + .97 * a * a); } out[i + 3] = 255;
  } return out;
}

export function mountRoof({ scene, world, player, morning, renderer, storage = globalThis.localStorage }) {
  const R = ROOF, root = new T.Group(); root.name = 'KT’s roof'; root.position.set(R.x, 0, R.z); root.visible = false; scene.add(root);
  const on = (pad = 1) => Math.abs(player.pos.x - R.x) < R.w / 2 + pad && Math.abs(player.pos.z - R.z) < R.d / 2 + pad;
  const solid = (x, z, w, d) => world.colliders.push({ minX: R.x + x - w / 2, maxX: R.x + x + w / 2, minZ: R.z + z - d / 2, maxZ: R.z + z + d / 2 });
  const shipAt = [R.x + R.ship[0], R.z + R.ship[1]], toShip = () => Math.hypot(player.pos.x - shipAt[0], player.pos.z - shipAt[1]);
  for (const s of [-1, 1]) { solid(s * R.w / 2, 0, .5, R.d + .5); solid(0, s * R.d / 2, R.w + .5, .5); }
  solid(R.stairs[0], R.stairs[1], 3.6, 3.2); solid(R.ship[0], R.ship[1], 2, 2); solid(6.6, -7.6, 2.6, 1.8); solid(6.9, 3.2, 1.5, 4.4); solid(R.seat[0], R.seat[1], .7, 2);

  // ---- the door in the lobby ----
  const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...o });
  const tex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  const box = (p, w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; };
  const sign = (text, w, h, bg, fg) => new T.MeshBasicMaterial({ map: tex(256, 96, g => { g.fillStyle = bg; g.fillRect(0, 0, 256, 96); g.fillStyle = fg; g.font = '700 54px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 52); }) });
  { const g = new T.Group(); g.position.set(DOOR[0], 0, DOOR[1]); scene.add(g); const frame = M('#8c9096', { metalness: .7, roughness: .4 });
    box(g, 1.24, 2.34, .16, frame, 0, 1.17, .08); box(g, 1.02, 2.2, .06, M('#c9b8e4', { roughness: .5 }), 0, 1.1, .16); box(g, .7, .06, .06, frame, 0, 1.05, .22); box(g, .3, .5, .02, M('#e9f4ff', { emissive: '#cfe0ff', emissiveIntensity: .6 }), 0, 1.65, .2);
    const s = new T.Mesh(new T.PlaneGeometry(.64, .24), sign('ROOF', .64, .24, '#2b2440', '#f3e9ff')); s.position.set(0, 2.55, .1); g.add(s); }

  let ship = null, spot = null, bands = null, clock = 0, drawn = 0, wake = 0, near = 0, hummed = -9, met = false, was = false, domes = null, city = null, bulbs = null, lamp = null;
  const build = () => {
    if (ship) return;
    // ---- the deck: pale pavers, a little worn, inside a low wall you can see over ----
    const pavers = tex(512, 512, (g, w) => { g.fillStyle = '#5d586b'; g.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = (i * 7 + j * 13) % 5; g.fillStyle = `hsl(262,${9 + k}%,${50 + k * 2}%)`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); } for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? '#0000000c' : '#ffffff12'; g.fillRect(i * 97 % w, i * 193 % w, 2 + i % 3, 2); } }, R.w / 2.4, R.d / 2.4);
    const deck = new T.Mesh(new T.PlaneGeometry(R.w, R.d), M('#ffffff', { map: pavers, roughness: .5 })); deck.rotation.x = -Math.PI / 2; root.add(deck);
    const wall = M('#d9cfc8'), cap = M('#f1ebe4'), dark = M('#4a4658', { roughness: .6, metalness: .3 }), wood = M('#a37f63');
    for (const s of [-1, 1]) { box(root, .34, 1, R.d + .34, wall, s * R.w / 2, .5, 0); box(root, .5, .09, R.d + .5, cap, s * R.w / 2, 1.04, 0); box(root, R.w, 1, .34, wall, 0, .5, s * R.d / 2); box(root, R.w + .5, .09, .5, cap, 0, 1.04, s * R.d / 2); }
    // The stair house she comes out of.
    const [sx, sz] = R.stairs; box(root, 3.4, 2.7, 3, wall, sx, 1.35, sz); box(root, 3.7, .12, 3.3, cap, sx, 2.74, sz); box(root, 1.06, 2.16, .08, M('#c9b8e4', { roughness: .5 }), sx, 1.08, sz - 1.52); box(root, .5, .06, .07, dark, sx, 1.02, sz - 1.58); box(root, .3, .14, .12, new T.MeshBasicMaterial({ color: '#ffe2b4' }), sx, 2.38, sz - 1.55);
    // Cooling units, a mast, and the planters her neighbors keep.
    for (const [x, h] of [[6, .95], [7.25, .8]]) { box(root, 1.05, h, 1.3, M('#b9bac4', { metalness: .4, roughness: .5 }), x, h / 2, -7.6); const f = new T.Mesh(new T.TorusGeometry(.36, .03, 6, 24), dark); f.rotation.x = Math.PI / 2; f.position.set(x, h + .01, -7.6); root.add(f); box(root, .7, .02, .05, dark, x, h + .01, -7.6); box(root, .05, .02, .7, dark, x, h + .01, -7.6); }
    box(root, .06, 4.4, .06, dark, 8.2, 2.2, -9.8); for (const [y, w] of [[4.1, 1.1], [3.7, .8], [3.3, .6]]) box(root, w, .03, .03, dark, 8.2, y, -9.8);
    for (const z of [1.9, 4.5]) { box(root, 1.2, .5, 1.9, wood, 6.9, .25, z); box(root, 1.08, .04, 1.78, M('#3c2d2a'), 6.9, .5, z); }
    { const leaf = [], k = new T.Color(), greens = ['#5f9a5b', '#86b96a', '#3f7a52', '#b58ad0', '#e9a0c0']; for (let i = 0; i < 84; i++) { const g = new T.IcosahedronGeometry(.1 + (i % 4) * .035, 0), a = new Float32Array(g.attributes.position.count * 3); k.set(greens[i % 11 === 0 ? 4 : i % 7 === 0 ? 3 : i % 3]); for (let j = 0; j < a.length; j += 3) k.toArray(a, j); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.scale(1, .8 + (i % 3) * .4, 1); g.translate(6.9 + Math.sin(i * 12.9) * .42, .58 + (i % 5) * .07, (i % 2 ? 1.9 : 4.5) + Math.sin(i * 7.7) * .78); leaf.push(g); } root.add(new T.Mesh(mergeGeometries(leaf), M('#ffffff', { vertexColors: true, roughness: .95, flatShading: true }))); }
    // A bench facing the ship, with a blanket somebody left.
    { const b = new T.Group(); b.position.set(R.seat[0], 0, R.seat[1]); root.add(b); for (const z of [-.75, .75]) box(b, .5, .42, .08, dark, 0, .21, z); for (const x of [-.17, 0, .17]) box(b, .14, .05, 1.8, wood, x, .45, 0); box(b, .56, .03, .6, M('#efb9cf', { roughness: 1 }), .02, .49, .5); box(b, .03, .3, .6, M('#efb9cf', { roughness: 1 }), .3, .35, .5); }
    // String lights on a battery, so they stay on when the grid is down.
    { const post = [[-8.4, 4.6], [-8.4, -10.2], [8.4, -10.2], [8.4, 7.4]]; for (const [x, z] of post) box(root, .07, 3.1, .07, dark, x, 1.55, z); const pts = []; for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) { const P = post[a], Q = post[b], line = []; for (let i = 0; i <= 16; i++) { const u = i / 16, p = new T.Vector3(P[0] + (Q[0] - P[0]) * u, 3.1 - Math.sin(u * Math.PI) * .62, P[1] + (Q[1] - P[1]) * u); line.push(p); if (i % 2 && i < 16) pts.push(p); } root.add(new T.Line(new T.BufferGeometry().setFromPoints(line), new T.LineBasicMaterial({ color: '#2c2838' }))); }
      bulbs = new T.InstancedMesh(new T.SphereGeometry(.05, 8, 6), new T.MeshBasicMaterial({ color: '#ffd9a0' }), pts.length); const m = new T.Matrix4(); pts.forEach((p, i) => bulbs.setMatrixAt(i, m.makeTranslation(p.x, p.y - .06, p.z))); bulbs.frustumCulled = false; root.add(bulbs); }

    // ---- the sky and the city. Morning has its silver overcast; afterwards it is dusk and the grid is down, so most windows are dark ----
    const sky = stops => new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false, map: tex(8, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); for (const [o, c] of stops) l.addColorStop(o, c); g.fillStyle = l; g.fillRect(0, 0, w, h); }) });
    domes = { day: sky([[0, '#b9bec6'], [.3, '#d3d6db'], [.47, '#e9eaec'], [.55, '#d5d3d6'], [1, '#c9c6cc']]), dusk: sky([[0, '#151230'], [.26, '#33285f'], [.39, '#75488a'], [.46, '#c8708f'], [.495, '#f0a67e'], [.52, '#7a4f74'], [.6, '#241d38'], [1, '#17122a']]) };
    const dome = new T.Mesh(new T.SphereGeometry(150, 32, 24), domes.dusk); dome.renderOrder = -2; root.add(dome); domes.mesh = dome;
    { const p = []; for (let i = 0; i < 260; i++) { const a = i * 2.39996, y = .24 + .74 * ((i * 61 % 260) / 260), r = Math.sqrt(1 - y * y) * 145; p.push(Math.cos(a) * r, y * 145, Math.sin(a) * r); } domes.stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), new T.PointsMaterial({ color: '#efe6ff', size: 1.4, sizeAttenuation: false, transparent: true, opacity: .75, fog: false, depthWrite: false })); domes.stars.renderOrder = -1; root.add(domes.stars); }
    const panes = lit => tex(64, 128, (g, w, h) => { g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const k = (x * 73 + y * 151 + x * y * 31) % 97; g.fillStyle = lit ? (k < 5 ? '#ffc98a' : k === 50 ? '#b7a4ff' : '#000') : '#8f8fa4'; g.fillRect(x * 8 + 2, y * 8 + 2, 4, 5); } });
    const parts = [], c = new T.Color(), haze = new T.Color('#ffffff'), tower = (x, z, w, h, d, tone, far) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed(), uv = g.attributes.uv, nn = g.attributes.normal, a = new Float32Array(uv.count * 3); for (let i = 0; i < uv.count; i++) { const top = Math.abs(nn.getY(i)) > .5; uv.setXY(i, top ? .01 : uv.getX(i) * Math.round((Math.abs(nn.getX(i)) > .5 ? d : w) / 2.2) / 8, top ? .01 : uv.getY(i) * Math.round(h / 3) / 16); c.set(tone).lerp(haze, far); c.toArray(a, i * 3); } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.translate(x, h / 2 - 16, z); parts.push(g); };
    const tones = ['#cbb3b6', '#b5a6c2', '#d8c3b0', '#a9adc6'], rnd = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 150; i++) { const a = i * 2.39996, r = 22 + 88 * Math.sqrt(i / 150), x = Math.cos(a) * r, z = Math.sin(a) * r; tower(x, z, 5 + rnd(i) * 7, 6 + rnd(i + 200) * 9.5 + (r > 48 ? rnd(i + 300) ** 2 * 13 : 0), 5 + rnd(i + 400) * 7, tones[i % 4], Math.min(.6, r / 190)); }   // low roofs, all under hers
    for (let i = 0; i < 15; i++) { const a = -Math.PI / 2 + .62 + (rnd(i + 50) - .5) * .5, r = 96 + rnd(i + 70) * 26; tower(Math.cos(a) * r, Math.sin(a) * r, 6 + rnd(i) * 5, 26 + rnd(i + 90) * 30, 6 + rnd(i + 9) * 5, tones[i % 4], .55); }   // one far cluster of towers
    city = new T.Mesh(mergeGeometries(parts), new T.MeshBasicMaterial({ vertexColors: true, map: panes(false), fog: false })); root.add(city); city.lights = new T.Mesh(city.geometry, new T.MeshBasicMaterial({ map: panes(true), fog: false, blending: T.AdditiveBlending, transparent: true, depthWrite: false })); root.add(city.lights);
    { const pos = []; let last = null; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, h = 3 + 7 * Math.max(0, Math.sin(a * 2 + 2.2)) + 2 * Math.sin(a * 9) * Math.sin(a * 3), p = [Math.cos(a) * 138, h, Math.sin(a) * 138]; if (last) pos.push(...last, ...p, last[0], -30, last[2], ...p, p[0], -30, p[2], last[0], -30, last[2]); last = p; } city.hills = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pos, 3)), new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false })); root.add(city.hills); }

    // ---- the ship, and the light it throws ----
    ship = buildEggShip({ renderer, size: 1.36 }); ship.root.position.set(R.ship[0], 2.42, R.ship[1]); root.add(ship.root); ship.pool.position.set(R.ship[0], .02, R.ship[1]); root.add(ship.pool);
    bands = new T.DataTexture(rainbow(new Uint8Array(64 * 64 * 4), 64, 0), 64, 64); bands.magFilter = bands.minFilter = T.LinearFilter; bands.needsUpdate = true;
    spot = new T.SpotLight('#ffffff', 0, 0, .74, .35, 0); spot.map = bands; spot.position.set(R.ship[0] - 1, 9.5, R.ship[1] + 8.4); spot.target.position.set(R.ship[0] - .6, 0, R.ship[1] + 3.6); root.add(spot, spot.target);   // one light through a picture: it falls on the floor, the wall and KT alike
    const glow = new T.PointLight('#cbb8ff', 5, 13, 1.4); glow.position.set(R.ship[0], .5, R.ship[1] + .4); root.add(glow); lamp = new T.PointLight('#ffcf9a', 7, 12, 1.5); lamp.position.set(-2, 2.7, 4.6); root.add(lamp);
  };

  // ---- getting there and back ----
  const place = (x, z, yaw) => { player.stand?.(); player.pos.set(x, EYE, z); player.vel.set(0, 0, 0); player.yaw = yaw; player.pitch = .06; };
  const tone = (hz, at, dur, vol) => morning.sound.tone(hz, morning.sound.now + at, dur, vol, 'sine');
  const roof = {
    up() { build(); const [x, z] = R.arrive; place(R.x + x, R.z + z, Math.atan2(-(R.ship[0] - x), -(R.ship[1] - z))); tone(660, .02, .6, .03); },
    down() { if (morning.phase === 'day' && !morning.done.includes('door')) return morning.inside(); place(DOOR[0], DOOR[1] + 1.7, Math.PI); },   // before Boba's walk the lobby's street door is not hers yet
    get inside() { return on(); }, get near() { return near; }, get wake() { return wake; }, get ship() { return ship; }, get light() { return spot; }
  };
  const answer = () => { const egg = hasBox(load(storage)); wake = 1; [110, 165, 220, 277.2, 330].forEach((hz, i) => tone(hz, i * .28, 5 - i * .4, .05)); morning.say(egg ? SAY.egg : SAY.touch, 5); };
  const seat = { id: 'roof-bench', label: 'Sit down', x: R.x + R.seat[0], z: R.z + R.seat[1], yaw: Math.atan2(-(R.ship[0] - R.seat[0]), -(R.ship[1] - R.seat[1])), height: .48, exit: [R.x + R.seat[0] + .95, R.z + R.seat[1]] };
  morning.hooks.push(({ dist }) => {
    if (morning.alertOpen) return null;
    if (dist(DOOR[0], DOOR[1] + .6) < 1.5) return [1, 2].includes(morning.walkStage) ? null : { label: 'Up to the roof', run: () => roof.up() };   // Boba's walk goes to the street first
    if (!on() || player.seat) return null;
    if (dist(R.x + R.stairs[0], R.z + R.stairs[1] - 1.9) < 1.5) return { label: 'Down to the lobby', run: () => roof.down() };
    if (toShip() < 3.1 && wake < .25) return { label: hasBox(load(storage)) ? 'Hold up the egg' : 'Reach out to it', run: answer };
    if (dist(seat.x, seat.z) < 1.5) return { label: seat.label, low: true, run: () => player.sit(seat) };
    return null;
  });

  return Object.assign(roof, { update(dt, t, quiet) {
    const here = on(); root.visible = here;
    const z = document.getElementById('zone'); if (z && here) { if (z.textContent !== 'THE ROOF') z.textContent = 'THE ROOF'; z.dataset.over = '1'; } else if (z && was && z.dataset.over === '1') z.dataset.over = '0';
    was = here; if (!here) { wake = near = 0; return; }
    build(); const day = morning.phase === 'day'; domes.mesh.material = day ? domes.day : domes.dusk; domes.stars.visible = city.lights.visible = !day; city.material.color.set(day ? '#f2f2f6' : '#4b3d68'); city.hills.material.color.set(day ? '#c3c4ce' : '#4a3560'); bulbs.visible = !day; lamp.intensity = day ? 0 : 7;
    const k = T.MathUtils.smoothstep(9.5 - toShip(), 0, 6.5); near += (k - near) * Math.min(1, dt * 1.6); wake = Math.max(0, wake - dt / 8); const w = T.MathUtils.smoothstep(wake, 0, .35);
    ship.update(dt, t, { near, wake: w, quiet, dusk: !day }); spot.intensity = (day ? 9 : 8) * (near + w * .6);
    clock += dt * (quiet ? 0 : 1 + w * 2); if (spot.intensity > .02 && clock - drawn > .06) { drawn = clock; rainbow(bands.image.data, 64, clock); bands.needsUpdate = true; }   // about fifteen times a second
    if (!met && near > .12) { met = true; morning.say(SAY.first, 4); }
    if (near > .5 && t - hummed > 7) { hummed = t; tone(110, 0, 6, .022); tone(165, .6, 5, .012); }
  } });
}
