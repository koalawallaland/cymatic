import test from 'node:test';
import assert from 'node:assert/strict';
import {mask, shape, overlap} from '../studio/phase-memory/measure.mjs';
const image = (...indices) => {
  const data = new Uint8Array(4096);
  for (const i of indices) data[i] = 1;
  return data;
};

test('rank by signed field value, with row-major ties and exactly 410 active sites', () => {
  const field = new Float64Array(4096).fill(-1);
  field[0] = -100;
  field[4095] = 4;
  const original = field.slice();
  const active = mask(field);
  assert.equal(active.reduce((a,b) => a+b), 410);
  assert.deepEqual([active[0],active[409],active[410],active[4095]], [0,1,0,1]);
  assert.deepEqual(field, original);
  assert.throws(() => mask(field.fill(NaN)), RangeError);
});

test('periodic edge connectivity includes both seams, excludes diagonal contact', () => {
  assert.equal(shape(image(0, 63, 63*64, 65)).largest, .75);
  assert.equal(shape(image(0, 4095)).largest, .5);
});

test('a cross over both seams has one skeleton junction', () => {
  const cross = image();
  for (let i = 0; i < 64; i++) cross[i] = cross[64*i] = 1;
  const original = cross.slice();
  assert.equal(shape(cross).branches, 1);
  assert.deepEqual(cross, original);
});

test('thinning recovers a junction from a thick T', () => {
  const tee = image();
  for (let i = 10; i <= 50; i++) for (let j = -2; j <= 2; j++) {
    tee[64*(10+j)+i] = 1;
    tee[64*i+30+j] = 1;
  }
  assert.equal(shape(tee).branches, 1);
});

test('fixed-grid box slopes for point, line, plane', () => {
  assert.equal(shape(image(10)).dimension, 0);
  assert.deepEqual(shape(image().fill(1, 0, 64)), {dimension:1, branches:0, largest:1});
  assert.deepEqual(shape(image().fill(1)), {dimension:2, branches:0, largest:1});
});

test('Dice measures shared positions and handles empty images', () => {
  assert.equal(overlap(image(1,2), image(1,4,5)), .4);
  assert.equal(overlap(image(),image()), 1);
  assert.equal(overlap(image(1),image(2)), 0);
});
