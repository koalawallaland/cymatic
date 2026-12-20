import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { OF, PATCHES, CAPSULES, readRun, reading, rings, total } from '../mall-world/keepsake-run.js';
const src = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), MW = 'mall-world/review-engine/';
const store = o => ({ getItem: k => (k in o ? o[k] : null) }), save = o => store(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])));
const block = (text, start) => text.slice(text.indexOf(start) + start.length, text.indexOf('\n];', text.indexOf(start))), rowsOf = (text, start, re) => block(text, start).split('\n').filter(l => re.test(l)).length;
const FULL = { 'mw-morning-sidequests-v1': { caches: [0, 1, 2] }, 'mw-drone-workbench-v1': { seated: Array.from({ length: 10 }, (_, i) => `part ${i}`), checked: true }, 'mw-opening': { step: 'wire', got: ['inverter', 'cable', 'fuse'] }, 'mw-bloom': { street: 1, atrium: 1, hotel: 1 }, 'mw-found-teeth': { found: [...Array(12).keys()], claims: 3, visits: 3, cams: [0, 1, 2, 3, 4, 5, 6] }, 'mw-eyes-above-survey-v1': { version: 1, street: 'Lantern Lane' }, 'mw-lantern-lane-v1': { version: 1, restored: true }, 'mw-depths': { loops: 2, exits: 3, ended: true }, 'mallworld-progress': { reaperAlly: true, angelBoss: 'defeated' } };

test('with nothing saved the reading is empty and nothing is claimed', () => {
  for (const s of [store({}), { getItem: () => null }]) { const r = readRun(s); assert.equal(r.any, false); assert.deepEqual(reading(r), []); }
});

test('broken saves do not throw, and count as nothing', () => {
  for (const bad of ['{', 'null', '[1,', 'undefined', '"x"']) { const r = readRun({ getItem: () => bad }); assert.equal(r.any, false, bad); assert.deepEqual(reading(r), [], bad); }
});

test('the counts keepsake shows are the game\'s own counts', () => {
  const teeth = src(MW + 'dream-found-teeth.js'), bench = src(MW + 'drone-bench.js'), salvage = src(MW + 'dream-morning-experience.js'), drones = src(MW + 'chapter-drones.js'), bloom = src(MW + 'dream-bloom.js'), morning = src(MW + 'dream-morning.js'), depths = src(MW + 'dream-depths.js');
  assert.equal(OF.teeth, rowsOf(teeth, 'export const TEETH = [', /^  \['/)); assert.equal(OF.visits, +/VISITS = (\d+)/.exec(teeth)[1]);
  assert.equal(OF.bench, rowsOf(bench, 'const kit = [', /^  \['/));
  assert.equal(OF.trays, rowsOf(salvage, 'export const SALVAGE = [', /^  \{ x:/)); assert.equal(OF.trays, +/TRAY_COUNT = (\d+)/.exec(drones)[1]);
  assert.deepEqual(Object.keys(PATCHES).sort(), [...bloom.matchAll(/\{ id: '(\w+)'/g)].map(m => m[1]).sort()); assert.equal(OF.patches, Object.keys(PATCHES).length);
  const parts = [...morning.match(/const PARTS = (\[.*\]);/)[1].matchAll(/'(\w+)'\]/g)].map(m => m[1]);
  assert.deepEqual([...CAPSULES].sort(), parts.sort()); assert.equal(OF.capsules, CAPSULES.length);
  assert.equal(OF.exits, +/st\.exits === (\d+)/.exec(depths)[1]);
});

test('every save keepsake reads is written by the game somewhere else in mall-world', () => {
  const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
  const files = walk(new URL('../mall-world', import.meta.url).pathname).filter(f => /\.(js|html|py|mjs)$/.test(f) && !/keepsake/.test(f)).map(f => readFileSync(f, 'utf8'));
  for (const key of new Set([...src('mall-world/keepsake-run.js').matchAll(/'(mw-[\w-]+|mallworld-progress)'/g)].map(m => m[1]))) assert.ok(files.some(t => t.includes(key)), key);
});

test('a full save fills every ring, and the reading of a full run ends with the payphone', () => {
  const r = readRun(save(FULL));
  assert.equal(r.any, true); for (const g of rings(r)) assert.equal(g.got, g.of, g.id);
  assert.equal(total(r), 39); assert.equal(reading(r).at(-1), 'Then the payphone rang, and you answered.');
});

test('a thing counted twice, an id that is not in the game, and a number out of range are not counted', () => {
  const r = readRun(save({ 'mw-morning-sidequests-v1': { caches: [0, 0, 1, 5, -1, 1.5, '2'] }, 'mw-drone-workbench-v1': { seated: Array(12).fill('x'), checked: true }, 'mw-found-teeth': { found: [0, 0, 3, 12, -1, 3.5], claims: 99, visits: 99, cams: [0, 0, 7, 8] }, 'mw-depths': { loops: -5, exits: 99 } }));
  assert.equal(r.trays, 2); assert.equal(r.bench, OF.bench); assert.equal(r.teeth, 2); assert.equal(r.claims, 3); assert.equal(r.visits, OF.visits); assert.equal(r.cameras, 1); assert.equal(r.loops, 0);
  assert.equal(r.exits, 99); assert.equal(rings(r).find(g => g.id === 'exits').got, OF.exits);
});

test('a run that stopped early says only what was done', () => {
  const r = readRun(save({ 'mw-morning-sidequests-v1': { caches: [0] }, 'mw-drone-workbench-v1': { seated: ['a', 'b'], checked: false } }));
  assert.equal(r.ended, false); assert.deepEqual(reading(r), ['You fitted two parts to a scout and left it on the bench.']);
});

test('keepsake-run.js and keepsake.js never write to storage', () => {
  for (const f of ['mall-world/keepsake-run.js', 'mall-world/keepsake.js']) assert.doesNotMatch(src(f), /setItem|removeItem|clear\(/, f);
});
