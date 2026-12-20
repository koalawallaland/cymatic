import test from 'node:test';
import assert from 'node:assert/strict';
import {lightDelay,captureAngle,completeStudy,DISCOVERY_ID,DISCOVERY_NAME,DISCOVERY_TEXT} from '../zeptoverse/zepto247.js';
import {initialState,addSeed,normalizeState} from '../zeptoverse/archive.js';
test('H2 geometric delay and photon phase at 800 eV',()=>{
 const positive=lightDelay(0),zero=lightDelay(90),negative=lightDelay(180);
 assert.ok(Math.abs(positive.zs-246.8374)<.01);assert.equal(zero.zs,0);
 assert.equal(positive.zs,-negative.zs);assert.equal(positive.phase,-negative.phase);
 assert.ok(Math.abs(positive.phase-.300)<.001);assert.equal(zero.phase,0);
 assert.ok(Math.abs(lightDelay(60).zs-positive.zs/2)<1e-9);
});
test('three distinct orientations and one archive discovery; no duplicated item',()=>{
 let captured=captureAngle([],45);assert.deepEqual(captured,[]);
 captured=captureAngle(captured,0);captured=captureAngle(captured,0);assert.deepEqual(captured,[0]);
 captured=captureAngle(captured,90);assert.equal(completeStudy(captured),false);
 captured=captureAngle(captured,180);assert.equal(completeStudy(captured),true);
 const state=normalizeState(addSeed(initialState(),DISCOVERY_NAME,DISCOVERY_TEXT,DISCOVERY_ID));
 assert.equal(state.locations[DISCOVERY_ID],'02');assert.equal(state.custom[0].id,DISCOVERY_ID);
 assert.equal(addSeed(state,DISCOVERY_NAME,DISCOVERY_TEXT,DISCOVERY_ID),state);
});
