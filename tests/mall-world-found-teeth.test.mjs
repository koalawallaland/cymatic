import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// The module imports three for the world; only its sums are under test, so load the text up to the world part.
const src = readFileSync(new URL('../mall-world/review-engine/dream-found-teeth.js', import.meta.url), 'utf8').replace(/^import .*$/gm, '').split('const TOOTH =')[0];
const M = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const store = v => ({ getItem: () => v });
test('found teeth: nobody can be locked out of the clinic', () => {
  assert.equal(M.TEETH.length, 12); assert.equal(M.DENIALS.length, M.CLAIMS); assert.equal(M.SEEN.length, M.VISITS);
  let s = { found: M.TEETH.map((_, i) => i), claims: 0, visits: 0 };
  for (let i = 0; i < M.CLAIMS; i++) s = M.file(s);
  assert.equal(M.file(s), null, 'the window closes');
  for (let i = 0; i < M.VISITS; i++) { s = M.visit(s); assert.ok(s, `visit ${i + 1} is still affordable after every claim`); }
  assert.equal(M.held(s), 0); assert.equal(M.visit(s), null);
});
test('found teeth: spending needs the teeth, and a bad save is harmless', () => {
  assert.equal(M.file({ found: [], claims: 0, visits: 0 }), null); assert.equal(M.visit({ found: [1, 2], claims: 0, visits: 0 }), null);
  assert.deepEqual(M.readTeeth(store('{"found":[1,1,99,"x"],"claims":-4,"visits":"9"}')), { found: [1], claims: 0, visits: 3 });
  assert.deepEqual(M.readTeeth(store('nope')), { found: [], claims: 0, visits: 0 }); assert.equal(M.held(M.readTeeth(store('{"found":[1],"visits":3}'))), 0);
});
