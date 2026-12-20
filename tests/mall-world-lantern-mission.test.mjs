import test from 'node:test';
import assert from 'node:assert/strict';
import {startLane,laneInput,flyLane,PAD,SIGNALS} from '../mall-world/review-engine/lantern-mission.js';
test('a wrong band cannot log the relay; a scan without a safe landing cannot energize the block',()=>{
  let s=laneInput(startLane(),'launch');
  const relay=SIGNALS[2];
  s={...s,x:relay.x,y:relay.y};
  assert.equal(laneInput(s,'scan').found,false);
  s=laneInput(laneInput(s,220),'scan');
  assert.equal(s.found,true);
  assert.equal(laneInput(s,'land').phase,'air');
  assert.equal(laneInput(s,'send').phase,'air');
  s=laneInput({...s,x:PAD[0],y:PAD[1]},'land');
  assert.equal(s.phase,'board');
  const trip=laneInput(s,'send');
  assert.equal(trip.attempt,1);
  assert.equal(trip.phase,'board');
  assert.equal(laneInput(laneInput(trip,'sign'),'send').phase,'lit');
});
test('flying consumes reserve, hard bounds movement, and recalls safely without progress',()=>{
  const a=laneInput(startLane(),'launch');
  const b=flyLane(a,1,0,.05);
  assert.ok(b.x>a.x&&b.charge<a.charge);
  assert.equal(flyLane({...b,x:602},1,0,.05).x,602);
  const c=flyLane({...b,charge:5.01,found:true},1,0,.05);
  assert.equal(c.phase,'ready');
  assert.equal(c.found,false);
  assert.equal(laneInput({...b,found:true},'recall').found,false);
});
