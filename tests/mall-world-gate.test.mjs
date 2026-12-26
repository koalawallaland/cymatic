// The testing room (mall-world/dive-gate.js): an honest draw, and the words that are KT's and Jung's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../mall-world/' + p, import.meta.url), 'utf8'), src = read('dive-gate.js');
test('the draw is random and the guess never changes it', () => {
  assert.match(src, /crypto\.getRandomValues/); assert.match(src, /G\.truth = pick\(5\); G\.guess = -1/);
  const act = src.slice(src.indexOf('function act('), src.indexOf('const POSE')); assert.doesNotMatch(act, /G\.truth\s*=[^=]/);
});
test('it shows no score and claims nothing about psychic ability', () => { assert.doesNotMatch(src.replace(/\/\/.*$/gm, ''), /score|psychic|gifted/i); });
test('the lines are quoted exactly', () => { assert.match(src, /I am beginning to remember', 'I am more than my physical form\./); assert.match(src, /Who looks outside, dreams;/); assert.match(src, /who looks inside, awakes\./); });
test('it can be skipped, and a failure goes straight to the walk in', () => { const d = read('dive.js'); assert.match(d, /if \(gating\(\)\) \{ gate\.stop\(\); begin\(\); \}/); assert.match(d, /catch \(e\) \{ console\.warn\('testing room', e\); gate = null; begin\(\); \}/); });
test('the headphones are on the desk, go on when you press play, and carry no real brand', () => { const p = read('gate-props.js'); assert.match(p, /export function makePhones/); assert.doesNotMatch(p + src, /califone/i); assert.match(src, /G\.at === 'playing' && phones\.visible\) wear\(/); });
