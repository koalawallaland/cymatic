// dream-look.js — KT's six looks, room by room, for the main game (27 Dec 2026).
// ../look.js has the mirrors, the light in the air and the grade; this file says which room gets what.
//   · one mirror at a time, for the room you are in; it fades out and in at a door, so nothing jumps
//   · beams only under lamps and skylights that are really there, and only while they are lit
//   · the grade follows the room (dream-post.js and pd-pixel.js draw it)
//   · one key light with a direction, the sky light and the lamp you carry as its fill, and haze in the room's own colour.
//     The key is the only light added to the game, it never casts a shadow, and it is always there (at nothing, where a
//     place has a sun of its own), so the number of lights never changes and no material is rebuilt
//   · soft dark edges where walls and furniture meet the floor, from the same footprints you bump into: one draw a room
// Surfaces are in dream-surfaces.js, repeated boxes in world.batch(). ?look=0 or ?fx=0 turns the mirrors and beams off.
import * as T from 'three';
import { makeLook } from '../look.js?v=look10';
import { wet } from '../maps-look.js?v=look8';
import { LAMPS, WET } from './dream-grounds.js?v=look11';
import { ROOF } from './dream-roof.js?v=look8';
import { WING } from './dream-depths-mall.js?v=look8';

const GRADE = { atrium: 'mall', toilets: 'mall', hotel: 'honey', tokyo: 'mall', premium: 'pastel', concourse: 'mall', p2: 'honey', pools: 'water', goldfish: 'honey', skynode: 'night', shrine: 'pastel', zeptoverse: 'dream', aquarium: 'water',
  condo: 'pastel', street: 'pastel', streetDark: 'night', lobby: 'mall', roof: 'dream', depths: 'mall', court: 'mall', arcade: 'night', exit: 'mall', workshop: 'honey', airport: 'mall', aircraft: 'mall', ahwahnee: 'honey', jiufen: 'dream', plaza: 'dream',
  missionbeach: 'pastel', missionmarket: 'pastel', belmont: 'pastel', catalina: 'pastel', catalinabay: 'water' };   // everywhere else outdoors: pastel, so the sunset stays clear

