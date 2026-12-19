// KT Live (studio/rig-lab): lessons, daily set, oracle tables, and that the page and the Haru bridge agree.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LESSONS} from '../studio/rig-lab/lessons.js';
import {todaysSet, pastPick} from '../studio/rig-lab/learn.js';
import {DECK, hexagramFromLines, linesFromHexagram, parseIching} from '../studio/rig-lab/oracle.js';

const bridge = readFileSync(new URL('../studio/rig-lab/haru-bridge/bridge.py', import.meta.url), 'utf8');
const html = readFileSync(new URL('../studio/rig-lab/index.html', import.meta.url), 'utf8');
const pyList = name => JSON.parse(bridge.match(new RegExp(`^${name} = (\\[[\\s\\S]*?\\])\\n`, 'm'))[1]);

test('every lesson is complete and its answer points at a real choice', () => {
  const ids = new Set();
  for (const l of LESSONS) {
    for (const k of ['id', 'topic', 'title', 'hook', 'idea', 'fact', 'q', 'why', 'tryit']) assert.ok(String(l[k] || '').trim(), `${l.id} needs ${k}`);
    assert.ok(Array.isArray(l.choices) && l.choices.length >= 2, `${l.id} choices`);
    assert.ok(Number.isInteger(l.answer) && l.answer >= 0 && l.answer < l.choices.length, `${l.id} answer`);
    assert.ok(!ids.has(l.id), `duplicate id ${l.id}`); ids.add(l.id);
  }
});

test("today's three are three different lessons and stay put once stored", () => {
  const p = {sets: {}, first: {}, last: {}};
  const a = todaysSet('2026-12-16', p);
  assert.equal(a.length, 3); assert.equal(new Set(a).size, 3);
  p.sets['2026-12-16'] = a;
  assert.deepEqual(todaysSet('2026-12-16', p), a);
  // After every lesson is learned, days are filled with reviews, still three distinct.
  const done = {sets: {}, first: Object.fromEntries(LESSONS.map(l => [l.id, '2026-01-01'])), last: {}};
  const r = todaysSet('2026-12-20', done);
  assert.equal(r.length, 3); assert.equal(new Set(r).size, 3);
  assert.ok(pastPick('2026-12-20', done) === null || !r.includes(pastPick('2026-12-20', done)));
});

test('the I Ching table covers all 64 hexagrams both ways', () => {
  const seen = new Set();
  for (let n = 0; n < 64; n++) {
    const lines = [0, 1, 2, 3, 4, 5].map(i => (n >> i) & 1), h = hexagramFromLines(lines);
    assert.ok(h >= 1 && h <= 64); seen.add(h);
    assert.deepEqual(linesFromHexagram(h), lines);
  }
  assert.equal(seen.size, 64);
  assert.deepEqual(parseIching('hexagram 7, The Army, with changing lines 1, 6, becoming hexagram 41, Decrease'),
    {number: 7, name: 'The Army', changing: [1, 6], becoming: 41});
});

test('the page and the Haru bridge use the same tarot deck and I Ching tables', () => {
  const majors = pyList('MAJORS'), ranks = pyList('RANKS');
  const pyDeck = [...majors, ...['Wands', 'Cups', 'Swords', 'Pentacles'].flatMap(s => ranks.map(r => `${r} of ${s}`))];
  assert.deepEqual(DECK.map(c => c.name), pyDeck);
  const hexNames = pyList('HEXAGRAMS');
  assert.equal(hexNames.length, 64);
  for (let n = 1; n <= 64; n++) assert.equal(parseIching(`hexagram ${n}, x`).name, hexNames[n - 1]);
  const kw = JSON.parse(bridge.match(/^KING_WEN = (\[[\s\S]*?\]\])\n/m)[1]);
  const tri = {'(1, 1, 1)': 0, '(1, 0, 0)': 1, '(0, 1, 0)': 2, '(0, 0, 1)': 3, '(0, 0, 0)': 4, '(0, 1, 1)': 5, '(1, 0, 1)': 6, '(1, 1, 0)': 7};
  for (const [lo, l] of Object.entries(tri)) for (const [up, u] of Object.entries(tri)) {
    const lines = [...lo.match(/\d/g), ...up.match(/\d/g)].map(Number);
    assert.equal(hexagramFromLines(lines), kw[l][u]);
  }
});

