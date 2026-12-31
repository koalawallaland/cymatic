// other-end-game.js: the rules of The Other End, Kudos's half of the mushroom network (KT, 29 Dec 2026). No page and no three.js in here.
//   walk  -> he touches one patch after another through the closed mall in Odaiba; each answers and lights the way to the next.
//   tune  -> three caps at the last patch. Hold one until it hums with the others, then let go.
//   link  -> light pulses and words. Home sends a rhythm and a line; he sends the rhythm back with his answer. The last one is played together.
// Nothing can be lost: every miss makes the next try easier, and the last rhythm finishes by itself if nobody taps.
import { free } from './venusfort-plan.js?v=2';
export const KEY = 'mw-two-way', SAVE = 'mw-other-end';
const store = () => { try { return globalThis.localStorage; } catch { return undefined; } };
const read = (k, s) => { try { return s?.getItem(k) ?? null; } catch { return null; } }, write = (k, v, s) => { try { s?.setItem(k, v); return !!s; } catch { return false; } };
export const joined = (s = store()) => read(KEY, s) === '1';
export const join = (s = store()) => { const ok = write(KEY, '1', s); try { s?.removeItem(SAVE); } catch {} return ok; };
export const STAGES = ['walk', 'tune', 'link'];
export function load(s = store()) { try { const o = JSON.parse(read(SAVE, s) || 'null'); if (o?.v === 1 && STAGES.includes(o.at)) return { at: o.at, woke: Math.max(0, Math.min(PATCHES.length, o.woke | 0)) }; } catch {} return { at: 'walk', woke: 0 }; }
export const save = (o, s = store()) => write(SAVE, JSON.stringify({ v: 1, at: o.at, woke: o.woke }), s);

// ---------- the walk: from the door that goes to Las Vegas to the stone seat under the painted sky ----------
export const START = { x: 73.4, z: .4, yaw: Math.PI / 2 }, STAND = { x: -46.9, z: 0, yaw: Math.PI / 2 }, ROOT = { x: -52, z: 0, r: 2.1 }, REACH = 2.9;
// The last one stands in the open: it used to be behind the flower cart, where KT couldn't find it (30 Dec 2026).
export const PATCHES = [{ x: 64.6, z: 1.7 }, { x: 47.6, z: -2.9 }, { x: 31, z: 3 }, { x: 15.2, z: -3.2 }, { x: 2.4, z: 9.6 }, { x: -18.4, z: 3 }, { x: -35.4, z: 1.7 }];
export const near = (me, woke) => { const p = PATCHES[woke]; return p ? Math.hypot(me.x - p.x, me.z - p.z) < REACH : Math.hypot(me.x - ROOT.x, me.z - ROOT.z) < ROOT.r + REACH + 1.2; };
export const clearOf = (x, z) => free(x, z, 0) && PATCHES.every(p => Math.hypot(x - p.x, z - p.z) > .75);

// One small step: along a wall if he meets one, and round a patch instead of into it.
export function stroll(me, a, b) {
  const go = (x, z) => free(x, z, 0) && ((me.x = x), (me.z = z), true); go(me.x + a, me.z + b) || go(me.x + a, me.z) || go(me.x, me.z + b);
  for (const p of PATCHES) { const dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz); if (d >= .8) continue; const u = d > .01 ? [dx / d, dz / d] : [1, 0], side = Math.sign(u[0] * b - u[1] * a) || 1, l = Math.hypot(a, b), turn = side * l; const x = p.x + u[0] * .8 - u[1] * turn, z = p.z + u[1] * .8 + u[0] * turn; go(x, z) || go(p.x + u[0] * .8, p.z + u[1] * .8); }
  return me;
}

// ---------- the three caps. The same notes as KT's trail. ----------
export const CAPS = [{ name: 'Mint', color: '#8dffd0', hz: 220 }, { name: 'Lilac', color: '#d3b2ff', hz: 330 }, { name: 'Amber', color: '#ffc878', hz: 440 }];
export const AIM = .74;
export function makeTune() {
  const g = { i: 0, v: 0, miss: 0, held: false, rest: 0, let: false, get band() { return Math.min(.24, .11 + g.miss * .04); }, get done() { return g.i >= CAPS.length; }, get right() { return Math.abs(g.v - AIM) <= g.band; },
    step(dt, hold) {
      const out = []; if (g.done) return out; if (g.rest > 0) { g.rest -= dt; g.held = hold; return out; }
      if (g.let) { if (hold) return out; g.let = g.held = false; }   // still pressing from the last cap: wait for the finger to lift
      if (hold && g.miss >= 3 && g.v >= AIM) { g.i++; g.v = 0; g.miss = 0; g.rest = .7; g.let = true; out.push('hum'); if (g.done) out.push('done'); return out; }   // after three misses the cap catches itself
      if (hold) { g.v += dt * .36; g.held = true; if (g.v > AIM + g.band + .16) { g.miss++; g.v = 0; g.rest = .5; out.push('over'); } }
      else { if (g.held && g.v > .12) { if (g.right) { g.i++; g.v = 0; g.miss = 0; g.rest = .7; out.push('hum'); if (g.done) out.push('done'); } else { g.miss++; out.push('under'); } } g.held = false; g.v = Math.max(0, g.v - dt * .9); }
      return out; } };
  return g;
}

