import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCoastal,parseSeismic,parseSchumann,fetchRooms,advance,roomAt,classify} from '../living-atlas/data.js';
const now=Date.parse('2026-12-04T12:00:00Z'),observed='2026-12-04T11:00:00Z';
const coast={feeds:{ndbc46025:{status:'ok',observed,values:{WSPD:{value:12},WDIR:{value:290}}},ndbc46221:{status:'ok',observed,values:{WVHT:{value:2.4},DPD:{value:7}}}}};
test('data sourced from local snapshots distinguishes fresh, stale and missing',()=>{
 const [wind,ocean]=parseCoastal(coast,now);assert.equal(wind.state,'fresh');assert.equal(wind.headline,'12.0 m/s');assert.equal(ocean.headline,'2.4 m');
 assert.equal(parseCoastal(coast,now+3*3600000)[0].state,'stale');assert.equal(parseCoastal({},now)[0].state,'offline');
 assert.equal(classify('2026-12-05T12:00:00Z',true,now),'offline');
});
test('digitized resonance requires independent confirmation and four valid frequencies',()=>{
 const d={sourceStatus:'current',sourceObservedAt:observed,sourceCheckedAt:'2026-12-04T11:30:00Z',samples:[{observedAt:observed,frequencies:{F1:7.9,F2:14,F3:20,F4:26}}]};
 assert.equal(parseSchumann(d,now).state,'fresh');assert.equal(parseSchumann({...d,sourceStatus:'unavailable'},now).state,'stale');assert.equal(parseSchumann({...d,sourceObservedAt:'2026-12-03T11:00:00Z'},now).state,'stale');assert.equal(parseSchumann({samples:[null]},now).state,'offline');
});
test('seismic values remain instrument counts and tolerate missing spectrum',()=>{
 const d={cities:{'Beverly Hills':{status:'measured',sample_time:observed,dominant_hz:.137,rms_counts:380.9,spectrum:null}}};
 const s=parseSeismic(d,now);assert.equal(s.state,'fresh');assert.match(s.metrics[2][1],/raw counts/);assert.deepEqual(s.params.spectrum,[]);
});
test('a failed source cannot manufacture measurements or block other rooms',async()=>{
 const r=await fetchRooms(async path=>{if(!path.includes('coastal'))throw Error('offline');return {ok:true,json:async()=>coast}},now);
 assert.equal(r.length,4);assert.equal(r[0].state,'fresh');assert.equal(r[2].state,'offline');assert.equal(r[3].params,null);
});
test('walk movement is bounded, frame-rate capped and room transitions are deterministic',()=>{
 let cam={x:3,z:6.99,yaw:0,pitch:0};
 cam=advance(cam,new Set(['right','forward']),.1);assert.ok(cam.x<=3.05);assert.equal(roomAt(cam.z),1);
 for(let i=0;i<200;i++)cam=advance(cam,new Set(['forward']),.1);
 assert.equal(cam.z,28.1);assert.equal(roomAt(cam.z),3);
});
