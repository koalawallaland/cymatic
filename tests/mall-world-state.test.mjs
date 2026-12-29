// The shared state layer: Seen moves and cools, tiers announce themselves, saves survive bad data, and the
// read-through summary agrees with the story map's own checkpoint rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as S from '../mall-world/mw-state.js';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };

test('Seen moves by named amounts, stays in 0..100, and reports tier changes', () => {
  const s = S.fresh(0);
  let r = S.bump(s, 'noclip', 'test', 0); assert.equal(s.seen, 8); assert.equal(r.rose, false);
  for (let i = 0; i < 2; i++) r = S.bump(s, 'noclip', 'x', 0); assert.equal(s.seen, 24); assert.equal(r.tier.name, 'Trace detected'); assert.equal(r.rose, true);
  S.bump(s, 500, 'huge', 0); assert.equal(s.seen, 100); assert.equal(S.tierOf(s.seen).name, 'It knows you');
  r = S.bump(s, -80, 'calm', 0); assert.equal(s.seen, 20); assert.equal(r.fell, true); assert.equal(r.tier.index, 1);
  assert.deepEqual([0, 19, 20, 40, 60, 80, 99, 100].map(v => S.tierOf(v).index), [0, 0, 1, 2, 3, 4, 4, 5]);
  const c = S.fresh(0); c.seen = 19.99; r = S.bump(c, 20, 'cooled a little', 0); assert.equal(r.tier.index, 2); assert.equal(r.rose, true);
  S.bump(s, -999, 'calm', 0); assert.equal(s.seen, 0);
  assert.ok(s.log.length <= 12);
});

test('Seen cools while you are away, and bad saves start fresh', () => {
  const st = mem(), s = S.fresh(0); S.bump(s, 60, 'x', 0); S.save(st, s, 0);
  assert.equal(S.load(st, 30 * 60000).seen, 30);
  assert.equal(S.load(st, 999 * 60000).seen, 0);
  st.setItem(S.KEY, '{nope'); assert.equal(S.load(st).seen, 0);
  st.setItem(S.KEY, JSON.stringify({ v: 1, seen: 900, inv: 'x', log: 'y', at: 0 })); const t = S.load(st, 0); assert.equal(t.seen, 100); assert.deepEqual(t.inv, {}); assert.deepEqual(t.log, []);
});

test('inventory, flags and the Watcher delay', () => {
  const s = S.fresh(); S.give(s, 'receipt'); S.give(s, 'receipt', 2); assert.equal(s.inv.receipt, 3); assert.ok(S.has(s, 'receipt', 3)); S.give(s, 'receipt', -3); assert.equal(s.inv.receipt, undefined);
  S.flag(s, 'reaperAlly'); assert.equal(s.flags.reaperAlly, true);
  assert.equal(S.watcherDelay(45, 0), 45); assert.ok(Math.abs(S.watcherDelay(45, 100) - 9) < 1e-9); assert.ok(S.watcherDelay(45, 50) < 45);
});

test('the read-through summary agrees with the story map and reads pages without changing them', () => {
  const page = readFileSync(new URL('../mall-world/story-map.html', import.meta.url), 'utf8'), script = page.split('<script>')[1].split('</script>')[0];
  const cp = Function(script.slice(script.indexOf('function checkpoint('), script.indexOf('function read(')) + 'return checkpoint')();
  const cases = [{}, { 'mw-eyes-above-survey-v1': { version: 1 } }, { 'mw-opening': { step: 'contact' } }, { 'mw-opening': { step: 'wire' } },
    { 'mw-opening': { step: 'powered' }, 'mw-lantern-lane-v1': { restored: true } }, { 'mw-chapter-demo-v1': { v: 1, beat: 'drive' } }, { 'mw-chapter-demo-v1': { v: 1, beat: 'daycare' } }, { 'mw-chapter-demo-v1': { v: 1, beat: 'other' } }, { 'mw-chapter-demo-v1': { v: 1, beat: 'lower' } }, { 'mw-chapter-demo-v1': { v: 1, beat: 'shrine' } },
    { 'mw-chapter-demo-v1': { v: 1, beat: 'complete' } }, { 'mw-depths': { exits: 3 } }, { 'mw-depths': { ended: true } }];
  for (const c of cases) { const read = k => c[k] || {}, a = S.chapterStop(read), b = cp(read); assert.equal(a, b ? b[0] : 0, JSON.stringify(c)); }
  const st = mem(); st.setItem('mw-hillsdale', JSON.stringify({ got: ['a', 'b'], done: false })); st.setItem('mw-districts', JSON.stringify({ visited: ['shibuya'], seen: { shibuya: [1, 2], jiufen: [0] } }));
  st.setItem('mw-backrooms', JSON.stringify({ receipts: ['0:1:1'], deepest: 2, exits: 1, caught: 3 })); st.setItem('mallworld-progress', JSON.stringify({ reaperChase: 'cleared' }));
  const before = new Map(st.m), p = S.progress(S.reader(st));
  assert.equal(p.receiving.impressions, 2); assert.equal(p.places.visited, 1); assert.equal(p.places.art, 3); assert.equal(p.backrooms.deepest, 2); assert.equal(p.reaper, 'With you');
  assert.deepEqual(new Map(st.m), before, 'reading changed a save');
});

test('every save key used in the game is in the registry, and the lock key is never read', () => {
  const dir = new URL('../mall-world/', import.meta.url), keys = new Set();
  const walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) { if (e.name === 'node_modules' || e.name.startsWith('.')) continue; const u = new URL(e.name + (e.isDirectory() ? '/' : ''), d);
    if (e.isDirectory()) walk(u); else if (/\.(js|html)$/.test(e.name)) for (const m of readFileSync(u, 'utf8').matchAll(/['"`]((?:mw|mallworld)-[a-z0-9-]+)['"`]/g)) keys.add(m[1]); } };
  walk(dir);
  const missing = [...keys].filter(k => !(k in S.SAVES) && k !== 'mw-unlock' && !/^mw-(eye|hud|toast|panel)/i.test(k));
  assert.deepEqual(missing, [], 'save keys not in mw-state.js SAVES');
  assert.ok(!('mw-unlock' in S.SAVES));
  assert.doesNotMatch(readFileSync(new URL('mw-state.js', dir), 'utf8').split('export const SAVES')[1], /'mw-unlock'/);
});

test("Seen's words are Astra's, exactly, and every level has its Traditional Chinese", () => {
  const hud = readFileSync(new URL('../mall-world/mw-hud.js', import.meta.url), 'utf8');
  assert.deepEqual(S.TIERS.map(t => t[1]), ['Unobserved', 'Trace detected', 'Pattern recognized', 'Presence registered', 'You are remembered', 'It knows you']);
  for (const l of ['Something shifted.', "You've been here before.", 'Your absence would be noticed.', 'Even when you leave.', 'It always has.']) assert.ok(hud.includes(l), l);
  const zh = hud.slice(hud.indexOf('const ZH'), hud.indexOf('const HOW'));
  for (const [, name] of S.TIERS) assert.ok(zh.includes(`${name.includes(' ') ? `'${name}'` : name}: '`), name);
  assert.equal((zh.match(/lines: \{([^}]*)\}/)[1].match(/\d: '/g) || []).length, S.TIERS.length - 1);
});
