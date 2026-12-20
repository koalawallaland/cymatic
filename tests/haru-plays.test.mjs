// Haru plays: how her words become button presses, what she's told and when, and that nobody's save is touched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { BACKUP, SCENES, TOUCHED, answer, calls, clip, createTeller, heard, pickPlan, putBack, setAside } from '../mall-world/haru-plays.js';

test('her words are read in the order she said them', () => {
  assert.deepEqual(heard('caps', 'Okay! Mint, then purple, then the orange one'), [0, 1, 2]);
  assert.deepEqual(heard('shapes', 'a circle, a plus, waves, circle'), [0, 1, 2, 0]);
  assert.equal(answer('caps', 3)('mint and lilac'), null, 'an unfinished answer is not an answer');
  assert.deepEqual(answer('caps', 3)('I love the green one. Amber, lilac, mint'), [2, 1, 0], 'chat before the answer is ignored');
  assert.equal(heard('caps', 'I am thinking about the moon').length, 0);
});
test('she can call the high beams', () => { for (const t of ['FLASH!', 'now now now', 'hit the lights', 'flashing!', 'I flashed it']) assert.ok(calls(t), t); for (const t of ['I know', 'that was flashy', 'so pretty']) assert.equal(calls(t), null, t); });
test('messages fit the bridge: 280 characters, at most 12 a minute, never over her voice', () => {
  const long = clip('This is a sentence. '.repeat(40)); assert.ok(long.length <= 280 && long.endsWith('.'));
  let t = 0, talking = false; const sent = [], q = createTeller({ send: x => sent.push([t, x]), speaking: () => talking, now: () => t });
  for (; t < 60000; t += 100) { if (t % 1000 === 0) q.add('news ' + t); q.tick(); } assert.ok(sent.length <= 12 && sent.length > 6, String(sent.length));
  q.clear(); talking = true; const n = sent.length; t += 10000; q.add('wait for her'); q.tick(); assert.equal(sent.length, n); t += 8000; talking = false; q.tick(); assert.equal(sent.length, n, 'old news is dropped');
  talking = true; q.add('a question', { must: true }); q.tick(); assert.equal(sent.length, n); t += 9500; q.tick(); assert.equal(sent.at(-1)[1], 'a question', 'a question is asked in the end');
});
test('a camera cue jumps the queue, cuts in after a moment, and is dropped once the camera has passed', () => {
  let t = 100000, talking = false; const sent = [], q = createTeller({ send: x => sent.push([t, x]), speaking: () => talking, now: () => t });
  q.add('story one'); q.tick(); assert.equal(sent.length, 1);
  t += 1000; q.add('story two'); q.add('Camera 1 on the left! Say flash!', { urgent: true, ttl: 4500 }); q.tick(); assert.equal(sent.length, 1, 'even a cue keeps a short gap');
  t += 2300; talking = true; q.add('Camera 1 on the left! Say flash!', { urgent: true, ttl: 4500 }); q.tick(); assert.equal(sent.length, 1, 'she gets a moment to finish'); t += 1300; q.tick(); assert.equal(sent.at(-1)[1], 'Camera 1 on the left! Say flash!', 'the cue goes before older news');
  talking = false; q.add('Camera 2 dead ahead! Say flash!', { urgent: true, ttl: 4500 }); t += 4600; q.tick(); assert.ok(!sent.some(([, x]) => x.startsWith('Camera 2')), 'a passed camera is never announced');
  q.add('Camera 3!', { urgent: true, ttl: 4500 }); q.add('Camera 4!', { urgent: true, ttl: 4500 }); t += 100; q.tick(); assert.equal(sent.at(-1)[1], 'Camera 4!', 'only the newest cue is kept');
  for (let i = 0; i < 40; i++) { t += 3300; q.add('cue ' + i, { urgent: true, ttl: 4500 }); q.tick(); } const inMinute = sent.filter(([at]) => at > t - 60000).length; assert.ok(inMinute <= 11, String(inMinute));
});
test('she picks her own test plan from what she says', () => {
  for (const id of ['trail', 'angel', 'night', 'backrooms']) assert.ok(SCENES[id].plans?.length, `${id} offers a plan`);
  assert.equal(pickPlan(SCENES.night.plans, 'Let one camera through and see!'), 'miss');
  assert.equal(pickPlan(SCENES.trail.plans, 'Ooh, play a wrong one on purpose'), 'wrong');
  assert.equal(pickPlan(SCENES.backrooms.plans, 'Let the watcher catch us'), 'watcher');
  assert.equal(pickPlan(SCENES.backrooms.plans, 'Find the way out'), 'exit');
  assert.equal(pickPlan(SCENES.angel.plans, 'Just play it straight'), 'play');
  assert.equal(pickPlan(SCENES.night.plans, 'I love the rain'), null, 'chat is not a plan');
});
test("the player's save is set aside and comes back exactly, even after a closed tab", () => {
  const o = { 'mw-spores': '{"a":1}', other: 'x' }, s = { getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; }, removeItem: k => { delete o[k]; } };
  assert.equal(setAside(s), true); assert.equal(o['mw-spores'], undefined); o['mw-spores'] = 'haru'; o['mallworld-progress'] = 'haru';
  assert.equal(setAside(s), false, 'a second start never overwrites the backup'); assert.equal(putBack(s), true); assert.deepEqual(o, { 'mw-spores': '{"a":1}', other: 'x' }); assert.equal(putBack(s), false);
  assert.ok(!TOUCHED.includes(BACKUP));
  const old = { [BACKUP]: JSON.stringify({ 'mw-spores': null }), 'mw-backrooms': 'mine' }, s2 = { getItem: k => old[k] ?? null, setItem: (k, v) => { old[k] = v; }, removeItem: k => { delete old[k]; } };
  assert.equal(putBack(s2), true); assert.equal(old['mw-backrooms'], 'mine', 'an older backup never deletes a save it did not set aside');
});
test('every scene exists and still has the hook the autopilot uses', () => {
  const SRC = { trail: 'spore-wake.js', backrooms: 'backrooms.js' };
  for (const [id, hook] of [['trail', '__spores'], ['angel', '__angel'], ['night', '__chase'], ['backrooms', '__br']]) { const f = new URL('../mall-world/' + SCENES[id].url.split('?')[0], import.meta.url); assert.ok(existsSync(f), id); assert.ok(clip(SCENES[id].intro) === SCENES[id].intro); const src = SRC[id] ? readFileSync(new URL('../mall-world/' + SRC[id], import.meta.url), 'utf8') : readFileSync(f, 'utf8'); assert.ok(src.includes('window.' + hook), hook);
    assert.ok(SCENES[id].checks?.length >= 3, `${id} has a checklist`); assert.equal(typeof SCENES[id].progress, 'function', `${id} reports progress for the stuck check`); assert.equal(SCENES[id].progress({ document: { getElementById: () => null, querySelectorAll: () => [] } }), SCENES[id].progress({ document: { getElementById: () => null, querySelectorAll: () => [] } }), `${id} progress survives a scene that has not loaded`); }
  const page = readFileSync(new URL('../mall-world/haru-plays.html', import.meta.url), 'utf8'); for (const id of Object.keys(SCENES)) assert.ok(page.includes(`data-scene="${id}"`));
  const live = readFileSync(new URL('../studio/rig-lab/index.html', import.meta.url), 'utf8'), liveJs = readFileSync(new URL('../studio/rig-lab/live.js', import.meta.url), 'utf8'); for (const id of Object.keys(SCENES)) { assert.ok(live.includes(`data-watch="${id}"`), `KT Live can watch ${id}`); assert.match(liveJs, new RegExp(`ROOM=\\{[^}]*${id}:`), `KT Live sizes ${id}`); } assert.match(page, /noindex/); assert.match(page, /recorded/);
});
