import { test } from 'node:test';
import assert from 'node:assert/strict';
import { descentObjective, chapterOne, dayObjective } from '../mall-world/review-engine/dream-modes.js';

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

test('after Continue, the lower floor asks for a familiar place; upstairs the later quests take over', () => {
  for (const room of ['lower', 'top']) for (const quiet of [true, false]) assert.equal(descentObjective(state({ room, next: true, arrived: true, quiet })), 'Find a familiar place.');
  assert.equal(descentObjective(state({ room: 'lower', arrived: true })), null);
  assert.equal(descentObjective(state({ room: '', next: true, arrived: true })), null);
});

test('far from home, the objective says so and names the map', () => {
  for (const healed of [0, 1]) {
    assert.match(descentObjective(state({ far: true, healed })), /long way.*Press M.*My place/);
    assert.match(descentObjective(state({ far: true, healed, touch: true })), /long way.*Tap ☰, then Map.*My place/);
  }
  assert.match(descentObjective(state({ far: true, room: 'cab' })), /Stand still/);
});

test('side-quest counters fold away only while Chapter I is being played in the quiet frame', () => {
  assert.equal(chapterOne({ phase: 'limbo', quiet: true, next: false }), true);
  assert.equal(chapterOne({ phase: 'limbo', quiet: true, next: true, room: 'lower' }), true);
  for (const o of [{ phase: 'day' }, { quiet: false }, { next: true }, { preview: true }, { away: true }]) assert.equal(chapterOne({ phase: 'limbo', quiet: true, next: false, ...o }), false);
});

test('the morning objective moves on as chores are done', () => {
  assert.match(dayObjective([]), /^Morning\. Radio on, water, garden, shoes\. Then Boba\./);
  assert.equal(dayObjective(['radio', 'garden']), 'Morning. Water, shoes. Then Boba.');
  assert.match(dayObjective(['radio', 'purifier', 'garden', 'shoes']), /^Boba first/);
  assert.match(dayObjective(['door']), /^Coffee/);
  assert.equal(dayObjective(['door', 'kettle', 'pc', 'sculpts']), 'At your desk: a playlist, the news.');
  const desk = ['door', 'kettle', 'pc', 'speaker', 'news', 'sculpts'];
  assert.match(dayObjective(desk), /^Breakfast/);
  assert.equal(dayObjective([...desk, 'stove']), 'Eat at your desk.');
  assert.equal(dayObjective([...desk, 'stove', 'eat']), '');
});

test('Chapter I route: once the lights hold, the car comes first; after the return, the atrium elevator', () => {
  assert.match(descentObjective(state({ route: 'none' })), /glowing patch/);
  for (const s of [{ healed: 1 }, { step: 'powered' }]) assert.match(descentObjective(state({ route: 'none', ...s })), /car.*drive to the mall/);
  assert.match(descentObjective(state({ route: 'going', healed: 1 })), /front door.*elevator/);
  assert.match(descentObjective(state({ route: 'complete', healed: 1, atrium: true, far: true })), /atrium.*elevator.*▼ 1/);
  assert.match(descentObjective(state({ route: 'complete', healed: 1, far: true })), /long way/);
  assert.equal(descentObjective(state({ route: 'complete', room: 'cab', atrium: true })), 'Take your hands off the controls. Stand still for five seconds. Don’t press a floor button.');
});

test('Chapter I, drones first: trays, bench and first flight come before the desk', () => {
  const d = (o = {}) => ({ trays: 0, built: false, flown: false, relay: false, ...o });
  assert.equal(dayObjective(['door'], d()), 'Coffee. Then everything else.');
  const up = ['radio', 'purifier', 'garden', 'shoes']; assert.match(dayObjective(up, d({ trays: 1 }), 1), /^Follow Boba.*1\/3/); assert.match(dayObjective(up, d({ trays: 1 }), 2), /^Take Boba home.*1\/3/); assert.match(dayObjective(up, d({ trays: 3 }), 2), /all three.*home/); assert.match(dayObjective(up, d({ trays: 3 }), 1), /^Walk Boba/);
  assert.match(dayObjective(['door', 'kettle'], d({ trays: 1 })), /three trays.*\(1\/3\)/);
  assert.match(dayObjective(['door', 'kettle'], d({ trays: 3 })), /Eyes Above.*build the scout/);
  assert.match(dayObjective(['door', 'kettle'], d({ trays: 3, built: true })), /west window.*first flight/);
  assert.match(dayObjective(['door', 'kettle'], d({ trays: 3, built: true, flown: true })), /^At your desk: email/);
  assert.match(dayObjective(['door', 'kettle']), /^At your desk: email/);   // without drone state, unchanged
});

test('Chapter I, drones first: after the Event, parts, the car wire, then the scout finds the mall', () => {
  const d = (o = {}) => ({ trays: 3, built: true, flown: true, relay: false, ...o });
  assert.match(descentObjective(state({ step: 'parts', route: 'none', drones: d() })), /Pull all three.*Tokyo.*Hotel.*Sunset Terminal.*Press M/);
  assert.match(descentObjective(state({ step: 'parts', route: 'none', drones: d(), touch: true })), /Tap ☰/);
  assert.match(descentObjective(state({ step: 'wire', route: 'none', drones: d() })), /Wire the car.*Wilshire/);
  assert.match(descentObjective(state({ step: 'powered', route: 'none', drones: d({ flown: false }) })), /west window, fly the scout/);
  assert.match(descentObjective(state({ step: 'powered', route: 'none', drones: d() })), /send the scout over the dark street/);
  assert.match(descentObjective(state({ step: 'powered', route: 'none', drones: d({ relay: true }) })), /scout found something at the mall.*car/);
  assert.match(descentObjective(state({ step: 'powered', healed: 1, route: 'none', drones: d() })), /Take the car/);   // the ground path still opens the road
  assert.match(descentObjective(state({ step: 'wire', far: true, route: 'none', drones: d() })), /long way/);
  assert.match(descentObjective(state({ step: 'contact', drones: d() })), /Three notes.*radio on your desk/);
  assert.equal(descentObjective(state({ step: 'contact', drones: d(), quiet: false })), null);
});
