// daycare-game.js: the rules of a shift at Sonny's Daycare. No drawing in here, so every rule can be tested.
// A shift moves through the building: front desk, kitchen, yard, bedroom, then the night. One device runs the game. The other
// person is played by the game itself (makeBot), or by a second device in private mode. Both only ever send the same small acts.

// The building, from above. x runs left to right, z runs from the lobby (far) to the yard (near). Rooms are rectangles you can stand in.
export const ROOMS = { play: [-3.6, 3.6, -1.45, 3.1], kitchen: [-11.6, -4.4, -.95, 3.1], bed: [4.4, 11.3, -1.75, 3.1], yard: [-6.8, 3.6, 3.9, 10.6], office: [4.4, 9.3, 3.9, 8.1], old: [-19.2, -12.4, -3.7, 3.1] };
export const DOORS = [['play', 'kitchen', -4, .9], ['play', 'bed', 4, .9], ['play', 'yard', 0, 3.5], ['bed', 'office', 6.4, 3.5], ['yard', 'office', 4, 6], ['kitchen', 'old', -12, .9]];
export const DOOR_W = .62;
export const ROOM_NAME = { play: 'Playroom', kitchen: 'Kitchen', bed: 'Bedroom', yard: 'Yard', office: 'Camera room', old: 'Old playroom' };
export const roomAt = (x, z) => Object.keys(ROOMS).find(k => { const [a, b, c, d] = ROOMS[k]; return x >= a - .01 && x <= b + .01 && z >= c - .01 && z <= d + .01; }) || null;
const inDoor = (x, z) => DOORS.some(([a, b, dx, dz]) => (a === 'play' && b === 'yard') || (a === 'bed' && b === 'office') ? Math.abs(x - dx) < DOOR_W && Math.abs(z - dz) < .55 : Math.abs(z - dz) < DOOR_W && Math.abs(x - dx) < .55);
export const canStand = (x, z) => !!roomAt(x, z) || inDoor(x, z);
const nearestRoom = (x, z) => roomAt(x, z) || Object.keys(ROOMS).map(k => { const [a, b, c, d] = ROOMS[k]; return [Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d)), k]; }).sort((p, q) => p[0] - q[0])[0][1];
// The way from one spot to another, through the doors.
export function route(fx, fz, tx, tz) {
  const from = nearestRoom(fx, fz), to = nearestRoom(tx, tz), [a, b, c, d] = ROOMS[to], end = [Math.max(a, Math.min(b, tx)), Math.max(c, Math.min(d, tz))]; if (from === to) return [end];
  const seen = { [from]: null }, q = [from]; while (q.length) { const r = q.shift(); if (r === to) break; for (const D of DOORS) { const o = D[0] === r ? D[1] : D[1] === r ? D[0] : null; if (o && !(o in seen)) { seen[o] = [r, D]; q.push(o); } } }
  const way = []; for (let r = to; seen[r]; r = seen[r][0]) { const [A, B, dx, dz] = seen[r][1], up = (A === 'play' && B === 'yard') || (A === 'bed' && B === 'office'), side = (r === B ? 1 : -1) * (B === 'kitchen' || B === 'old' ? -1 : 1) * .5; way.unshift(up ? [dx, dz - side] : [dx - side, dz], up ? [dx, dz + side] : [dx + side, dz]); } return [...way, end];
}
export const SPOT = { desk: [0, -1.35], fridge: [-10.5, -.8], board: [-7.7, -.85], oven: [-5.5, -.85], bread: [-6.6, -.85], hoop: [-4.6, 5.1], swing: [1.7, 4.97], castle: [-1.9, 8.8], gate: [-6.4, 9.6], music: [10.9, -1.5], power: [4.7, -1.5], cams: [7.35, 4.75], cocoa: [8.9, 6.2], boxA: [-4.7, 2.7], boxB: [9.1, 4.3], ventA: [-9.2, 2.9], ventB: [1.3, 2.7], ventC: [10.9, 2.8], slide: [-15.74, -3.6], horse: [-14.3, -.95], phone: [-17.5, 1.15], door: [-2.8, -1.35] };   // door: the secret door to Ciao Garden, there only while a W4TCHER is in
// The slide in the old playroom: up the ladder, along the top, and down. Where she is after t seconds, as [x, y, z], or null when it's done.
export const SLIDE_T = { top: 1.9, on: 2.35, walk: 2.95, sit: 3.4, end: 4.35, done: 4.85 }, RIDE = 5;   // seconds: up the ladder, onto the platform, along it, sit, slide, stand
export const SLIDE = [[0, -15.74, 0, -4.17], [1.9, -15.74, 1.385, -4.39], [2.35, -15.74, 1.385, -4.95], [2.95, -14.65, 1.385, -4.95], [3.4, -14.65, 1.3, -4.5], [4.35, -14.65, .12, -2.75], [4.85, -14.65, 0, -2.3]];
export function slideAt(t) { const i = SLIDE.findIndex(p => p[0] > t); if (i < 0) return null; const a = SLIDE[Math.max(0, i - 1)], b = SLIDE[Math.max(1, i)], k = Math.max(0, (t - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * k); }
export const FAR = 2, NEAR = 1.6;   // metres: how far off a W4TCHER stays, and as near as she will ever walk to one
export const LAMPS = [[-10.9, 2.6], [-3.2, 2.7], [7.9, 2.7]];
export const SLOTS = [[-1, .7], [1, .7], [-1.9, 1.5], [1.9, 1.5], [0, 1.9], [0, .2]];
export const STOOLS = [[-9.3, 1.1], [-8.1, 1.1], [-6.9, 1.1], [-9.3, 2.15], [-8.1, 2.15], [-6.9, 2.15]];
export const BEDS = [[5.5, -.95], [7.1, -.95], [8.7, -.95], [5.5, 1.75], [7.1, 1.75], [8.7, 1.75]];
export const PLAYERS = [[-3.6, 6.4], [1.7, 6.9], [-1, 7.6], [-2.6, 9.1], [.6, 9], [-5.2, 7.4]];
export const LAYERS = { sandwich: ['bread', 'lettuce', 'cheese', 'tomato', 'bread'] };
export const TELLS = { bow: 'look', eye: 'look', smile: 'look', swap: 'look', hollow: 'photo', wire: 'hall', watcher: 'hall' };   // which check shows what is wrong with a copy
const NIGHT = [null, 'look', 'scared', 'photo', null, 'hall', null];
export const STAGES = ['desk', 'cook', 'yard', 'sleep', 'night'];
export const NIGHT_LEN = 96, WATCH = 5;
// [ph] Placeholder words, for Astra to rewrite. `by` is who can say it.
export const LINES = {
  okay: { by: 'sonny', text: 'I’m okay!' }, look: { by: 'sonny', text: 'Can you look at this one?' }, help: { by: 'sonny', text: 'Help! One got in!' }, need: { by: 'sonny', text: 'Can you help me?' }, love: { by: 'sonny', text: 'Love you, Mama!' }, wait: { by: 'sonny', text: 'Wait!' }, go: { by: 'sonny', text: 'Go go go!' }, ready: { by: 'sonny', text: 'I can see them on my cameras!' }, safe: { by: 'sonny', text: 'Everyone’s safe!' },
  glitch: { by: 'kt', text: 'GET AWAY FROM HER—YOU GLITCH!' },   // KT's own words, for the moment a W4TCHER shows up
  check: { by: 'kt', text: 'How’s my girl? You okay?' }, real: { by: 'kt', text: 'That one’s real. Let them in.' }, twice: { by: 'kt', text: 'Look twice. Something’s off.' }, coming: { by: 'kt', text: 'I’m coming!' }, proud: { by: 'kt', text: 'You’ve got this, Sonny.' }, lovek: { by: 'kt', text: 'Love you more.' }, sent: { by: 'kt', text: 'On it. Look, I sent you something.' }, lights: { by: 'kt', text: 'The lights went out. I’ll fix it if you guide me.' }, tired: { by: 'kt', text: 'My scout’s out of battery. Trust your eyes.' }, nobody: { by: 'kt', text: 'Nobody’s at the desk yet.' }, done: { by: 'kt', text: 'We did it. Together.' },
  clear: { by: 'kt', text: 'All clear, baby. I kept watch.' },
};
export const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function tellsFor(b, where) { return Object.keys(TELLS).filter(k => (where === 'any' || TELLS[k] === where) && !(k === 'bow' && (!b.bow || b.kind === 'kitty')) && !(k === 'smile' && b.kind === 'kitty') && !(k === 'swap' && !b.bow && !b.bib && !b.pacifier)); }
export function makeNight(roster, seed = 1, plan = NIGHT) {
  const r = rng(seed), pool = roster.map(b => [r(), b]).sort((a, b) => a[0] - b[0]).map(a => a[1]), take = f => pool.splice(Math.max(0, pool.findIndex(f)), 1)[0];
  return plan.map(p => { const wrong = p && p !== 'scared', b = take(p === 'scared' ? q => q.scared : q => !q.scared && (!wrong || tellsFor(q, p).length)), can = wrong ? tellsFor(b, p) : []; return { id: b.id, tell: wrong ? can[Math.floor(r() * can.length)] : null }; });
}
// Lights Out: KT crosses six open stretches. Each has one eye that looks away for part of its turn.
export const STRETCH = 6, BREAKERS = [2, 4, 6], DASH = 1.15;
export const eyeOf = k => ({ period: 8.2 - k * .3, away: 3.5 - k * .14, shift: k * 2.9 + 4 });
export function eyeState(k, t) { const e = eyeOf(k), at = (t + e.shift) % e.period; return at < e.away ? { away: true, left: e.away - at } : { away: false, left: e.period - at }; }
// Little timing games: a marker that swings 0..1, good in the green middle.
export const needle = t => .5 - .5 * Math.cos(t * 2.5), GREEN = [.36, .64], inGreen = t => { const n = needle(t); return n > GREEN[0] && n < GREEN[1]; };

export function createDaycare({ roster, seed = 1, night = makeNight(roster, seed) }) {
  const s = { stage: 'desk', phase: 'shift', t: 0, i: -1, gap: 2.2, visitor: null, babies: [], calm: 100, saved: 0, turned: 0, mistakes: 0, rescued: 0, sonny: { x: 0, z: -.4, path: [], then: null, vx: 0, vz: 0, dizzy: 0 }, boba: 0, hugWait: 0, cocoa: 0, scouts: 3, helped: {}, intruder: null, kt: { here: 0, asked: false }, mission: null, missionDone: false, cook: null, yard: null, sleep: null, night: null, using: null, slide: null, total: night.length }, out = [];
  const emit = (type, o = {}) => out.push({ type, ...o }), of = id => roster.find(b => b.id === id), r = rng(seed + 99), o = s.sonny, calm = n => { s.calm = Math.max(0, Math.min(100, s.calm + n)); }, baby = id => s.babies.find(b => b.id === id);
  function enter(stage) { s.stage = stage; s.using = null; s.ride = null; if (s.slide) { s.slide = null; [, o.x, , o.z] = SLIDE[SLIDE.length - 1]; } o.path = []; o.then = null; const n = s.babies.length, ids = s.babies.map(b => b.id);
    if (stage === 'cook') s.cook = { q: ids.map((id, k) => ({ id, kind: ['salad', 'pizza', 'sandwich'][k % 3] })), k: 0, step: 'fridge', p: 0, t: 0, stack: [] };
    if (stage === 'yard') s.yard = { hoop: 0, swing: 0, castle: 0, t: 0, run: null, ran: false }; if (stage === 'sleep') s.sleep = { tucked: [], music: false };
    if (stage === 'night') { s.night = { t: 0, next: 5, jobs: [], n: 0 }; for (const b of s.babies) b.crying = false; } emit('stage', { stage }); if (!n && stage !== 'night' && stage !== 'home') enter('night'); if (stage === 'home') { s.phase = 'home'; emit('home'); } }
  const after = () => { if (s.stage === 'desk' && s.i >= night.length - 1 && !s.visitor && !s.intruder) enter('cook'); };
  function nextVisitor() { s.i++; const n = night[s.i]; if (!n) return after(); s.visitor = { ...n, at: 0, checks: { look: false, photo: false, hall: false }, scouted: false }; emit('bell', { id: n.id }); }
  function startLights() { if (s.phase !== 'shift' || s.missionDone) return; s.phase = 'lights'; s.mission = { t: 0, stop: 0, dash: 0, lit: 0, fear: .15, spotted: 0, hugs: 0 }; s.using = null; emit('lightsout'); }
  function goaway(how) { const id = s.intruder.id; s.intruder = null; s.gap = Math.max(s.gap, 3); emit('gone', { id, how }); after(); }
  function letGo(at) { s.intruder = { id: at.id, x: at.x, z: at.z, path: [], think: 0, lamps: [0, 0, 0], stun: 2, t: 0 }; s.kt.asked = false; s.using = null; emit('intruder', { id: at.id }); }
  function yardDone() { const y = s.yard; if (y.hoop >= 3 && y.swing >= 4 && y.castle >= 4) { if (!y.ran) { y.ran = true; const b = s.babies[s.babies.length - 1]; y.run = { id: b.id, x: 0, z: 9.2, wait: 1.6 }; emit('runaway', { id: b.id }); } else if (!y.run) enter('sleep'); } }
  // What happens when Sonny gets where she was going.
  const use = {
    door() { if (s.intruder && !(s.kt.here > 0)) { s.using = 'garden'; emit('door'); } },   // her safe place (KT, 25 Dec 2026): the shift stops while she's in the garden, and KT keeps watch
    desk() { if (s.stage === 'desk') { s.using = 'desk'; emit('using', { what: 'desk' }); } },
    fridge() { const c = s.cook; if (s.stage === 'cook' && c.step === 'fridge') { c.step = 'make'; c.p = 0; c.stack = []; emit('took', { kind: c.q[c.k].kind }); } },
    make() { const c = s.cook; if (s.stage === 'cook' && c.step === 'make') { s.using = c.q[c.k].kind; c.t = 0; emit('using', { what: s.using }); } },
    serve({ id }) { const c = s.cook; if (s.stage !== 'cook' || c.step !== 'serve') return; const q = c.q[c.k]; if (q.id !== id) { emit('nope', { id }); return; } baby(id).fed = true; c.k++; c.step = 'fridge'; calm(6); emit('served', { id, kind: q.kind }); if (c.k >= c.q.length) enter('yard'); },
    hoop() { if (s.stage === 'yard' && s.yard.hoop < 3) { s.using = 'hoop'; s.yard.t = 0; emit('using', { what: 'hoop' }); } }, swing() { if (s.stage === 'yard' && s.yard.swing < 4) { s.using = 'swing'; s.yard.t = 0; emit('using', { what: 'swing' }); } }, castle() { if (s.stage === 'yard' && s.yard.castle < 4) { s.using = 'castle'; emit('using', { what: 'castle' }); } },
    tuck({ id }) { if (s.stage === 'sleep' && !s.sleep.tucked.includes(id)) { s.sleep.tucked.push(id); calm(4); emit('tucked', { id }); } },
    music() { if (s.stage === 'sleep' && !s.sleep.music) { s.sleep.music = true; emit('music'); } }, power() { if (s.stage !== 'sleep') return; if (s.sleep.music && s.sleep.tucked.length >= s.babies.length) enter('night'); else emit('notyet'); },
    slide() { if (s.phase === 'shift') { s.slide = { t: 0, y: 0 }; emit('climb'); } }, horse() { if (s.phase === 'shift') { s.ride = { t: 0, end: RIDE }; emit('rock'); } }, phone() { const j = s.night?.jobs.find(q => q.kind === 'ring'); if (j) use.job({ key: j.key }); else emit('oldphone'); },   // the old playroom
    cams() { s.using = 'cams'; emit('using', { what: 'cams' }); }, cocoa() { if (s.cocoa <= 0) { s.cocoa = 30; calm(25); emit('cocoa'); } else emit('cocoaEmpty'); },
    job({ key }) { const n = s.night, j = n?.jobs.find(q => q.key === key); if (!j) return; n.jobs.splice(n.jobs.indexOf(j), 1); calm(5); if (j.kind === 'cry') baby(j.id).crying = false; emit('fixed', { kind: j.kind, id: j.id, spot: j.spot }); if (j.kind === 'ring') emit('say', { id: 'proud', by: 'kt', ring: true }); },
    hug({ id }) { if (s.hugWait > 0 && !s.mission) return; s.hugWait = 3; if (s.mission) { s.mission.fear = Math.max(0, s.mission.fear - .16); s.mission.hugs++; } calm(3); emit('hug', { id }); },
  };
  const makeSpot = () => ({ salad: SPOT.board, pizza: SPOT.oven, sandwich: SPOT.bread })[s.cook?.q[s.cook.k]?.kind] || SPOT.board;
  const where = (what, q) => what === 'make' ? makeSpot() : what === 'serve' ? (() => { const p = STOOLS[s.babies.findIndex(b => b.id === q.id)]; return p && [p[0], p[1] > 1.6 ? p[1] + .6 : p[1] - .6]; })() : what === 'tuck' ? (() => { const p = BEDS[s.babies.findIndex(b => b.id === q.id)]; return p && [p[0] + .75, p[1] + .2]; })() : what === 'job' ? s.night?.jobs.find(j => j.key === q.key)?.at : what === 'hug' ? q.at : SPOT[what];
  const hop = () => { if (s.ride && s.ride.t > .8) s.ride.end = Math.min(s.ride.end, s.ride.t + .45); };   // asking for anything else stops her rocking the horse
  const act = {
    move({ x, z }) { hop(); if (o.dizzy > 0 || s.slide || s.ride || !Number.isFinite(x) || !Number.isFinite(z)) return; s.using = null; o.then = null; o.vx = o.vz = 0; o.path = route(o.x, o.z, x, z); },
    drive({ x, z }) { if (Math.hypot(x, z) > .15) hop(); if (o.dizzy > 0 || s.slide || s.ride) return; const l = Math.hypot(x, z); o.vx = l > .15 ? x / Math.max(1, l) : 0; o.vz = l > .15 ? z / Math.max(1, l) : 0; if (l > .15) { s.using = null; o.path = []; o.then = null; } },
    use({ what, ...q }) { hop(); if (o.dizzy > 0 || s.slide || s.ride || !use[what] || (s.intruder && what !== 'hug' && what !== 'door')) return; const p = where(what, q); if (!p) return; s.using = null; o.vx = o.vz = 0; o.path = route(o.x, o.z, p[0], p[1]); o.then = { what, q }; },
    leave() { s.using = null; },
    back() { if (s.using !== 'garden') return; s.using = null; s.calm = 100; if (s.intruder) goaway('garden'); emit('say', { id: 'clear', by: 'kt' }); },
    check({ how }) { const v = s.visitor; if (!v || v.at < 1 || !(how in v.checks)) return; v.checks[how] = true; emit('checked', { how, wrong: !!v.tell && TELLS[v.tell] === how }); },
    letin() { const v = s.visitor; if (!v || v.at < 1 || s.intruder) return; s.visitor = null; s.gap = 3.4; if (v.tell) { s.mistakes++; calm(-15); letGo({ id: v.id, x: 3.1, z: -.7 }); } else { s.babies.push({ id: v.id, slot: s.babies.length }); s.saved++; emit('welcome', { id: v.id }); } },
    shutter() { const v = s.visitor; if (!v || v.at < 1 || s.intruder) return; if (v.tell) { s.turned++; s.visitor = null; s.gap = 3.4; emit('caught', { id: v.id, tell: v.tell }); } else { s.mistakes++; calm(-8); v.again = (v.again || 0) + 1; emit('sad', { id: v.id }); } },
    chop({ n = .1 }) { const c = s.cook; if (s.using !== 'salad') return; c.p = Math.min(1, c.p + Math.max(0, Math.min(.12, n))); if (c.p >= 1) made(); },
    bake() { const c = s.cook; if (s.using !== 'pizza') return; if (inGreen(c.t)) { c.p += 1 / 3; emit('good'); if (c.p > .99) made(); } else emit('miss'); },
    stack({ item }) { const c = s.cook; if (s.using !== 'sandwich') return; if (LAYERS.sandwich[c.stack.length] === item) { c.stack.push(item); emit('good'); if (c.stack.length === LAYERS.sandwich.length) made(); } else emit('miss'); },
    shoot() { const y = s.yard; if (s.using !== 'hoop') return; if (inGreen(y.t)) { y.hoop++; emit('score', { n: y.hoop }); if (y.hoop >= 3) { s.using = null; calm(4); yardDone(); } } else emit('miss'); },
    push() { const y = s.yard; if (s.using !== 'swing') return; if (inGreen(y.t)) { y.swing++; emit('pushed', { n: y.swing }); if (y.swing >= 4) { s.using = null; calm(4); yardDone(); } } else emit('miss'); },
    pat() { const y = s.yard; if (s.using !== 'castle') return; y.castle++; emit('patted', { n: y.castle }); if (y.castle >= 4) { s.using = null; calm(4); yardDone(); } },
    boba() { if (s.boba > 0) return; s.boba = 20; if (s.mission) s.mission.fear = Math.max(0, s.mission.fear - .4); calm(10); emit('boba', {}); },
    scout() { const v = s.visitor; if (!v || s.scouts < 1 || v.scouted) return; s.scouts--; v.scouted = true; emit('scouted', { wrong: !!v.tell }); },
    // KT helps once in each part of the shift; at night she can zap things from outside while the scout has battery.
    kthelp() { const g = s.stage; if (g === 'cook' && !s.helped.cook && s.cook.step === 'fridge') { s.helped.cook = 1; s.cook.step = 'make'; s.cook.p = 0; s.cook.stack = []; emit('kthelp', { what: 'groceries' }); } else if (g === 'yard' && !s.helped.yard) { s.helped.yard = 1; const y = s.yard; if (y.run) { const id = y.run.id; y.run = null; emit('found', { id, by: 'kt' }); emit('kthelp', { what: 'gate' }); yardDone(); } else { if (y.castle < 4) { y.castle = 4; if (s.using === 'castle') s.using = null; } else if (y.swing < 4) { y.swing = 4; if (s.using === 'swing') s.using = null; } else { y.hoop = 3; if (s.using === 'hoop') s.using = null; } emit('kthelp', { what: 'play' }); yardDone(); } } else if (g === 'sleep' && !s.helped.sleep) { const b = s.babies.find(q => !s.sleep.tucked.includes(q.id)); if (b) { s.helped.sleep = 1; emit('kthelp', { what: 'lullaby' }); use.tuck({ id: b.id }); } } else if (g === 'night' && s.scouts > 0) { const j = s.night.jobs.find(q => q.kind !== 'cry' && q.kind !== 'ring') || s.night.jobs.find(q => q.kind !== 'ring'); if (j) { s.scouts--; emit('kthelp', { what: 'zap' }); use.job({ key: j.key }); } } },
    come() { if (!s.intruder || s.kt.here) return; s.kt.here = 3.2; s.intruder.stun = 9; emit('ktin', {}); },
    lights() { if (s.stage === 'night' && !s.missionDone && !s.intruder) startLights(); },
    dash() { const m = s.mission; if (s.phase !== 'lights' || m.dash > 0 || m.stop >= STRETCH) return; m.dash = 1e-6; emit('dash', { k: m.stop }); },
    say({ id }) { if (!Object.hasOwn(LINES, id)) return; emit('say', { id, by: LINES[id].by }); if (id === 'help' && s.intruder) s.kt.asked = true; },
  };
  function made() { const c = s.cook; c.step = 'serve'; s.using = null; emit('made', { kind: c.q[c.k].kind, id: c.q[c.k].id }); }
  function walk(dt) { if (s.slide) { s.slide.t += dt; const p = s.phase === 'shift' ? slideAt(s.slide.t) : null; if (p) { [o.x, s.slide.y, o.z] = p; } else { const [, x, , z] = SLIDE[SLIDE.length - 1]; o.x = x; o.z = z; s.slide = null; calm(4); emit('slid'); } return; } if (s.ride) { s.ride.t += dt; if (s.phase !== 'shift') s.ride = null; else if (s.ride.t >= s.ride.end) { s.ride = null; calm(3); emit('rode'); } if (s.ride) return; } if (o.dizzy > 0) return; const v = (s.intruder ? 3.3 : 2.9) * dt; if (o.vx || o.vz) { const nx = o.x + o.vx * v, nz = o.z + o.vz * v; if (canStand(nx, nz)) { o.x = nx; o.z = nz; } else if (canStand(nx, o.z)) o.x = nx; else if (canStand(o.x, nz)) o.z = nz; return; }
    let left = v; while (o.path.length && left > 0) { const [x, z] = o.path[0], d = Math.hypot(x - o.x, z - o.z); if (d <= left) { o.x = x; o.z = z; left -= d; o.path.shift(); } else { o.x += (x - o.x) / d * left; o.z += (z - o.z) / d * left; left = 0; } } if (!o.path.length && o.then) { const n = o.then; o.then = null; use[n.what](n.q); } }
  // It never gets near her (KT: "don't let the glitch get so close to her"). Inside this many metres it backs off, sideways if there's a wall behind it.
  function keepOff(w, dt, far) { const d = Math.hypot(w.x - o.x, w.z - o.z); if (d >= far) return; const a = Math.atan2(w.x - o.x, w.z - o.z), step = Math.min(far - d + .02, 4.2 * dt); let best = null; for (const q of [0, .5, -.5, 1, -1, 1.5, -1.5]) { const x = w.x + Math.sin(a + q) * step, z = w.z + Math.cos(a + q) * step, e = Math.hypot(x - o.x, z - o.z); if (canStand(x, z) && (!best || e > best[2] + 1e-4)) best = [x, z, e]; } if (best && best[2] > d + step * .2) { [w.x, w.z] = best; w.path = []; w.think = 0; return; }
    if (d > FAR - .35) return; const [x0, x1, z0, z1] = ROOMS[roomAt(w.x, w.z) || roomAt(o.x, o.z) || 'play'].map((n, i) => n + (i % 2 ? -.4 : .4)); [w.x, w.z] = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].sort((p, q) => Math.hypot(q[0] - o.x, q[1] - o.z) - Math.hypot(p[0] - o.x, p[1] - o.z))[0]; w.path = []; w.think = .6; w.t = 0; emit('flicker'); }   // cornered: it glitches across the room instead
  function rescue() { s.rescued++; s.calm = 45; s.kt.asked = true; s.kt.here = 3.2; if (s.intruder) s.intruder.stun = 9; emit('ktin', { rescue: true }); }
  function nightStep(dt) { const n = s.night; n.t += dt; if (!s.missionDone && n.t > NIGHT_LEN * .42) { n.jobs = []; for (const b of s.babies) b.crying = false; startLights(); return; } if (n.t >= NIGHT_LEN) { enter('home'); return; } for (const j of n.jobs) j.t += dt; calm(-dt * .55 * n.jobs.length); if ((n.next -= dt) > 0 || n.jobs.length >= 2 || n.t > NIGHT_LEN - 9) return; n.next = 7 + r() * 4; const used = n.jobs.map(j => j.spot || j.id), free = [...s.babies.map((b, k) => ({ kind: 'cry', id: b.id, at: [BEDS[k][0] + .75, BEDS[k][1] + .2] })), ...['boxA', 'boxB'].map(q => ({ kind: 'spark', spot: q, at: SPOT[q] })), ...['ventA', 'ventB', 'ventC'].map(q => ({ kind: 'vent', spot: q, at: SPOT[q] })), { kind: 'ring', spot: 'phone', at: SPOT.phone }].filter(j => !used.includes(j.spot || j.id)), kinds = [...new Set(free.map(j => j.kind))], kind = kinds[n.n % kinds.length], pick = free.filter(j => j.kind === kind), j = pick[Math.floor(r() * pick.length)]; if (!j) return; n.jobs.push({ ...j, key: ++n.n, t: 0 }); if (j.kind === 'cry') baby(j.id).crying = true; emit('job', { kind: j.kind, id: j.id, spot: j.spot }); }
  function step(dt) {
    if (s.phase === 'home') return; s.t += dt; for (const k of ['boba', 'hugWait', 'cocoa']) s[k] = Math.max(0, s[k] - dt); o.dizzy = Math.max(0, o.dizzy - dt); const px = o.x, pz = o.z; walk(dt); { const w = s.intruder, n = w && Math.hypot(o.x - w.x, o.z - w.z); if (w && n < NEAR && n < Math.hypot(px - w.x, pz - w.z)) { o.x = px; o.z = pz; o.path = []; o.then = null; } }   // and she won't walk into it
    const k = s.kt; if (k.here > 0 && (k.here -= dt) <= 0) { k.here = 0; if (s.intruder) goaway('kt'); }
    if (s.intruder) { const w = s.intruder; w.t += dt; w.stun = Math.max(0, w.stun - dt); LAMPS.forEach(([x, z], j) => { if (w.lamps[j] < 1 && Math.hypot(o.x - x, o.z - z) < .85) { w.lamps[j] = Math.min(1, w.lamps[j] + dt / .6); if (w.lamps[j] === 1) emit('lamp', { j }); } });
      keepOff(w, dt, k.here > 0 ? FAR + 1.1 : FAR); if (k.here > 0) return; if (w.lamps.every(q => q === 1)) { goaway('lamps'); return; }
      if (w.stun <= 0) { if ((w.think -= dt) <= 0) { w.think = .4; w.path = route(w.x, w.z, o.x, o.z); } let left = Math.min(2.3, 1.5 + w.t * .02) * dt; while (w.path.length && left > 0 && Math.hypot(o.x - w.x, o.z - w.z) > FAR + .1) { const [x, z] = w.path[0], d = Math.hypot(x - w.x, z - w.z); if (d <= left) { w.x = x; w.z = z; left -= d; w.path.shift(); } else { w.x += (x - w.x) / d * left; w.z += (z - w.z) / d * left; left = 0; } }
        if (Math.hypot(o.x - w.x, o.z - w.z) < FAR + .25) { calm(-dt * 5); if (s.calm <= 0) rescue(); } } return; }
    if (s.phase === 'lights') { const m = s.mission; m.t += dt; m.spotted = Math.max(0, m.spotted - dt); m.fear = Math.min(1, m.fear + dt * .018);
      if (m.dash > 0) { m.dash += dt / DASH; if (!eyeState(m.stop, m.t).away) { m.dash = 0; m.spotted = 1.6; m.fear = Math.min(1, m.fear + .12); emit('spotted', { k: m.stop }); } else if (m.dash >= 1) { m.dash = 0; m.stop++; emit('reached', { stop: m.stop }); if (BREAKERS.includes(m.stop)) { m.lit++; emit('breaker', { lit: m.lit }); } if (m.stop === STRETCH) { s.missionDone = true; s.phase = 'shift'; s.mission = null; s.night.next = 5; emit('lightson'); } } } return; }
    if (s.calm <= 0) { rescue(); return; }
    if (s.stage === 'desk') { if (s.visitor) s.visitor.at = Math.min(1, s.visitor.at + dt / 5); else if ((s.gap -= dt) <= 0) nextVisitor(); }
    if (s.stage === 'cook' && s.using) s.cook.t += dt;
    if (s.stage === 'yard') { const y = s.yard; if (s.using) y.t += dt; if (y.run) { const q = y.run, [gx, gz] = SPOT.gate; if (q.wait > 0) q.wait -= dt; else { const d = Math.hypot(gx - q.x, gz - q.z); if (d > .1) { q.x += (gx - q.x) / d * dt * 1.15; q.z += (gz - q.z) / d * dt * 1.15; } else calm(-dt * 2); } if (Math.hypot(o.x - q.x, o.z - q.z) < .95) { y.run = null; calm(6); emit('found', { id: q.id, by: 'sonny' }); yardDone(); } } }
    if (s.stage === 'night') nightStep(dt); else calm(-dt * .12);
  }
  // What to do next, in plain words, and where. The page points an arrow at it.
  function quest() { const c = s.cook, y = s.yard, left = Math.max(0, night.length - Math.max(0, s.i) - (s.visitor || s.i < 0 ? 0 : 1));
    if (s.stage === 'home') return { text: 'Sun’s up!' }; if (s.phase === 'lights') return { text: 'Guide KT past the W4TCHERS' }; if (s.intruder) { const j = s.intruder.lamps.map((q, i) => [q, i]).filter(q => q[0] < 1).sort((a, b) => Math.hypot(LAMPS[a[1]][0] - o.x, LAMPS[a[1]][1] - o.z) - Math.hypot(LAMPS[b[1]][0] - o.x, LAMPS[b[1]][1] - o.z))[0]; return { text: `Light the mushrooms: ${s.intruder.lamps.filter(q => q === 1).length} of 3`, at: j && LAMPS[j[1]] }; }
    if (s.stage === 'desk') return s.visitor ? s.using === 'desk' ? { text: s.visitor.at < 1 ? 'Someone’s coming in' : 'Inspect the visitor', left } : { text: 'Go to the front desk', at: SPOT.desk, use: { what: 'desk' }, left } : { text: 'Wait for visitors', left };
    if (s.stage === 'cook') { const q = c.q[c.k], n = of(q.id).name; return c.step === 'fridge' ? { text: `${n} wants ${q.kind === 'pizza' ? 'pizza' : 'a ' + q.kind}. Get food from the fridge`, at: SPOT.fridge, use: { what: 'fridge' } } : c.step === 'make' ? { text: { salad: 'Chop the salad', pizza: 'Bake the pizza', sandwich: 'Stack the sandwich' }[q.kind], at: makeSpot(), use: { what: 'make' } } : { text: `Give it to ${n}`, at: STOOLS[s.babies.findIndex(b => b.id === q.id)], use: { what: 'serve', id: q.id } }; }
    if (s.stage === 'yard') return y.run ? { text: `${of(y.run.id).name} is running for the gate!`, at: [y.run.x, y.run.z], run: true } : y.swing < 4 ? { text: 'Push the swing', at: SPOT.swing, use: { what: 'swing' } } : y.hoop < 3 ? { text: 'Play basketball', at: SPOT.hoop, use: { what: 'hoop' } } : { text: 'Build a sandcastle', at: SPOT.castle, use: { what: 'castle' } };
    if (s.stage === 'sleep') { const k = s.babies.findIndex(b => !s.sleep.tucked.includes(b.id)); return k >= 0 ? { text: `Tuck in ${of(s.babies[k].id).name}`, at: BEDS[k], use: { what: 'tuck', id: s.babies[k].id } } : !s.sleep.music ? { text: 'Wind up the music box', at: SPOT.music, use: { what: 'music' } } : { text: 'Turn off the big light', at: SPOT.power, use: { what: 'power' } }; }
    const j = s.night?.jobs[0]; return j ? { text: { cry: `${j.id ? of(j.id).name : ''} is crying`, spark: 'Fix the sparking power box', vent: 'Something’s in the vent! Shut it', ring: 'The old phone is ringing' }[j.kind], at: j.at, use: { what: 'job', key: j.key } } : { text: 'Keep watch till sunrise', at: SPOT.cams, use: { what: 'cams' }, soft: true }; }
  const stars = () => 1 + (s.mistakes <= 1 && s.rescued === 0 ? 1 : 0) + (s.mistakes === 0 && s.rescued === 0 ? 1 : 0);
  // who's on the rocking horse: an animal who isn't signed in for this shift, so nobody is ever in two places
  const away = roster.filter(b => !['onesie', 'kitty'].includes(b.kind) && !night.some(v => (v.id || v) === b.id)), rider = away.length ? away[seed % away.length].id : null;
  return { s, night, of, rider, stars, quest, step, act(type, q = {}) { if (Object.hasOwn(act, type)) act[type](q || {}); }, take() { return out.splice(0); } };
}

