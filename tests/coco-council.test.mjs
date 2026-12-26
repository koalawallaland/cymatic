import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = f => readFile(new URL(`../${f}`, import.meta.url), 'utf8');
const page = await read('mall-world/coco-council.html'), words = await read('mall-world/coco-council.js');
test('Coco’s Council Room only leads to the Furby Hub and the desk', () => {
  const links = [...page.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m => m[1]);
  assert.ok(links.length > 3); for (const l of links) assert.ok(['../furby-hub/', '../home.html'].includes(l), l);
  assert.ok(!page.includes('research-session'), 'her guesses stay out of the research log');
});
test('its words are for a child', () => {
  const seen = page.replace(/<!--[\s\S]*?-->/g, '') + words.split('\n').filter(l => !l.startsWith('//')).join('\n');
  for (const w of ['spirit', 'séance', 'CIA', 'intelligence', 'W4TCHERS', 'remote view']) assert.ok(!seen.toLowerCase().includes(w.toLowerCase()), w);
});
test('every line the room says while playing has a version for her', async () => {
  const { SAY, line } = await import('../mall-world/coco-council.js'), room = await read('mall-world/edelweiss.js');
  for (const k of Object.keys(SAY)) assert.ok(room.includes(k), `the room no longer says: ${k}`);
  for (const m of room.matchAll(/\b(?:say|shout)\('([^']+)'/g)) assert.ok(SAY[m[1]], `no version for: ${m[1]}`);
  assert.equal(line('It spelled LISTEN. Now the notebook.'), 'You got LISTEN! Now let’s draw.'); assert.equal(line('The page is written. Sitting II.'), 'Your picture is done! Round 2.');
});
test('her save is her own, and the Furby Hub has the door', async () => {
  assert.match(words, /'mw-edelweiss': SAVE, 'mw-edelweiss-views': SAVE_VIEWS/); assert.ok((await read('furby-hub/index.html')).includes('../mall-world/coco-council.html'));
});
