// KT's skeleton: both models carry the same joints, shares and clips, and her hair and skirt behave at any frame rate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { mountRig, withoutChains, HANDS } from '../mall-world/review-engine/kt-springs.js';

const at = p => new URL('../' + p, import.meta.url);
const FILES = { game: 'mall-world/models/kt.glb', host: 'studio/rig-lab/models/kt-3d.glb' };
const OLD = { game: 'Pelvis HipR KneeR AnkleR HipL KneeL AnkleL Spine Chest ShoulderR ElbowR WristR GripR ShoulderL ElbowL WristL GripL Neck Head', host: 'pelvis thigh_r calf_r foot_r thigh_l calf_l foot_l spine_01 spine_02 upperarm_r lowerarm_r hand_r hand_grip_r upperarm_l lowerarm_l hand_l hand_grip_l neck_01 head' };
const NEW = { game: ['ClavicleL', 'UpperTwistR', 'ForeTwistL', 'ToeR', 'EarL', 'ThumbL1', 'PinkyR3', 'HairFrontL1', 'HairMidR3', 'SkirtF1', 'SkirtBR3'], host: ['clavicle_l', 'upperarm_twist_01_r', 'lowerarm_twist_01_l', 'ball_r', 'ear_l', 'thumb_01_l', 'pinky_03_r', 'hair_frontl_01', 'hair_midr_03', 'skirt_f_01', 'skirt_br_03'] };
const CLIPS = { game: ['Fidget', 'Idle', 'Run', 'Walk'], host: ['Idle', 'Run', 'Walk'] };

function read(file) {
  const d = readFileSync(at(file)), n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n)), bin = d.subarray(28 + n);
  return { j, bytes(i) { const a = j.accessors[i], v = j.bufferViews[a.bufferView], step = v.byteStride ?? 4, o = v.byteOffset + (a.byteOffset ?? 0); return Array.from({ length: a.count }, (_, k) => bin.subarray(o + k * step, o + k * step + 4)); } };
}
const M = Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, read(f)]));

for (const k of ['game', 'host']) test(`${k}: joints, shares, face shapes, clips and size`, () => {
  const { j, bytes } = M[k], names = j.skins[0].joints.map(i => j.nodes[i].name), p = j.meshes[0].primitives[0];
  assert.equal(names.slice(0, 19).join(' '), OLD[k], 'the old joints keep their names and numbers');
  for (const n of NEW[k]) assert.ok(names.includes(n), n);
  assert.equal(new Set(names).size, names.length); assert.ok(names.length < 110, `${names.length} joints`);
  assert.ok(statSync(at(FILES[k])).size < 6.5e6);
  for (const prim of j.meshes[0].primitives) { for (const w of bytes(prim.attributes.WEIGHTS_0)) assert.equal(w[0] + w[1] + w[2] + w[3], 255); for (const q of bytes(prim.attributes.JOINTS_0)) assert.ok(Math.max(...q) < names.length); }
  assert.equal(j.accessors[p.attributes.POSITION].componentType, 5126, 'positions stay exact, or the face shapes are lost');
  const shapes = j.meshes[0].extras.targetNames; assert.equal(shapes.length, 58); for (const n of ['jawOpen', 'eyeBlinkLeft', 'mouthSmileRight', 'aa', 'oh']) assert.ok(shapes.includes(n)); assert.equal(p.targets.length, 58);
  assert.deepEqual(j.animations.map(a => a.name).sort(), CLIPS[k]);
  for (const n of j.nodes) assert.ok(!n.rotation || n.rotation.every((v, i) => Math.abs(v - (i === 3 ? 1 : 0)) < 1e-6), `${n.name} rests with no turn`);
});

test('the two models are one body on one skeleton', () => {
  const a = M.game.j, b = M.host.j, up = j => { const s = j.skins[0].joints; return s.map(i => s.findIndex(q => j.nodes[q].children?.includes(i))); };
  assert.deepEqual(up(a), up(b)); assert.equal(a.accessors[a.meshes[0].primitives[0].indices].count, b.accessors[b.meshes[0].primitives[0].indices].count);
});

