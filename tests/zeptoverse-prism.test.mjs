import test from 'node:test';
import assert from 'node:assert/strict';
import {FIFTHS,NOTES,noteColor,noteHz,fifthDistance,pairInfo,toggleNote,LESSONS} from '../zeptoverse/prism.js';
import {attachFM1} from '../zeptoverse/prism-ui.js';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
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

test('the real FM-1 worklet plays audio, reports gated pitches, and clears queued notes on panic',()=>{
 const html=readFileSync(new URL('../fm1/index.html',import.meta.url),'utf8');
 const worklet=html.match(/<script type="text\/worklet" id="worklet-src">([\s\S]*?)<\/script>/)[1];
 const data=html.slice(html.indexOf('const ALG_TEXT'),html.indexOf('// ---------- persistence'));
 const {ALGS,FACTORY}=vm.runInNewContext(data+';({ALGS,FACTORY})',{});
 let Processor;const messages=[];
 class AudioWorkletProcessor{constructor(){this.port={postMessage:m=>messages.push(JSON.parse(JSON.stringify(m)))}}}
 const scope=vm.createContext({AudioWorkletProcessor,registerProcessor:(_name,p)=>Processor=p,sampleRate:48000,currentTime:0});
 vm.runInContext(worklet,scope);const engine=new Processor();
 engine.msg({type:'algs',algs:ALGS});engine.msg({type:'patch',patch:FACTORY[0]});engine.msg({type:'watch-notes',on:true});
 engine.msg({type:'on',note:60,vel:.7});engine.msg({type:'on',note:67,vel:.7});
 const dataOut=new Float32Array(128);const between=()=>{engine.process([],[[dataOut]]);scope.currentTime+=128/48000;};
 between();assert.deepEqual(messages.at(-1),{type:'prism-notes',notes:[60,67]});
 assert.ok(dataOut.some(v=>Math.abs(v)>1e-8),'actual FM audio output');
 engine.msg({type:'off',note:60});between();assert.deepEqual(messages.at(-1).notes,[67]);
 engine.msg({type:'on',note:72,vel:.7,t:10});engine.msg({type:'panic'});between();assert.deepEqual(messages.at(-1).notes,[]);assert.equal(engine.q.length,0);assert.equal(engine.voices.some(v=>v.active),false);
});
test('embedded instrument forwards lesson notes to the same FM-1 and disposes on leave',async()=>{
 const events={},docEvents={},winEvents={},calls=[],frame={
  setAttribute(){},addEventListener(k,fn){events[k]=fn},style:{},remove(){calls.push('removed')},
  contentDocument:{querySelector:()=>({getBoundingClientRect:()=>({height:365})})},
  contentWindow:{FM1Prism:{listen(fn){calls.push(fn?'listen':'unlisten')},play(n,a){calls.push([n,a]);return true},stop(){calls.push('stop')}}}
 };
 globalThis.document={hidden:false,createElement:()=>frame,addEventListener:(k,h)=>docEvents[k]=h,removeEventListener(){}};
 globalThis.window={addEventListener:(k,h)=>winEvents[k]=h,removeEventListener(){}};
 const root={append:f=>assert.equal(f,frame)};
 const instrument=attachFM1(root);
 assert.match(frame.src,/fm1\/\?embed=prism/);
 assert.equal(await instrument.play([0,7]),false);
 events.load();assert.equal(frame.style.height,'369px');assert.equal(await instrument.play([0,7]),true);
 assert.deepEqual(calls,['listen',[[0,7],false]]);
 document.hidden=true;docEvents.visibilitychange();instrument.dispose();
 assert.deepEqual(calls.slice(2),['stop','stop','unlisten','removed']);
 assert.equal(await instrument.play([0]),false);
 delete globalThis.document;delete globalThis.window;
});
