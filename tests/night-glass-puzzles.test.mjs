import test from 'node:test';
import assert from 'node:assert/strict';
import { puzzles, check } from '../experiments/night-glass/puzzles.mjs';

test('Night Glass has unique challenges and a valid solution to every one', () => {
  assert.ok(puzzles.length >= 120);
  const seen = new Set();
  for (const { digits, solution } of puzzles) {
    const key = [...digits].sort().join('');
    assert.match(key, /^[1-9]{4}$/);
    assert.ok(!seen.has(key), key);
    seen.add(key);
    assert.equal(check(digits, solution), true, solution);
  }
});

test('Night Glass accepts alternative solutions, math keys and exact fractions', () => {
  const hand = Object.freeze([4, 3, 2, 1]);
  for (const formula of ['4 × (1 + 2 + 3)', '4x3 X 2 *1', ' 4\n*3*2 ÷ 1 ', '4 / 1 * 3 * 2']) {
    assert.ok(check(hand, formula), formula);
  }
  assert.ok(check([3, 3, 8, 8], '8 ÷ (3 − 8 / 3)'));
  assert.ok(check([2, 3, 3, 6], '3*6+3*2'));
  assert.ok(check([2, 4, 6, 8], '8*4-6-2'));
  assert.ok(check([2, 3, 7, 8], '(3-7)*(2-8)'));
  assert.ok(check([2, 3, 5, 6], '6*5-3*2'));
});

test('Night Glass rejects alternate grammar, fake answers, bad hands and zero divisors', () => {
  for (const expression of [
    '24', '4*3*2*2', '1*2*3*4+0', '1*2*3+4', '1*2*3**4',
    '(1*2*3*4', '1*2*3*4)', '1*2*3*4+', '1*2*3*+4', '1*2*3*4.0',
    '(1+2+3)4', '4(3+2+1)', '12/(3-4)', '12*3-4', '1 2 3 4', '1e2*3*4',
    '1*2*3*4 #', '1*2*3*4;throw Error()', '1*2*3*4//', '4*3*2*1\0',
    '('.repeat(5000)+'4*3*2*1'+')'.repeat(5000), null, 24, [], {}, undefined
  ]) assert.equal(check([1,2,3,4], expression), false, String(expression));
  for (const digits of [null, undefined, {}, [], [1,2,3], [1,2,3,4,5], [1,2,3,'4'], Array(4)]) {
    assert.equal(check(digits, '1*2*3*4'), false);
  }
  assert.equal(check([2,2,4,6], '4/(2-2)*6'), false);
  assert.equal(check([2,2,4,6], '4/(6/(2-2))'), false);
});