// Just enough of a scene to hang the skeleton in: the module only reads world matrices and writes turns.
const mult = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
class Q { constructor() { this.set(0, 0, 0, 1); } set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; } }
class Node {
  constructor(n, bone) { this.name = n.name ?? ''; this.isBone = bone; const [x, y, z] = n.translation ?? [0, 0, 0]; this.position = { x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }; this.quaternion = new Q(); this.scale = { x: 1, y: 1, z: 1 }; this.children = []; this.userData = n.extras ?? {}; this.matrixWorld = { elements: mult.id }; }
  traverse(f) { f(this); this.children.forEach(c => c.traverse(f)); }
  updateWorldMatrix() {}
  updateMatrixWorld(_, P = mult.id) { const { x, y, z, w } = this.quaternion, { x: sx, y: sy, z: sz } = this.scale, p = this.position; const e = this.matrixWorld.elements = mult(P, [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, p.x, p.y, p.z, 1]); for (const c of this.children) c.updateMatrixWorld(true, e); }
}
mult.id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function scene(k = 'game') { const { j } = M[k], s = new Set(j.skins[0].joints), all = j.nodes.map((n, i) => new Node(n, s.has(i))); j.nodes.forEach((n, i) => n.children?.forEach(c => all[i].children.push(all[c]))); const root = new Node({}); root.children.push(all[j.scenes[0].nodes[0]]); root.scale = { x: .87, y: .87, z: .87 }; return { root, bone: n => all[j.nodes.findIndex(x => x.name === n)] }; }
const spin = (b, x, y, z, a) => b.quaternion.set(x * Math.sin(a / 2), y * Math.sin(a / 2), z * Math.sin(a / 2), Math.cos(a / 2));
const sane = s => s.root.traverse(o => { const q = o.quaternion; assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < 1e-6, `${o.name} has a whole turn`); });
const tip = (s, n) => { s.root.updateMatrixWorld(true); const e = s.bone(n).matrixWorld.elements; return [e[12], e[13], e[14]]; };
const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

