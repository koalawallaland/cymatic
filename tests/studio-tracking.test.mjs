import test from 'node:test';
import assert from 'node:assert/strict';
import {createTracking} from '../studio/tracking.js';
import {neutralPose} from '../studio/rig-lab/face-solver.js';

// Exercise the real solver with synthetic landmarks, blendshapes and head rotation.
function face(yaw = 0, jaw = 0) {
  const points = Array.from({length: 478}, () => ({x: .5, y: .5, z: 0}));
  for (const i of [263, 133, 291]) points[i].x += .1;
  for (const i of [374, 145]) points[i].y += .03;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return {
    faceLandmarks: [points],
    faceBlendshapes: [{categories: [{categoryName: 'jawOpen', score: jaw}]}],
    facialTransformationMatrixes: [{data: [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,-50,1]}]
  };
}

function camera() {
  const track = Object.assign(new EventTarget(), {readyState: 'live', stop() { this.readyState = 'ended'; }});
  return {track, getTracks: () => [track], getVideoTracks: () => [track]};
}

function setup(t) {
  const stream = camera(), states = [], requests = [], frames = [];
  const video = {play() {}, pause() { this.paused = true; }, readyState: 4,
    videoWidth: 1280, videoHeight: 720, currentTime: 0};
  const canvas = {getContext: () => ({drawImage() {}})};
  const engine = {
    result: face(), closed: false, close() { this.closed = true; },
    detectForVideo(input, time) { frames.push([input.width, input.height, time]); return this.result; }
  };
  const env = {
    getCamera: () => stream, load: () => engine,
    stream, video, engine, requests, states, frames, arms: []
  };
  const mediaDevices = {getUserMedia(options) { requests.push(options); return env.getCamera(); }};
  for (const [key, value] of Object.entries({
    navigator: {mediaDevices}, document: {createElement: tag => tag === 'video' ? video : canvas}
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable: true});
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }
  const tracker = createTracking((name, message) => states.push([name, message]), () => env.load(), {onArms: (m, s) => env.arms.push([m, s]), armTracker: () => env.loadArms()});
  t.after(() => tracker.stop());
  let time = 0;
  function tick(count = 1) {
    let pose;
    while (count--) {
      video.currentTime += .05;
      pose = tracker.pose(time += 50);
    }
    return pose;
  }
  return Object.assign(env, {tracker, tick, state: () => states.at(-1)?.[0]});
}

test('opt-in camera stays private, samples distinct frames and closes synchronously', async t => {
  const {tracker, state, requests, stream, video, tick, frames, engine} = setup(t);
  assert.deepEqual(tracker.pose(0), neutralPose());
  assert.equal(requests.length, 0);
  const ready = tracker.start();
  assert.equal(tracker.active, true);
  assert.equal(state(), 'starting');
  await tracker.start();
  await ready;
  assert.equal(requests.length, 1);
  assert.equal(requests[0].audio, false);
  assert.ok(video.muted && video.playsInline && video.srcObject === stream);
  assert.equal(state(), 'calibrating');
  tick();
  tracker.pose(120);
  assert.deepEqual(frames, [[480, 270, 50]]);
  video.webkitDecodedFrameCount = 2;
  tracker.pose(180);
  assert.equal(frames.length, 2);
  tracker.stop();
  assert.equal(state(), 'off');
  assert.equal(tracker.active, false);
  assert.equal(stream.track.readyState, 'ended');
  assert.ok(engine.closed && video.paused && !video.srcObject);
});

test('neutral calibration, filtered head and jaw, loss, reacquisition and recentering', async t => {
  const {tracker, state, tick, engine} = setup(t);
  await tracker.start();
  assert.deepEqual(tick(9), neutralPose());
  assert.equal(state(), 'live');
  engine.result = face(.3, .7);
  const {yaw, jaw} = tick();
  assert.ok(yaw > 0 && yaw < .375 && jaw > 0 && jaw < 1);
  engine.result = null;
  tick();
  assert.equal(state(), 'live');
  assert.deepEqual(tick(9), neutralPose());
  assert.equal(state(), 'lost');
  engine.result = face(.3);
  assert.ok(tick().yaw > 0);
  assert.equal(state(), 'live');
  tracker.recenter();
  assert.equal(state(), 'calibrating');
  assert.deepEqual(tick(9), neutralPose());
  assert.equal(state(), 'live');
  assert.deepEqual(tracker.pose(2000), neutralPose());
  assert.equal(state(), 'lost');
});

