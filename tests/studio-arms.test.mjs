import {readFileSync} from "node:fs";
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { fixture } from './helpers-vrm-fixture.mjs';
const hooks = registerHooks({ resolve(name, context, next) {
  const local = name === 'three' ? 'three.module.min.js' : name.startsWith('three/addons/') ? name.slice(6) : null;
  return next(local ? new URL('../studio-room/vendor/' + local, import.meta.url).href : name, context);
} });
const { createArmFilter, HOLD, LET_GO } = await import('../studio/arm-solver.js?v=1');
const { POSES, poseAt, lengthOf } = await import('../studio/arm-poses.js');
const { readHand, createArmReader } = await import('../studio/arm-camera.js');
const { createTracking } = await import('../studio/tracking.js');
const { loadVRM } = await import('../studio/vrm-avatar.js');
const { Vector3 } = await import('three');
hooks.deregister();
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('every rehearsal pose is the same each time it is played, and only finite numbers come out', () => {
  for (const n of POSES) for (let t = 0; t <= lengthOf(n) * 1000; t += 90) { const p = poseAt(n, t); assert.deepEqual(p, poseAt(n, t)); for (const h of [p.L, p.R]) if (h) assert.ok([...h.wrist, ...h.f, ...h.n, ...h.fingers.flat()].every(Number.isFinite)); }
  assert.equal(poseAt('nope', 0), null);
});

test('a lost hand is held briefly, eases to rest, and comes back without a pop', () => {
  const f = createArmFilter(); let last = null, held = false, rested = false, back = false, most = 0;
  for (let t = 0; t <= 6000; t += 1000 / 60) {
    const h = f.update(poseAt('lost', t), t).L, w = h?.weight ?? 0;
    if (last && h) most = Math.max(most, Math.abs(w - last.w), last.w > .05 && w > .05 ? dist(h.wrist, last.wrist) : 0);
    if (t > 1450 && t < 1590) held ||= w === 1 && h.seen;          // a fifth of a second: nobody notices
    if (t > 2400 + HOLD + LET_GO + 60 && t < 3890) rested ||= !h;
    if (t > 4300) back ||= w === 1;
    last = h && { w, wrist: [...h.wrist] };
  }
  assert.ok(held && rested && back, `${held} ${rested} ${back}`); assert.ok(most < .12, 'largest step ' + most);
});

test('one hand can go missing while the other keeps up, and a misread jump is not followed', () => {
  const f = createArmFilter(); let s;
  for (let t = 0; t < 1500; t += 16) { const p = poseAt('both', t); if (t > 700) p.L = null; s = f.update(p, t); }
  assert.ok(!s.L || s.L.weight < .4); assert.equal(s.R.weight, 1);
  const before = [...s.R.wrist], p = poseAt('both', 1500); p.R.wrist = [2, 2, 2]; assert.ok(dist(f.update(p, 1504).R.wrist, before) < .16);
});

for (const legacy of [true, false]) test(`VRM ${legacy ? 0 : 1}: her left is her left, palms face the viewer, joints stay human`, async () => {
  const rig = await loadVRM(fixture(legacy, {}, { fingers: true })), v = new Vector3();
  const play = (name, ms) => { const f = createArmFilter(); let s; for (let t = 0; t <= ms; t += 16) s = f.update(poseAt(name, t), t); rig.update({ arms: () => rig.solver.apply(s) }, .016); rig.root.updateMatrixWorld(true); return s; };
  const at = (k, part = 'hand') => rig.solver.arms[k][part].getWorldPosition(new Vector3());
  play('neutral', 400); const restL = at('L'), restR = at('R'); assert.ok(restL.x > 0 && restR.x < 0);
  const s = play('wave-left', 1000), a = rig.solver.arms.L;
  assert.ok(at('L').y > restL.y + .2 && at('L').x > 0, 'left hand is up'); assert.ok(at('R').distanceTo(restR) < 1e-6, 'right arm is untouched');
  assert.ok(at('L').sub(at('L', 'arm')).distanceTo(v.fromArray(s.L.wrist).multiplyScalar(a.length)) < .03, 'the hand is where it was seen');
  const knuckle = a.fingers.Middle[0].getWorldPosition(new Vector3()).sub(at('L')); assert.ok(knuckle.y > 0, 'fingers point up');
  const index = a.fingers.Index[0].getWorldPosition(new Vector3()), little = a.fingers.Pinky[0].getWorldPosition(new Vector3());
  assert.ok(index.x < little.x, 'palm to the viewer: the index side is nearer her head');
  for (const n of POSES) for (let t = 0; t < lengthOf(n) * 1000; t += 250) {
    const st = play(n, t); for (const k of ['L', 'R']) { const arm = rig.solver.arms[k]; assert.ok(arm.bones.every(b => b.quaternion.toArray().every(Number.isFinite))); if (st[k]) { assert.ok(arm.bend >= 39.9 && arm.bend <= 172.1, `${n} elbow ${arm.bend}`); assert.ok(arm.wristBend <= 62.1); } }
  }
  play('peace', 1200); const tip = (n, i) => rig.solver.arms.R.fingers[n][i].getWorldPosition(new Vector3());
  assert.ok(tip('Index', 2).distanceTo(tip('Index', 0)) > tip('Ring', 2).distanceTo(tip('Ring', 0)) + .005, 'peace: index straight, ring curled');
  play('neutral', 900); assert.ok(at('R').distanceTo(restR) < 1e-6, 'back to rest exactly'); rig.dispose();
});

