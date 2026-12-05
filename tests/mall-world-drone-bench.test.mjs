import test from 'node:test';
import assert from 'node:assert/strict';
import {createDroneBenchState,testDroneFit,DRONE_BENCH_PARTS,mountDroneBench} from '../mall-world/review-engine/drone-bench.js';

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
