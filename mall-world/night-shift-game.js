// Night Shift: the rules (KT, 28 Dec 2026: "forklift work in the mall after hours à la ripley"). KT works the loading dock on an
// ordinary forklift, then uses it to throw out a W4TCHER that came in with the truck. It only ever wants the office door, where
// Sonny is; it never gets in and never touches her (KT, 25 Dec 2026), and KT fights machines, never people (KT, 22 Dec 2026).
// No three.js and no DOM, so node tests run it. Metres and seconds; yaw 0 looks along +z. night-shift-world.js draws it.
export const KEY = 'mw-night-shift';
export const ROOM = { x0: -11, x1: 11, z0: -9, z1: 9 };
export const TRUCK = { z: 1, half: 1.75, deep: 17.4 };                       // the open bay in the right wall and the trailer behind it
export const RACK = { x0: -6.4, x1: 3.2, z0: -9, z1: -7.35, slotZ: -8.1, levels: [1.25, 2.5], slots: [-4.8, -1.6, 1.6] };
export const OFFICE = { x0: -11, x1: -8, z0: .6, z1: 7.2, door: [-7.35, 6.1], window: [-8, 3.2], sonny: [-8.95, 3.2] };
export const REACH = 1.78, SIZE = 1.2, LOW = .08, HIGH = 2.95, BODY = [[.32, .72], [-.62, .72]];   // forks ahead of her, a pallet's side, how far the forks travel, and the truck's two round ends
export const JOBS = [
  { id: 'toys', from: [-4.6, 6.4], to: { x: 7.4, z: -5.6, y: 0 } },
  { id: 'caps', from: [0, 6.6], to: { x: -1.6, z: RACK.slotZ, y: RACK.levels[0] } },
  { id: 'squish', from: [4.6, 6.4], to: { x: 1.6, z: RACK.slotZ, y: RACK.levels[1] } },
];
export const GLITCH = { from: [12.4, 1], creep: .72, hop: 2.3, hopWait: 2.6, lightReach: 7.5, lightHalf: .3, lightFor: .8, dazed: 2.2, knock: 9, loose: 6 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const ahead = (s, d) => [s.x + Math.sin(s.yaw) * d, s.z + Math.cos(s.yaw) * d], forks = s => ahead(s, REACH);

export function createShift() {
  const events = [], tell = (type, o = {}) => events.push({ type, ...o });
  const s = { phase: 'shift', t: 0, clock: 0, bumps: 0, tries: 0, x: 0, z: -.6, yaw: 0, v: 0, turn: 0, lift: LOW, load: null, left: null /* the pallet she just set down, until the forks are out of it */, skipped: false, quiet: 0, honked: 9,
    pallets: JOBS.map(j => ({ id: j.id, x: j.from[0], z: j.from[1], y: 0, yaw: 0, done: false })), glitch: { on: false, x: GLITCH.from[0], z: GLITCH.from[1], yaw: -Math.PI / 2, seen: 0, dazed: 0, hop: 0, hx: 0, hz: 0, wait: 0, door: 0, held: 0, moving: 0, tired: 0 } };
  const g = s.glitch, of = id => s.pallets.find(p => p.id === id), job = () => JOBS.find(j => !of(j.id).done) || null;
  // what a pallet comes to rest on: a shelf if it's over one, or the floor
  const slotAt = (x, z) => z < RACK.z1 - .15 && x > RACK.x0 && x < RACK.x1 ? RACK.slots.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a) : null;
  const under = (x, z, y) => { if (slotAt(x, z) === null) return 0; const l = RACK.levels.filter(h => y >= h - .02); return l.length ? l[l.length - 1] : 0; };

  // How far a round thing of radius r at x, z is into something, and what. tall: how high its underside is, for a load going into a shelf.
  function solid(x, z, r, tall = null) {
    const bay = Math.abs(z - TRUCK.z) < TRUCK.half - r, w = Math.max(ROOM.x0 - x + r, ROOM.z0 - z + r, z + r - ROOM.z1, bay && s.phase !== 'shift' ? x + r - TRUCK.deep : x + r - ROOM.x1), o = Math.min(OFFICE.x1 - x + r, z + r - OFFICE.z0, OFFICE.z1 - z + r), k = overRack(x, z, r);
    if (w > 0) return ['wall', w]; if (o > 0) return ['office', o]; if (k > 0 && (tall === null || !RACK.levels.some((h, i) => tall > h + .02 && tall < (RACK.levels[i + 1] ?? 9) - .2))) return [tall === null ? 'rack' : 'shelf', k]; return null;
  }
  const overRack = (x, z, r) => Math.min(RACK.z1 - z + r, x + r - RACK.x0, RACK.x1 - x + r);
  // The forks against a pallet: they slide in if they're low enough and square to it, or they hit it.
  function pocket(p, x, z, yaw) { const c = Math.cos(p.yaw), n = Math.sin(p.yaw), dx = x - p.x, dz = z - p.z, off = Math.round(wrap(yaw - p.yaw) / (Math.PI / 2)) * Math.PI / 2, a = wrap(yaw - p.yaw - off), lx = c * dx - n * dz, lz = n * dx + c * dz, side = Math.abs(Math.cos(off)) > .5 ? lx : lz, deep = Math.abs(Math.cos(off)) > .5 ? lz : lx; return { a, side, deep, in: Math.abs(lx) < SIZE / 2 + .5 && Math.abs(lz) < SIZE / 2 + .5 }; }
  const fits = (p, q) => Math.abs(q.a) < .3 && Math.abs(q.side) < .34 && s.lift < p.y + LOW + .1 && s.lift > p.y - .02;
  // Everything the truck would be touching there: [what, how far in], or null.
  function hits(x, z, yaw) {
    const S = Math.sin(yaw), C = Math.cos(yaw), fx = x + S * REACH, fz = z + C * REACH; let what = null, sum = 0; const add = (w, n) => { what ||= w; sum += n; }, wall = h => h && add(...h);
    for (const [d, r] of BODY) { const X = x + S * d, Z = z + C * d; wall(solid(X, Z, r)); for (const p of s.pallets) if (p.id !== s.load && p.y < 1) { const n = r + SIZE * .5 - hyp(X - p.x, Z - p.z); if (n > 0) add('pallet', n); } }
    if (s.load && s.load !== 'glitch') { const base = s.lift - LOW; wall(solid(fx, fz, .56, base)); for (const p of s.pallets) if (p.id !== s.load && Math.abs(p.y - base) < 1.05) { const n = SIZE * .92 - hyp(fx - p.x, fz - p.z); if (n > 0) add('pallet', n); } }
    else { const w = solid(fx + S * .3, fz + C * .3, .12, 1.4); if (w && w[0] !== 'shelf') add(...w);
      for (const p of s.pallets) { if (p.id === s.left) continue; const q = pocket(p, fx, fz, yaw), n = 1.02 - hyp(fx - p.x, fz - p.z); if (n > 0 && q.in && s.lift < p.y + 1.15 && s.lift > p.y - .1 && !fits(p, q)) add(s.lift > p.y + LOW + .1 ? 'high' : 'crooked', n); } }
    return what && [what, sum];
  }

  // in: { go: -1..1, turn: -1..1 (left is +), fork: -1..1, horn: bool }
  function drive(dt, c) {
    const heavy = s.load ? .78 : 1, want = clamp(c.go, -1, 1) * (c.go < 0 ? 2.1 : 2.9) * heavy, k = Math.sign(want) === Math.sign(s.v) || !want ? 3.4 : 6; s.v += clamp(want - s.v, -k * dt, k * dt);
    s.turn += (clamp(c.turn, -1, 1) - s.turn) * Math.min(1, dt * 9);
    let yaw = s.yaw + s.turn * (1.05 + .35 * Math.min(1, Math.abs(s.v))) * dt, x = s.x, z = s.z;
    // A little help lining up with a pallet you're clearly driving at.
    if (!s.load && s.v > .15) for (const p of s.pallets) { const [fx, fz] = forks(s), q = pocket(p, fx, fz, s.yaw), d = hyp(p.x - fx, p.z - fz); if (d < 2 && Math.abs(q.a) < .42 && Math.abs(q.side) < .6 && Math.abs(wrap(Math.atan2(p.x - s.x, p.z - s.z) - s.yaw)) < .5) { const e = Math.min(1, dt * 3.2); yaw -= q.a * e; const base = s.yaw - q.a, rx = Math.cos(base), rz = -Math.sin(base), off = (p.x - fx) * rx + (p.z - fz) * rz; x += rx * off * e; z += rz * off * e; } }
    // and with the place it goes
    if (s.load && s.load !== 'glitch' && s.v > .15) { const j = JOBS.find(q => q.id === s.load); if (j) { const [fx] = forks(s), dz = Math.abs(j.to.z - s.z); if (j.to.y && dz < 3.4 && Math.abs(fx - j.to.x) < .8 && Math.abs(wrap(s.yaw - Math.PI)) < .4) { const e = Math.min(1, dt * 2.6); yaw += wrap(Math.PI - s.yaw) * e; x += (j.to.x - fx) * e; } } }
    const nx = x + Math.sin(yaw) * s.v * dt, nz = z + Math.cos(yaw) * s.v * dt; const now = hits(s.x, s.z, s.yaw), into = (x, z, a) => { const h = hits(x, z, a); return h && !(now && h[1] < now[1] - 1e-7) ? h[0] : null; }; let hit = into(nx, nz, yaw);   // already touching something, she can always make it better
    if (!hit) { s.x = nx; s.z = nz; s.yaw = wrap(yaw); }
    else { if (!into(s.x, s.z, yaw)) s.yaw = wrap(yaw); else if (!into(s.x + Math.sin(s.yaw) * s.v * dt, s.z + Math.cos(s.yaw) * s.v * dt, s.yaw)) { s.x += Math.sin(s.yaw) * s.v * dt; s.z += Math.cos(s.yaw) * s.v * dt; hit = null; }
      if (hit) { if (Math.abs(s.v) > .5 && s.quiet <= 0) { s.quiet = 1.2; if (hit !== 'high' && hit !== 'crooked' && hit !== 'shelf' && Math.abs(s.v) > 1.2) s.bumps++; tell('bump', { what: hit, hard: Math.abs(s.v) }); } if (Math.abs(s.v) > .3) s.v *= -.12; else s.v = 0; } }
    s.quiet -= dt; if (s.left) { const p = of(s.left), [fx, fz] = forks(s); if (hyp(p.x - fx, p.z - fz) > 1.25) s.left = null; }
  }
  function lifting(dt, c) {
    const was = s.lift, f = clamp(c.fork, -1, 1); let to = clamp(was + f * (f < 0 ? 1.15 : .95) * dt, LOW, HIGH); const [fx, fz] = forks(s);
    if (s.load && s.load !== 'glitch') {
      const p = of(s.load), rest = under(fx, fz, was - LOW + .03), low = rest + LOW; if (slotAt(fx, fz) !== null && f > 0) { const top = RACK.levels.find(h => h > was - LOW + .03); if (top) to = Math.min(to, top + LOW - .25); }
      const k = overRack(fx, fz, .56) > 0;   // over the rack it only comes down squarely on an empty shelf
      if (k && f < 0 && to <= low + .06) { const slot = slotAt(fx, fz), full = s.pallets.some(q => q !== p && q.y === rest && q.x === slot && q.z === RACK.slotZ), ok = rest && fz < RACK.slotZ + .6 && Math.abs(fx - slot) < .85 && !full; if (!ok) { s.lift = Math.min(was, Math.max(to, (RACK.levels.filter(h => was - LOW >= h - .02).pop() ?? 0) + LOW + .06)); s.lifting = 0; if (s.quiet <= 0) { s.quiet = 1.2; tell('bump', { what: full ? 'full' : 'edge', hard: 0 }); } return; } }
      if (to <= low + .035 && f < 0) { s.lift = low; put(p, fx, fz, rest); return; } s.lift = to;
    } else if (!s.load) {
      const p = f > 0 && s.phase === 'shift' ? s.pallets.find(p => { const q = pocket(p, fx, fz, s.yaw); return Math.abs(q.deep) < .5 && Math.abs(q.side) < .36 && Math.abs(q.a) < .32 && was < p.y + LOW + .1 && to >= p.y + LOW + .01 && was >= p.y - .02; }) : null;
      if (p) { s.load = p.id; s.left = null; p.done = false; tell('pick', { id: p.id }); } else if (f < 0) for (const q of s.pallets) { const h = q.y + LOW; if (hyp(fx - q.x, fz - q.z) < .8 && was >= h - .02 && to < h && q.y) to = h; }
      s.lift = to;
    } else s.lift = to;
    if (Math.abs(s.lift - was) > 1e-4) s.lifting = Math.sign(s.lift - was); else s.lifting = 0;
  }
  function put(p, x, z, y) {
    const j = JOBS.find(q => q.id === p.id); p.y = y; p.x = y ? slotAt(x, z) : x; p.z = y ? RACK.slotZ : z; p.yaw = y ? 0 : s.yaw; s.load = null; s.left = p.id; s.lifting = 0;
    p.done = Math.abs(p.y - j.to.y) < .05 && hyp(p.x - j.to.x, p.z - j.to.z) < (j.to.y ? .3 : .85); tell(p.done ? 'placed' : 'down', { id: p.id, y });
  }

  // ---------- the W4TCHER ----------
  const free = (x, z) => x > ROOM.x0 + .5 && (x < ROOM.x1 - .5 || Math.abs(z - TRUCK.z) < 1.1) && z > RACK.z1 + .4 && z < ROOM.z1 - .5 && !(x < OFFICE.x1 + .45 && z > OFFICE.z0 - .45 && z < OFFICE.z1 + .45) && !s.pallets.some(p => p.id !== s.load && p.y < .5 && hyp(p.x - x, p.z - z) < 1.1);
  function shake(why) { const [fx, fz] = forks(s); let best = null; for (let i = 0; i < 12; i++) { const a = s.yaw + Math.PI / 2 + i * Math.PI / 6, X = fx + Math.sin(a) * 2.6, Z = fz + Math.cos(a) * 2.6; if (free(X, Z)) { best = [X, Z]; break; } } s.load = null; Object.assign(g, { x: fx, z: fz, held: 0, seen: 0, dazed: 0, hop: .4, hx: (best?.[0] ?? fx) - fx, hz: (best?.[1] ?? fz) - fz, wait: 2.4, tired: 0 }); tell('loose', { why }); s.phase = 'hunt'; }
  function hunt(dt) {
    const [fx, fz] = forks(s), dx = g.x - s.x, dz = g.z - s.z, far = hyp(dx, dz), off = Math.abs(wrap(Math.atan2(dx, dz) - s.yaw)), reach = hyp(g.x - fx, g.z - fz); g.moving = 0; g.wait -= dt;
    if (reach < .72 && s.lift < .5 && g.hop <= 0 && s.v > -.2) { s.load = 'glitch'; g.held = 0; g.dazed = 0; s.phase = 'held'; return tell('caught'); }
    if (g.hop > 0) { const k = Math.min(dt, g.hop) / .4; const X = g.x + g.hx * k, Z = g.z + g.hz * k; if (free(X, Z)) { g.x = X; g.z = Z; } g.hop -= dt; g.moving = 1; return; }
    if (g.dazed > 0) { if ((g.dazed -= dt) <= 0) { g.tired = 1.1; g.seen = 0; } return; }
    // Held in the headlights it can't look away for long, and then it can't see at all for a moment.
    g.tired -= dt; const lit = far < GLITCH.lightReach && off < GLITCH.lightHalf && g.tired <= 0; g.seen = clamp(g.seen + (lit ? dt / GLITCH.lightFor : -dt * .8), 0, 1); if (g.seen >= 1) { g.dazed = GLITCH.dazed; g.door = 0; return tell('dazed'); }
    if (reach < 1.7 && g.wait <= 0) { const side = Math.sign(Math.sin(Math.atan2(dx, dz) - s.yaw)) || 1; for (const q of [side, -side]) { const a = s.yaw + Math.PI / 2 * q, X = g.x + Math.sin(a) * GLITCH.hop, Z = g.z + Math.cos(a) * GLITCH.hop; if (free(X, Z)) { g.hx = X - g.x; g.hz = Z - g.z; g.hop = .4; g.wait = GLITCH.hopWait; g.door = 0; return tell('hop'); } } g.wait = .5; }
    const [tx, tz] = OFFICE.door, ex = tx - g.x, ez = tz - g.z, left = hyp(ex, ez); g.yaw += wrap(Math.atan2(far < 5 ? -dx : ex, far < 5 ? -dz : ez) - g.yaw) * Math.min(1, dt * 5);
    if (left < .5) { const was = g.door; g.door += dt; if (Math.floor(was / 1.5) !== Math.floor(g.door / 1.5)) tell('knock'); if (g.door > GLITCH.knock) { s.phase = 'again'; s.t = s.v = s.lifting = 0; s.tries++; return tell('again'); } return; }
    let vx = ex / left, vz = ez / left; const pace = GLITCH.creep * (s.tries ? .85 : 1); if (far < 3) { vx += dx / far * .7; vz += dz / far * .7; const l = hyp(vx, vz) || 1; vx /= l; vz /= l; }
    for (const a of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1]) { const c = Math.cos(a), n = Math.sin(a), X = g.x + (vx * c - vz * n) * pace * dt, Z = g.z + (vx * n + vz * c) * pace * dt; if (free(X, Z)) { g.x = X; g.z = Z; g.moving = 1; break; } }
  }
  function held(dt) {
    [g.x, g.z] = forks(s); g.yaw = s.yaw + Math.PI; const inside = g.x > ROOM.x1 + 1.5; if (inside && s.lift < .55) { s.load = null; s.phase = 'leave'; g.x = Math.max(g.x, ROOM.x1 + 2); return tell('dumped'); }
    g.held = s.lift < 1 && !inside ? g.held + dt : Math.max(0, g.held - dt * 2); if (g.held > GLITCH.loose) shake('low');
  }

  return {
    s, events, job, get target() { return JOBS.find(j => j.id === s.load)?.to || null; },
    take() { return events.splice(0); },
    // The night's first half is over once everything's away and she has backed clear of the last one.
    step(dt, c = {}) {
      c = { go: 0, turn: 0, fork: 0, horn: false, ...c }; s.t += dt; s.honked += dt; if (['shift', 'hunt', 'held', 'leave'].includes(s.phase)) { s.clock += dt; drive(dt, c); lifting(dt, c); }
      if (c.horn && s.honked > 1.4) { s.honked = 0; tell('horn'); if (s.phase === 'hunt' && g.dazed <= 0 && g.hop <= 0 && hyp(g.x - s.x, g.z - s.z) < 5) { const a = Math.atan2(g.x - s.x, g.z - s.z), X = g.x + Math.sin(a) * 1.2, Z = g.z + Math.cos(a) * 1.2; g.door = 0; if (free(X, Z)) { g.hx = X - g.x; g.hz = Z - g.z; g.hop = .4; } } }
      if (s.phase === 'shift') { const [fx, fz] = forks(s); if (!job() && !s.load && s.pallets.every(p => hyp(p.x - fx, p.z - fz) > 1.5)) { s.phase = 'alarm'; s.t = 0; s.v = 0; tell('alarm'); } }
      else if (s.phase === 'hunt') hunt(dt); else if (s.phase === 'held') held(dt);
      else if (s.phase === 'leave') { if (s.x + Math.max(0, Math.sin(s.yaw)) * (REACH + .7) < ROOM.x1 - .1 && s.x < ROOM.x1 - .9) { s.phase = 'done'; s.t = 0; s.v = 0; tell('done'); } }
      else if (s.phase === 'again' && s.t > 2.6) this.fight();
    },
    fight() { Object.assign(g, { on: true, x: 9.6, z: 1, yaw: -Math.PI / 2, seen: 0, dazed: 0, hop: 0, wait: 0, door: 0, held: 0, tired: 0 }); s.phase = 'hunt'; s.t = 0; s.load = null; if (s.x > 6) { s.x = 0; s.z = -2; s.yaw = Math.PI / 2; } tell('fight'); },
    skipTo(phase) { s.skipped = true; if (phase === 'alarm' || phase === 'hunt') { for (const j of JOBS) Object.assign(of(j.id), { x: j.to.x, z: j.to.z, y: j.to.y, yaw: 0, done: true }); s.load = null; Object.assign(s, { x: .5, z: -1.5, yaw: 1.34, v: 0, lift: LOW, phase: 'alarm', t: 0 }); if (phase === 'hunt') this.fight(); else tell('alarm'); } },
  };
}
// How the shift went, for the card at the end.
export const grade = s => ({ time: Math.round(s.clock), bumps: s.bumps, stars: 1 + (s.bumps <= 3 ? 1 : 0) + (s.tries === 0 && s.clock < 420 ? 1 : 0) });
export const load = store => { try { const v = JSON.parse(store?.getItem(KEY) || '{}'); return { won: !!v.won, best: v.best > 0 ? v.best : null, stars: clamp(v.stars | 0, 0, 3) }; } catch { return { won: false, best: null, stars: 0 }; } };
export const save = (store, r) => { const o = load(store), n = { won: true, best: o.best ? Math.min(o.best, r.time) : r.time, stars: Math.max(o.stars, r.stars) }; try { store?.setItem(KEY, JSON.stringify(n)); } catch {} return n; };
