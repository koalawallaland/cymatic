// The Chladni atlas gives every place its own pitch. It must not run out when places are added
// (19 Dec: 23 real districts took the destination menu to 52 and the world stopped loading).
import test from 'node:test';
import assert from 'node:assert/strict';
import { modeAt } from '../mall-world/review-engine/dream-atlas.js';

test('the atlas has a distinct pitch for at least 200 places', () => {
  const keys = new Set();
  for (let i = 0; i < 200; i++) { const mode = modeAt(i); assert.ok(Array.isArray(mode), `mode ${i}`); const [m, n] = mode; keys.add(m * m + n * n); }
  assert.equal(keys.size, 200);
});

test('existing places keep their pitch when the table grows', () => {
  const before = Array.from({ length: 51 }, (_, i) => modeAt(i).join(','));
  modeAt(300);
  assert.deepEqual(Array.from({ length: 51 }, (_, i) => modeAt(i).join(',')), before);
});
