import test from 'node:test';
import assert from 'node:assert/strict';
import { createFeedInterval, onCameraBlock, INTERVAL_SECONDS } from '../mall-world/review-engine/feed-interval.js';
const args = { dt: 1, active: true, limbo: true, nearLiveCamera: true };
test('Interval only triggers at an active, live street camera in Limbo', () => {
  const f = createFeedInterval();
  for (const s of [{active:false}, {limbo:false}, {nearLiveCamera:false}, {preview:true}]) {
    assert.equal(f.update({...args,...s}),null); assert.equal(f.state,'waiting');
  }
  assert.equal(f.update(args),'start'); assert.equal(f.remaining,INTERVAL_SECONDS); assert.equal(f.offline,true);
});
test('Interval pauses, runs independently of camera proximity, and restores only once', () => {
  const f = createFeedInterval(); f.update(args);
  assert.equal(f.update({...args,dt:100,active:false}),null);
  assert.equal(f.update({...args,dt:100,preview:true}),null);
  assert.equal(f.remaining,18);
  assert.equal(f.update({...args,dt:17,nearLiveCamera:false}),null);
  assert.equal(f.remaining,1); assert.equal(f.offline,true);
  assert.equal(f.update(args),'end'); assert.equal(f.offline,false);
  assert.equal(f.update({...args,dt:100}),null); assert.equal(f.state,'restored');
});
test('Condo, lobby and distant sanctuary cannot trigger the street event', () => {
  assert.equal(onCameraBlock({x:870,z:8}),true);
  assert.equal(onCameraBlock({x:870,z:0}),false);
  assert.equal(onCameraBlock({x:1300,z:8}),false);
  assert.equal(onCameraBlock({x:870,z:22}),false);
});