test('a VRM without finger bones still waves', async () => {
  const rig = await loadVRM(fixture(false)); const f = createArmFilter(); let s; for (let t = 0; t < 900; t += 16) s = f.update(poseAt('wave-right', t), t);
  rig.update({ arms: () => rig.solver.apply(s) }, .016); rig.root.updateMatrixWorld(true);
  assert.ok(rig.solver.arms.R.hand.getWorldPosition(new Vector3()).x < 0); rig.dispose();
});

// A flat open left hand, palm to the camera, as MediaPipe reports it (y down, z away).
const P = (x, y, z = 0) => ({ x, y, z }), palm = (sx, bend = 0) => {
  const pts = [P(0, 0)], thumb = [[.03, -.03], [.05, -.05], [.065, -.07], [.075, -.09]]; for (const [x, y] of thumb) pts.push(P(-sx * x, y));
  for (const x of [-.03, -.01, .01, .03]) { let y = -.09, z = 0, a = 0; pts.push(P(sx * x, y, z)); for (const l of [.04, .025, .02]) { a += bend; y -= l * Math.cos(a); z -= l * Math.sin(a); pts.push(P(sx * x, y, z)); } }
  return pts;
};
test('camera hands: palm direction, open and closed fingers, both sides', () => {
  for (const [x, sx] of [[1, 1], [-1, -1]]) {
    const open = readHand(palm(sx), x), fist = readHand(palm(sx, 1.4), x);
    assert.ok(open.f[1] > .98 && open.n[2] > .98, 'palm faces the viewer'); assert.ok(open.fingers.slice(1).every(f => f[1] < 8));
    assert.ok(fist.fingers.slice(1).every(f => f[0] > 60 && f[1] > 60), 'curls toward the palm');
  }
  assert.equal(readHand([], 1), null);
});
test('camera arms: scaled to her own arm, sides from the body, hidden arms left alone', () => {
  const w = Array.from({ length: 33 }, () => ({ ...P(0, 0), visibility: 1 })), im = w.map(p => ({ ...p }));
  w[11] = { ...P(.2, -.5), visibility: 1 }; w[13] = { ...P(.3, -.25), visibility: 1 }; w[15] = { ...P(.35, -.5, -.1), visibility: 1 };
  w[12] = { ...P(-.2, -.5), visibility: 1 }; w[14] = { ...P(-.22, -.25), visibility: 1 }; w[16] = { ...P(-.22, 0), visibility: .1 };
  im[15] = P(.7, .3); im[16] = P(.3, .9);
  const r = createArmReader(); r.body({ worldLandmarks: [w], landmarks: [im] }, 0);
  r.hands({ landmarks: [Array(21).fill(P(.71, .31))], worldLandmarks: [palm(1)], handedness: [[{ categoryName: 'Right' }]] }, 40);
  const s = r.sample(50); assert.ok(s.L.wrist[0] > .1 && s.L.wrist[2] > 0 && Math.abs(s.L.wrist[1]) < .05); assert.ok(s.L.n[2] > .98); assert.equal(s.R, null);
  assert.equal(r.sample(400).L, null, 'an old answer is not a hand'); r.body({ landmarks: [] }, 500); assert.equal(r.sample(500).L, null);
});

test('arms never start by themselves, and turning them on before the camera waits for it', () => {
  let loads = 0; const said = [], t = createTracking(() => {}, undefined, { onArms: m => said.push(m), armTracker: async () => { loads++; } });
  assert.equal(t.arms(0), null); t.setArms(true); assert.equal(loads, 0); assert.match(said[0], /Starts with face tracking/); t.setArms(false); assert.equal(said[1], '');
});

test('experimental release labels the physical-device limitation and keeps arms opt-in', () => {
  const html=readFileSync(new URL('../studio/index.html',import.meta.url),'utf8');
  const stage=readFileSync(new URL('../studio/avatar-stage.js',import.meta.url),'utf8');
  assert.match(html,/Arms and hands \(beta\)/);assert.match(html,/real-person camera and device performance are not yet verified/);
  assert.match(stage,/\$\('trackArms'\)\.checked = false/);assert.match(stage,/tracking\.setArms\(false\)/);
});