test('a muted stream discards partial calibration before the next face arrives', async t => {
  const {tracker, stream, tick, state} = setup(t);
  await tracker.start();
  tick(8);
  stream.track.muted = true;
  tick(10);
  assert.equal(state(), 'lost');
  stream.track.muted = false;
  tick(8);
  assert.equal(state(), 'calibrating');
  tick();
  assert.equal(state(), 'live');
  stream.track.stop(); // Explicitly stopped tracks fire no ended event.
  assert.deepEqual(tracker.pose(3000), neutralPose());
  assert.equal(state(), 'error');
  assert.equal(tracker.active, false);
});

test('permission refusal is recoverable and disconnect closes the detector', async t => {
  const env = setup(t), {tracker, state, stream, states} = env;
  env.getCamera = () => Promise.reject({name: 'NotAllowedError'});
  await tracker.start();
  assert.equal(state(), 'error');
  assert.match(states.at(-1)[1], /permission denied/);
  assert.equal(tracker.active, false);
  env.getCamera = () => stream;
  await tracker.start();
  stream.track.dispatchEvent(new Event('ended'));
  assert.equal(state(), 'error');
  assert.equal(tracker.active, false);
  assert.ok(env.engine.closed);
  assert.deepEqual(tracker.pose(100), neutralPose());
});

test('a late camera grant cannot revive a cancelled session or replace a new one', async t => {
  const env = setup(t), {tracker, state, stream} = env;
  let grant;
  env.getCamera = () => new Promise(resolve => { grant = resolve; });
  const first = tracker.start();
  tracker.stop();
  assert.equal(state(), 'off');
  env.getCamera = () => stream;
  await tracker.start();
  const stale = camera();
  grant(stale);
  await first;
  assert.equal(stale.track.readyState, 'ended');
  assert.equal(stream.track.readyState, 'live');
  assert.equal(state(), 'calibrating');
});

test('stop during model loading releases the camera immediately and closes the late model', async t => {
  const env = setup(t), {tracker, stream, state, engine} = env;
  let resolve, signal;
  const loading = new Promise(done => { signal = done; });
  env.load = () => new Promise(done => { resolve = done; signal(); });
  const ready = tracker.start();
  await loading;
  tracker.stop();
  assert.equal(stream.track.readyState, 'ended');
  resolve(engine);
  await ready;
  assert.ok(engine.closed);
  assert.equal(state(), 'off');
});

for (const phase of ['playback', 'model load', 'detection']) {
  test(phase + ' failure releases camera and restores neutral pose', async t => {
    const env = setup(t), {tracker, stream, state, tick} = env;
    const fail = () => { throw Error('Unavailable'); };
    if (phase === 'playback') env.video.play = fail;
    if (phase === 'model load') env.load = fail;
    if (phase === 'detection') env.engine.detectForVideo = fail;
    await tracker.start();
    assert.deepEqual(tick(), neutralPose());
    assert.equal(state(), 'error');
    assert.equal(tracker.active, false);
    assert.equal(stream.track.readyState, 'ended');
    assert.equal(env.video.srcObject, null);
  });
}

test('arms ride on the face camera, take turns, close with it, and can fail without touching the face', async t => {
  const env = setup(t), {tracker, tick, state, requests} = env, calls = [];
  const arm = () => ({body: () => { calls.push('body'); }, hands: () => { calls.push('hands'); }, close() { this.closed = true; }});
  let made; env.loadArms = async () => made = arm();
  tracker.setArms(true); await tracker.start(); await new Promise(setImmediate);
  tick(12); assert.equal(state(), 'live'); assert.equal(requests.length, 1, 'one camera, asked for once');
  assert.deepEqual(calls.slice(0, 4), ['body', 'hands', 'body', 'hands']);
  tracker.setArms(false); assert.ok(made.closed); assert.equal(state(), 'live'); assert.equal(tracker.arms(0), null);
  tracker.setArms(true); await new Promise(setImmediate); const second = made; second.body = () => { throw Error('lost'); };
  tick(2); assert.ok(second.closed); assert.equal(state(), 'live'); assert.equal(env.arms.at(-1)[1], 'error');
  env.loadArms = async () => { throw Error('offline'); }; tracker.setArms(true); await new Promise(setImmediate);
  tick(2); assert.equal(state(), 'live'); assert.match(env.arms.at(-1)[0], /face is still live/);
  env.loadArms = async () => made = arm(); tracker.setArms(true); await new Promise(setImmediate); tracker.stop(); assert.ok(made.closed);
});
