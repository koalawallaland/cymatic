import test from 'node:test';
import assert from 'node:assert/strict';
import { createSignal, clarity, CLEAR, NEED, SIGNAL_KEY, TALK } from '../mall-world/review-engine/dream-signal.js';
const mem = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };

test('sneak, launch, tune, talk, follow: one after the other, and only the end is saved', () => {
  const s = mem(), g = createSignal({ storage: s });
  assert.equal(g.step(false), 'sneak'); assert.equal(g.step(true), 'launch'); assert.equal(g.hold(1), false); g.launch();
  assert.equal(g.step(false), 'tune', 'leaving the pools does not lose the scout'); assert.equal(g.next(), null);
  assert.equal(g.hold(CLEAR - .01), false); for (let i = 0; i < NEED; i++) assert.equal(g.hold(1), true);
  assert.equal(g.step(true), 'talk'); const said = []; for (let l; (l = g.next());) said.push(l); assert.deepEqual(said, TALK);
  assert.ok(g.met); assert.match(g.goal(true), /mushrooms/); assert.equal(g.step(true), 'follow'); assert.equal(createSignal({ storage: s }).step(false), 'follow');
});
test('once the scout is up a reload comes back to it; directions fit where she is and whether guards are on', () => {
  const s = mem(), g = createSignal({ storage: s }); g.launch(); const r = createSignal({ storage: s }); assert.equal(r.step(true), 'tune'); assert.equal(r.met, false);
  assert.match(r.goal(false, { near: false }), /Go back/); assert.doesNotMatch(createSignal({}).goal(false, { guards: false }), /guard/i);
});
test('every step says what to do; a bad or blocked save does not throw', () => {
  const g = createSignal({ storage: mem({ [SIGNAL_KEY]: '{nope' }) }); assert.ok(g.goal(false)); assert.ok(g.goal(true)); g.launch(); assert.ok(g.goal(true));
  createSignal({ storage: { getItem() { throw 1; }, setItem() { throw 1; } } });
});
test('the picture really does clear, is not always clear, and waits longer for someone who keeps missing', () => {
  const run = (caught, missed) => { let n = 0, gap = 0, worst = 0; for (let t = 0; t < 120; t += .05) { if (clarity(t, caught, missed) >= CLEAR) { n++; worst = Math.max(worst, gap); gap = 0; } else gap += .05; } return { share: n / 2400, worst: Math.max(worst, gap) }; };
  for (let c = 0; c < NEED; c++) { const r = run(c, 0); assert.ok(r.share > .2 && r.share < .6, `${c}: ${r.share}`); assert.ok(r.worst < 6, `${c}: ${r.worst}s of snow`); }
  assert.ok(run(0, 5).share > run(0, 0).share + .1);
});
