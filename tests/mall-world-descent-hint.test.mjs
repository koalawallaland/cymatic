import { test } from 'node:test';
import assert from 'node:assert/strict';
import { descentObjective } from '../mall-world/review-engine/dream-modes.js';

const state = (overrides = {}) => ({
  phase: 'limbo', preview: false, room: '', falling: 0,
  arrived: false, next: false, quiet: true, step: 'parts', healed: 0, ...overrides,
});

test('descent route directs players to the kerb, then the marked lift', () => {
  assert.match(descentObjective(state()), /glowing patch.*kerb.*instrument/);
  assert.match(descentObjective(state({ healed: 1 })), /front door.*elevator.*amber arrow/);
  assert.equal(descentObjective(state({ step: 'contact' })), null);
  assert.equal(descentObjective(state({ arrived: true })), null);
});

test('both HUDs keep the hands-off hint in the cabin and go quiet during the descent', () => {
  for (const quiet of [true, false]) {
    assert.match(descentObjective(state({ room: 'cab', quiet })), /Stand still.*Don’t press a floor button/);
    assert.equal(descentObjective(state({ room: 'cab', falling: .001, quiet })), '');
  }
  assert.equal(descentObjective(state({ room: 'lower' })), null);
});

test('a ringing payphone on the lower floor asks you to answer it', () => {
  for (const quiet of [true, false]) assert.equal(descentObjective(state({ room: 'lower', ringing: true, quiet })), 'Answer the telephone.');
  assert.equal(descentObjective(state({ room: 'lower', ringing: false })), null);
  assert.equal(descentObjective(state({ preview: true, room: 'lower', ringing: true })), null);
});

test('descent cues do not change the short public preview or the morning', () => {
  assert.equal(descentObjective(state({ preview: true, room: 'cab' })), null);
  assert.equal(descentObjective(state({ phase: 'day' })), null);
  assert.equal(descentObjective(state({ phase: 'event' })), null);
});
