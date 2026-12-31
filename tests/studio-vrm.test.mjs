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

import { fixture } from './helpers-vrm-fixture.mjs';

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
