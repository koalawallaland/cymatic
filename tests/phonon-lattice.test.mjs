// The Phonon Lattice (Bentov lab), checked against answers known some other way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../works/bentov-lab/phonon-math.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m ?? ''} ${a} vs ${b}`);

test('the patterns solve the spring equations, and their paces are right', () => {
  for (const N of [3, 8, 16]) for (let k = 1; k <= N; k++) { const u = j => j < 1 || j > N ? 0 : P.shape(N, k, j), w2 = 4 * P.pace(N, k) ** 2; for (let j = 1; j <= N; j++) near(2 * u(j) - u(j - 1) - u(j + 1), w2 * u(j), 1e-12, `N${N} k${k} j${j}`); } });
test('patterns are independent, and a pluck splits and rebuilds exactly', () => {
  const N = 8; for (let a = 1; a <= N; a++) for (let b = 1; b <= N; b++) { let s = 0; for (let j = 1; j <= N; j++) s += P.shape(N, a, j) * P.shape(N, b, j); near(s, a === b ? 1 : 0, 1e-12); }
  const u = P.pulled(N, 3, 1); near(u[2], 1, 1e-12); assert.ok(u.every((v, i) => i === 2 || v < 1)); P.rebuild(P.split(u)).forEach((v, i) => near(v, u[i], 1e-12)); });
test('a held atom leaves every other atom balanced between its neighbours', () => { const u = [0, ...P.pulled(9, 4, 1), 0]; for (let i = 1; i <= 9; i++) if (i !== 4) near(2 * u[i] - u[i - 1] - u[i + 1], 0, 1e-12); });
test('a pluck dead centre leaves the even patterns silent', () => { const a = P.split(P.pulled(9, 5, 1)); for (let k = 2; k <= 9; k += 2) near(a[k - 1], 0, 1e-12); });
test('in the fastest pattern neighbours always move opposite ways', () => { for (let j = 1; j < 8; j++) assert.ok(P.shape(8, 8, j) * P.shape(8, 8, j + 1) < 0); });
test('real pitches: diamond near 40 THz, silicon 15.6, germanium 9', () => { near(P.topHz('diamond') / 1e12, 39.93, .01); near(P.topHz('silicon') / 1e12, 15.595, .01); near(P.topHz('germanium') / 1e12, 9.015, .01); near(P.packetMeV(P.topHz('diamond')), 165.1, .1); });
test('Bentov’s 10^15 a second is 25 to 111 times faster than these crystals move', () => { near(1e15 / P.topHz('diamond'), 25, .1); near(1e15 / P.topHz('germanium'), 110.9, .2); });
test('heat: equal shares when hot, nearly nothing for diamond at room temperature', () => { assert.ok(P.heatShare(1e12, 5000) > .99); near(P.heatShare(P.topHz('diamond'), 293.15), .0095, .0005); assert.equal(P.heatShare(1e13, 0), 0); assert.equal(P.packetsFromHeat(1e13, 0), 0);
  const x = P.packetsFromHeat(9e12, 300); near(P.gainShare(9e12, 300), x / (x + 1), 1e-12, 'detailed balance'); });
test('the note is the true pitch lowered by whole octaves', () => { for (const id in P.CRYSTALS) { const f = P.topHz(id) / 2 ** P.octavesDown(P.topHz(id)); assert.ok(f >= 900 && f < 1800, `${id} ${f}`); } assert.equal(P.octavesDown(P.topHz('diamond')), 35); });
test('green light comes back yellow from diamond, and a reading names the right crystal', () => { near(P.colorAfter(1332), 572.6, .1); near(P.colorAfter(-1332), 496.8, .1); for (const id in P.CRYSTALS) { const nm = P.colorAfter(P.CRYSTALS[id].cm); near(P.shiftFrom(nm), P.CRYSTALS[id].cm, 1e-9); for (const off of [-1.2, 1.2]) assert.equal(P.nearest(P.shiftFrom(nm + off)), id); } });
