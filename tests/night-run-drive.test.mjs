import test from 'node:test';
import assert from 'node:assert/strict';
import {resetDrive,pace,steer,startTraffic,advanceDriver,bankPass} from '../mall-world/night-run-drive.js';

function car(){const s={x:0,tx:0,act:1,speed:32,fuel:.5,eta:20,gap:.5};resetDrive(s);return s}
function drive(s, input, fps=60) {
  for(let i=0;i<fps;i++)pace(s,1/fps,input,true,32,48);
}

test('Braking beats boost, pressure is proportional and releasing restores boost',()=>{
  const full=car(),light=car(),unbraked=car();
  drive(full,1);drive(light,.55);drive(unbraked,0);
  assert(!full.boost && !light.boost && unbraked.boost);
  assert(18<=full.speed && full.speed<22);
  assert(full.speed<light.speed && light.speed<32 && unbraked.speed>42);
  drive(full,0);assert(full.boost && full.speed>39);
  full.fuel=0;drive(full,0);assert(!full.boost && full.speed<36);
});
test('Cross-lane flicks and braking stay consistent at 20, 60 and 120 Hz',()=>{
  function run(fps){
    const s=car();s.tx=5.4;
    for(let i=0;i<fps;i++){
      if(i===fps/2)s.tx=-5.4;
      pace(s,1/fps,.75,false,32,48);steer(s,1/fps,5.4);
      assert(Math.abs(s.x)<=5.4 && Math.abs(s.vx)<=12.5);
    }
    return s;
  }
  const fast=run(120);
  for(const s of [run(20),run(60)]){
    assert(Math.abs(s.speed-fast.speed)<.32);
    assert(Math.abs(s.x-fast.x)<.15);
    assert(s.vx<-8 && s.x<4);   // a heavy car: half a second in it is well on its way back, not already across
  }
});
test('A merging driver signals before moving, backs off if the lane closes and never changes late',()=>{
  function run(t,cars,count=1){for(let i=0;i<count;i++)advanceDriver(t,1/60,cars,true,()=>.1)}
  const t={},other={};
  startTraffic(t,4.5,-103,16);run(t,[t],53);
  assert(t.stopping || t.v<16);
  assert.equal(t.x,4.5);assert(t.signal>0 && t.goal===1.5);
  startTraffic(other,1.5,-95,16);run(t,[t,other],100);
  assert.equal(t.x,4.5);assert.equal(t.goal,t.lane);
  startTraffic(t,4.5,-103,16);run(t,[t],150);
  assert.equal(t.x,1.5);
  startTraffic(t,-1.5,-33,16);run(t,[t],150);assert.equal(t.x,-1.5);
});
test('A slower car triggers brake lights on following traffic',()=>{
  const t={},other={};
  startTraffic(t,1.5,-50,18);startTraffic(other,1.5,-61,14);
  advanceDriver(t,.1,[t,other],false);
  assert(t.stopping && t.v<18);
});
test('Near-miss and clean bonuses accrue once per pass, only after clearing the whole car',()=>{
  const s=car(),t={};
  startTraffic(t,1.5,0,16);
  t.clearance=2.9;t.z=4.1;assert.equal(bankPass(s,t),undefined);
  t.z=4.5;assert(bankPass(s,t).near);assert.equal(s.eta,21);
  assert.equal(bankPass(s,t),undefined);
  assert.equal(bankPass(s,{crashed:true,z:5,clearance:1}),undefined);
  assert.equal(bankPass(s,{z:5,clearance:Infinity}),undefined);
  assert(!bankPass(s,{z:5,clearance:4}).bank);
  assert(bankPass(s,{z:5,clearance:4}).bank);
  assert.equal(s.eta,25);assert.equal(s.passes,3);assert.equal(s.close,1);assert.equal(s.clean,0);
  s.act=2;resetDrive(s);
  assert.equal(s.passes,0);assert.equal(s.pedal,0);
  for(let i=0;i<3;i++)bankPass(s,{z:5,clearance:2});
  assert.equal(s.fuel,1);assert.equal(s.gap,.62);assert.equal(s.eta,25);
});
