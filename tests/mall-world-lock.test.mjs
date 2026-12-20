// The lock and the public preview (KT, 3 Dec 2026). Browser behaviour is checked by mall-world/tests/preview.py;
// these checks only make sure the pages are wired the way that test expects.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const LOCKED = {
  'mall-world/index.html': 'lock.js', 'mall-world/classic.html': 'lock.js',
  'mall-world-beta/index.html': '../mall-world/lock.js', 'mall-world-beta/classic.html': '../mall-world/lock.js',
  'mall-world-home/index.html': '../mall-world/lock.js',
};
const importMap = html => JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/s)[1]);

test('every current Mall World page runs the lock before anything else', () => {
  for (const [page, src] of Object.entries(LOCKED)) {
    const html = read(page), tag = `<script src="${src}"></script>`;
    assert.ok(html.includes(tag) && html.indexOf(tag) === html.indexOf('<script'), page + ' should load ' + src + ' as its first script');   // a <meta> before it is fine (the beta added noindex)
    assert.ok(html.indexOf(tag) < html.indexOf('type="module"'), page + ' should lock before the game loads');
  }
});

test('the locked screen points at the preview and the preview is not locked', () => {
  assert.match(read('mall-world/locked.html'), /href="preview\.html"/);
  const preview = read('mall-world/preview.html');
  assert.ok(!preview.includes('lock.js'), 'preview.html must not load the lock');
  assert.match(preview, /<script src="preview\.js(?:\?v=[a-z0-9]+)?"><\/script>/i, 'preview.html must load preview.js');
  assert.match(preview, /Go to the balcony/);
  assert.doesNotMatch(preview, /href="scout-preview\.html"/, 'the teaser must not open the detached demo');
  assert.ok(preview.indexOf('preview.js') < preview.indexOf('type="importmap"'), 'preview.js must run before the game');
  assert.match(preview, /id="preview-end" hidden/);
});

test('the preview loads the same game files as the game page', () => {
  // If this fails, index.html changed: run python3 mall-world/tests/make-preview.py
  assert.deepEqual(importMap(read('mall-world/preview.html')), importMap(read('mall-world/index.html')));
});

test('the lock does not carry the key in plain text', () => {
  const lock = read('mall-world/lock.js');
  assert.match(lock, /WANT = \d+/);
  assert.ok(!/key\s*===?\s*['"]/.test(lock), 'compare a hash, never the key itself');
});

test('the lock is off: KT opened the full game to everyone on 12 Dec 2026', () => {
  // Flip LOCKED to true in lock.js (and this test) to close the pages again.
  assert.match(read('mall-world/lock.js'), /var LOCKED = false; if \(!LOCKED\) return;/);
});
