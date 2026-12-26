import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('a desk monitor swaps to its backup only after the backup has loaded', () => {
  const html = readFileSync(new URL('../home.html', import.meta.url), 'utf8'), fn = html.slice(html.indexOf('function toStill'), html.indexOf('function updateMonitorPlayback'));
  assert.match(fn, /img\.onload = [^\n]*clip\.replaceWith\(img\)/);
  assert.equal(fn.split('replaceWith').length, 2);
  assert.match(fn, /clip\.poster/);
});
