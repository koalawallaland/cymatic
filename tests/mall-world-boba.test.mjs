// Boba's walk (KT, 3 Dec 2026). The gait is plain arithmetic, so it can be checked without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOBA_GAIT, gaitAt, legPose } from '../mall-world/review-engine/dream-boba.js';

const down = (speed, steps = 400) => { const n = [0, 0, 0, 0], hist = {}; for (let i = 0; i < steps; i++) { const legs = gaitAt(i / steps, speed).legs; const c = legs.filter(l => l.down).length; hist[c] = (hist[c] || 0) + 1; legs.forEach((l, j) => { n[j] += l.down; }); } return { share: n.map(x => x / steps), hist }; };

test('a planted paw sweeps steadily back, and a lifted paw folds and comes forward', () => {
  const a = legPose(.1, .6, .5), b = legPose(.3, .6, .5), c = legPose(.5, .6, .5);
  assert.ok(a.down && b.down && c.down && a.fold === 0);
  assert.ok(Math.abs((a.hip - b.hip) - (b.hip - c.hip)) < 1e-9, 'even backward sweep means the paw does not skate');
  const mid = legPose(.8, .6, .5); assert.ok(!mid.down && mid.fold > .9);
  assert.ok(Math.abs(legPose(.6, .6, .5).hip + .5) < 1e-9 && Math.abs(legPose(.999999, .6, .5).hip - .5) < 1e-3, 'the swing joins the stance at both ends');
});

test('at a walk he always has two or three paws on the ground, four beats', () => {
  const { share, hist } = down(.9);
  share.forEach(s => assert.ok(Math.abs(s - BOBA_GAIT.duty.walk) < .02));
  assert.deepEqual(Object.keys(hist).sort(), ['2', '3']);
  const land = BOBA_GAIT.phase.walk; assert.deepEqual([land[2], land[0], land[3], land[1]], [0, .25, .5, .75], 'left hind, left fore, right hind, right fore');
});

test('faster, it is a trot: diagonal pairs move together', () => {
  const g = gaitAt(.2, 3.2); assert.equal(g.trot, 1);
  for (let i = 0; i < 50; i++) { const l = gaitAt(i / 50, 3.2).legs; assert.ok(Math.abs(l[0].hip - l[3].hip) < 1e-9 && Math.abs(l[1].hip - l[2].hip) < 1e-9); }
  assert.ok(gaitAt(0, .8).trot === 0 && gaitAt(0, 2).trot > 0 && gaitAt(0, 2).trot < 1, 'the change from walk to trot is gradual');
  assert.ok(gaitAt(0, 3.2).stride > gaitAt(0, .8).stride);
});
