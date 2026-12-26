import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {route,narrator,diveBeat,observation,passGate} from '../studio/rig-lab/roam-route.mjs';
import {NAMES,allIds} from '../mall-world/district-data.js';
import {createMemory} from '../studio/rig-lab/roam-memory.mjs';
test('every real place, original performances and future menu entries',()=>{
 const m=route(NAMES);
 for(const id of allIds())assert(m.stops.has(id==='backrooms'?id:'district:'+id),id);
 m.discover([{value:'jiufen',text:'Jiufen'},{value:'new',text:'New room'},{value:'page:district.html?a=shibuya',text:'Shibuya'}]);
 assert(m.stops.has('jiufen')&&m.stops.has('district:jiufen'));assert(m.stops.has('new'));
 const seen=[];let id='dive';
 for(let i=0;i<m.stops.size;i++){seen.push({id});id=m.next(id,seen).id}
 assert.equal(new Set(seen.map(s=>s.id)).size,m.stops.size)
});
test('visitor can interrupt, even mid-cooldown',()=>{
 let t=0;const sent=[],say=narrator(x=>sent.push(x),()=>t);
 say('A');t=4000;say('B');say('C',true);t=15900;say('D');t=18001;say('E');
 assert.deepEqual(sent,['A','C','E'])
});
test('record only sightings supplied by the current game',()=>{
 const mem=createMemory(),doc={getElementById:id=>id==='zone'?{textContent:'ATRIUM'}:null};
 mem.visit('dive','The way down',diveBeat(21));mem.visit('atrium','Atrium',observation({},doc));
 assert.match(mem.answer('Where did we start?'),/way down/);
 assert.match(mem.answer('What did you see before?'),/whale shark/);
 assert.match(mem.answer('What did you see?'),/ATRIUM/);
 assert.equal(mem.encounter(observation({},doc)),'');
 mem.leave();assert.equal(mem.encounter('late event'),'')
});
test('the tour skips the dive card test once and leaves the dive itself alone',()=>{
 const dive={gate:null,S:{on:false}};let clicks=0;
 const skip={click(){clicks++;dive.gate.G.done=true;dive.S.on=true}};
 assert.equal(passGate(dive,skip),false);          // no test room was built
 dive.gate={G:{done:false}};
 assert.equal(passGate(dive,skip),true);
 assert.equal(passGate(dive,skip),false);          // Skip now means leave the dive
 assert.equal(clicks,1)
});
test('roam passes the card test before it reads the dive',()=>{
 const main=readFileSync(new URL('../studio/rig-lab/roam.js',import.meta.url),'utf8');
 assert.match(main,/passGate\(w\.__dive,el\('skip'\)\)/)
});