// ---------- the two-way line ----------
export const TRAVEL = 1.15, EVERY = 1.7, LUB = [0, .36], NEED = 8;
export const ROUNDS = [{ beats: [0] }, { beats: [0, .62] }, { beats: [0, .42, 1.3] }];      // one; two; two quick and a late one
// Right number of pulses, and the long wait in the right place. After two misses the number alone is enough.
export function same(beats, taps, miss = 0) {
  if (taps.length !== beats.length) return false; if (beats.length < 3 || miss >= 2) return true;
  const gap = a => a.slice(1).map((t, i) => t - a[i]), want = gap(beats), got = gap(taps), top = a => a.indexOf(Math.max(...a)); return top(want) === top(got) && Math.max(...got) > Math.min(...got) * 1.2;
}
export function makeLink() {
  const g = { i: 0, at: 'call', t: 0, miss: 0, taps: [], sent: 0, came: 0, sync: 0, hits: 0, beat: -1, get done() { return g.at === 'done'; }, get together() { return g.i >= ROUNDS.length; } };
  const go = at => { g.at = at; g.t = 0; g.sent = g.came = 0; g.taps = []; };
  // how far from the nearest beat as it lands here
  g.off = () => { const u = ((g.t - TRAVEL) % EVERY + EVERY) % EVERY; return Math.min(...[...LUB, EVERY].map(b => Math.abs(u - b))); };
  g.step = dt => {
    const out = []; g.t += dt;
    if (g.at === 'call') { const b = ROUNDS[g.i].beats; while (g.sent < b.length && g.t >= b[g.sent]) { g.sent++; out.push('send'); } while (g.came < b.length && g.t >= b[g.came] + TRAVEL) { g.came++; out.push('land'); } if (g.came === b.length && g.t > b.at(-1) + TRAVEL + .35) { out.push('heard'); go('answer'); } }
    else if (g.at === 'answer') { if (g.taps.length && g.t - g.taps.at(-1) > 2.6) { g.miss++; out.push('again'); go('call'); } else if (!g.taps.length && g.t > 11) { out.push('again'); go('call'); } }
    else if (g.at === 'said') { if (g.t > 4) { g.i++; g.miss = 0; go(g.together ? 'both' : 'call'); if (g.together) out.push('both'); } }
    else if (g.at === 'both') {
      const n = t => { let k = 0; const c = Math.floor(t / EVERY); k = Math.max(0, c) * LUB.length; if (t >= 0) for (const b of LUB) if (t - c * EVERY >= b) k++; return k; };
      while (g.sent < n(g.t)) { g.sent++; out.push('send'); } while (g.came < n(g.t - TRAVEL)) { g.came++; out.push('land'); if (g.t > 22) g.sync = Math.min(1, g.sync + .1); }
      if (g.sync >= 1) { out.push('joined'); go('done'); } }
    return out; };
  g.tap = () => {
    if (g.at === 'answer') { g.taps.push(g.t); const b = ROUNDS[g.i].beats, out = ['pulse']; if (g.taps.length === b.length) { if (same(b, g.taps, g.miss)) { go('said'); out.push('said'); } else { g.miss++; go('call'); g.t = -.9; out.push('again'); } } return out; }
    if (g.at === 'both') { const win = Math.min(.3, .19 + g.miss * .02), beat = Math.round((g.t - TRAVEL) * 100); if (g.t > TRAVEL - .3 && g.off() <= win && Math.abs(beat - g.beat) > 22) { g.beat = beat; g.hits++; g.sync = Math.min(1, g.sync + 1 / NEED); return ['pulse', 'hit']; } g.miss++; return ['pulse']; }
    return []; };
  return g;
}

// ---------- words. Every line is Claude's placeholder for Astra. [ph] ----------
export const SAY = {
  start: ['Kudos: “Every door just goes to more mall.”', 'Kudos：「每扇門後面，都還是商場。」'], p0: ['Kudos: “There you are.”', 'Kudos：「找到你了。」'], p2: ['Kudos: “You’re going somewhere.”', 'Kudos：「你要去哪裡？」'],
  p4: ['Kudos: “Same hum as on the call.”', 'Kudos：「跟通話裡聽到的聲音一樣。」'], p6: ['Kudos: “Okay. I’m following.”', 'Kudos：「好，我跟著你。」'], root: ['Kudos: “This is where they all meet.”', 'Kudos：「原來都匯到這裡。」'],
  over: ['Too far. Let go a little sooner.', '太久了，早一點放開。'], under: ['Not yet. Hold it a little longer.', '還沒，再按久一點。'], hum1: ['One is humming.', '一朵在唱了。'], hum2: ['Two.', '兩朵。'], hum3: ['Kudos: “Come on. Somebody be home.”', 'Kudos：「拜託，家裡要有人在。」'],
  in0: ['Sonny: “Is it on?”', 'Sonny：「有通嗎？」'], out0: ['Kudos: “It’s on.”', 'Kudos：「通了。」'], in1: ['KT: “We can see you. You’re the green one.”', 'KT：「我們看到你了，你是綠色的。」'], out1: ['Kudos: “You’re pink. You’re all over the ceiling.”', 'Kudos：「你們是粉紅色的，整個天花板都是。」'],
  in2: ['Sonny: “When are you coming home?”', 'Sonny：「你什麼時候回家？」'], out2: ['Kudos: “I’m working on it. Leave a light on.”', 'Kudos：「我在想辦法。幫我留一盞燈。」'], again: ['It came again. Send back the same rhythm.', '又傳來了。照同樣的節奏傳回去。'],
  both: ['KT: “Together this time.”', 'KT：「這次一起。」'], joined: ['KT: “Stay where the mushrooms are. We’ll come to you.”', 'KT：「待在有蘑菇的地方，我們去找你。」'], end: ['Kudos: “I’m not going anywhere.”', 'Kudos：「我哪裡都不去。」'],
};
