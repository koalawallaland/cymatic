// Haru plays: how her words become button presses, what she's told and when, and that nobody's save is touched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { BACKUP, SCENES, TOUCHED, answer, calls, clip, createTeller, heard, putBack, setAside } from '../mall-world/haru-plays.js';

test('her words are read in the order she said them', () => {
  assert.deepEqual(heard('caps', 'Okay! Mint, then purple, then the orange one'), [0, 1, 2]);
  assert.deepEqual(heard('shapes', 'a circle, a plus, waves, circle'), [0, 1, 2, 0]);
  assert.equal(answer('caps', 3)('mint and lilac'), null, 'an unfinished answer is not an answer');
  assert.deepEqual(answer('caps', 3)('I love the green one. Amber, lilac, mint'), [2, 1, 0], 'chat before the answer is ignored');
  assert.equal(heard('caps', 'I am thinking about the moon').length, 0);
});
test('she can call the high beams', () => { for (const t of ['FLASH!', 'now now now', 'hit the lights']) assert.ok(calls(t), t); for (const t of ['I know', 'that was flashy', 'so pretty']) assert.equal(calls(t), null, t); });
test('messages fit the bridge: 280 characters, at most 12 a minute, never over her voice', () => {
  const long = clip('This is a sentence. '.repeat(40)); assert.ok(long.length <= 280 && long.endsWith('.'));
  let t = 0, talking = false; const sent = [], q = createTeller({ send: x => sent.push([t, x]), speaking: () => talking, now: () => t });
  for (; t < 60000; t += 100) { if (t % 1000 === 0) q.add('news ' + t); q.tick(); } assert.ok(sent.length <= 12 && sent.length > 6, String(sent.length));
  q.clear(); talking = true; const n = sent.length; t += 10000; q.add('wait for her'); q.tick(); assert.equal(sent.length, n); t += 8000; talking = false; q.tick(); assert.equal(sent.length, n, 'old news is dropped');
  talking = true; q.add('a question', { must: true }); q.tick(); assert.equal(sent.length, n); t += 9500; q.tick(); assert.equal(sent.at(-1)[1], 'a question', 'a question is asked in the end');
});
test("the player's save is set aside and comes back exactly, even after a closed tab", () => {
  const o = { 'mw-spores': '{"a":1}', other: 'x' }, s = { getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; }, removeItem: k => { delete o[k]; } };
  assert.equal(setAside(s), true); assert.equal(o['mw-spores'], undefined); o['mw-spores'] = 'haru'; o['mallworld-progress'] = 'haru';
  assert.equal(setAside(s), false, 'a second start never overwrites the backup'); assert.equal(putBack(s), true); assert.deepEqual(o, { 'mw-spores': '{"a":1}', other: 'x' }); assert.equal(putBack(s), false);
  assert.ok(!TOUCHED.includes(BACKUP));
});
test('every scene exists and still has the hook the autopilot uses', () => {
  for (const [id, hook] of [['trail', '__spores'], ['angel', '__angel'], ['night', '__chase']]) { const f = new URL('../mall-world/' + SCENES[id].url.split('?')[0], import.meta.url); assert.ok(existsSync(f), id); assert.ok(clip(SCENES[id].intro) === SCENES[id].intro); const src = id === 'trail' ? readFileSync(new URL('../mall-world/spore-wake.js', import.meta.url), 'utf8') : readFileSync(f, 'utf8'); assert.ok(src.includes('window.' + hook), hook); }
  const page = readFileSync(new URL('../mall-world/haru-plays.html', import.meta.url), 'utf8'); for (const id of Object.keys(SCENES)) assert.ok(page.includes(`data-scene="${id}"`)); assert.match(page, /noindex/); assert.match(page, /recorded/);
});
