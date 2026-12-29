import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// Use the same Three modules as the browser import map.
const hooks = registerHooks({
  resolve(name, context, next) {
    const local = name === 'three' ? 'three.module.min.js'
      : name.startsWith('three/addons/') ? name.slice(6) : null;
    return next(local ? new URL('../studio-room/vendor/' + local, import.meta.url).href : name, context);
  }
});
const { loadVRM } = await import('../studio/vrm-avatar.js');
const { Box3, Vector3 } = await import('three');
hooks.deregister();

// Tiny binary humanoid with a triangle for its body and a shared blink target.
function fixture(legacy, extra = {}) {
  const ext = legacy ? 'VRM' : 'VRMC_vrm';
  const nodes = [], humanBones = legacy ? [] : {};
  function bone(name, parent, x, y) {
    const node = nodes.push({ name, translation: [legacy ? -x : x, y, 0] }) - 1;
    if (parent != null) (nodes[parent].children ??= []).push(node);
    if (legacy) humanBones.push({ bone: name, node });
    else humanBones[name] = { node };
    return node;
  }
  const hips = bone('hips', null, 0, .9);
  nodes[hips].mesh = 0;
  const spine = bone('spine', hips, 0, .2);
  const head = bone('head', spine, 0, .5);
  for (const [side, sign] of [['left', 1], ['right', -1]]) {
    bone(side + 'Eye', head, sign * .04, .05);
    const arm = bone(side + 'UpperArm', spine, sign * .2, .2);
    const elbow = bone(side + 'LowerArm', arm, sign * .3, 0);
    bone(side + 'Hand', elbow, sign * .25, 0);
    const leg = bone(side + 'UpperLeg', hips, sign * .1, 0);
    const knee = bone(side + 'LowerLeg', leg, 0, -.45);
    bone(side + 'Foot', knee, 0, -.45);
  }
  const vrm = {
    meta: { name: 'Test', authors: ['Test'], licenseUrl: 'https://vrm.dev/licenses/1.0/' },
    specVersion: legacy ? '0.0' : '1.0', humanoid: { humanBones },
    expressions: { preset: { blink: { morphTargetBinds: [{ node: hips, index: 0, weight: 1 }] } } }
  };
  const data = Buffer.from(new Float32Array([-.2,-1,0, .2,-1,0, 0,.9,0]).buffer);
  const json = JSON.stringify({
    asset: { version: '2.0' }, extensionsUsed: [ext], extensions: { [ext]: vrm },
    nodes, scene: 0, scenes: [{ nodes: [hips] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, targets: [{ POSITION: 0 }] }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [-.2,-1,0], max: [.2,.9,0] }],
    bufferViews: [{ buffer: 0, byteLength: data.length }], buffers: [{ byteLength: data.length }],
    ...extra
  });
  const chunk = json.padEnd(Math.ceil(json.length / 4) * 4);
  const words = (...n) => new Uint32Array(n);
  return new File([words(0x46546c67, 2, 28 + chunk.length + data.length, chunk.length, 0x4e4f534a),
    chunk, words(data.length, 0x004e4942), data], 'avatar.vrm');
}

for (const legacy of [true, false]) {
  test('VRM ' + (legacy ? 0 : 1) + ' faces forward, lowers arms, tracks and disposes', async () => {
    const { root, height, faceY, update, dispose } = await loadVRM(fixture(legacy));
    const bounds = new Box3().setFromObject(root, true);
    assert.ok(Math.abs(bounds.min.y) < .001 && Math.abs(height - 1.9) < .001);
    assert.ok(faceY > 1.6 && faceY < height);
    const hand = root.getObjectByName('leftHand').getWorldPosition(new Vector3());
    assert.ok(hand.x > .2 && hand.y < 1);
    update({ yaw: .4, gazeX: .75, blinkL: 1, blinkR: .5, smile: .6, jaw: .7 }, .016);
    assert.ok(root.getObjectByName('head').rotation.y > .2);
    assert.ok(root.getObjectByName('leftEye').rotation.y > .1);
    if (!legacy) assert.equal(root.getObjectByName('hips').morphTargetInfluences[0], .75);
    dispose();
    assert.equal(root.children.length, 0);
  });
}

test('invalid, oversized and externally linked avatars fail before loading resources', async () => {
  await assert.rejects(loadVRM(new File(['broken'], 'bad.vrm')), /complete binary/);
  await assert.rejects(loadVRM({ name: 'large.vrm', size: 65 * 1024 * 1024 }), /64 MB/);
  await assert.rejects(loadVRM(fixture(false, { extensions: {} })), /VRM 0 or VRM 1/);
  for (const key of ['images', 'buffers']) {
    await assert.rejects(loadVRM(fixture(false, { [key]: [{ uri: 'https://example.invalid/a' }] })), /embedded/);
  }
});
