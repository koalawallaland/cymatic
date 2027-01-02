import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { POSES, TYPES, VIEWS, flex, unpack } from '../works/fungal-hand/pose.js';
const at = f => new URL('../works/fungal-hand/' + f, import.meta.url), meta = JSON.parse(readFileSync(at('hand.json'))), b = readFileSync(at('hand.bin'));

test('the hand file is whole: arrays fit, faces point at real points, weights add up', () => {
  for (const [k, a] of Object.entries(meta.arrays)) assert.ok(a.off % TYPES[a.type].BYTES_PER_ELEMENT === 0 && a.off + a.len * TYPES[a.type].BYTES_PER_ELEMENT <= b.length, k);
  const A = unpack(meta, b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  for (const [i, p] of [['idx', 'pos'], ['hyIdx', 'hyPos'], ['auIdx', 'auPos']]) { let m = 0; for (const x of A[i]) if (x > m) m = x; assert.ok(m < A[p].length / 3, i); }
  for (const k of ['jw', 'hyJw', 'auJw']) for (let i = 0; i < A[k].length; i += 4) assert.equal(A[k][i] + A[k][i + 1] + A[k][i + 2] + A[k][i + 3], 255, k);
});
test('every finger has three joints that fold further as the slider moves', () => {
  for (const f of Object.keys(POSES)) { const j = meta.names.filter(n => n.startsWith(f) && flex(n, 1) > 0); assert.equal(j.length, 3, f); for (const n of j) assert.ok(flex(n, 1) > flex(n, .5) && flex(n, .5) > flex(n, 0), n); }
  assert.equal(flex('wrist', 1), 0);
});
test('the page says it is a concept, has a button for each view and keeps a still picture', () => {
  const h = readFileSync(at('index.html'), 'utf8');
  for (const v of Object.keys(VIEWS)) assert.ok(h.includes(`data-view="${v}"`), v);
  assert.match(h, /Concept sculpture/); assert.match(h, /Nothing here is a live recording/); assert.ok(readFileSync(at('hand-still.webp')).length > 9000);
});

test('MYCO-LUX separates a simulated trace, biological controls and observed measurements', () => {
  const h=readFileSync(at('index.html'),'utf8'), js=readFileSync(at('page.js'),'utf8');
  assert.match(h,/id="leaveShadow"/); assert.match(h,/id="clearShadow"/);
  assert.match(h,/held-out sequence classification/i); assert.match(h,/nonfungal controls/i);
  assert.match(h,/Proposed protocol, not a completed experiment/);
  assert.match(js,/duration:8000/); assert.match(js,/shadowAnimation\?\.cancel/);
});
