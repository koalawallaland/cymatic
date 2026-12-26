import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allIds, PAGE} from '../mall-world/district-data.js';

const page=readFileSync(new URL('../mall-world/story-map.html',import.meta.url),'utf8');
const script=page.split('<script>')[1].split('</script>')[0];
const feed=script.slice(0,script.indexOf('const $='));
const checkpointSource=script.slice(script.indexOf('function checkpoint('),script.indexOf('function read('));
const {stops,districts,checkpoint}=Function(feed+checkpointSource+'return {stops,districts,checkpoint}')();
const save=(beat,depths={},opening={},restored=false)=>checkpoint(k=>({
  'mw-chapter-demo-v1':{v:1,beat},'mw-depths':depths,'mw-opening':opening,'mw-lantern-lane-v1':{restored}
})[k]||{});

test('Story route has nine unique stops and lists mapped districts separately from Hillsdale',()=>{
  assert.equal(stops.length,9);
  const ids=Array.from(page.matchAll(/\sid="([^"]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,"The map art and mission panel must have distinct IDs");
  assert.equal(new Set(stops.map(s=>s[0])).size,9);
  assert.equal(stops[4][0],'night-run');
  assert.equal(stops[8][0],'phone');
  assert.deepEqual(districts.map(([id])=>id),allIds().filter(id=>!PAGE[id]));
  assert.doesNotMatch(script,/setItem|removeItem|localStorage\.clear/);
  assert.doesNotThrow(()=>Function(script));
});
test('Story map follows handoffs without mistaking atrium arrival for chapter completion',()=>{
  assert.equal(save(null),null);
  assert.equal(save('drive')[1],'reaper-chase.html?chapter=1');
  assert.equal(save('daycare')[1],'daycare.html?chapter=1');
  assert.equal(save('lower')[1],'index.html?chapter=1');
  assert.equal(save('trail')[1],'unreal/mushroom-trail/?chapter=1');
  assert.equal(save('shrine')[1],'angel-machine.html?chapter=1');
  assert.equal(save('return')[1],'index.html?chapter=1');
  assert.equal(save('complete')[0],7);
  assert.equal(save('complete',{exits:3})[0],8);
  assert.equal(save(null,{ended:true})[2],'Ending reached');
  assert.equal(save(null,{},{step:'powered'})[0],3);
  assert.equal(save(null,{},{step:'powered'},true)[1],'index.html');
});
