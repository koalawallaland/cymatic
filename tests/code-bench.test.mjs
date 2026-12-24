// The Code Bench (Bentov lab), checked against answers known some other way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../works/bentov-lab/code-math.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m ?? ''} ${a} vs ${b}`);
const ring = Array.from({ length: 256 }, (_, i) => Math.abs(Math.hypot(i % 16 - 7.5, (i / 16 | 0) - 7.5) - 5) < 1 ? 1 : 0);

test('the transform of one wave is one spike', () => { const n = 16, re = Array.from({ length: n }, (_, i) => Math.cos(2 * Math.PI * 3 * i / n)), im = Array(n).fill(0); Q.fft(re, im, n); near(re[3], n / 2, 1e-9); near(re[5], 0, 1e-9); });
test('speckle has contrast 1, blending nine drops it to a third, and a wide pupil makes finer grain', () => { near(Q.contrast(Q.speckle(128, 14, Q.seeded(1))), 1, .08); near(Q.contrast(Q.speckle(128, 14, Q.seeded(2), 9)), 1 / 3, .05);
  const rough = R => { const I = Q.speckle(128, R, Q.seeded(3)); let d = 0; for (let i = 1; i < I.length; i++) d += Math.abs(I[i] - I[i - 1]); return d; }; assert.ok(rough(20) > rough(8) * 1.8); near(Q.grainArcmin(650, 3), .745, .001); });
test('a sharp eye sees the grain ride the wall; nearsighted outruns it', () => { assert.equal(Q.slide(0), 1); assert.ok(Q.slide(-2) > 1 && Q.slide(3) < 0); });
test('someone looking for a ring draws a ring out of empty fog, and someone guessing does not', () => {
  let found = 0, ghosts = 0; for (let s = 1; s <= 30; s++) { const rnd = Q.seeded(s * 77), a = Q.fogRun(ring, rnd), m = ring.reduce((x, y) => x + y) / 256; a.said = a.real.map((_, i) => a.field(i).reduce((t, v, k) => t + v * (ring[k] - m), 0) > 3); found += Q.fogResult(a, rnd, 200).p < .05; const b = Q.fogRun(ring, rnd); b.said = b.real.map(() => rnd() < .5); ghosts += Q.fogResult(b, rnd, 200).p < .05; }
  assert.ok(found >= 28, `found ${found}`); assert.ok(ghosts <= 5, `ghosts ${ghosts}`); });
test('one answer every time gives no shape', () => { const a = Q.fogRun(ring, Q.seeded(4)); a.said = a.real.map(() => true); assert.equal(Q.fogResult(a, Q.seeded(5)).shape, null); assert.equal(a.real.filter(Boolean).length, Q.REAL); });
test('matching marks score 100, another glyph 40, far apart nothing', () => { const p = [{ g: 1, x: .2, y: .2 }]; near(Q.match(p, p), 100, 1e-9); near(Q.match(p, [{ ...p[0], g: 2 }]), 40, 1e-9); assert.ok(Q.match(p, [{ g: 1, x: .9, y: .9 }]) < .01); const heap = [p[0], p[0], p[0]], wide = [p[0], { g: 1, x: .8, y: .2 }, { g: 1, x: .5, y: .9 }]; near(Q.match(heap, wide), Q.match(wide, heap), 1e-9); assert.ok(Q.match(heap, wide) < 70); });
test('a perfect split is the best of 20, and equal scores mean nothing', () => { const s = [1, 0, 1, 0, 1, 0]; const a = Q.splits(s.map(v => v ? 5 : 90), s); assert.deepEqual([a.good, a.of], [1, 20]); near(a.gap, 85, 1e-9); assert.equal(Q.splits(Array(6).fill(70), s).good, 20); });
test('the cortex picture joins up all the way round, and an upright wave makes rings', () => { for (const kind of ['stripe', 'square', 'hex']) for (const t of [0, 17, 45, 90]) { const w = Q.waves(kind, t, 14); near(Q.firing(w, kind, -.7, Math.PI), Q.firing(w, kind, -.7, -Math.PI), 1e-9, kind + t); } const r = Q.waves('stripe', 0, 14); near(Q.firing(r, 'stripe', -1, .3), Q.firing(r, 'stripe', -1, 2.1), 1e-12); });
test('luck: 24 guesses at 1 in 8', () => { near(Q.luck(0), 1, 1e-12); near(Q.luck(1), 1 - .875 ** 24, 1e-12); assert.ok(Q.luck(8) > .005 && Q.luck(8) < .009, Q.luck(8)); });
