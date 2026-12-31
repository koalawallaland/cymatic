// The Other End: Kudos's mushrooms and the two-way line. No way to lose, and the way through the mall is clear.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as G from '../mall-world/other-end-game.js';
import { free } from '../mall-world/venusfort-plan.js';
import { ROOTS, byId } from '../mall-world/spore-web.js';
const box = (o = {}) => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; }, o }), dir = new URL('../mall-world/', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8');

test('he can walk from the first patch to the last, and stand by each one', () => {
  for (const p of [G.START, G.STAND, ...G.PATCHES]) assert.ok(free(p.x, p.z, 0), JSON.stringify(p));
  let a = G.START; const step = .2;
  for (const p of [...G.PATCHES, G.STAND]) { const seen = new Set(), key = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`, q = [[a.x, a.z]]; let ok = false; seen.add(key(a.x, a.z));
    while (q.length && !ok) { const [x, z] = q.shift(); if (Math.hypot(x - p.x, z - p.z) < 1.6) { ok = true; a = { x, z }; break; } for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i * step, Z = z + j * step, k = key(X, Z); if (!seen.has(k) && (G.clearOf(X, Z) || p === G.STAND && free(X, Z, 0))) { seen.add(k); q.push([X, Z]); } } }
    assert.ok(ok, `no way to ${p.x},${p.z}`); }
});
test('walking straight at a patch goes round it, never into it', () => { for (const p of G.PATCHES) { const me = { x: p.x + 2.2, z: p.z }; for (let i = 0; i < 60; i++) { G.stroll(me, -.1, 0); assert.ok(Math.hypot(me.x - p.x, me.z - p.z) > .7); } assert.ok(me.x < p.x - .9, `${p.x}: ${me.x}`); } });
test('only the next patch can be touched, and only up close', () => { const [p, q] = G.PATCHES; assert.equal(G.near({ x: p.x + 1, z: p.z }, 0), true); assert.equal(G.near({ x: q.x, z: q.z }, 0), false); assert.equal(G.near(G.STAND, G.PATCHES.length), true); });

const hold = (g, to) => { const out = []; while (g.rest > 0) out.push(...g.step(1 / 60, false)); while (g.v < to && !out.includes('over')) out.push(...g.step(1 / 60, true)); out.push(...g.step(1 / 60, false)); return out; };
test('hold each cap to the mark and let go: three hums and it is done', () => { const g = G.makeTune(); for (let i = 0; i < 3; i++) assert.ok(hold(g, G.AIM).includes('hum'), `cap ${i}`); assert.equal(g.done, true); });
test('too short or too long costs nothing and makes the mark wider', () => { const g = G.makeTune(), b = g.band; assert.ok(hold(g, .3).includes('under')); while (g.v > 0) g.step(1 / 60, false); assert.ok(hold(g, 9).includes('over')); assert.equal(g.i, 0); assert.ok(g.band > b); for (let i = 0; i < 9; i++) { hold(g, .3); while (g.v > 0) g.step(1 / 60, false); } assert.ok(g.band <= .24); });

test('after three misses the cap catches itself, and the next waits for the finger to lift', () => { const g = G.makeTune(); for (let k = 0; k < 3; k++) { hold(g, .3); while (g.v > 0) g.step(1 / 60, false); } const out = []; for (let k = 0; k < 400; k++) out.push(...g.step(1 / 60, true)); assert.deepEqual(out, ['hum']); assert.equal(g.i, 1); assert.equal(g.v, 0); g.step(1 / 60, false); assert.ok(hold(g, G.AIM).includes('hum')); });

const play = (hand, secs = 150) => { const l = G.makeLink(), log = []; let t = 0, n = 0, last = 0; while (!l.done && t < secs) { log.push(...l.step(1 / 60)); t += 1 / 60; if (hand(l)) log.push(...l.tap()); } return { l, log, t }; };
const good = l => l.at === 'answer' ? l.taps.length < G.ROUNDS[l.i].beats.length && l.t >= .5 + G.ROUNDS[l.i].beats[l.taps.length] : l.at === 'both' && l.off() < .02;
test('send each rhythm back and the line opens both ways', () => { const { l, log, t } = play(good); assert.equal(l.done, true); assert.equal(log.filter(e => e === 'said').length, 3); assert.ok(!log.includes('again')); assert.ok(t < 60, `${t} s`); assert.ok(l.hits >= G.NEED); });
test('a wrong rhythm is sent again, and after two misses the count is enough', () => { const b = G.ROUNDS[2].beats; assert.equal(G.same(b, [0, .4, 1.3]), true); assert.equal(G.same(b, [0, .9, 1.3]), false); assert.equal(G.same(b, [0, .4]), false); assert.equal(G.same(b, [0, .9, 1.3], 2), true); const { l } = play(l => l.at === 'answer' ? l.t > .3 + l.taps.length * .3 && l.taps.length < 9 : good(l)); assert.equal(l.done, true); });
test('the last rhythm finishes by itself if nobody taps', () => { const { l } = play(l => l.at !== 'both' && good(l)); assert.equal(l.done, true); assert.equal(l.hits, 0); });

test('it remembers where he was, and that the line is open', () => { const s = box(); assert.deepEqual(G.load(s), { at: 'walk', woke: 0 }); G.save({ at: 'walk', woke: 4 }, s); assert.deepEqual(G.load(s), { at: 'walk', woke: 4 }); assert.equal(G.joined(s), false); G.join(s); assert.equal(G.joined(s), true); assert.equal(s.o['mw-other-end'], undefined); assert.deepEqual(G.load(box({ 'mw-other-end': '{"v":1,"at":"moon","woke":3}' })), { at: 'walk', woke: 0 }); });
test('blocked storage never throws', () => { const bad = { getItem() { throw 1; }, setItem() { throw 1; }, removeItem() { throw 1; } }; assert.deepEqual(G.load(bad), { at: 'walk', woke: 0 }); G.save({ at: 'tune', woke: 7 }, bad); G.join(bad); });
test('every line has both languages, and every round has its words', () => { for (const [k, v] of Object.entries(G.SAY)) assert.ok(v.length === 2 && v.every(Boolean), k); G.ROUNDS.forEach((_, i) => { assert.ok(G.SAY['in' + i] && G.SAY['out' + i]); }); });
test('it is on the network map and the chapter path, and he never has a face', () => { assert.equal(byId.odaiba.url, 'other-end.html'); assert.ok(existsSync(new URL('other-end.html', dir))); assert.ok(ROOTS.some(([a, b]) => a === 'trail' && b === 'odaiba')); assert.match(read('chapter-demo.js'), /'trail', 'other', 'shrine'/); assert.doesNotMatch(read('other-end.js'), /makeKT|makeSonny|kt-body/); });