// carry: how bright the lamp you carry is, so pale things beside you don't burn out.
// key: colour, strength, where from. sky/ground: the fill. hold: how much of the sky light stays. haze: colour, from, to (metres).
const L = (key, power, from, sky, ground, hold, lamp, haze, near, far, carry = .5 + .5 * hold) => ({ carry, key: new T.Color(key), power, from: new T.Vector3(...from).normalize(), sky: new T.Color(sky), ground: new T.Color(ground), hold, lamp: new T.Color(lamp), haze: new T.Color(haze), near, far });
const LAMPLIT = [.45, .8, .4], SUNSET = [-.22, .34, -1];   // the painted sky's sun is at -.22, .13, -1
const LIGHT = {
  mall: L('#ffd9ae', .75, LAMPLIT, '#d6cdfb', '#5c4f66', .78, '#ffeedd', '#80597c', 14, 125), honey: L('#ffc88a', .9, LAMPLIT, '#e2cdf0', '#5e4a3c', .78, '#ffe6c8', '#3f2a22', 12, 100),
  water: L('#f4fff4', .45, [.25, 1, .3], '#dfe9f0', '#6d8a8c', .8, '#f4fbf6', '#86b4b8', 14, 85), sunset: L('#ffb482', 1.5, SUNSET, '#dccbff', '#80666e', .8, '#ffeadb', '#e6a3b2', 26, 170, .7),
  own: L('#ffffff', 0, LAMPLIT, '#f0d9e6', '#6d6b65', 1, '#f8e9de', '#262331', 32, 110),
};
const but = (base, o) => ({ ...LIGHT[base], ...o }), C = c => new T.Color(c), V = (...a) => new T.Vector3(...a).normalize();
Object.assign(LIGHT, {
  premium: but('mall', { power: .3, hold: .62, haze: C('#ece0fa'), near: 16, far: 110 }), concourse: but('mall', { power: .55, haze: C('#5a4a4e'), near: 10, far: 95 }), p2: but('honey', { key: C('#ffe08a'), power: .7, haze: C('#6b5a2c'), near: 7, far: 62 }),
  airport: but('sunset', { power: .75 }), aircraft: but('sunset', { power: 1.1 }), ahwahnee: but('honey', { key: C('#ffb482'), from: V(...SUNSET), power: 1.2, haze: C('#6a4450'), near: 18, far: 120 }),
  condo: but('mall', { sky: C('#f1dfe8'), ground: C('#7b6a6c'), key: C('#ffe2d6'), from: V(-1, .7, .15), power: .9, hold: .85, haze: C('#c9b2bd'), near: 16, far: 200 }), workshop: but('honey', { power: .5, hold: .9, haze: C('#3a2432'), near: 8, far: 70 }),
  lobby: but('mall', { power: .7, haze: C('#a8957c'), near: 12, far: 110 }), court: but('mall', { power: .35, key: C('#eaf6ff'), from: V(.2, 1, -.3), haze: C('#4a4058') }), depths: but('honey', { near: 10, far: 90 }), arcade: but('mall', { key: C('#d9b8ff'), power: .6, haze: C('#241c42'), near: 9, far: 80 }),
  roof: but('sunset', { key: C('#ff9a78'), power: .8, haze: C('#6a4478'), near: 30, far: 190 }), plaza: but('sunset', { power: 1.1 }), coast: but('own', { carry: .4, haze: C('#e6a3b2'), near: 34, far: 190 }), street: but('own', { haze: C('#e3d0d4'), near: 34, far: 170 }), streetDark: but('own', { haze: C('#33263f'), near: 16, far: 110 }),
  // KT, 28 Dec 2026: lamps lit under the same pink sky, so the ground sits darker than the sky and the wet paving can show it
  dusk: but('sunset', { key: C('#ff9f78'), power: 1.25, sky: C('#b9a4ea'), ground: C('#6a4a62'), hold: .4, carry: .28, haze: C('#c58aa8'), near: 24, far: 150 }), rainy: but('sunset', { key: C('#ff8f78'), power: .7, sky: C('#9c8fd8'), ground: C('#4a3450'), hold: .32, carry: .3, haze: C('#8e5f8c'), near: 14, far: 100 }),
  zeptoverse: but('mall', { power: .15, hold: .85, haze: C('#66617f'), near: 24, far: 100 }), aquarium: but('water', { power: 0, hold: 1, sky: C('#f0d9e6'), ground: C('#6d6b65'), haze: C('#213b38'), near: 18, far: 65 }),
});
const ROOM = { atrium: 'mall', toilets: 'mall', hotel: 'honey', tokyo: 'mall', pools: 'water', exit: 'lobby', missionbeach: 'coast', missionmarket: 'coast', belmont: 'coast', standard: 'dusk', victorian: 'dusk', cabanas: 'dusk', views: 'dusk', village: 'dusk', shore: 'dusk', delgrounds: 'dusk', catalina: 'dusk', catalinabay: 'dusk', jiufen: 'rainy' };   // the rest go by their own name, and outdoors by 'sunset'
const THEIRS = { goldfish: 1, skynode: 1, shrine: 1 };   // these three light and fog themselves, last of all

