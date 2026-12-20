import {test} from 'node:test';
import assert from 'node:assert/strict';
import {changeFlight,startFlight,readSurvey,FLIGHT_KEY,nextSurveyAutoAction} from '../mall-world/review-engine/dream-first-flight.js';
const route=(s,actions)=>actions.reduce(changeFlight,s);
test('first survey requires launch, reaching a target, scan and landing',()=>{
 const start=startFlight();
 assert.equal(changeFlight(start,'north'),start);
 const flew=changeFlight(start,'launch');
 assert.equal(changeFlight(flew,'scan'),flew);
 const there=route(flew,['north','east','north','east']);
 assert.equal(changeFlight(there,'land'),there);
 const scanned=changeFlight(there,'scan');
 assert.ok(scanned.scan);
 assert.equal(scanned.phase,'flying');
 const landed=route(scanned,['west','south','west','south','land']);
 assert.equal(landed.phase,'logged');
 assert.ok(landed.reserve>0);
});
test('unscanned landing, manual recall and reserve recovery do not log a street',()=>{
 const fled=route(startFlight(),['launch','land']);
 assert.equal(fled.phase,'ready');
 assert.equal(fled.scan,false);
 const hit=route(startFlight(),['launch','north','east','north','east','scan']);
 assert.equal(changeFlight(hit,'recall').scan,false);
 const low=changeFlight({...hit,reserve:20},'north');
 assert.equal(low.phase,'ready');assert.equal(low.scan,false);
});
test('only the current completed map schema is loaded',()=>{
 const store=x=>({getItem:k=>k===FLIGHT_KEY?x:null});
 assert.equal(readSurvey(store('not-json')),false);
 assert.equal(readSurvey(store('{"version":9,"street":"Lantern Lane"}')),false);
 assert.equal(readSurvey(store('{"version":1,"street":"Lantern Lane"}')),true);
});

test('auto-fly follows the existing grid and returns with the survey and reserve',()=>{
 let s=startFlight();
 for(let i=0;i<12&&s.phase!=='logged';i++)s=changeFlight(s,nextSurveyAutoAction(s));
 assert.equal(s.phase,'logged');
 assert.ok(s.scan);
 assert.equal(s.reserve,36);
});
