// The numbers behind the Bentov Resonance Laboratory, checked against answers known some other way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../works/bentov-lab/math.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m ?? ''} ${a} vs ${b}`);

test('a one-metre pendulum takes about two seconds, and length and pace invert', () => { near(M.TAU / M.pendulumOmega(1), 2.006, .001); near(M.lengthFor(M.pendulumOmega(.7) / M.TAU), .7, 1e-12); });
test('two oscillators lock once the coupling passes the difference in their paces', () => {
  const om = [1, 1.4], Kc = M.criticalCoupling(om); near(Kc, .4, 1e-3);
  const run = K => { const ph = [0, 2]; for (let i = 0; i < 60000; i++) M.kuramotoStep(ph, om, K, .01); const a = ph[1] - ph[0]; for (let i = 0; i < 5000; i++) M.kuramotoStep(ph, om, K, .01); return Math.abs(ph[1] - ph[0] - a); };
  assert.ok(run(Kc * 1.08) < 1e-6, 'locked'); assert.ok(run(Kc * .9) > .5, 'drifting'); });
test('the lock threshold holds for a mixed group of five', () => {
  const om = [2, 2.1, 2.25, 2.3, 2.55], Kc = M.criticalCoupling(om), spread = K => { const ph = [0, 1, 2, 3, 4]; for (let i = 0; i < 40000; i++) M.kuramotoStep(ph, om, K, .01); const a = [...ph]; for (let i = 0; i < 20000; i++) M.kuramotoStep(ph, om, K, .01); const d = ph.map((p, i) => p - a[i]); return Math.max(...d) - Math.min(...d); };
  assert.ok(spread(Kc * 1.1) < 1e-4); assert.ok(spread(Kc * .85) > 1); });
test('resonance peaks at the natural pace with gain Q and a quarter-turn lag', () => { const r = M.driven(2, 2, 9); near(r.gain, 9, 1e-9); near(r.lag, Math.PI / 2, 1e-9); near(M.driven(.001, 2, 9).gain, 1, 1e-5); });
test("Bentov's 7 Hz needs a 50 cm path at 7 m/s, and the heart end repeats every beat", () => {
  near(M.roundTripHz(.5, 7), 7, 1e-12); const o = { bpm: 60, L: .5, c: 7, far: .5 }; near(M.aortaPressure(0, .13, o), M.aortaPressure(0, 3.13, o), 1e-9);
  near(M.aortaPressure(.2, .1, { ...o, far: 0 }), Math.sin(Math.PI * (.1 - .2 / 7) / .28), 1e-9, 'no echo means one travelling push'); });
test('a body tuned to 7 Hz moves more near 7 Hz than one tuned to 4', () => { const o = { bpm: 60, L: .5, c: 7, far: .6, bodyQ: 6 }, a = M.bandShare(M.bodySpectrum({ ...o, bodyHz: 7 }), 6, 8), b = M.bandShare(M.bodySpectrum({ ...o, bodyHz: 4 }), 6, 8); assert.ok(a > b * 5, `${a} ${b}`); });
test('taps give a rate, ignore one missed tap, and refuse too few', () => { assert.equal(M.tapRate([0, 800]), null); const t = [0, 800, 1610, 2400, 4000, 4800, 5600]; near(M.tapRate(t).perMin, 75, 1); });
test('chest motion: finds a planted 72 bpm beat that rings at 7 Hz, and refuses noise', () => {
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647 - .5, rec = beat => Array.from({ length: 1800 }, (_, i) => { const t = i / 60, u = t % (60 / 72), b = beat ? .12 * Math.exp(-u * 9) * Math.sin(M.TAU * 7.1 * u) : 0; return { t, x: rnd() * .02, y: rnd() * .02, z: 9.8 + .05 * Math.sin(t * 1.5) + b + rnd() * .02 }; });
  const r = M.analyseMotion(rec(true)); near(r.bpm, 72, 2.5); near(r.peakHz, 7.1, .5); const q = M.analyseMotion(rec(false)); assert.equal(q.bpm, null); assert.ok(r.share7 > q.share7 * 1.8, `${r.share7} ${q.share7}`); assert.ok(M.analyseMotion(rec(true).slice(0, 300)).error); });
