import test from 'node:test';
import assert from 'node:assert/strict';
import {LANTERN_KEY,lanternAvailable,lanternStart,lanternAction,lanternSaved} from '../mall-world/review-engine/dream-lantern-lane.js';
test('relay requires a logged flight and backup power after the outage',()=>{
  for(const x of [{phase:'day',step:'powered',survey:true},{phase:'limbo',step:'wire',survey:true},{phase:'limbo',step:'powered',survey:false}])assert.equal(lanternAvailable(x),false);
  assert.equal(lanternAvailable({phase:'limbo',step:'powered',survey:true}),true);
});
test('only the matching recording and the isolated solar circuit light the window',()=>{
  let s=lanternStart(); assert.equal(lanternAction(s,'share'),s);
  for(const f of ['110','330'])assert.equal(lanternAction(s,f).step,'listen');
  s=lanternAction(s,'220');assert.equal(s.step,'isolate');
  assert.equal(lanternAction(s,'share'),s);
  s=lanternAction(s,'isolate');assert.equal(s.step,'share');
  s=lanternAction(s,'share');assert.equal(s.step,'lit');
  assert.equal(lanternAction(s,'220'),s);
});
test('only a valid Lantern Lane record restores the lane',()=>{
  for(const v of ['bad','{}','{"version":1,"restored":1}'])assert.equal(lanternSaved({getItem:()=>v}),false);
  assert.equal(lanternSaved({getItem:key=>key===LANTERN_KEY?'{"version":1,"restored":true}':null}),true);
});

import {startLane,laneInput,flyLane,laneAutoDestination,PAD} from '../mall-world/review-engine/lantern-mission.js';
test('relay auto-fly follows selected band without solving the puzzle',()=>{
 let s=laneInput(startLane(),'launch');
 const florist=laneAutoDestination(s);
 assert.equal(florist.hz,110);
 s=laneInput(s,220);
 const relay=laneAutoDestination(s);
 assert.equal(relay.hz,220);
 for(let i=0;i<120&&Math.hypot(relay.x-s.x,relay.y-s.y)>3;i++){
   s=flyLane(s,relay.x-s.x,relay.y-s.y,.06);
 }
 assert.equal(s.found,false);
 assert.equal(s.hz,220);
 s=laneInput(s,'scan');
 assert.equal(s.found,true);
 assert.deepEqual(laneAutoDestination(s),{x:PAD[0],y:PAD[1]});
});