test('KT keeps visitors safe: no personal questions, recording notice before talking', () => {
  assert.match(bridge, /never asks for personal details/);
  assert.match(bridge, /msg\.get\("consent"\) is not True/);
  assert.match(html, /id="talkConsent"/);
  assert.match(html, /kept for 30 days/);
  assert.match(bridge, /"--keep-days", type=int, default=30/);
  // A [hidden] form must really hide (a display rule on .typeform once overrode it).
  assert.match(html, /\.typeform\[hidden\]\{display:none\}/);
});

test('there are enough lessons to fill the 22-day deck with new ones', () => {
  assert.ok(LESSONS.length >= 22, `only ${LESSONS.length} lessons`);
});

test('the saved-chat review page lists chats, highlights personal details and hides the oracle draw', async () => {
  const {mkdtempSync, mkdirSync, writeFileSync} = await import('node:fs');
  const {spawnSync} = await import('node:child_process');
  const {tmpdir} = await import('node:os');
  const dir = mkdtempSync(tmpdir() + '/kt-review-'), chat = dir + '/2026-12-16/093000-abc123';
  mkdirSync(chat, {recursive: true});
  writeFileSync(chat + '/meta.json', JSON.stringify({started: '2026-12-16T09:30:00', seconds: 61, reason: 'idle'}));
  writeFileSync(chat + '/kt-words.txt', '[   1.0s] Hello!\n[   2.0s] [draws] {"tarot":[]}\n[   9.0s] [visitor typed] mail me at a@b.co <b>\n');
  const r = spawnSync('python3', [new URL('../studio/rig-lab/haru-bridge/review.py', import.meta.url).pathname, '--log-dir', dir], {encoding: 'utf8'});
  if (r.error?.code === 'ENOENT') return; // no python on this machine
  assert.equal(r.status, 0, r.stderr);
  const page = readFileSync(dir + '/index.html', 'utf8');
  assert.match(page, /1 chat from the last 30 days, 1 with something that looks like a personal detail/);
  assert.match(page, /<mark>a@b\.co<\/mark>/);
  assert.match(page, /&lt;b&gt;/);          // visitor text is escaped
  assert.doesNotMatch(page, /\[draws\]/);
});

test('Watch KT play: the buttons match real scenes, and nothing is recorded without the notice', async () => {
  const {SCENES} = await import('../mall-world/haru-plays.js');
  const live = readFileSync(new URL('../studio/rig-lab/live.js', import.meta.url), 'utf8');
  assert.deepEqual([...html.matchAll(/data-watch="(\w+)"/g)].map(m => m[1]), Object.keys(SCENES));
  assert.match(live, /if\(up&&!\$\('talkConsent'\)\.checked\)return/);
  assert.match(live, /haru-plays\.html\?stage/);
});