// Where things touch the floor. Region in metres: x0, x1, z0, z1, floor height.
const REGIONS = { mall: [-43, 43, -59, 25, 0], premium: [-9, 9, 289, 311, 0], airport: [126, 174, -22, 22, 0], ahwahnee: [396, 444, -22, 22, 0], condo: [862.6, 877.4, -5.4, 5.4, 0], workshop: [954, 966, -5, 5, 0], concourse: [678, 738, -426, -295, .02], lobby: [1295, 1305, 33, 47, .01], standard: [307, 353, -21, 21, .012], victorian: [487, 533, -21, 21, .012], cabanas: [487, 533, 51, 93, .012], views: [487, 533, 123, 165, .012], village: [487, 533, 195, 237, .012], shore: [487, 533, 267, 309, .012], delgrounds: [487, 533, 339, 381, .012], jiufen: [577, 623, -21, 21, .012], aircraft: [146, 154, 63, 82, .05], catalina: [757, 803, -21, -5, 0], depths: [1095, 1145, -32, 32, 0], exit: [1175, 1185, -4, 4, 0], plaza: [690, 726, -247, -212, 0] };
const REGION = { atrium: 'mall', toilets: 'mall', hotel: 'mall', tokyo: 'mall', pools: 'concourse', p2: 'concourse', court: 'depths', arcade: 'depths' };
function contacts(scene, colliders, [x0, x1, z0, z1, y]) {
  const list = colliders.filter(c => { const w = c.maxX - c.minX, d = c.maxZ - c.minZ; return c.minX > x0 - 1 && c.maxX < x1 + 1 && c.minZ > z0 - 1 && c.maxZ < z1 + 1 && Math.min(w, d) < 5 && Math.min(w, d) > .1; }), PAD = .38;
  if (!list.length) return null;
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), at = new Float32Array(list.length * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = list.length;
  list.forEach((c, i) => at.set([(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2, c.maxX - c.minX, c.maxZ - c.minZ], i * 4)); g.setAttribute('foot', new T.InstancedBufferAttribute(at, 4));
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { y: { value: y + .004 } },
    vertexShader: `attribute vec4 foot;uniform float y;varying vec2 q,h;void main(){h=foot.zw*.5;q=position.xz*(foot.zw+${(PAD * 2).toFixed(2)});gl_Position=projectionMatrix*viewMatrix*vec4(foot.x+q.x,y,foot.y+q.y,1.);}`,
    fragmentShader: `varying vec2 q,h;void main(){float d=length(max(abs(q)-h,0.))/${PAD.toFixed(2)};float a=1.-min(d,1.);gl_FragColor=vec4(.05,.02,.07,.5*a*a);}` }));
  m.frustumCulled = false; m.renderOrder = 1; m.raycast = () => {}; m.name = 'look-contacts'; scene.add(m); return m;
}

