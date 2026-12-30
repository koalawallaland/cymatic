import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceChapter, chapterState, chapterURL, CHAPTER_KEY } from '../mall-world/chapter-demo.js';

function memory() {
  const values = new Map();
  return { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v) };
}
test('Chapter I handoffs are ordered, persistent, and never reset unrelated saves', () => {
  const s = memory();
  s.setItem('mw-opening', '{"step":"powered"}');
  s.setItem('mw-spores', '{"awake":true}');
  assert.equal(chapterState(s), null);
  assert.equal(advanceChapter(null, 'shrine', s), false);
  for (const [from, to] of [[null,'drive'],['drive','daycare'],['daycare','lower'],['lower','trail'],['trail','other'],['other','shrine'],['shrine','return'],['return','complete']]) {
    assert.equal(advanceChapter(from, to, s), true);
    assert.equal(chapterState(s), to);
    assert.equal(advanceChapter(from, to, s), false);
  }
  assert.equal(s.getItem('mw-opening'), '{"step":"powered"}');
  assert.equal(s.getItem('mw-spores'), '{"awake":true}');
});
test('a broken record or denied store cannot throw or skip the save', () => {
  const s = memory();
  s.setItem(CHAPTER_KEY, '{"v":1,"beat":"bogus"}');
  assert.equal(chapterState(s), null);
  assert.equal(advanceChapter(null, 'drive', {getItem() { return null; }, setItem() { throw Error('denied'); }}), false);
  assert.equal(chapterURL('unknown'), null);
  assert.equal(new URL(chapterURL('trail')).search, '?chapter=1');
  assert.match(chapterURL('return'), /\/mall-world\/index\.html\?chapter=1$/);
});
