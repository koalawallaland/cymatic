import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, spacing } from '../studio/tomsk/metrics.mjs';

function plane(w, h, sample) {
  return Float32Array.from({ length: w * h }, (_, i) => sample(i % w, Math.floor(i / w)));
}

test('Tomsk correlation handles opposite contrast, constant images and ordinary Pearson r', () => {
  const a = Float32Array.of(1, 0, 0, 1);
  const b = Float32Array.of(1, 0, 0, 0);
  const negative = a.map(x => 5 - 2 * x);
  assert.deepEqual(compare(a, negative, 2, 2), { correlation: -1, detail: -1 });
  assert.deepEqual(compare(a, new Float32Array(4).fill(0.3), 2, 2), { correlation: 0, detail: 0 });
  const result = compare(a, b, 2, 2);
  assert.ok(Math.abs(result.correlation - 1 / Math.sqrt(3)) < 1e-12);
  assert.equal(result.detail, 1);
});

test('Tomsk detail removes both horizontal and vertical brightness gradients', () => {
  const offsets = (x, y) => 40 * x + 20 * y;
  const a = plane(7, 9, (x, y) => x * y);
  const b = plane(7, 9, (x, y) => offsets(x, y) - x * y);
  const { correlation, detail } = compare(a, b, 7, 9);
  assert.ok(correlation > 0.7);
  assert.ok(Math.abs(detail + 1) < 1e-12);
  assert.equal(compare(a, plane(7, 9, offsets), 7, 9).detail, 0);
});

test('Tomsk estimates fractional pixel periods despite column shifts and upper interference', () => {
  const w = 16, h = 510;
  for (const period of [40, 47.35, 53.7, 59]) {
    const a = plane(w, h, (x, y) => y < Math.floor(h * 0.35)
      ? 1000 * Math.cos(2 * Math.PI * y / 42)
      : 10 * x + Math.sin(2 * Math.PI * y / period + x));
    assert.ok(Math.abs(spacing(a, w, h) - period) < 0.02);
  }
  assert.equal(spacing(plane(w, h, x => x), w, h), 0);
  assert.equal(spacing(plane(4, 20, (x, y) => x * y), 4, 20), 0);
});

import {alias,pitch,fitted,synthesize,luma,W,H} from '../studio/tomsk/model.mjs';

test('Aliasing turns back at multiples of the sampling interval',()=>{
  assert.equal(alias(7,10),3);
  assert.equal(alias(10,10),0);
  assert.equal(alias(13,10),3);
  assert.equal(alias(25,10),5);
  assert.equal(pitch(500,{...fitted,drift:0}),49.3);
  assert.equal(pitch(200,{...fitted,shift:20}),pitch(180,fitted));
});

test('The model reproduces its registration and responds to the folding control',()=>{
  const a=synthesize(fitted), b=synthesize({...fitted,harmonics:0});
  assert.equal(a.length,W*H*4);
  assert.deepEqual(synthesize(fitted),a);
  const y=luma(a);
  assert.ok(Math.abs(spacing(y,W,H)-49.3)<.3);
  assert.ok(compare(y,luma(b),W,H).detail<.9);
});
