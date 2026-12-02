import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { advance, createRun, injure, model, snapshot } from '../works/morphospace/model.js';

test('null stays uniform for the complete run', () => {
  const run = createRun({ injury: 0, field: 0 });
  injure(run);
  advance(run, model.steps + 10);
  assert.equal(run.step, model.steps);
  assert.equal(run.samples.length, 241);
  assert.ok(run.voltage.every((value) => value === -1));
});

test('injury spreads outside the center only through coupling with field zero', () => {
  const isolated = createRun({ coupling: 0 });
  const coupled = createRun();
  for (const run of [isolated, coupled]) {
    injure(run);
    advance(run, 40);
    assert.ok(run.samples.at(-1).center > -1);
  }
  assert.ok(isolated.voltage.every((value, i) => isolated.center[i] || value === -1));
  assert.ok(coupled.voltage.some((value, i) => !coupled.center[i] && value > -1));
});

test('field reversal mirrors the lattice and reverses edge difference', () => {
  const positive = createRun({ field: 1, coupling: 2, channel: 0 });
  const negative = createRun({ field: -1, coupling: 2, channel: 0 });
  for (const run of [positive, negative]) advance(run, model.steps);
  assert.ok(positive.samples.at(-1).edgeDifference > 0);
  for (let i = 0; i < positive.voltage.length; i++) {
    const mirrored = Math.floor(i / model.width) * model.width + model.width - 1 - i % model.width;
    assert.ok(Math.abs(positive.voltage[i] - negative.voltage[mirrored]) < 1e-12);
    assert.ok(positive.voltage[i] >= -8 && positive.voltage[i] <= 6);
  }
});

test('serialized parameters and events reproduce grid and traces regardless of batching', () => {
  const run = createRun({ field: 0.31, channel: 1.23, coupling: 1.95, injury: 0.76 });
  advance(run, 10);
  injure(run);
  advance(run, 15);
  injure(run);
  advance(run, 100);
  const saved = JSON.parse(JSON.stringify(snapshot(run)));
  const replay = createRun(saved.parameters);
  for (let step = 0; step < saved.finalStep; step++) {
    saved.injuryEvents.filter((event) => event.step === step).forEach(() => injure(replay));
    advance(replay);
  }
  assert.deepEqual(snapshot(replay), saved);
});

test('existing desk microscope leads to Cell 3D and its notebook entry', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
  assert.match(read('../home.html'), /class="desk-microscope" href="works\/cell-3d\/"/);
  assert.match(read('../works/cell-3d/index.html'), /href="\.\.\/morphospace\/"/);
  assert.match(read('../works/morphospace/index.html'), /href="\.\.\/cell-3d\/"/);
});
