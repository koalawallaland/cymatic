import test from 'node:test'; import assert from 'node:assert/strict'; import { mend } from '../mall-world/mend.js';
test('a normal with no length, or not a number, becomes straight up; good ones stay', () => {
  const a = [0, 0, 0, 1, 0, 0, NaN, 0, 0], n = { count: 3, getX: i => a[i * 3], getY: i => a[i * 3 + 1], getZ: i => a[i * 3 + 2], setXYZ: (i, x, y, z) => { a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; } };
  mend({ attributes: { normal: n } }); assert.deepEqual(a, [0, 1, 0, 1, 0, 0, 0, 1, 0]); assert.equal(mend(null), null);
});
