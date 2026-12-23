import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STOPS,newWalk,nextWalk,stepWalk} from '../sonny/walk-state.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Sonny walks every waypoint, pauses, and returns home with Boba',()=>{
 const s=newWalk();for(let i=1;i<STOPS.length;i++){nextWalk(s);for(let f=0;f<3000&&s.walking;f++)stepWalk(s,1/60);assert.equal(s.stop,i);assert.equal(s.x,STOPS[i].x);assert.equal(s.walking,false);for(let f=0;f<180;f++)stepWalk(s,1/60);assert.ok(Math.abs(s.dog-s.x)<1.1)}assert.ok(s.done);
});
test('pause holds Sonny and Boba eases rather than teleporting',()=>{const s=newWalk();nextWalk(s);for(let i=0;i<70;i++)stepWalk(s,1/60);assert.ok(s.x>0);s.walking=false;const x=s.x;for(let i=0;i<180;i++)stepWalk(s,1/60);assert.equal(s.x,x);assert.ok(Math.abs(s.dog-x)<1.1)});
test('same Sonny, same Boba, real WebXR and private camera gate',()=>{const js=read('sonny/boba-walk.mjs'),page=read('sonny/index.html'),app=read('sonny/app.js');assert.match(page,/id="walk-launch"[^>]*>🐾 AR Boba Walk/);assert.match(js,/import \{buildBoba\} from '\.\.\/mall-world\/review-engine\/dream-boba\.js/);assert.match(js,/import \{mountStreet\}/);assert.match(js,/import \{createSonny\}/);assert.match(js,/requestSession\(kind==='ar'\?'immersive-ar':'immersive-vr'/);assert.match(js,/requestHitTestSource/);assert.match(js,/if\(!allowCamera\(\)\)/);assert.match(js,/audio:false/);assert.match(js,/if\(!open\|\|epoch!==ticket\)\{s\.getTracks\(\)\.forEach\(t=>t\.stop\(\)\)/);assert.match(app,/allowCamera:\(\)=>D\.walkAR/);assert.match(app,/bobaWalk\.close\(\);resting=true/);assert.doesNotMatch(js,/https?:\/\/|wss?:\/\/|XMLHttpRequest|sendBeacon|MediaRecorder|fetch\(/);});