test("KT's desk set: the gripping hand file is whole, and the page loads the versions that go together", () => {
  const at = f => new URL('../studio/rig-lab/' + f, import.meta.url);
  const b = readFileSync(at('desk/grip-hand.bin')), nv = b.readUInt32LE(0), nt = b.readUInt32LE(4), four = n => n + (-n & 3);
  const head = 8 + four(nv * 6) + four(nv * 3) * 2;
  assert.equal(b.length, head + four(nt * 6));
  for (let i = 0; i < nt * 3; i++) assert.ok(b.readUInt16LE(head + i * 2) < nv);
  const model = readFileSync(at('kt-model.js'), 'utf8'), set = readFileSync(at('desk-set.js'), 'utf8');
  for (const n of model.match(/import \{ ([^}]+) \} from '\.\/desk-set/)[1].split(', ')) assert.match(set, new RegExp(`export (async )?(const|function) [^;]*\\b${n}\\b`), n);
  for (const f of ['desk/pad-skin.webp', 'desk/wall.webp', '../../cat-poster.webp', '../../studio-room/vendor/addons/geometries/RoundedBoxGeometry.js']) assert.ok(readFileSync(at(f)).length, f);
});

test("Haru gets a play card for every scene, and the page can't write into it", async () => {
  const {SCENES} = await import('../mall-world/haru-plays.js');
  const block = bridge.match(/^PLAY_SCENES = \{([\s\S]*?)\n\}/m)[1];
  assert.deepEqual([...block.matchAll(/^    "(\w+)": \(/gm)].map(m => m[1]), Object.keys(SCENES));
  assert.match(bridge, /scene in PLAY_SCENES else None/);
  assert.match(bridge, /never asks? for personal details/);
  assert.match(bridge, /kind and safe for "\s*"everyone, and never asks for personal details/);
});

test('the visit counter and its database agree on what is counted, and stay private', () => {
  const at = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const js = at('studio/rig-lab/visits.js'), sql = at('supabase/migrations/202612180001_kt_live_counts.sql'), live = at('studio/rig-lab/live.js');
  const events = js.match(/EVENTS = \[([^\]]+)\]/)[1].match(/\w+/g);
  assert.deepEqual(sql.match(/event in \(([^)]+)\)/)[1].match(/\w+/g), events);
  for (const e of live.matchAll(/\bcount\('(\w+)'\)/g)) assert.ok(events.includes(e[1]), e[1]);
  assert.match(sql, /revoke all on public\.kt_live_counts, public\.kt_live_key from public, anon, authenticated/);
  assert.doesNotMatch(sql, /insert into public\.kt_live_key/);
  assert.match(at('studio/rig-lab/visits.html'), /noindex/);
});

test('KT sings to herself only when left alone, less often over time, and a visitor can turn it off', async () => {
  const {timeToSing, SONGS, FIRST_WAIT} = await import('../studio/rig-lab/idle-song.js');
  assert.equal(timeToSing({quiet: FIRST_WAIT - 1, since: 999, sung: 0}), false);
  assert.equal(timeToSing({quiet: FIRST_WAIT, since: 0, sung: 0}), true);
  assert.equal(timeToSing({quiet: 60, since: 39, sung: 1}), false);
  assert.equal(timeToSing({quiet: 60, since: 40, sung: 1}), true);
  assert.equal(timeToSing({quiet: 200, since: 99, sung: 3}), false);
  const live = readFileSync(new URL('../studio/rig-lab/live.js', import.meta.url), 'utf8');
  assert.match(html, /id="hum"[^>]*aria-label=/);
  assert.match(live, /const alone=[^;]*!watching&&!talk\?\.active/);
  assert.match(live, /if\(v\.isTrusted\)hum\.unlock\(\)/);
  // The clips carry no phone details or dates.
  for (const n of SONGS) {
    const b = readFileSync(new URL(`../studio/rig-lab/song/${n}.mp3`, import.meta.url));
    assert.ok(b.length > 40000 && b.length < 200000, n);
    assert.doesNotMatch(b.toString('latin1'), /VoiceMemos|iPhone|creation_time|2016/);
  }
});

test('KT stays sharp on a phone held to 30 frames a second, and softens only when that helps', async () => {
  const {createPace} = await import('../studio/rig-lab/pace.js');
  // speed(sharpness) is what each phone would manage.
  const run = (speed, n = 12) => { const p = createPace(); for (let i = 0; i < n; i++) p.read(speed(p.sharp, i)); return [p.sharp, p.half]; };
  assert.deepEqual(run(() => 60), [1, false]);
  assert.deepEqual(run(() => 30), [1, false], 'Low Power Mode');
  assert.deepEqual(run((s, i) => 27 + i % 4), [1, false], 'Low Power Mode, uneven');
  assert.deepEqual(run(s => Math.min(60, 34 / (s * s))), [.75, false], 'a phone that softening helps');
  assert.deepEqual(run(s => Math.min(30, 20 / (s * s))), [.75, false], 'Low Power Mode on a slower phone');
  assert.deepEqual(run(() => 10), [.5, true], 'a page that is slow whatever she does');
});
