// The Sealed Engines (Bentov lab): the rules the capsules rest on, and that every "can't be determined" really can't.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../works/bentov-lab/engines-math.js';
import { PLANETS } from '../works/bentov-lab/engines-math.js';

test('313: two rules agree three times, then part', () => {
  assert.deepEqual([0, 1, 2, 3].map(E.tripleGap), [313, 333, 393, 573]); assert.deepEqual([0, 1, 2, 3].map(E.keepThrees), [313, 333, 393, 373]);
});
test('the printed chain doubles for 17 lines and slips at 18', () => assert.equal(E.slipLine(), 18));
test('Wythoff: the golden ratio and plain counting give the same pairs, and every number turns up once', () => {
  const rows = E.unusedPairs(100000); assert.deepEqual(rows.slice(0, 5), [[1, 2], [3, 5], [4, 7], [6, 10], [8, 13]]);
  rows.forEach(([a, b], i) => { const [c, d] = E.goldenPair(i + 1); if (a !== c || b !== d) assert.fail(`row ${i + 1}`); }); const all = rows.flat(); assert.equal(new Set(all).size, all.length);
});
test('the week: hours and fourths agree every day, and a 25-hour day splits them', () => {
  for (let d = 0; d < 700; d++) assert.equal(E.byHours(d), E.byFourths(d)); assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(d => E.byHours(d)), ['Saturn', 'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus']); assert.equal(E.byHours(7), PLANETS[0]); assert.notEqual(E.byHours(1, 25), E.byFourths(1));
});
test('the golden dot lands near the bottom, and every eighth dot sinks by the same small step', () => {
  assert.ok(E.goldenDot(13) < .05); for (const n of [2, 3, 5]) { const d = E.goldenDot(n + 8) - E.goldenDot(n); assert.ok(Math.abs(d + .0557) < .001, `${n} ${d}`); }
});
test('the digits: thirteen of them, with four fives in the twelve shown', () => { assert.equal(E.DIGITS.length, 13); assert.equal(E.DIGITS.slice(0, 12).filter(d => d === 5).length, 4); });
test('pulling atom 3 or atom 6 is equally loud on every tone, and atom 4 isn’t', () => {
  const a = E.loud(3), b = E.loud(6), c = E.loud(4); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9)); assert.ok(a.some((v, i) => Math.abs(v - c[i]) > .05));
});
test('the two networks: 40 runs each, and shuffled labels often do as well', () => {
  const { A, B } = E.ISLANDS, both = [...A, ...B], gap = E.mean(B) - E.mean(A); assert.equal(A.length, 40); assert.equal(B.length, 40); assert.ok(Math.abs(E.mean(A) - 16.95) < 1e-9 && Math.abs(E.mean(B) - 17.45) < 1e-9); let x = 7, n = 0; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 4000; k++) { for (let i = 79; i; i--) { const j = Math.floor(rnd() * (i + 1)); [both[i], both[j]] = [both[j], both[i]]; } n += Math.abs(E.mean(both.slice(0, 40)) - E.mean(both.slice(40))) >= gap - 1e-9; } assert.ok(n / 4000 > .15, n / 4000 + '');
});
test('the real curve’s eight tallest peaks sit on the eight zeros, and the fake’s don’t', () => {
  const hits = v => { const p = v.map((y, i) => [y, 10 + i / 10]).filter(([y], i) => i && i < v.length - 1 && y > v[i - 1] && y > v[i + 1]).sort((a, b) => b[0] - a[0]).slice(0, 8); return E.ZEROS.filter(z => p.some(q => Math.abs(q[1] - z) <= .15)).length; };
  assert.equal(E.REAL.length, 350); assert.equal(E.FAKE.length, 350); assert.equal(hits(E.REAL), 8); assert.ok(hits(E.FAKE) < 8, hits(E.FAKE) + '');
});
test('the unseen run reads as R by the clue on screen, and so do the two examples', () => {
  const pushed = ([, l, r]) => l < r ? 'L' : 'R'; assert.equal(pushed(E.JELLO.L), 'L'); assert.equal(pushed(E.JELLO.R), 'R'); assert.equal(pushed(E.JELLO.unseen), 'R'); assert.ok(E.JELLO.adapt.at(-1) >= 75 && E.JELLO.adapt.at(-1) - E.JELLO.frozen.at(-1) >= 15);
});
