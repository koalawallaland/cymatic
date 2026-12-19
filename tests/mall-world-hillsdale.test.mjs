import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../mall-world/hillsdale-game.js';
import { parse, heightOf, ATTRIBUTION } from '../mall-world/hillsdale-osm.js';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('a new run starts in the lot with nothing perceived', () => {
  const s = G.start();
  assert.equal(s.step, 'lot'); assert.deepEqual(s.got, []); assert.equal(G.goal(s), G.GOALS.lot);
});

test('looking only counts in the drive, and only after a steady look', () => {
  const s = G.start();
  assert.deepEqual(G.perceive(s, 'pipes', 5), [], 'nothing lands before the drive');
  G.enter(s, 'drive');
  assert.deepEqual(G.perceive(s, 'pipes', G.DWELL / 2), []);
  assert.ok(G.progress(s, 'pipes') > .4 && G.progress(s, 'pipes') < .6);
  const ev = G.perceive(s, 'pipes', G.DWELL / 2 + .01);
  assert.equal(ev[0].type, 'impression'); assert.equal(ev[0].imp.id, 'pipes');
  assert.deepEqual(G.perceive(s, 'pipes', 5), [], 'the same thing never counts twice');
});

test('looking away lets the half-formed impression fade', () => {
  const s = G.start(); G.enter(s, 'drive');
  G.perceive(s, 'dock', G.DWELL * .8); G.perceive(s, null, 1);
  assert.equal(G.progress(s, 'dock'), 0);
});

test('all seven impressions open the drive; before that, the end loops back with higher dock numbers', () => {
  const s = G.start(); G.enter(s, 'drive');
  assert.equal(G.dockNo(s, 0, 0), 1); assert.equal(G.dockNo(s, 1, 0), 2);
  const loop = G.reachEnd(s);
  assert.equal(loop.type, 'loop'); assert.equal(s.loops, 1); assert.equal(G.dockNo(s, 0, 0), 1 + G.PER_LOOP);
  let opened = false;
  for (const i of G.IMPRESSIONS) for (const e of G.perceive(s, i.look, G.DWELL + .01)) if (e.type === 'open') opened = true;
  assert.ok(opened); assert.ok(G.open(s)); assert.equal(G.goal(s), G.GOALS.exit);
  assert.equal(G.reachEnd(s).type, 'exit'); assert.equal(s.loops, 1, 'an open drive does not loop');
});

test('steps only move forward, and finishing gives a summary with the CIA document', () => {
  const s = G.start(); G.enter(s, 'mall'); G.enter(s, 'drive');
  assert.equal(s.step, 'mall');
  const sum = G.finish(s);
  assert.equal(s.step, 'done'); assert.equal(sum.doc, G.DOC.id); assert.match(sum.text, /CIA-RDP96-00789R000500020001-4/);
});

test('saves round-trip and bad saves start fresh', () => {
  const st = mem(), s = G.start(); G.enter(s, 'drive'); G.perceive(s, 'curb', 2); G.reachEnd(s); G.save(st, s);
  const back = G.load(st); assert.deepEqual(back.got, ['concrete']); assert.equal(back.loops, 1); assert.equal(back.dockBase, 1 + G.PER_LOOP);
  st.setItem(G.KEY, '{"v":1,"step":"nowhere"}'); assert.equal(G.load(st).step, 'lot');
  st.setItem(G.KEY, 'not json'); assert.equal(G.load(st).step, 'lot');
  st.setItem(G.KEY, JSON.stringify({ ...G.start(), got: ['pipes', 'pipes', 'bogus'] })); assert.deepEqual(G.load(st).got, ['pipes']);
});

test('local metres map back to the real place', () => {
  const ll = G.toLatLon(0, 0); assert.equal(ll.lat, G.ORIGIN.lat); assert.equal(ll.lon, G.ORIGIN.lon);
  const n = G.toLatLon(0, -1000); assert.ok(n.lat > G.ORIGIN.lat, 'negative z is north');
  assert.match(G.fmtLL(ll), /37\.53758°N 122\.30031°W/);
});

test('the OpenStreetMap data parses into the real mall, its anchors and its garages', () => {
  const d = parse();
  const names = d.buildings.map(b => b.name);
  for (const n of ['Hillsdale Shopping Center', "Macy's", 'Nordstrom']) assert.ok(names.includes(n), n);
  assert.ok(d.buildings.filter(b => b.garage).length >= 2);
  assert.ok(d.roads.some(r => r.name === 'South El Camino Real'));
  assert.ok(d.roads.some(r => /Hillsdale Boulevard/.test(r.name)));
  for (const b of d.buildings) { assert.ok(b.pts.length >= 3); assert.ok(heightOf(b) > 0); }
  assert.match(ATTRIBUTION, /OpenStreetMap/);
});

test('reading the directory before the drive is perceived changes nothing, and stuck saves recover', async () => {
  const G = await import('../mall-world/hillsdale-game.js');
  const s = G.start(); G.enter(s, 'mall');
  const r = G.readDirectory(s);
  assert.equal(r.early, true); assert.equal(r.found, 0); assert.notEqual(s.step, 'done'); assert.equal(s.done, false);
  assert.match(G.EARLY.en(0), /0 of 7/);
  // a save written by the old bug: finished with nothing perceived
  const mem = new Map(), store = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  G.save(store, { ...G.start(), step: 'done', done: true, drove: true });
  const back = G.load(store); assert.equal(back.step, 'drive'); assert.equal(back.done, false);
  // once enough is perceived, the directory finishes the run
  const t = G.start(); G.enter(t, 'drive'); t.got = G.IMPRESSIONS.map(i => i.id);
  const f = G.readDirectory(t); assert.equal(f.early, false); assert.equal(t.step, 'done'); assert.equal(f.impressions.length, 7);
});
