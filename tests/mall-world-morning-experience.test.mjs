import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseMusic,musicDirector} from '../mall-world/review-engine/dream-music.js';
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
  const {SALVAGE,HHKB_STEPS,TOTAL}=Function(data+'return {SALVAGE,HHKB_STEPS,TOTAL}')();
  assert.equal(new Set(TOTAL).size,10);assert.equal(SALVAGE.length,3);
  assert.ok(SALVAGE.every(s=>s.x>866&&s.x<884&&s.z>5.25&&s.z<8.2));
  assert.equal(HHKB_STEPS.length,6);
  const taskList=readFileSync(new URL('../mall-world/review-engine/dream-morning.js',import.meta.url),'utf8').split('const ALL_TASKS = [')[1].split('];')[0];
  assert.ok(!/hhkb|drone|salvage/i.test(taskList));
});

test('Eyes Above salvage stays available after returning home and in a resumed Limbo save',()=>{
  const src=readFileSync(new URL('../mall-world/review-engine/dream-morning-experience.js',import.meta.url),'utf8');
  const data=src.slice(src.indexOf('export const SALVAGE'),src.indexOf('export function mountMorningExperience')).replaceAll('export const','const');
  const available=Function(data+'return salvageAvailable')();
  assert.equal(available({phase:'day',walkStage:0,done:[]}),false);
  assert.equal(available({phase:'day',walkStage:1,done:[]}),true);
  assert.equal(available({phase:'day',walkStage:2,done:[]}),true);
  assert.equal(available({phase:'day',walkStage:0,done:['door']}),true);
  assert.equal(available({phase:'event',walkStage:0,done:['door']}),false);
  assert.equal(available({phase:'limbo',walkStage:0,done:[]}),true);
  assert.equal(src.match(/salvageAvailable\(morning\)/g)?.length,3,'world meshes, interaction hooks and quest log share one availability rule');
});
