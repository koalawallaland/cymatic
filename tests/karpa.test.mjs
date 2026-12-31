import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { THREADS, HISTORY, QUESTIONS, inThread } from '../karpa/history.js';
const html = fs.readFileSync(new URL('../karpa/index.html', import.meta.url), 'utf8');
test('every entry has both languages and a source', () => {
  for (const h of HISTORY) { for (const k of ['en', 'zh', 'd', 'dz', 's', 'u']) assert.ok(h[k], `${h.id} ${k}`); assert.match(h.dz, /[一-鿿]/); assert.match(h.u, /^https:/); assert.equal(!!h.s2, !!h.u2); assert.equal(!!h.s3, !!h.u3); }
  assert.equal(new Set(HISTORY.map(h => h.id)).size, HISTORY.length);
});
test('the timeline runs forward and every thread holds something', () => {
  const y = HISTORY.map(h => +h.y); assert.deepEqual(y, [...y].sort((a, b) => a - b));
  const ids = THREADS.map(t => t[0]); for (const k of ids) assert.ok(inThread(k).length > 3, k);
  for (const h of HISTORY) for (const t of h.t) assert.ok(ids.includes(t), h.id);
});
test('the UFO book is marked as outside ARPA', () => {
  const b = HISTORY.find(h => h.id === 'college'); assert.ok(b.out && b.v); assert.match(b.d, /nothing that links/);
  assert.equal(HISTORY.filter(h => h.out).length, 1);
});
test('eight questions, each with a worked answer in both languages', () => { assert.equal(QUESTIONS.length, 8); for (const r of QUESTIONS) assert.ok(r.length === 4 && r.every(Boolean)); });
test('the page says it is not the real agency', () => { assert.match(html, /nothing to do with DARPA/); assert.match(html, /patch-base\.webp/); });
test('hidden wins over the timeline grid, so the filters really hide things', () => { const css = fs.readFileSync(new URL('../karpa/style.css', import.meta.url), 'utf8'); assert.match(css, /\[hidden\]\{display:none!important\}/); });
test('KT wears the patch in the game, and its lettering is part of the picture', () => {
  const look = fs.readFileSync(new URL('../mall-world/review-engine/kt-look.js', import.meta.url), 'utf8');
  assert.match(look, /if \(patch\) sewPatch/); assert.ok(!/patch: *true/.test(fs.readFileSync(new URL('../sonny/sonny-real.mjs', import.meta.url), 'utf8')), 'Sonny does not wear it'); assert.ok(fs.statSync(new URL('../mall-world/art/karpa-patch.webp', import.meta.url)).size < 80000); assert.ok(!/textPath/.test(html));
});
test('the patch has the anime eye from Spooky Action, and it can look around and shut', async () => {
  const { eyeSVG, eyeDefs, irisColors } = await import('../karpa/eye.js'), js = fs.readFileSync(new URL('../karpa/karpa.js', import.meta.url), 'utf8');
  assert.match(js, /watch\(\$\('\.eye'\)\)/); assert.match(html, /class="eye"[^>]*role="button" tabindex="0"/);
  assert.match(eyeSVG(1, 12, -5), /class="iris" transform="translate\(12\.0 -5\.0\)"/); assert.notEqual(eyeSVG(1), eyeSVG(0)); assert.ok(!/NaN|undefined/.test(eyeSVG(0) + eyeSVG(.5, 21, 12) + eyeDefs()));
  assert.equal(irisColors(0).length, 4);
  const spooky = fs.readFileSync(new URL('../fieldnotes/spooky-action/index.html', import.meta.url), 'utf8'), lashes = '[[1,.2,38,14],[1,.72,31,12.5],[.86,1.2,23,10]]';
  const eye = fs.readFileSync(new URL('../karpa/eye.js', import.meta.url), 'utf8').replace(/\s/g, ''); assert.ok(spooky.includes(lashes) && eye.includes(lashes), 'same lashes on both pages');
});
