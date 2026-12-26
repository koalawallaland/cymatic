import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('every AR Boba can wake a sleeping camera and ask again for motion', () => {
  for (const [js, html, ids] of [['furby-hub/boba-ar.mjs', 'furby-hub/index.html', ['boba-ar-wake', 'boba-ar-motion']], ['furby-hub/yard/main.mjs', 'furby-hub/yard/index.html', ['wakecam', 'motion']], ['sonny/boba-walk.mjs', 'sonny/index.html', ['walk-wake', 'walk-motion']]]) {
    const s = read(js), h = read(html);
    assert.match(s, /createCameraWatch\(/); assert.match(s, /createMotionHelp\(/);
    for (const id of ids) { assert.match(h, new RegExp(`id="${id}"[^>]*hidden`)); assert.ok(s.includes(`$('${id}')`), id); }
  }
  assert.doesNotMatch(read('furby-hub/ar-helper.mjs'), /MediaRecorder|toDataURL|toBlob|fetch\(/);
});
test('Boba only starts following the motion sensor once the camera is on', async () => {
  let turn; const world = {getBoundingClientRect: () => ({width: 800, height: 800})}, dog = {style: {}};
  globalThis.DeviceOrientationEvent = class { static requestPermission() { return Promise.resolve('granted'); } }; globalThis.addEventListener = (n, f) => { turn = f; };
  const {createAnchor} = await import('../furby-hub/boba-anchor.mjs'), a = createAnchor(world, {videoWidth: 0, videoHeight: 0}, () => [dog]), swing = () => { turn({alpha: 0, beta: 60, gamma: 0}); turn({alpha: 20, beta: 60, gamma: 0}); };
  assert.equal(await a.enable(Promise.resolve(false)), false); swing(); assert.equal(dog.style.translate, '0.0px 0.0px');
  assert.equal(await a.enable(Promise.resolve(true)), true); swing(); assert.notEqual(dog.style.translate, '0.0px 0.0px');
  assert.equal(a.readings, 4);
  let camera; const late = a.enable(new Promise(r => { camera = r; })); a.disable(); camera(true); assert.equal(await late, false); swing(); assert.equal(dog.style.translate, '0.0px 0.0px');
});
test('the walk opens before Say hi, and says so when Sonny is resting', () => {
  const app = read('sonny/app.js'), html = read('sonny/index.html');
  assert.match(html, /<div id="walkbox"><a id="walk-floor-launch"/); assert.match(app, /if\(!started\)begin\(true\);openWalk\(\)/); assert.match(app, /are resting\. They'll be ready in about/);
});