// She runs and turns for two seconds, then stands. Where is her hair at a given moment?
function play(fps, phone = false) {
  const s = scene(), rig = mountRig(s.root, { phone }), seen = []; let most = 0;
  for (let i = 0; i <= fps * 5; i++) {
    const t = i / fps, r = Math.min(t, 2); s.root.position.z = 4.3 * r; spin(s.bone('Head'), 0, 1, 0, .6 * Math.sin(r * 3)); spin(s.bone('HipL'), 1, 0, 0, .5 * Math.sin(r * 9)); spin(s.bone('HipR'), 1, 0, 0, -.5 * Math.sin(r * 9));
    rig.update(i ? 1 / fps : 0); most = Math.max(most, rig.offset); sane(s); if (i % (fps / 3) === 0 && t <= 2) { const p = tip(s, 'HairMidL3'); p[2] -= s.root.position.z; seen.push(p); }
  }
  return { seen, most, end: rig.offset };
}
test('hair and skirt swing, stay on her, and come to rest at every frame rate', () => {
  const ref = play(60);
  for (const fps of [15, 30, 60, 144]) { const r = play(fps); assert.ok(r.most > .01, `${fps} fps: they move`); assert.ok(r.most < .2, `${fps} fps: ${r.most}`); assert.ok(r.end < 3e-3, `${fps} fps: calm at rest, ${r.end}`); r.seen.forEach((p, i) => assert.ok(gap(p, ref.seen[i]) < .03, `${fps} fps matches 60 at ${i / 3} s: ${gap(p, ref.seen[i])}`)); }
  const ph = play(30, true); assert.ok(ph.most > .01 && ph.end < 3e-3);
});
test('a pause, a jump across the map and reduced motion', () => {
  const s = scene(), rig = mountRig(s.root); for (let i = 0; i < 60; i++) { s.root.position.x = i * .03; rig.update(1 / 60); }
  const before = rig.offset; rig.update(2); sane(s); assert.ok(rig.offset <= before + .02);
  s.root.position.x += 50; rig.update(1 / 60); sane(s); assert.ok(rig.offset < .2); const e = s.bone('Head').matrixWorld.elements; assert.ok(gap(tip(s, 'HairMidL3'), [e[12], e[13], e[14]]) < .6, 'her hair came with her');
  rig.update(NaN); rig.update(0); sane(s); for (let i = 0; i < 120; i++) rig.update(1 / 60); assert.ok(rig.offset < 2e-3);
  const q = scene(), still = mountRig(q.root, { calm: () => true }); for (let i = 0; i < 30; i++) { q.root.position.x = i * .05; still.update(1 / 60); assert.equal(still.offset, 0); }
});
test('standing still, the springs leave her exactly as sculpted', () => { const s = scene(), rig = mountRig(s.root), p = tip(s, 'SkirtF3'); for (let i = 0; i < 30; i++) rig.update(1 / 60); assert.ok(gap(tip(s, 'SkirtF3'), p) < 1e-4); });
for (const k of ['game', 'host']) for (const calm of [false, true]) test(`${k}: sitting, her skirt covers her knees ${calm ? 'without' : 'with'} the springs`, () => {
  for (const flex of [60, 80, 95]) {
    const s = scene(k), rig = mountRig(s.root, { calm: () => calm }), j = s.root.children[0].userData.rig, a = flex * Math.PI / 180, legs = ['L', 'R'].map(x => j.legs[x]);
    for (let i = 0; i <= 90; i++) { const u = Math.min(1, i / 30); for (const l of legs) { spin(s.bone(l.hip), 1, 0, 0, -a * u); spin(s.bone(l.knee), 1, 0, 0, a * u); } rig.update(1 / 60); } sane(s); s.root.updateMatrixWorld(true);
    const knee = legs.map(l => tip(s, l.knee)), size = .87;
    for (const c of j.chains.filter(c => c.kind === 'skirt' && c.out[2] > .3)) {
      const e = s.bone(c.joints[2]).matrixWorld.elements, r = c.points[3].map((v, i) => v - c.points[2][i]), end = [0, 1, 2].map(i => e[i] * r[0] + e[4 + i] * r[1] + e[8 + i] * r[2] + e[12 + i]);
      assert.ok(e[13] > knee[0][1] + .03 * size, `${flex}: ${c.joints[2]} is above the knee`); assert.ok(end[2] > knee[0][2] + .04 * size, `${flex}: and in front of it`); assert.ok(end[1] < knee[0][1] - .06 * size, `${flex}: and the hem falls below it: ${end[1] - knee[0][1]}`);
    }
  }
});
test('a stride is not sitting', () => { const s = scene(), rig = mountRig(s.root, { calm: () => true }); spin(s.bone('HipL'), 1, 0, 0, -1.2); rig.update(1 / 60); const a = tip(s, 'SkirtB3'), q = scene(), r = mountRig(q.root, { calm: () => true }); r.update(1 / 60); assert.ok(gap(a, tip(q, 'SkirtB3')) < .12); });
test('her shoulder lifts with her arm, the hand stays where it was aimed, and it does not build up', () => {
  const s = scene(), rig = mountRig(s.root), up = s.bone('ShoulderL'); rig.arms(); const flat = tip(s, 'ShoulderL')[1];
  spin(up, 0, 0, 1, 2); rig.arms(); const once = tip(s, 'ShoulderL')[1]; assert.ok(once - flat > .02); for (let i = 0; i < 50; i++) rig.arms(); assert.ok(Math.abs(tip(s, 'ShoulderL')[1] - once) < 1e-6);
  const e = s.bone('ElbowL').matrixWorld.elements, w = s.bone('WristL').matrixWorld.elements; assert.ok(w[13] > e[13], 'arm still points up');
});
for (const k of ['game', 'host']) test(`${k}: named hand poses`, () => {
  const s = scene(k), rig = mountRig(s.root); s.root.updateMatrixWorld(true); const j = s.root.children[0].userData.rig.hands.R, end = tip(s, j.Index[2].joint), hand = s.bone(k === 'game' ? 'WristR' : 'hand_r').matrixWorld.elements.slice(12, 15);
  for (const n of Object.keys(HANDS)) { rig.hands.set('R', n); for (let i = 0; i < 90; i++) rig.hands.step(1 / 60); sane(s); }
  rig.hands.set('R', 'fist'); rig.hands.snap('R'); assert.ok(gap(tip(s, j.Index[2].joint), hand) < gap(end, hand) - .02, 'a fist closes'); rig.hands.set('R', 'relaxed'); rig.hands.snap('R'); assert.ok(gap(tip(s, j.Index[2].joint), end) < 1e-6, 'relaxed is how she was built');
});
test('a model without the new joints is left alone, and clips can shed the chain channels', () => {
  assert.equal(mountRig(new Node({ name: 'x' })), null); const s = scene(), rig = mountRig(s.root), c = withoutChains({ tracks: [{ name: 'Head.quaternion' }, { name: 'SkirtF1.quaternion' }] }, rig); assert.deepEqual(c.tracks.map(t => t.name), ['Head.quaternion']);
});
