import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createFamily, FAMILY_KEY, BEATS, COOK, DECKS } from '../mall-world/review-engine/dream-family.js';
import { LINES } from '../mall-world/drive-sonny.js';

const mem = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('after the Event: wake Sonny, cook, eat, set up the decks, in that order, one step at a time', () => {
  const s = mem(), f = createFamily({ storage: s }), seen = [];
  assert.equal(f.beat, 'wake'); f.next();
  for (const c of COOK) { assert.equal(f.beat, 'cook'); assert.equal(f.now.label, c.label); seen.push(f.next().label); }
  assert.equal(f.beat, 'eat'); f.next();
  for (const c of DECKS) { assert.equal(f.beat, 'decks'); assert.equal(f.now.label, c.label); seen.push(f.next().label); }
  assert.ok(f.done); assert.equal(f.next(), null); assert.equal(f.goal, ''); assert.equal(seen.length, COOK.length + DECKS.length);
});
test('it says what to do next at every beat, and a reload comes back to the same one', () => {
  for (const beat of BEATS) { const f = createFamily({ storage: mem({ [FAMILY_KEY]: JSON.stringify({ v: 1, beat }) }) }); assert.equal(f.beat, beat); assert.equal(!!f.goal, beat !== 'done'); }
});
test('saves from before Sonny was in the story are not sent back to breakfast; bad or blocked saves do not throw', () => {
  for (const step of ['parts', 'wire', 'powered']) assert.ok(createFamily({ storage: mem(), step }).done);
  assert.equal(createFamily({ storage: mem({ [FAMILY_KEY]: '{nope' }) }).beat, 'wake');
  const f = createFamily({ storage: { getItem() { throw 1; }, setItem() { throw 1; } } }); f.next(); assert.equal(f.beat, 'cook');
});
test('saves further along by another road are past breakfast too, but not a new game that is still at it', () => {
  assert.ok(createFamily({ storage: mem(), step: 'contact', past: true }).done);
  assert.equal(createFamily({ storage: mem({ [FAMILY_KEY]: JSON.stringify({ v: 1, beat: 'cook' }) }), past: true }).beat, 'cook');
});
test('every line Sonny says in the car has a picture', () => {
  for (const l of Object.values(LINES).flat()) assert.ok(existsSync(new URL(`../mall-world/art/sonny-${l[1]}.jpg`, import.meta.url)), l[1]);
});
