import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextSpot,placeOf,SPOTS} from '../mall-world/review-engine/auto-walk-route.js';
const tasks=(done=[],ready=[])=>['door','kettle','pc','speaker','news','sculpts','stove','eat'].map(id=>({id,done:done.includes(id),ready:ready.includes(id)}));
const home={x:870,z:0,home:true},street={x:880,z:8},lobby={x:1300,z:40,lobby:true};
const at=(s,p)=>assert.deepEqual([s.x,s.z],p);

test('places: condo, lobby, street, and nowhere it knows',()=>{
 assert.equal(placeOf(home),'home');assert.equal(placeOf(lobby),'lobby');assert.equal(placeOf(street),'street');assert.equal(placeOf({x:0,z:20}),'');
});
test('morning: Boba first, through the lobby and down the block, then home',()=>{
 const day={phase:'day',tasks:tasks([],['door'])};
 at(nextSpot({...day,...home,walk:0}),SPOTS.doorIn);
 at(nextSpot({...day,...lobby,walk:1}),SPOTS.lobbyOut);
 at(nextSpot({...day,...street,walk:1}),SPOTS.turn);
 at(nextSpot({...day,...street,walk:2}),SPOTS.doorOut);
});
test('morning: after the walk the lobby lift leads home to the kettle, then the desk, stove and breakfast',()=>{
 at(nextSpot({phase:'day',walk:0,...lobby,tasks:tasks(['door'],['kettle'])}),SPOTS.lobbyUp);
 at(nextSpot({phase:'day',walk:0,...home,tasks:tasks(['door'],['kettle'])}),SPOTS.kettle);
 at(nextSpot({phase:'day',walk:0,...home,tasks:tasks(['door','kettle'],['pc','speaker','news','sculpts'])}),SPOTS.desk);
 assert.equal(nextSpot({phase:'day',walk:0,...home,seated:true,tasks:tasks(['door','kettle'],['pc'])}),null);
 at(nextSpot({phase:'day',walk:0,...home,tasks:tasks(['door','kettle','pc','speaker','news','sculpts'],['stove'])}),SPOTS.stove);
 at(nextSpot({phase:'day',walk:0,...home,tasks:tasks(['door','kettle','pc','speaker','news','sculpts','stove'],['eat'])}),SPOTS.desk);
});
test('limbo: the radio, then the glowing patch, then the amber elevator; nothing below',()=>{
 const L={phase:'limbo',quiet:true,patch:[884,11.5]};
 at(nextSpot({...L,...home,step:'contact'}),SPOTS.radio);
 at(nextSpot({...L,...home,step:'parts'}),SPOTS.doorIn);
 at(nextSpot({...L,...street,step:'parts'}),[884,11.5]);
 at(nextSpot({...L,...street,step:'parts',healed:1,doorShown:true}),SPOTS.lift);
 for(const s of [{depth:'lower'},{depth:'cab'},{arrived:true},{next:true},{alertOpen:true}])assert.equal(nextSpot({...L,...street,step:'parts',...s}),null);
 assert.equal(nextSpot({phase:'event',...home}),null);
 assert.equal(nextSpot({...L,quiet:false,...street,step:'parts'}),null);
});
