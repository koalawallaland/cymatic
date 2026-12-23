// KT as a game tester: the measurements and the bug report, without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFUSED, createWatchdog, findBugs, frameStats, installProbe, ratings, reportMd, scores, verdict } from '../mall-world/kt-qa.js';

test('frame times become what a tester writes down', () => {
  const s = frameStats([...Array(95).fill(16.7), 40, 40, 40, 300, 400]);
  assert.equal(s.frames, 100); assert.equal(s.p50, 17); assert.equal(s.p95, 40); assert.equal(s.worst, 400); assert.equal(s.hitches, 2); assert.equal(s.slow, 5);
  assert.deepEqual(frameStats([]), { frames: 0, fps: 0, p50: 0, p95: 0, worst: 0, slow: 0, hitches: 0 });
  assert.equal(frameStats(Array(60).fill(1000 / 60)).fps, 60);
});
test('the watchdog fires once on a soft lock, and never while KT is being asked', () => {
  let t = 0; const d = createWatchdog({ limit: 10, now: () => t });
  assert.equal(d.see('a'), 0); t = 9000; assert.equal(d.see('a'), 0); t = 11000; assert.ok(d.see('a') > 10); t = 20000; assert.equal(d.see('a'), 0, 'once');
  t = 21000; d.see('b'); d.pause(true); t = 60000; assert.equal(d.see('b'), 0, 'paused'); d.pause(false); t = 65000; assert.equal(d.see('b'), 0);
  t = 76000; assert.ok(d.see('b') > 10, 'counts again after the pause');
});
test('her scores are heard in words or digits', () => {
  assert.deepEqual(ratings('Fun? Four out of five! Clear, maybe a 2.'), [4, 2]);
  assert.deepEqual(ratings('5/5 and three'), [5, 3]);
  assert.deepEqual(ratings('I loved it, 10 stars, 2025 was a year'), []);
  assert.deepEqual(scores('From one to five, I would say a four for fun, and a three for clarity.'), { fun: 4, clear: 3 }, 'the scale is not a score');
  assert.deepEqual(scores('That one was so fun, four out of five! Clear: three.'), { fun: 4, clear: 3 }, 'a lone "one" is not a score');
  assert.deepEqual(scores('Clarity two, fun five'), { fun: 5, clear: 2 }, 'named scores win over order');
  assert.equal(scores('Three receipts! I loved it'), null, 'no fun score, no scores');
  assert.ok(CONFUSED.test("I didn't know what to do with the arrow")); assert.ok(!CONFUSED.test('That was gorgeous'));
});
const scene = { title: 'Test', checks: ['a works', 'b works', 'c works'] };
test('a clean run passes; failures, errors and slow frames become ranked bugs', () => {
  const ok = { scene, finished: true, events: [], checks: { 0: { ok: true }, 1: { ok: true }, 2: { ok: true } }, perf: frameStats(Array(200).fill(16)), said: [{ t: '0:10', text: 'So pretty!' }], notes: [] };
  assert.deepEqual(findBugs(ok), []); assert.equal(verdict(ok, []).pass, true);
  const bad = { scene, finished: false, why: 'The game did not respond in time', events: [{ kind: 'console', text: 'meh', t: '0:01' }, { kind: 'error', text: 'x is undefined', where: 'a.js:3', t: '0:02', steps: ['Open it', 'Walk'] }, { kind: 'stuck', text: 'Nothing changed for 26 s', t: '0:30' }],
    checks: { 0: { ok: true }, 1: { ok: false, info: '2 of 3' } }, perf: frameStats(Array(200).fill(60)), said: [{ t: '0:40', text: "I'm so confused by the arrow" }], notes: [{ t: '0:01', who: 'game', text: 'Started' }] };
  const bugs = findBugs(bad), v = verdict(bad, bugs);
  assert.deepEqual(bugs.map(b => b.sev), ['blocker', 'blocker', 'major', 'major', 'major', 'minor', 'polish']);
  assert.ok(bugs.some(b => /Runs slowly/.test(b.title))); assert.ok(bugs.some(b => b.title === 'Failed: b works'));
  assert.equal(v.pass, false); assert.equal(v.passed, 1); assert.equal(v.of, 3);
  const md = reportMd({ ...bad, voice: false }, bugs, { date: 'today', device: 'test', viewport: '1×1', dpr: 1, build: 't' });
  for (const s of ['**FAIL**', 'checklist 1 of 3', '❌ b works (2 of 3)', '⬜ c works (not reached)', 'Steps to reproduce', '1. Open it', 'Expected:', 'Actual: x is undefined', '95th percentile 60 ms']) assert.ok(md.includes(s), s);
});
test('the probe only listens, catches errors once each, and gives the console back', async () => {
  const L = {}, on = (k, f) => { L[k] = f; }, off = k => { delete L[k]; }, frames = [];
  const raf = f => frames.push(f), win = { addEventListener: on, removeEventListener: off, document: { addEventListener: on, removeEventListener: off, querySelectorAll: () => [] }, console: { error() {} }, requestAnimationFrame: raf };
  const orig = win.console.error, got = [], p = installProbe(win, { onEvent: e => got.push(e) });
  L.error({ message: 'boom', filename: 'http://x/a.js?v=1', lineno: 4, target: win }); L.error({ message: 'boom', filename: 'http://x/a.js?v=1', lineno: 4, target: win });
  L.error({ target: { src: 'http://x/img/wall.png?v=2' } }); L.unhandledrejection({ reason: Error('nope') }); L.webglcontextlost(); win.console.error('loud', Error('quiet'));
  assert.deepEqual(got.map(e => e.kind), ['error', 'file', 'error', 'gpu', 'console']); assert.equal(got[0].where, 'a.js:4'); assert.equal(got[1].text, 'Could not load wall.png'); assert.equal(got[4].text, 'loud quiet');
  for (const t of [0, 16, 33, 50]) frames.shift()(t); assert.deepEqual(p.frames(), [16, 17, 17]);
  // a screenshot is taken straight after the game's own frame callback has drawn, not before
  let drew = false; win.requestAnimationFrame(() => { drew = true; }); const shot = p.shot(); frames.splice(0).forEach(f => f(66)); assert.ok(drew); assert.equal(await shot, null, 'no canvas, no picture, but it resolves');
  p.stop(); assert.equal(win.console.error, orig); assert.equal(L.error, undefined); assert.equal(win.requestAnimationFrame, raf, 'the game gets its own requestAnimationFrame back');
});
test('a software renderer never counts as a slow game', () => {
  const run = { scene, finished: true, events: [], checks: { 0: { ok: true }, 1: { ok: true }, 2: { ok: true } }, perf: frameStats(Array(200).fill(120)), gpu: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))', said: [], notes: [] };
  const bugs = findBugs(run); assert.deepEqual(bugs.map(b => b.sev), ['polish']); assert.match(bugs[0].title, /draws in software/); assert.equal(verdict(run, bugs).pass, true);
  assert.equal(findBugs({ ...run, gpu: 'Apple M4' })[0].sev, 'major');
});
test("her voice's five-minute limit is the clock, not a game bug", () => {
  const run = { scene, finished: false, why: 'That was the full five minutes.', events: [], checks: { 0: { ok: true } }, perf: frameStats(Array(200).fill(16)), said: [], notes: [] };
  const bugs = findBugs(run); assert.deepEqual(bugs.map(b => b.sev), ['polish']); assert.match(bugs[0].title, /five minutes/);
});