test('pitch finds the note under a louder overtone, and silence has none', () => { const sr = 48000, b = Float32Array.from({ length: 2048 }, (_, i) => .1 * Math.sin(M.TAU * 220 * i / sr) + .25 * Math.sin(M.TAU * 440 * i / sr)); near(M.pitch(b, sr).hz, 220, 1); assert.equal(M.pitch(new Float32Array(2048), sr).hz, null); });
test('drum overtones sit at the known Bessel ratios', () => { const z = M.drumZeros(); near(z[0].z, 2.40483, 1e-4); near(z[1].z / z[0].z, 1.5933, 1e-3); near(z[2].z / z[0].z, 2.1355, 1e-3); });
test('a plate answers with the mode whose tone it is given, and its diagonal stays still', () => { const m = M.plateModes(40 * (9 + 25), 40); assert.deepEqual([m[0].m, m[0].n], [3, 5]); near(M.plateField(m, .37, .37), 0, 1e-9); });
test('a string swings widest on its own notes', () => { const at = f => Math.max(...Array.from({ length: 50 }, (_, i) => M.stringSwing(f, 100, i / 49))); assert.ok(at(200) > at(250) * 5); near(M.stringSwing(200, 100, 1), 0, 1e-12); });
test('golden tiles never settle into a repeat and a phason only flips neighbours', () => {
  const t = M.tiles(2000, M.SLOPES.golden), L = t.filter(Boolean).length; near(L / (2000 - L), M.PHI, .01); for (let p = 1; p < 60; p++) assert.ok(t.slice(0, 900).some((v, i) => v !== t[i + p]), `period ${p}`); assert.ok(M.tiles(200, .5).every((v, i, a) => i < 2 || v === a[i - 2]));
  const u = M.tiles(2000, M.SLOPES.golden, .01), flips = t.filter((v, i) => v !== u[i]).length; assert.ok(flips > 0 && flips < 120); assert.equal(u.filter(Boolean).length - L <= 1, true); });
test('5, 8 and 12-fold wave sets have that symmetry; 4 and 6 carry no phason', () => { for (const f of [4, 5, 6, 8, 12]) { const s = M.waveSet(f), a = M.TAU / f, [x, y] = [3.1, 1.7]; near(M.quasi(s, x, y), M.quasi(s, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)), 1e-9, f); } assert.ok(M.waveSet(6, 2).every(w => w[2] === 0)); });
test('linear sound leaves the honeycomb gap shut; circular opens it, with a one-way edge whose direction follows the turn', () => {
  near(M.gapAtK(M.t2From(1, 0)), 0, 1e-9); near(M.gapAtK(M.t2From(1, Math.PI / 2)), 6 * Math.sqrt(3) * .1, 1e-9, 'Haldane gap is 6√3 t2'); assert.equal(M.chern(0), null); const a = M.chern(M.t2From(1, Math.PI / 2)), b = M.chern(M.t2From(1, -Math.PI / 2)); assert.equal(Math.abs(a), 1); assert.equal(b, -a); });
test('timing: steady over-counting shows as a ratio, not as scatter', () => { const r = M.timing([4, 6, 9].map(t => ({ target: t, actual: t * 1.2 }))); near(r.ratio, 1.2, 1e-12); near(r.cv, 0, 1e-12); });
test('the Pendulum Room never strands a player: whenever it says hands off, the door opens', async () => {
  const { advice, START, BEAM, GRIP, OPEN, STEP, solvedAt } = await import('../mall-world/bentov-room.js'); let len = [...START], n = 0;
  for (let a; (a = advice(len)) && n < 60; n++) len[a.i] = +(len[a.i] + (a.fast ? STEP : -STEP)).toFixed(3); assert.ok(n > 3 && n < 40, `${n} presses`);
  let s = 3; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; assert.ok(GRIP > BEAM);
  for (let k = 0; k < 150;) { const l = Array.from({ length: 5 }, () => .4 + Math.round(rnd() * 25) * .02); if (advice(l)) continue; k++; const om = l.map(M.pendulumOmega), ph = om.map(() => rnd() * M.TAU); let t = 0; while (M.order(ph).r < OPEN && t < 60) { M.kuramotoStep(ph, om, GRIP, .02); t += .02; } assert.ok(t < 30, `${l} took ${t}s`); }
  assert.equal(solvedAt({ getItem: () => '{' }), 0); assert.equal(solvedAt({ getItem: () => '{"solved":5}' }), 5); });
