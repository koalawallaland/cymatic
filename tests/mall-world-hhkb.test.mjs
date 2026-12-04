import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PARTS, PROOF, fitCheck, advanceProof, loadBench} from '../mall-world/review-engine/dream-hhkb.js';

test('HHKB alignment rejects a later part and the wrong rotation', () => {
  assert.match(fitCheck(0, -1, 0), /Pick a part/);
  assert.match(fitCheck(0, 1, 90), /fits later/);
  for (const [step, part] of PARTS.entries()) {
    assert.equal(fitCheck(step, step, (part.align + 90) % 360), part.cue);
    assert.equal(fitCheck(step, step, part.align), '');
  }
});

test('HHKB proof accepts letters case-insensitively, can be corrected, and detects a mistype', () => {
  assert.equal([...PROOF.toLowerCase()].reduce(advanceProof, ''), PROOF);
  assert.equal(advanceProof('HEL', 'Backspace'), 'HE');
  assert.equal(advanceProof('HE', 'X'), '');
  assert.equal(advanceProof('HEL', 'h'), 'H');
});

test('HHKB has a separate bounded save and can import old progress', () => {
  let name;
  const storage = {getItem(key) { name=key; return '4'; }};
  assert.equal(loadBench(storage, 2), 4);
  assert.equal(name, 'mw-hhkb-bench-v1');
  assert.equal(loadBench({getItem: () => '99'}, 6), 6);
  assert.equal(loadBench({getItem() { throw Error('no storage'); }}, 2), 2);
  assert.equal(loadBench(undefined, 500), 6);
});
