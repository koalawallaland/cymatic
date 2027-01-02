import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, field, shuffle } from '../studio/phase-memory/fields.mjs';
import { score } from '../studio/phase-memory/score.mjs';
import { protocol } from '../studio/phase-memory/protocol.mjs';

test('the 64 modes are distinct and below Nyquist, with matched power after release',()=>{
  const m=setup(7), n=protocol.size;
  assert.equal(m.waves.length,64);
  assert.equal(new Set(m.waves.map(w=>[w.a,w.b].join(','))).size,64);
  for(const w of m.waves){
    assert.ok(w.a>0 || (w.a===0 && w.b>0));
    assert.ok(Math.max(w.a,Math.abs(w.b))<n/2);
  }
  for(const t of [0,10,20]) for(const arm of [0,1,2]){
    const f=field(m,arm,t);
    const power=f.reduce((s,x)=>s+x*x,0)/f.length;
    assert.ok(Math.abs(power-m.energy[t]/m.energy[0])<1e-12);
    for(const {a,b,amp} of m.waves){
      let x=0,y=0;
      for(let i=0;i<f.length;i++){
        const angle=2*Math.PI*(a*(i%n)+b*Math.floor(i/n))/n;
        x+=Math.cos(angle)*f[i]; y+=Math.sin(angle)*f[i];
      }
      assert.ok(Math.abs(2*Math.hypot(x,y)/f.length-amp*Math.sqrt(power))<1e-12);
    }
  }
});

test('blind order is a permutation, scores reproduce without labels',()=>{
  const m=setup(1);
  assert.deepEqual(m,setup(1));
  const order=shuffle();
  assert.deepEqual([...order].sort(),[0,1,2]);
  const scores=order.map(i=>score(protocol.times.map(t=>field(m,i,t))));
  assert.equal(new Set(scores.map(s=>s.largest)).size,3);
  for(const s of scores){
    assert.equal(s.curve[0],1);
    assert.equal(s.persistence,s.curve[10]);
    assert.equal(s.recurrence,Math.max(...s.curve.slice(2)));
  }
  assert.throws(()=>score([]));
});

test('only the recursive field pulls finer phases toward twice the parent angle',()=>{
  const {waves}=setup(15);
  for(const [i,w] of waves.entries()){
    if(w.h===1) assert.equal(w.phase[1],w.phase[2]);
    else assert.equal(w.phase[0],2*waves[i-1].phase[0]);
  }
  const alignment=arm=>waves.reduce((s,w,i)=>s+(w.h===1?0:
    Math.cos(w.phase[arm]-2*waves[i-1].phase[arm])),0);
  assert.ok(alignment(2)>alignment(1));
});

test('independent seeds preserve coded cutoff measurements under permutation',()=>{
  for(const seed of [7,37,48]){
    const m=setup(seed);
    const frames=[0,1,2].map(arm=>protocol.times.map(t=>field(m,arm,t)));
    const baseline=frames.map(score);
    for(const arm of [2,0,1]) assert.deepEqual(score(frames[arm]),baseline[arm]);
  }
});
