import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STOPS,newWalk,nextWalk,stepWalk,newFollow,followStep} from '../sonny/walk-state.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Sonny walks every waypoint, pauses, and returns home with Boba',()=>{
 const s=newWalk();for(let i=1;i<STOPS.length;i++){nextWalk(s);for(let f=0;f<3000&&s.walking;f++)stepWalk(s,1/60);assert.equal(s.stop,i);assert.equal(s.x,STOPS[i].x);assert.equal(s.walking,false);for(let f=0;f<180;f++)stepWalk(s,1/60);assert.ok(Math.abs(s.dog-s.x)<1.1)}assert.ok(s.done);
});
test('pause holds Sonny and Boba eases rather than teleporting',()=>{const s=newWalk();nextWalk(s);for(let i=0;i<70;i++)stepWalk(s,1/60);assert.ok(s.x>0);s.walking=false;const x=s.x;for(let i=0;i<180;i++)stepWalk(s,1/60);assert.equal(s.x,x);assert.ok(Math.abs(s.dog-x)<1.1)});
test('same Sonny, same Boba, real WebXR and local-only camera consent',()=>{const js=read('sonny/boba-walk.mjs'),page=read('sonny/index.html'),app=read('sonny/app.js');assert.match(page,/id="walk-launch"[^>]*>🐾 AR Boba Walk/);assert.match(js,/import \{buildBoba\} from '\.\.\/mall-world\/review-engine\/dream-boba\.js/);assert.match(js,/import \{mountStreet\}/);assert.match(js,/import \{createRealSonny\}/);assert.match(js,/requestSession\(kind==='ar'\?'immersive-ar':'immersive-vr'/);assert.match(js,/requestHitTestSource/);assert.match(js,/navigator\.mediaDevices\.getUserMedia/);assert.match(js,/audio:false/);assert.match(js,/if\(!open\|\|epoch!==ticket\)\{s\.getTracks\(\)\.forEach\(t=>t\.stop\(\)\)/);assert.doesNotMatch(app,/allowCamera:\(\)=>D\.walkAR/);assert.match(app,/closeWalk\(\);resting=true/);assert.doesNotMatch(js,/https?:\/\/|wss?:\/\/|XMLHttpRequest|sendBeacon|MediaRecorder|fetch\(/);});

test('tracked mixed reality: both companions follow a real moving viewer, independent of the screen',()=>{
  const v={x:0,z:0,fx:0,fz:-1},f=newFollow(v,-1.2),a={...f.sonny},b={...f.boba};
  assert.equal(f.floor,-1.2);assert.notEqual(a.x,b.x);assert.ok(a.z<0&&b.z<0);
  for(let i=0;i<60;i++)followStep(f,{...v,fx:1,fz:0},1/60);assert.deepEqual(f.sonny,a);assert.deepEqual(f.boba,b);
  for(let i=0;i<120;i++){const r=followStep(f,{...v,z:-i/60},1/60);assert.ok(r.sonny.speed<=1.650001&&r.boba.speed<=2.100001);}
  assert.ok(f.sonny.z<a.z-1&&f.boba.z<b.z-1);const s={...f.sonny},d={...f.boba};f.paused=true;followStep(f,{...v,z:-4},.05);assert.deepEqual(f.sonny,s);assert.deepEqual(f.boba,d);
  f.paused=false;for(let i=0;i<180;i++)followStep(f,{...v,z:-4},1/60);assert.ok(f.sonny.z<-5.8&&f.boba.z<-5.6);
});
test('AR follows native positional tracking rather than the camera image',()=>{const js=read('sonny/boba-walk.mjs');assert.match(js,/frame.getViewerPose\(ref\)/);assert.match(js,/followStep\(follow,lastViewer,dt\)/);assert.match(js,/avatar.position.set\(ax/);assert.match(js,/dog.position.set\(bx/);assert.match(js,/if\(!pose\)\{lastViewer=null;hitPose=null;reticle.visible=false;if\(placed\)actors.visible=false/);});

test('Sonny reuses the actual Mall World walking armature, original art and movement clips',()=>{const js=read('sonny/sonny-real.mjs'),g=readFileSync(new URL('../mall-world/models/kt.glb',import.meta.url));assert.equal(g.toString('ascii',0,4),'glTF');const j=JSON.parse(g.toString('utf8',20,20+g.readUInt32LE(12)));assert.ok(j.skins.length);assert.ok(j.animations.some(a=>a.name==='Walk'));assert.ok(j.animations.some(a=>a.name==='Idle'));assert.ok(j.animations.some(a=>a.name==='Run'));assert.match(js,/new T.AnimationMixer/);assert.match(js,/image\(ART.eyes\)/);assert.match(js,/leashPoint/);assert.match(js,/GripL/);assert.match(js,/dressKT/);});