// The game playing the other one. It hears what you say and answers the way KT or Sonny would, a beat later.
export function makeBot(role, game, { seed = 5 } = {}) {
  const r = rng(seed), todo = []; let checkIn = 26, told = -1, wary = 0, tap = 0, idle = 0; const later = (t, f) => todo.push({ t, f }), say = (id, t = .8) => later(t, () => game.act('say', { id }));
  function hear(e) { const s = game.s;
    if (role === 'kt') {
      if (e.type === 'say' && e.by === 'sonny') { if (e.id === 'look') { if (!s.visitor) say('nobody'); else if (s.scouts < 1 && !s.visitor.scouted) say('tired'); else { later(.7, () => game.act('scout')); const wrong = !!s.visitor.tell; say(wrong ? 'twice' : 'real', 2.6); } } if (e.id === 'help') { if (s.intruder) { say('coming', .5); later(4, () => game.act('come')); } else say('proud'); } if (e.id === 'need') { const can = s.stage === 'night' ? s.scouts > 0 && s.night.jobs.some(j => j.kind !== 'ring') : !s.helped[s.stage]; say(can ? 'sent' : 'proud'); if (can) later(1.4, () => game.act('kthelp')); } if (e.id === 'love') say('lovek'); if (e.id === 'okay') say('proud'); if (e.id === 'go') later(.25, () => game.act('dash')); }
      if (e.type === 'lightsout') say('lights', 1.4); if (e.type === 'lightson') say('done', 1.2);
    } else {
      if (e.type === 'say' && e.by === 'kt') { if (e.id === 'check') say('okay'); if (e.id === 'lovek') say('love'); if (e.id === 'twice') wary = 1; if (e.id === 'real') wary = -1; }
      if (e.type === 'bell') { wary = 0; later(1, () => game.act('use', { what: 'desk' })); later(9, () => ['look', 'photo', 'hall'].forEach((how, k) => later(k * 1.5, () => game.act('check', { how })))); if (r() < .8) say('look', 6.2); later(17, () => { const v = game.s.visitor; if (!v) return; const wrong = v.tell ? wary >= 0 || r() < .5 : wary > 0 && r() < .5; game.act(wrong ? 'shutter' : 'letin'); if (wrong && !v.tell) later(3, () => { wary = -1; game.act('letin'); }); }); }
      if (e.type === 'intruder') say('help', 1); if (e.type === 'runaway') say('need', 1); if (e.type === 'lightsout') say('ready', 3.6); if (e.type === 'lightson') say('safe', 1.2);
    }
  }
  function step(dt) { const s = game.s; for (const q of todo.slice()) if ((q.t -= dt) <= 0) { todo.splice(todo.indexOf(q), 1); q.f(); } if (s.phase === 'home') return;
    if (role === 'kt') { if (s.phase === 'shift' && !s.intruder && (checkIn -= dt) <= 0) { checkIn = 50 + r() * 20; game.act('say', { id: 'check' }); } return; }
    const o = s.sonny, busy = o.path.length || o.then; if (s.intruder) { const q = game.quest(); if (q.at && !busy) game.act('move', { x: q.at[0], z: q.at[1] }); return; }
    if (s.mission) { const m = s.mission; if (m.t < 6) return; const e = eyeState(m.stop, m.t), code = m.stop * 2 + (e.away ? 1 : 0); if (!m.dash && m.stop < STRETCH && code !== told && (!e.away || e.left > DASH + .75)) { told = code; game.act('say', { id: e.away ? 'go' : 'wait' }); } if (m.fear > .5 && s.babies[0]) game.act('use', { what: 'hug', id: s.babies[0].id, at: [o.x, o.z] }); return; }
    if ((tap -= dt) > 0) return; tap = .3 + r() * .25; if (s.stage === 'desk') return; if (s.using) { const c = s.cook, y = s.yard; if (s.using === 'salad') game.act('chop', { n: .07 }); if (s.using === 'pizza' && inGreen(c.t)) game.act('bake'); if (s.using === 'sandwich') game.act('stack', { item: LAYERS.sandwich[c.stack.length] }); if (s.using === 'hoop' && inGreen(y.t)) game.act('shoot'); if (s.using === 'swing' && inGreen(y.t)) game.act('push'); if (s.using === 'castle') game.act('pat'); if (s.using !== 'cams') return; if (!game.s.night?.jobs.length) return; }
    if (busy) return; const q = game.quest(); if ((idle += .4) < 1) return; idle = 0; if (q.run) game.act('move', { x: q.at[0], z: q.at[1] }); else if (q.use) game.act('use', q.use); }
  return { role, hear, step };
}
