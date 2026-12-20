import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, flash, word, wordLength } from '../mall-world/unreal/mushroom-trail/mushroom-voice.js';

test('every mushroom always says the same word, and no two singers share one', () => {
  for (const k of KINDS) for (const id of ['singer', 1, 9, 24]) assert.deepEqual(word(k, id), word(k, id));
  assert.equal(new Set(KINDS.map(k => JSON.stringify(word(k)))).size, 3);
  assert.equal(new Set(Array.from({ length: 26 }, (_, i) => JSON.stringify(word(KINDS[i % 3], i)))).size, 26);
});
test("the singers' words fit between two notes of the lounge's tune", () => { for (const k of KINDS) assert.ok(wordLength(word(k)) < .82, k); });
test('the colours sound different: mint slow and low, amber fast and high', () => {
  const pops = k => Array.from({ length: 9 }, (_, i) => word(k, i)), pace = k => pops(k).flat().length, low = k => Math.min(...pops(k).flat().map(p => p.hz));
  assert.ok(pace('mint') < pace('lilac') && pace('lilac') < pace('amber')); assert.ok(low('mint') < low('lilac') && low('lilac') < low('amber'));
});
test('a cap flashes with each pop and goes dark after', () => { const w = word('lilac'); for (const p of w) assert.ok(flash(w, p.at + .001) > .6); assert.equal(flash(w, -1), 0); assert.equal(flash(w, 4), 0); });
