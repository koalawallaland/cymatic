import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseMusic,musicDirector} from '../mall-world/review-engine/dream-music.js';
import {createSideResonance} from '../mall-world/review-engine/dream-side-resonance.js';
import {PARTS, fitCheck, advanceProof, loadBench} from '../mall-world/review-engine/dream-hhkb.js';
import {readFileSync} from 'node:fs';

test('music ownership: no hidden tab, pause, overlay, event or floor can stack music',()=>{
  const base={active:true,visible:true,phase:'day',pixel:true,playlist:true,radio:true};
  const choose=patch=>chooseMusic({...base,...patch});
  assert.equal(choose({}),'playlist');
  assert.equal(choose({playlist:false}),'chip');
  assert.equal(choose({visible:false}),null);
  assert.equal(choose({active:false}),null);
  assert.equal(choose({dialog:true}),null);
  assert.equal(choose({phase:'event',blast:true}),null);
  assert.equal(choose({phase:'limbo',depth:'lower'}),'depth');
  assert.equal(choose({phase:'limbo',depth:'cab'}),null);
  assert.equal(choose({phase:'limbo'}),'radio');
  assert.equal(choose({active:false,dialog:true,radioPanel:true,phase:'limbo'}),'radio');
});
test('director stops outgoing source before enabling next, does not double-start',()=>{
  const active=new Set(), log=[], sources={};
  for(const name of ['chip','playlist','radio','depth'])sources[name]=on=>{if(on){assert.equal(active.size,0);active.add(name);}else active.delete(name);log.push([name,on]);};
  const d=musicDirector(sources);
  d.update('chip');d.update('chip');d.update('playlist');d.update('depth');d.silence();d.silence();
  assert.deepEqual(log,[['chip',true],['chip',false],['playlist',true],['playlist',false],['depth',true],['depth',false]]);
  assert.equal(active.size,0);
});
test('drone materials are optional collectible modules; HHKB stays outside required tasks',()=>{
  const src=readFileSync(new URL('../mall-world/review-engine/dream-morning-experience.js',import.meta.url),'utf8');
  const data=src.slice(src.indexOf('export const SALVAGE'),src.indexOf('export function mountMorningExperience')).replaceAll('export const','const');
  const {SALVAGE,TOTAL}=Function(data+'return {SALVAGE,TOTAL}')();
  assert.equal(new Set(TOTAL).size,10);assert.equal(SALVAGE.length,3);
  assert.ok(SALVAGE.every(s=>s.x>866&&s.x<884&&s.z>5.25&&s.z<8.2));
  assert.equal(PARTS.length,5);
  const taskList=readFileSync(new URL('../mall-world/review-engine/dream-morning.js',import.meta.url),'utf8').split('const TASKS = [')[1].split('];')[0];
  assert.ok(!/hhkb|drone|salvage|angelcore/i.test(taskList));
});

test('optional desk activities each cost sanity and restore resonance only once',()=>{
  const cache=new Map(), storage={getItem:key=>cache.get(key),setItem:(key,v)=>cache.set(key,v)}, changes=[];
  let side=createSideResonance({storage,affect:delta=>changes.push(delta)});
  assert.equal(side.bonus,0);
  assert.equal(side.claim('unknown'),null);
  assert.deepEqual(side.claim('hhkb'),{insanity:6,resonance:12});
  assert.equal(side.claim('hhkb'),null);
  assert.deepEqual(side.claim('angelcore'),{insanity:8,resonance:16});
  assert.equal(side.bonus,28);
  side=createSideResonance({storage,affect:delta=>changes.push(delta)});
  assert.equal(side.bonus,28);assert.equal(side.claim('angelcore'),null);
  assert.equal(changes.length,2);
});
test('the HHKB mat checks order, angle, and the keyboard proof',()=>{
  assert.equal(loadBench(undefined,6),6);
  assert.notEqual(fitCheck(0,1,90),'');assert.notEqual(fitCheck(1,1,0),'');
  for(const [i,part] of PARTS.entries())assert.equal(fitCheck(i,i,part.align),'');
  assert.equal([...'HELLO'].reduce(advanceProof,''),'HELLO');
});
