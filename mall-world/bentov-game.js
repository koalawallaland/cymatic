// The Pendulum Room's rules. No DOM, no 3D, no sound: the room draws whatever this says.
// Goal: match every pendulum's speed to the gold one, then hold the lever so the beam pulls them into step.
// The swinging is the real coupled-oscillator maths of the Bentov Resonance Laboratory.
import { kuramotoStep, order, pendulumOmega, TAU, clamp } from '../works/bentov-lab/math.js?v=1';
export const KEY = 'mw-bentov', GOLD = 2, HOME = .62, MIN = .42, MAX = .86, STEP = .02, PULL = 4.5, PAR = 75;
// hook: how far each pivot hangs below the beam. tol: how close counts (metres of pendulum). eye: the W4TCHERS camera.
export const LEVELS = [
  { name: 'The gold one', zh: '金色鐘擺', how: 'Drag a pendulum up to speed it up, or down to slow it. Match the gold one.', howZh: '往上拖會變快，往下拖會變慢。讓它跟金色鐘擺一樣快。', len: [.48, .62, .62, .62, .78], hook: [0, 0, 0, 0, 0], tol: .045 },
  { name: 'Crooked hooks', zh: '高低掛鉤', how: 'All four are wrong, and the hooks hang at different heights. Lining them up won’t work. Trust the dial.', howZh: '四個都不準，掛鉤高低也不同。別只看高低，要看刻度盤。', len: [.76, .5, .62, .74, .49], hook: [.13, .02, .06, .0, .15], tol: .036 },
  { name: 'Under the Eye', zh: '監視之眼', how: 'The W4TCHERS left a camera running. When the Eye opens, let go. If it sees you move one, it knocks another loose.', howZh: '監視器還開著。眼睛張開時要放手，被看到就會弄亂另一個鐘擺。', len: [.5, .75, .62, .52, .78], hook: [.05, .15, .0, .12, .03], tol: .03, eye: { shut: 5.2, warn: 1.5, open: 2.4 } },
];
export function createGame(n, rnd = Math.random) {
  const L = LEVELS[n]; return { n, L, len: [...L.len], ph: L.len.map((_, i) => i === GOLD ? 0 : rnd() * TAU), ok: L.len.map((l, i) => i === GOLD || Math.abs(l - HOME) < 1e-9), sel: L.len.findIndex(l => Math.abs(l - HOME) > 1e-9), drag: false, pull: false, hold: 0, r: 0, done: false, time: 0, alarms: 0, eye: L.eye ? { phase: 'shut', t: L.eye.shut + 2 } : null, calm: 0 };
}
export const left = g => g.ok.filter(o => !o).length;
// 'match' is clamped, 'close' is inside the window but still in your hand, otherwise which way it is wrong.
export function status(g, i) { if (i === GOLD) return 'gold'; if (g.ok[i]) return 'match'; const d = g.len[i] - HOME; return Math.abs(d) <= g.L.tol ? 'close' : d < 0 ? 'fast' : 'slow'; }
export const needle = (g, i) => clamp((HOME - g.len[i]) / .24, -1, 1); // −1 slow … 0 right … 1 fast
export function select(g, i) { if (i === GOLD || g.done) return false; g.sel = i; return true; }
export function nextLoose(g, from = g.sel) { for (let k = 1; k <= 5; k++) { const i = (from + k) % 5; if (!g.ok[i]) return i; } return -1; }
function clampOn(g, i, ev) { g.ok[i] = true; g.len[i] = HOME; g.drag = false; ev.push({ e: 'match', i, left: left(g) }); const n = nextLoose(g, i); if (n >= 0) g.sel = n; }
function seen(g, ev) { if (!g.eye || g.eye.phase !== 'open' || g.calm > 0) return false; g.alarms++; g.calm = 1.5; g.drag = false; const good = g.ok.map((o, i) => o && i !== GOLD ? i : -1).filter(i => i >= 0 && i !== g.sel), k = good.length ? good[g.alarms % good.length] : g.sel; g.ok[k] = false; const side = k % 2 ? 1 : -1; g.len[k] = good.length ? HOME + side * .12 : clamp(g.len[k] + (g.len[k] < HOME ? -.06 : .06), MIN, MAX); g.eye.phase = 'shut'; g.eye.t = g.L.eye.shut; ev.push({ e: 'alarm', i: k, own: !good.length }); return true; }
// Moving a pendulum by hand. Drags only clamp on release, so you can feel the window; button presses clamp at once.
export function move(g, i, len, inHand) { const ev = []; if (g.done || i === GOLD) return ev; if (g.ok[i]) { ev.push({ e: 'already', i }); return ev; } const was = status(g, i), next = clamp(len, MIN, MAX); if (Math.abs(next - g.len[i]) < 1e-6) return ev; if (seen(g, ev)) return ev; g.len[i] = next; const now = status(g, i); if (was !== now) ev.push({ e: now === 'close' ? 'enter' : was === 'close' ? 'leave' : 'cross', i }); if (!inHand && now === 'close') clampOn(g, i, ev); return ev; }
export function letGo(g, i) { const ev = []; g.drag = false; if (!g.done && i !== GOLD && status(g, i) === 'close') clampOn(g, i, ev); return ev; }
export function lever(g, on) { const ev = []; if (g.done) return ev; if (on && left(g)) { ev.push({ e: 'slip', i: nextLoose(g, 4) }); return ev; } if (on !== g.pull) ev.push({ e: on ? 'grab' : 'drop' }); g.pull = on; return ev; }
export function step(g, dt) {
  const ev = [], om = g.len.map(pendulumOmega), before = g.ph.map(p => Math.cos(p) > 0); if (!g.done) g.time += dt; g.calm = Math.max(0, g.calm - dt);
  if (g.pull && g.r < .12) g.ph.forEach((_, i) => { if (i !== GOLD) g.ph[i] += (.4 + i * .2) * dt; }); // perfectly opposed pendulums need a nudge to start falling together
  const K = g.done ? PULL : g.pull ? PULL * clamp(.35 + g.hold * 2, 0, 1) : 0; for (let k = 0; k < 2; k++) kuramotoStep(g.ph, om, K, dt / 2); g.r = order(g.ph).r;
  g.ph.forEach((p, i) => { if (!before[i] && Math.cos(p) > 0) ev.push({ e: 'tick', i }); });
  if (!g.done) { g.hold = g.pull ? Math.min(1, g.hold + dt * (g.r > .9 ? .9 : .22) * (g.r > .9 || g.hold < .6 ? 1 : 0)) : Math.max(0, g.hold - dt * .8); if (g.hold >= 1) { g.done = true; g.pull = false; ev.push({ e: 'unlock' }); } }
  const busy = g.done || g.pull || !left(g); // nothing left to move: the Eye goes back to sleep, so it never argues with the lever
  if (g.eye && !busy) { g.eye.t -= dt; if (g.eye.t <= 0) { const n = { shut: 'warn', warn: 'open', open: 'shut' }[g.eye.phase]; g.eye.phase = n; g.eye.t = g.L.eye[n]; ev.push({ e: 'eye', phase: n }); } } else if (g.eye) { if (g.eye.phase !== 'shut') ev.push({ e: 'eye', phase: 'shut' }); g.eye.phase = 'shut'; g.eye.t = g.L.eye.shut; }
  return ev;
}
export const stars = (time, alarms) => 1 + (alarms === 0) + (time <= PAR);
export function load(s = globalThis.localStorage) { try { const d = JSON.parse(s.getItem(KEY)) || {}; return { solved: d.solved || 0, level: clamp(d.level | 0, 0, LEVELS.length - 1), best: d.best || null, mute: !!d.mute }; } catch { return { solved: 0, level: 0, best: null, mute: false }; } }
export function store(d, s = globalThis.localStorage) { try { s.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } }
