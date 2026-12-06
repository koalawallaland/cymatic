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
