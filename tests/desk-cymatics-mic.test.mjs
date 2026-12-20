import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../home.html',import.meta.url),'utf8');
const start=html.indexOf('const LADDER=');
const end=html.indexOf('}const points=',start)+1;
const chip=html.indexOf("const chip=document.createElement('span');chip.className='cym-sync'",end);
assert.ok(start>=0&&end>start&&chip>end);
const source=html.slice(start,end)+'\n'+html.slice(chip,html.indexOf('})();</script>',chip));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function target(){
  const events=new Map(),attrs=new Map(),classes=new Set();
  return {attrs,events,classes,addEventListener:(name,cb)=>events.set(name,cb),
    setAttribute:(name,value)=>attrs.set(name,value),
    classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name)}};
}
function setup({failAnalyser=false,delayResume=false}={}){
  let next=1;const timers=new Map(),frames=new Map(),asks=[],contexts=[];
  const button=target(),monitor=target(),document={...target(),hidden:false,createElement:()=>button};
  const event={preventDefault(){},stopPropagation(){}};
  class AC{
    state='suspended';sampleRate=48000;destination={};closes=0;resumeGate=deferred();
    constructor(){contexts.push(this);}
    async resume(){if(delayResume)await this.resumeGate.promise;if(this.state!=='closed')this.state='running';}
    close(){this.closes++;this.state='closed';return Promise.resolve();}
    createAnalyser(){if(failAnalyser)throw Error('analyser failure');return {frequencyBinCount:1024,connect(){},getFloatTimeDomainData(){},getFloatFrequencyData(){}};}
    createGain(){return {gain:{},connect(){}};}
    createMediaStreamSource(){return {connect(){}};}
  }
  const window={...target(),AudioContext:AC};
  runInNewContext(source,{window,document,navigator:{mediaDevices:{getUserMedia(){const d=deferred();asks.push(d);return d.promise;}}},
    canvas:{closest:s=>s==='.mon'?monitor:{append(){}}},performance:{now:()=>100},
    requestAnimationFrame:cb=>{const id=next++;frames.set(id,cb);return id;},cancelAnimationFrame:id=>frames.delete(id),
    setTimeout:cb=>{const id=next++;timers.set(id,cb);return id;},clearTimeout:id=>timers.delete(id)});
  const tap=()=>button.events.get('click')(event);
  const hide=()=>{document.hidden=true;document.events.get('visibilitychange')();};
  const grant=i=>{const tracks=[0,1].map(()=>({...target(),stops:0,stop(){this.stops++;}}));asks[i].resolve({getTracks:()=>tracks});return tracks;};
  const off=()=>{assert.equal(button.attrs.get('aria-pressed'),'false');assert.ok(!monitor.classes.has('cym-live'));};
  return {tap,hide,grant,off,button,monitor,asks,contexts,frames,timers,document,window};
}
test('first tap requests permission; repeated taps cancel without opening a second request',async()=>{
  const h=setup();h.tap();h.tap();h.tap();h.off();
  assert.equal(h.asks.length,1);
  const obsolete=h.grant(0);await tick();
  assert.ok(obsolete.every(t=>t.stops===1));assert.equal(h.contexts[0].closes,1);h.off();
  h.tap();const current=h.grant(1);await tick();
  assert.equal(h.button.attrs.get('aria-pressed'),'true');assert.equal(h.frames.size,1);assert.equal(h.timers.size,1);
  h.tap();h.off();assert.ok(current.every(t=>t.stops===1));assert.equal(h.frames.size,0);assert.equal(h.timers.size,0);
});
test('hiding during permission stops the late grant even after returning to the tab',async()=>{
  const h=setup();h.tap();h.hide();h.document.hidden=false;
  const tracks=h.grant(0);await tick();h.off();
  assert.ok(tracks.every(t=>t.stops===1));assert.equal(h.frames.size,0);
});
test('hiding during audio setup stops the already granted stream and invalidates its setup',async()=>{
  const h=setup({delayResume:true});h.tap();const tracks=h.grant(0);await tick();
  assert.ok(tracks.every(t=>t.stops===0));h.hide();
  assert.ok(tracks.every(t=>t.stops===1));h.contexts[0].resumeGate.resolve();await tick();h.off();
  assert.equal(h.frames.size,0);
});
test('failed setup stops the stream and closes the context',async()=>{
  const h=setup({failAnalyser:true});h.tap();const tracks=h.grant(0);await tick();
  assert.ok(tracks.every(t=>t.stops===1));assert.equal(h.contexts[0].closes,1);h.off();
});
test('page exit and device loss clean up all tracks',async()=>{
  const h=setup();h.tap();const first=h.grant(0);await tick();h.window.events.get('pagehide')();h.off();
  assert.ok(first.every(t=>t.stops===1));
  h.tap();const second=h.grant(1);await tick();second[0].events.get('ended')();h.off();
  assert.ok(second.every(t=>t.stops===1));
});
