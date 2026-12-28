// Flight 222: who may board, and the light play on the way (no way to lose, and less help each time).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as G from '../mall-world/flight222-gate.js';
import { GUSTS, makeCatch } from '../mall-world/flight222-game.js';
const box = (o = {}) => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, o }), dir = new URL('../mall-world/', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8');

test('it is shut until the mountain flight lands, then it stays open', () => { const s = box(); assert.equal(G.isOpen(s), false); assert.equal(G.unlock(s), true); assert.equal(s.o['mw-flight222'], '1'); assert.equal(G.isOpen(s), true); });
test('an old save that already flew counts, even with no lights', () => { assert.equal(G.isOpen(box({ 'mw-coast-flown': '7' })), true); assert.equal(G.isOpen(box({ 'mw-coast-flown': '0' })), true); });
test('blocked storage never throws', () => { const bad = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } }; assert.equal(G.isOpen(bad), false); assert.equal(G.unlock(bad), false); assert.equal(G.reunite(bad), false); assert.equal(G.isOpen(undefined), false); });
test('the reunion is saved under its own name', () => { const s = box(); assert.equal(G.reunited(s), false); G.reunite(s); assert.equal(s.o['mw-reunited'], '1'); assert.equal(G.reunited(s), true); });
test('the road opens it, and every door asks the same rule', () => {
  assert.ok(existsSync(new URL(G.PAGE, dir))); assert.ok(existsSync(new URL(G.ROAD, dir)));
  assert.match(read('coast-drive.html'), /flight222-gate\.js/); assert.match(read('coast-drive.html'), /function landed\(skip\) \{ unlock\(\)/); assert.match(read('review-engine/dream-loop.js'), /flight222-gate\.js/); assert.match(read('flight222.js'), /isOpen\(\)/);
});

const fly = (hand, secs = 120) => { const c = makeCatch(), took = [], held = []; let t = 0, at = 0, h = 0; while (!c.done && t < secs) { const side = hand(c, t); if (side) h += 1 / 30; for (const e of c.step(1 / 30, side)) { if (e === 'gust') { at = t; h = 0; } if (e === 'caught') { took.push(t - at); held.push(h); } } t += 1 / 30; } return { c, took, held, t }; };
test('a player who helps catches every gust, and has to help less each time', () => {
  const { c, held, t } = fly(c => c.side); assert.equal(c.done, true); assert.equal(held.length, GUSTS.length); assert.ok(t < 32, `${t} s`);
  for (let i = 1; i < GUSTS.length; i++) assert.ok(GUSTS[i].need < GUSTS[i - 1].need && GUSTS[i].alone < GUSTS[i - 1].alone); assert.equal(GUSTS.at(-1).need, 0);
});
test('there is no way to lose: idle hands, or the wrong side the whole way, still get there', () => { for (const hand of [() => 0, c => -c.side]) { const { c, t } = fly(hand); assert.equal(c.done, true); assert.ok(t < 60, `${t} s`); } });
test('taps count as well as holding', () => { const c = makeCatch(); while (!c.side) c.step(1 / 30, 0); let n = 0; while (c.side && n < 40) { c.tap(c.side); c.step(1 / 30, 0); n++; } assert.ok(n < 8, `${n} taps`); assert.equal(c.caught, 1); });
