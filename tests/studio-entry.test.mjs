import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('flight cues use the same axes and radii as steering, scan and landing',async()=>{
 const source=read('mall-world/review-engine/wilshire-flight.js');
 const pure=source.slice(source.indexOf('export const SCOUT_HOME'),source.indexOf('export function mountWilshireFlight'));
 const {flightCue,SCOUT_HOME:h,SCOUT_SITE:s,flightStep}=await import('data:text/javascript,'+encodeURIComponent(pure));
 for(const [start,end,back] of [[h,s,false],[s,h,true]]){
   let pos={x:start[0],z:start[2]},cue;
   for(let i=0;i<150;i++){
     cue=flightCue(pos,end,back);
     if(['Land','Scan'].includes(cue))break;
     pos=flightStep(pos,/forward/i.test(cue)?1:/back/i.test(cue)?-1:0,/right/i.test(cue)?1:/left/i.test(cue)?-1:0,1/30);
   }
   assert.equal(cue,back?'Land':'Scan');
 }
 assert.equal(flightCue({x:0,z:0},[2.25,0,0],false),'Scan');
 assert.equal(flightCue({x:0,z:0},[0,0,-3],true),'← Left');
});
test('the studio keeps both routes into the game and loads its film on demand',()=>{
 const html=read('index.html');
 for(const path of ['home.html','mall-world/','mall-world/preview.html','about/','experiments/'])assert.ok(html.includes('href="'+path+'"'),path);
 assert.equal(html.match(/<video muted preload="none"/g).length,2);
 assert.ok(!html.includes('autoplay'));
});
