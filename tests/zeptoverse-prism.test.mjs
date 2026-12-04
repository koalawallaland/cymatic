import test from 'node:test';
import assert from 'node:assert/strict';
import {FIFTHS,NOTES,noteColor,noteHz,fifthDistance,pairInfo,toggleNote,LESSONS} from '../zeptoverse/prism.js';
import {makePrismVoice} from '../zeptoverse/prism-ui.js';
test('circle of fifths covers all twelve pitch classes and wraps',()=>{
 assert.equal(new Set(FIFTHS).size,12);
 for(let i=0;i<12;i++)assert.equal((FIFTHS[(i+1)%12]-FIFTHS[i]+12)%12,7);
 assert.equal(fifthDistance(0,7),1);assert.equal(fifthDistance(0,5),1);
 assert.equal(fifthDistance(0,6),6);assert.equal(fifthDistance(0,4),4);
 assert.equal(new Set(FIFTHS.map(noteColor)).size,12);
 assert.equal(noteHz(9),440);assert.ok(Math.abs(noteHz(0)-261.6256)<.001);
 assert.ok(Math.abs(noteHz(-1)-246.9417)<.001);
});
test('chord logic identifies fifth, triad and tritone without conflating color distance',()=>{
 assert.equal(pairInfo([0,7])[0].name,'Perfect fifth');
 assert.deepEqual(pairInfo([0,4,7]).map(p=>p.name),['Major third','Perfect fifth','Minor third']);
 assert.equal(pairInfo([0,6])[0].name,'Tritone');
 assert.deepEqual(LESSONS[4].resolve,[0,4]);assert.equal(LESSONS.length,5);
 assert.deepEqual(toggleNote([0,4,7,11],2),[0,4,7,11]);assert.deepEqual(toggleNote([0,4],0),[4]);
});
test('instrument creates finite audio voices and stops them when closed or hidden',async()=>{
 const callbacks={},stops=[],freqs=[];
 class AC{state='running';currentTime=1;destination={};createOscillator(){const osc={frequency:{value:0},connect(){},disconnect(){},start(){freqs.push(this.frequency.value)},stop(t){stops.push(t)}};return osc;}createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}},connect(){},disconnect(){}};}close(){return Promise.resolve();}}
 globalThis.AudioContext=AC;globalThis.document={hidden:false,addEventListener:(k,h)=>callbacks[k]=h,removeEventListener(){}};globalThis.window={addEventListener:(k,h)=>callbacks[k]=h,removeEventListener(){}};
 const v=makePrismVoice();assert.equal(await v.play([0,7]),true);assert.equal(freqs.length,2);assert.equal(stops.length,2);
 v.stop();assert.equal(stops.length,4);await v.play([0,4,7],true);document.hidden=true;callbacks.visibilitychange();assert.equal(stops.length,10);v.dispose();
 delete globalThis.AudioContext;delete globalThis.document;delete globalThis.window;
});
