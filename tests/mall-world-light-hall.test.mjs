// The Light Hall: the rhythm rules, the save, and what the page says about where it comes from.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../mall-world/light-hall-game.js';
const play = (g, i, late = () => 0, t = 0) => { assert.ok(g.ask(i, t)); const b = g.turn.beats.slice(); for (const [k, x] of b.entries()) { const e = late(k); if (e !== null) { g.step(x + e); g.tap(x + e); } } g.step(b.at(-1) + 1); return b.at(-1) + 1; };
test('tap the rhythm back and the lotus wakes; all four, then one bar together, open the hall', () => {
  const g = G.createHall(); assert.equal(g.ask(4, 0), false, 'not before they are all awake'); let t = 0; for (let i = 0; i < 4; i++) { t = play(g, i, () => .06, t); assert.equal(g.awake[i], true); } assert.ok(g.ready()); play(g, 4, () => -.05, t); assert.equal(g.open, true); assert.deepEqual(g.take().filter(e => e.type === 'wake').map(e => e.i), [0, 1, 2, 3]);
});
test('a miss costs nothing and can be tried again', () => { const g = G.createHall(); const t = play(g, 1, k => k ? null : 0); assert.equal(g.awake[1], false); assert.equal(g.take().at(-1).type, 'again'); play(g, 1, () => 0, t); assert.equal(g.awake[1], true); });
test('hammering the screen is not a rhythm', () => { const g = G.createHall(); g.ask(0, 0); const [a, z] = [g.turn.beats[0], g.turn.beats.at(-1)]; for (let t = a - .2; t < z + .2; t += .07) { g.tap(t); g.step(t); if (!g.turn) break; } g.step(z + 1); assert.equal(g.awake[0], false); });
test('one slip in a long rhythm is forgiven', () => { const g = G.createHall(); play(g, 2, k => k === 3 ? null : 0); assert.equal(g.awake[2], true); });
test('each lotus keeps its own colour and its own rhythm', () => { assert.equal(new Set(G.LOTUS.map(l => l.color)).size, 4); assert.equal(new Set(G.LOTUS.map(l => l.beat.join())).size, 4); for (const l of G.LOTUS) assert.ok(l.beat.every(b => b >= 0 && b < G.STEPS)); });
test('the save survives and a broken one is ignored', () => { let v = null; const s = { getItem: () => v, setItem: (_, x) => { v = x; } }; const g = G.createHall(G.readSave(s)); play(g, 0); G.writeSave(g, s); assert.deepEqual(G.readSave(s).awake, [true, false, false, false]); for (const bad of ['{', '[]', '{"open":true}', 'null']) { v = bad; assert.equal(G.readSave(s).open, false); } });
test('nothing flashes fast enough to hurt: the beat is under three a second', () => assert.ok(G.BPM / 60 < 3));
test('the page credits the priest and the texts, and says what is made up', () => { const h = readFileSync(new URL('../mall-world/light-hall.html', import.meta.url), 'utf8'); for (const w of ['Gyosen Asakura', 'Shō-on-ji', 'Amida Sutra', 'Shinran', 'REAL', 'STORY', 'bunshun.jp', 'fuku-e.com']) assert.ok(h.includes(w), w); assert.ok(!/49th/.test(h)); });
