import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../mall-world-home/homestead.js';

const run = (state, ...steps) => steps.reduce((s, [fn, ...args]) => {
  const r = fn(s, ...args);
  assert.ok(r.ok, r.line);
  return r.state;
}, state);

test('first night: place, plant, charge, hobby', () => {
  let s = H.createHome('tape-synth');
  assert.equal(H.firstNight(s).done, false);
  s = run(s, [H.place, 'solar-panel', 0, 0], [H.place, 'tape-synth', 1, 0], [H.plant, 0, 'moss-lettuce']);
  assert.equal(H.doHobby(s, 'music').ok, false); // no power on day one
  s = run(s, [H.sleep], [H.doHobby, 'music']);
  assert.equal(s.battery, 10);
  assert.deepEqual(H.firstNight(s), { placed: true, planted: true, hobby: true, done: true });
});

test('a hobby with no power cost finishes the first night without waiting', () => {
  const s = run(H.createHome('sketchbook'), [H.place, 'sketchbook', 2, 2], [H.plant, 1, 'moss-lettuce'], [H.doHobby, 'drawing']);
  assert.equal(H.firstNight(s).done, true);
});

test('placing: bounds, overlap, and carrying', () => {
  const s = run(H.createHome(), [H.place, 'crank-lantern', 0, 0]);
  assert.equal(H.place(s, 'solar-panel', 0, 0).ok, false);
  assert.equal(H.place(s, 'solar-panel', 6, 0).ok, false);
  assert.equal(H.place(s, 'crank-lantern', 1, 1).ok, false);
  const back = run(s, [H.pickUp, 0, 0]);
  assert.ok(back.inventory.includes('crank-lantern'));
  assert.equal(H.comfort(s), 1);
});

test('crops grow only when watered, then harvest returns seeds', () => {
  let s = run(H.createHome(), [H.plant, 0, 'moss-lettuce'], [H.sleep]);
  assert.equal(s.plots[0].growth, 0);
  s = run(s, [H.water, 0], [H.sleep]);
  assert.equal(H.harvest(s, 0).ok, false);
  s = run(s, [H.water, 0], [H.sleep], [H.harvest, 0]);
  assert.equal(s.pantry['moss-lettuce'], 1);
  assert.equal(s.seeds['moss-lettuce'], 2);
  assert.equal(s.plots[0].crop, null);
});

test('water runs out and refills overnight; battery is capped', () => {
  let s = run(H.createHome(), [H.plant, 0, 'moss-lettuce'], [H.water, 0]);
  s = { ...s, water: 0, plots: s.plots.map(p => ({ ...p, watered: false })) };
  assert.equal(H.water(s, 0).ok, false);
  s = run(s, [H.place, 'solar-panel', 0, 0]);
  for (let i = 0; i < 6; i++) s = run(s, [H.sleep]);
  assert.equal(s.battery, H.BATTERY_MAX);
  assert.equal(H.water(s, 0).ok, true);
});

test('soldering builds a grow light that speeds growth and uses power', () => {
  let s = run(H.createHome('soldering-kit'), [H.place, 'solar-panel', 0, 0], [H.place, 'soldering-kit', 1, 0], [H.sleep], [H.doHobby, 'tinkering']);
  assert.ok(s.inventory.includes('grow-light'));
  s = run(s, [H.place, 'grow-light', 2, 0], [H.plant, 0, 'moss-lettuce'], [H.water, 0], [H.sleep]);
  assert.equal(s.plots[0].growth, 2);
  assert.equal(s.battery, 25); // 10 left + 20 charged - 5 for the light
});
