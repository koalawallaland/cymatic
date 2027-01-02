import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate,threshold} from '../studio/phase-memory/model.mjs';
test('phase memory: the prescribed pump sustains a detectable pair, then ordinary decay',()=>{
 const r=simulate();
 assert.ok(r.active); assert.ok(Math.abs(r.peakX-1)<.01); assert.ok(Math.abs(r.peakY-Math.SQRT2)<.01);
 assert.ok(r.meanEnergy>20&&r.meanEnergy<25);assert.ok(r.fraction>.055&&r.fraction<.075);
 for(let i=r.time.indexOf(140)+1;i<r.energy.length;i++)assert.ok(r.energy[i]<=r.energy[i-1]+1e-8);
 assert.ok(Math.abs(r.phaseWindows.at(-1).sum-Math.PI/2)<.02);
 assert.ok(Math.abs(threshold-3.586)<.01);
});
test('phase memory: no-pump, weak pump and detuned nulls',()=>{
 for(const args of [{pump:0},{pump:2},{detune:.25}]){const r=simulate(args);assert.equal(r.active,false);assert.ok(r.meanEnergy<1e-6)}
});
test('phase memory: random initial conditions change individual phase, not the sum',()=>{
 const a=simulate({seed:1}),b=simulate({seed:42});const x=a.phaseWindows.at(-1),y=b.phaseWindows.at(-1);
 assert.ok(Math.abs(x.x-y.x)>.3);assert.ok(Math.abs(x.sum-y.sum)<.02);
 assert.ok(Math.abs(a.fraction-b.fraction)<.002);
});
test('phase memory: invalid parameters rejected',()=>{for(const args of [{pump:9},{seed:0},{detune:Infinity},{dt:0}])assert.throws(()=>simulate(args),RangeError)});