export function mountLook({ renderer, scene, camera, player, mobile, street, coast, concourse, morning, hemi, lamp, colliders, getPost, places }) {
  const look = makeLook({ renderer, scene, mobile });
  const Q = new URLSearchParams(location.search), off = Q.get('look') === '0' || Q.get('fx') === '0';
  const box = (x, z, w, d, more) => ({ x, z, w, d, ...more });
  // ---- floors you can see yourself in ----
  const FLOORS = {
    atrium: box(0, 0, 32, 48, { strength: .42, rough: .35, blur: 1.6 }), toilets: box(29, 2, 26, 28, { strength: .28, rough: .6, blur: 2.4 }), tokyo: box(0, -41, 48, 34, { strength: .32, rough: .6, blur: 2.4, reach: 110 }),
    premium: box(0, 300, 16, 20, { strength: .3, rough: .3 }), airport: box(150, 0, 46, 42, { strength: .26, rough: .65, blur: 2.6, reach: 110 }), ahwahnee: box(420, 0, 46, 42, { strength: .3, rough: .7, blur: 2.6 }),
    concourse: box(702, -331, 46, 70, { strength: .2, rough: .7, blur: 2.8 }), pools: box(721, -340, 30, 32, { y: .02, strength: .4, rough: .3, blur: 1.4 }), plaza: box(708, -223.5, 34, 21, { strength: .4, rough: .7, blur: 2 }),
    lobby: box(1300, 40, 7.8, 10.8, { y: .01, strength: .4, rough: .3 }), roof: box(ROOF.x, ROOF.z, ROOF.w, ROOF.d, { strength: .35, rough: .9, blur: 2, reach: 160 }), condo: box(870, 0, 14.2, 10.2, { strength: .16, rough: .6, blur: 2.6 }),
    workshop: box(960, 0, 10.2, 8.2, { strength: .22, rough: .6, blur: 2.4 }), exit: box(1180, 0, 8, 6, { strength: .4, rough: .25 }), court: box(1120 + WING.cx, (WING.near + WING.far) / 2, WING.half * 2, WING.far - WING.near, { strength: .26, rough: .6, blur: 2.4 }), streetDark: box(street.road[0], street.road[1], street.road[2], street.road[3], { y: .006, strength: .55, rough: 1, blur: 1.6 }),
    zeptoverse: box(1720, 0, 16, 17, { strength: .16, rough: .45 }),
  };
  FLOORS.missionbeach = FLOORS.missionmarket = FLOORS.belmont = box(coast.road[0], coast.road[1], coast.road[2], coast.road[3], { y: .012, strength: .5, rough: 1, blur: 1.6, reach: 110 });
  // ---- light in the air: [lamps, how] ----
  const grid = (xs, y, zs) => xs.flatMap(x => zs.map(z => [x, y, z]));
  const panel = { color: '#ffe6d0', opacity: .07, r0: .5, r1: 1.7, near: [2.5, 7], fall: 1.3 };
  const BEAMS = {
    atrium: [grid([-12, -4, 4, 12], 5.8, [-12, -4, 4, 12]), { ...panel, length: 5.6 }], tokyo: [grid([-12, -4, 4, 12], 6.8, [-46, -38, -30]), { ...panel, length: 6.6 }],
    toilets: [grid([20, 28, 36], 4.3, [-8, 0, 8]), { ...panel, length: 4.2, r1: 1.3 }], hotel: [grid([-38, -30, -22], 4.3, [-8, 0, 8]), { ...panel, length: 4.2, r1: 1.4 }],
    concourse: [concourse.lamps, { color: '#eef4e0', opacity: .05, r0: .35, r1: .95, length: 2.9, near: [2, 5] }], pools: [concourse.skylights, { color: '#e6fff6', opacity: .15, r0: 1, r1: 1.8, length: 5.1, near: [2, 6] }],
    plaza: [[[-12, -12], [12, -12], [-12, 10], [12, 10], [0, 14]].map(([x, z]) => [708 + x, 4, -230 + z]), { color: '#ffeec4', opacity: .14, r1: 1.7, length: 3.9 }],
    lobby: [[[1300, 3.25, 37.5], [1300, 3.25, 42.5]], { color: '#fff0d8', opacity: .07, r0: .6, r1: 1.5, length: 3.1, near: [1.5, 4] }], workshop: [[[960, 2.3, -2.6]], { color: '#ffc98a', opacity: .2, r1: 1, length: 2.2, near: [1, 3] }],
    condo: [[[865, 2.26, -4.35], [866.6, 2.26, -4.35], [868.2, 2.26, -4.35]], { color: '#ffe2b8', opacity: .12, r0: .1, r1: .42, length: 1.3, near: [1, 2.5] }, () => morning.phase === 'day'],
    streetDark: [street.lamps, { color: '#e8f0ff', opacity: .16, r1: 1.7, length: 4.3, near: [2, 6] }, () => street.lampsOn],
    court: [[[1120 + WING.cx, WING.h - .1, 19]], { color: '#eaf6ff', opacity: .035, r0: 3.6, r1: 5, length: WING.h - .3, near: [3, 8] }],
  };
  BEAMS.missionbeach = BEAMS.missionmarket = BEAMS.belmont = [coast.lamps, { color: '#ffd9a8', opacity: .13, r1: 1.7, length: 4.4, near: [2, 6] }];

  // Beams thin out with distance at the rate the room's haze thickens.
  const lightOf = z => LIGHT[ROOM[z] ?? z] ?? LIGHT.sunset;
  const key = new T.DirectionalLight('#fff', 0); key.name = 'look-key'; scene.add(key, key.target);   // its target stays at the origin: only the direction matters
  const now = { ...LIGHT.own, key: LIGHT.own.key.clone(), from: LIGHT.own.from.clone(), sky: LIGHT.own.sky.clone(), ground: LIGHT.own.ground.clone(), lamp: LIGHT.own.lamp.clone(), haze: LIGHT.own.haze.clone() }, before = new T.Vector3(1e9, 0, 0), shades = {}; let shade = null;
  function lightRoom(dt, amount, horror) {
    const mine = !THEIRS[zone] && morning.phase !== 'event', to = mine ? lightOf(zone) : LIGHT.own, jump = before.distanceTo(player.pos) > 12, e = jump ? 1 : 1 - Math.exp(-dt * 2.5); before.copy(player.pos);
    for (const n of ['key', 'sky', 'ground', 'lamp', 'haze']) now[n].lerp(to[n], e); now.from.lerp(to.from, e); now.power += (to.power - now.power) * e; now.hold += (to.hold - now.hold) * e; now.carry += (to.carry - now.carry) * e; now.near += (to.near - now.near) * e; now.far += (to.far - now.far) * e;
    key.color.copy(now.key); key.intensity = now.power; key.position.copy(now.from).multiplyScalar(10); key.updateMatrixWorld();
    if (!mine) return;
    hemi.color.copy(now.sky); hemi.groundColor.copy(now.ground); hemi.intensity *= now.hold; lamp.color.copy(now.lamp); lamp.intensity *= now.carry;
    if (horror) return;   // the nightmare keeps its own dark
    const f = scene.fog; f.color.lerpColors(now.haze, f.color, amount * .4); f.near = Math.max(1, now.near + (f.near - 32) * .5); f.far = now.far + (f.far - 110) * .5;   // the wind still thickens it
  }
  // ---- the open-air places, the plane and the rooms with no lamps of their own (KT, 28 Dec 2026) ----
  const wetFloor = (k, x, z, w, d, more) => FLOORS[k] = box(x, z, w, d, { y: .006, strength: .8, rough: .8, blur: 1.2, reach: 95, wet: WET[k], ...more });
  wetFloor('standard', 330, 0, 45, 41, { reach: 120 }); wetFloor('aircraft', 150, 78, 45, 41, { strength: .5 }); wetFloor('jiufen', 600, 0, 45, 41, { strength: .85 }); wetFloor('victorian', 510, 0, 45, 41);
  for (const [k, z] of [['cabanas', 72], ['views', 144], ['village', 216], ['shore', 288]]) wetFloor(k, 510, z, 45, 41); wetFloor('delgrounds', 510, 355, 84, 52);
  FLOORS.catalina = FLOORS.catalinabay = box(780, 26, 90, 95, { y: -.535, strength: .5, rough: 1, blur: 1.4, reach: 150 });
  FLOORS.street = { ...FLOORS.streetDark, strength: .22 };   // the same road by day, only damp
  const lantern = { color: '#ffd7a0', opacity: .17, r0: .1, r1: 1.25, length: 2.85, near: [1.6, 5] };
  for (const k in LAMPS) BEAMS[k] = [LAMPS[k], k === 'jiufen' ? { ...lantern, color: '#ff8dbb', opacity: .2, r0: .14, r1: .8, length: 1.75, near: [1, 3.4] } : lantern]; BEAMS.catalinabay = BEAMS.catalina; delete FLOORS.catalinabay;   // aboard, you look down through the glass, so the sea there stays clear
  // Low sun through the windows. slant: how far a shaft runs in x and z for every metre it falls (the painted sun is ahead of you).
  const low = { color: '#ffb98c', opacity: .3, near: [1.2, 4], fall: .5, edge: 1 }, row = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  BEAMS.airport = [row(8, i => [132.5 + i * 5, 3.05, -10]), { ...low, r0: .95, r1: 1.25, length: 3, slant: [.35, 2.1] }]; BEAMS.ahwahnee = [row(7, i => [405 + i * 5, 5, -16.6]), { ...low, opacity: .34, r0: 1.1, r1: 1.6, length: 5, slant: [.4, 1.9] }];
  BEAMS.aircraft = [row(7, i => [147.6, 1.95, 68 + i * 1.45]), { ...low, opacity: .08, r0: .22, r1: .5, length: 1.9, near: [1.4, 4], slant: [1.35, .2] }]; BEAMS.street = [row(6, i => [street.road[0] + (i - 2.5) * 9, 6.5, street.road[1] - 5]), { ...low, color: '#ffe0b8', opacity: .09, r0: 1, r1: 1.7, length: 6.4, near: [3, 9], slant: [.3, 1.2] }];
  BEAMS.premium = [grid([-4, 4], 3.3, [294, 300, 306]), { ...panel, color: '#f1e4ff', opacity: .12, length: 3.2, r1: 1.4 }]; BEAMS.depths = [[1106, 1120, 1134].map(x => [x, 3, 0]), { color: '#ffcf8f', opacity: .14, r0: .2, r1: 1.5, length: 2.9, near: [1.5, 5] }];
  BEAMS.arcade = [[1112, 1120, 1128].map(x => [x, WING.h - .2, -19]), { color: '#c79cff', opacity: .1, r0: .5, r1: 1.7, length: WING.h - .3, near: [2, 6] }]; BEAMS.exit = [[[1180, 2.9, 0]], { ...panel, color: '#ffffff', length: 2.8, r1: 1.5 }];
  BEAMS.roof = [[[ROOF.x - 2, 2.6, ROOF.z + 4.6]], { color: '#ffcf9a', opacity: .16, r1: 1.4, length: 2.5, near: [1.5, 5] }];
  for (const z in BEAMS) { const h = lightOf(z); BEAMS[z][1].haze ??= .9 / (h.far - h.near); }
  const lean = (m, [dx, dz] = [0, 0], list) => { if (!m || !(dx || dz)) return m; const p = m.geometry.attributes.position, n = p.count / list.length; for (let i = 0; i < p.count; i++) { const f = list[Math.floor(i / n)][1] - p.getY(i); p.setX(i, p.getX(i) + f * dx); p.setZ(i, p.getZ(i) + f * dz); } p.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); return m; };

  const floors = {}, beams = {}, made = new Map();   // three rooms share one road, so each is built once, the first time it is needed
  const once = (o, build) => { if (!made.has(o)) made.set(o, build()); return made.get(o); };
  const floorOf = k => FLOORS[k] ? floors[k] ??= once(FLOORS[k], () => { const f = look.floor({ ...FLOORS[k], when: () => on === f }); if (f) { f.spec = FLOORS[k]; if (f.spec.wet) wet(f, f.spec.wet, mobile ? 512 : 1024); } return f; }) : null;
  const beamsOf = k => BEAMS[k] ? beams[k] ??= once(BEAMS[k], () => lean(look.beams(BEAMS[k][0], BEAMS[k][1]), BEAMS[k][1].slant, BEAMS[k][0])) : null;
  let zone = '', on = null, rays = null, raysWhen = null, k = 0, near = [], was = new Uint8Array(0), sorted = -1e9, clock = 0;

  // Which room is this? The game's own names, and the few places that have none.
  const at = (x, z, r) => Math.abs(player.pos.x - x) < r && Math.abs(player.pos.z - z) < r;
  function where(here) {
    const x = player.pos.x, z = player.pos.z;
    if (here === 'condo') return Math.abs(x - 870) < 7.2 && Math.abs(z) < 5.2 ? 'condo' : street.dusk || morning.phase === 'limbo' ? 'streetDark' : 'street';
    if (here === 'concourse' && z < -397) return 'p2';
    if (here === 'airport' && x > 180) return at(1300, 40, 9) ? 'lobby' : at(ROOF.x, ROOF.z, 16) ? 'roof' : at(1180, 0, 8) ? 'exit' : x > 1080 && x < 1160 ? (z > 6 && z < 32 ? 'court' : z < -6 && z > -32 ? 'arcade' : 'depths') : x > 660 && x < 720 && z > -30 && z < 114 ? 'missionbeach' : 'depths';
    return here;
  }
  // The mirror sees a slanted view with no far end, so it would draw the whole mall. Anything past the room's reach, and
  // specks, sparks and halos, sit out its pass. Sorted when the room changes and every few seconds, never per frame.
  const ball = new T.Sphere();
  function sort(reach) { near.length = 0; weigh(scene.children, mobile ? reach * .6 : reach, 0); if (was.length < near.length) was = new Uint8Array(near.length + 256); }
  function weigh(list, reach, deep) {
    for (const o of list) {
      if (o.isLight || o.name === 'look-floor' || o.name === 'look-beams' || o.name === 'look-contacts') continue;
      if (o.isPoints || o.isSprite) { near.push(o); continue; }
      const p = deep ? null : places.ball(o);
      if (p) ball.copy(p);
      else if (o.isMesh) {
        if (o.isSkinnedMesh || !o.geometry?.attributes?.position) continue;
        const g = o.isInstancedMesh ? o : o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
      } else { if (mobile && deep < 4) weigh(o.children, reach, deep + 1); continue; }
      if (mobile && ball.radius < .35 || ball.center.distanceTo(camera.position) - ball.radius > reach) near.push(o);   // on a phone, crumbs stay out of the reflection too
      else if (p && mobile) weigh(o.children, reach, deep + 1);
    }
  }

  return { look, key, get zone() { return zone; }, get floor() { return on; }, get left() { return near.length; },
    // After everything has moved, before the picture is drawn.
    draw(here, dt, quiet, amount = 0, horror = false) {
      const z = where(here); if (z !== zone) { zone = z; getPost()?.setGrade?.(GRADE[z] ?? 'pastel'); if (rays) rays.visible = false; rays = beamsOf(z); raysWhen = BEAMS[z]?.[2] ?? null;
        if (shade) shade.visible = false; const g = REGION[z] ?? z; shade = REGIONS[g] && !off ? shades[g] ??= contacts(scene, colliders, REGIONS[g]) : null; if (shade) shade.visible = true; }
      lightRoom(dt, amount, horror);
      if (rays) rays.visible = !raysWhen || raysWhen();
      const flooded = coast.floodLevel > .01 && FLOORS[zone] === FLOORS.missionbeach, dry = zone === 'streetDark' && !street.dusk;
      const want = flooded || dry ? null : floorOf(zone);
      if (want !== on) { k -= dt * 5; if (k <= 0 || !on) { k = 0; if (on) { on.rt.dispose(); on.drawn = false; } on = want; sorted = -1e9; } } else if (k < 1) k = Math.min(1, k + dt * 2.5);
      if (on) on.strength = on.spec.strength * k;
      clock += dt;
      const hid = !!on && !look.dropped;   // decided before the draw: the mirrors can drop out during it, and what was hidden must still come back
      if (hid) { if (clock - sorted > 4) { sorted = clock; sort(on.spec.reach ?? 60); } for (let i = 0; i < near.length; i++) { const o = near[i]; was[i] = o.visible ? 1 : 0; o.visible = false; } }
      try { look.draw(camera, quiet ? 0 : dt); } finally { if (hid) for (let i = 0; i < near.length; i++) near[i].visible = was[i] === 1; }
    },
  };
}
