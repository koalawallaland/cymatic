import test from 'node:test';
import assert from 'node:assert/strict';
import {createDroneBenchState,testDroneFit,droneBenchNext,DRONE_BENCH_PARTS,mountDroneBench} from '../mall-world/review-engine/drone-bench.js';

const mounts = ['Build mat','Arm ends','Lower deck','Center deck','Sensor shelf','Tail rail','Nose mount','Top shelf','Battery saddle','Rotor hubs'];
const rotations = [0,0,1,0,2,1,0,3,0,0];
const boxes = ['Mechanical tray','Electronics recycling box','Optics and radio tray'];

test('drone bench only saves a valid ordered assembly and unpowered completion', () => {
  const bad = createDroneBenchState({opened:[boxes[0],boxes[0],'fake'], seated:['Airframe','ESC'], checked:true});
  assert.deepEqual(bad.opened,[boxes[0]]);
  assert.deepEqual(bad.seated,['Airframe']);
  assert.equal(bad.checked,false);
  const saved = createDroneBenchState({opened:boxes, manual:true, seated:[...DRONE_BENCH_PARTS], checked:true});
  assert.equal(saved.checked,true);
  assert.equal(saved.seated.length,10);
});

test('recovery, instructions, part order, correct mount and alignment gate virtual dry fits', () => {
  const state = createDroneBenchState();
  const all = [...DRONE_BENCH_PARTS];
  assert.match(testDroneFit(state,all,all[0],0,mounts[0]),/card/i);
  state.manual=true;
  assert.match(testDroneFit(state,[],all[0],0,mounts[0]),/recovered/i);
  assert.match(testDroneFit(state,all,all[0],0,mounts[0]),/container/i);
  state.opened=boxes;
  assert.match(testDroneFit(state,all,all[1],0,mounts[0]),/set that part aside/i);
  for(let i=0;i<all.length;i++){
    assert.match(testDroneFit(state,all,all[i],rotations[i],'Wrong'),/doesn’t fit/i);
    assert.match(testDroneFit(state,all,all[i],(rotations[i]+1)%4,mounts[i]),/rotate/i);
    assert.equal(testDroneFit(state,all,all[i],rotations[i],mounts[i]),'');
    state.seated.push(all[i]);
  }
  assert.match(testDroneFit(state,all,all[0],0,mounts[0]),/all modules/i);
});

test('bench exposes installed module labels without accessing the DOM', () => {
  const storage={getItem:()=>JSON.stringify({opened:boxes,seated:['Airframe','Motor set ×4']})};
  const bench=mountDroneBench({storage});
  assert.deepEqual(bench.state().seated,['Airframe','Motor set ×4']);
  assert.equal(bench.complete,false);
  assert.doesNotThrow(()=>bench.unmount());
});

test('the walkthrough names one next tap from the card through the desk to the driver and check', () => {
  const all = [...DRONE_BENCH_PARTS];
  const walk = (raw, extra={}) => droneBenchNext({state:createDroneBenchState(raw), available:all, ...extra});
  assert.equal(walk({}).target,'card');
  assert.equal(walk({manual:true}).target,'box:0');
  assert.equal(walk({manual:true,opened:boxes}).target,'part:0');
  assert.equal(walk({manual:true,opened:boxes},{picked:'Airframe'}).target,'slot');
  assert.equal(walk({manual:true,opened:boxes},{picked:'Airframe',slot:mounts[0]}).target,'dry');
  const seated = ['Airframe','Motor set ×4'];
  const esc = {manual:true,opened:boxes,seated};
  const rotate = walk(esc,{picked:'ESC',slot:mounts[2],turn:0});
  assert.equal(rotate.target,'rotate');
  assert.match(rotate.text,/→ Toward right/);
  assert.equal(walk(esc,{picked:'ESC',slot:mounts[2],turn:rotations[2]}).target,'dry');
  const driver = walk(esc,{fastening:true,secured:2});
  assert.equal(driver.target,'driver');
  assert.match(driver.text,/3 of 4/);
  assert.equal(droneBenchNext({state:createDroneBenchState(esc), available:all.filter(p=>p!=='ESC')}).target,'none');
  assert.match(walk({manual:true,opened:boxes,seated:all}).text,/Run unpowered fit check/);
  assert.equal(walk({manual:true,opened:boxes,seated:all}).target,'check');
  assert.equal(walk({manual:true,opened:boxes,seated:all,checked:true}).target,'done');
});
