import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ORIGINAL,PRESETS,STORAGE,validateLook,loadLook,saveLook,expressionPose,mimeChoice} from '../sonny/studio/model.mjs';
test('look defaults, presets and malformed saved data',()=>{assert.deepEqual(validateLook(null),ORIGINAL);for(const p of Object.values(PRESETS))assert.deepEqual(validateLook(p),p);assert.deepEqual(validateLook({hair:'oops',eyes:'#abcdef',outfit:'#999999',headset:false}),{hair:ORIGINAL.hair,eyes:'#abcdef',outfit:'#999999',headset:false});});
test('local look round-trip excludes unrelated fields',()=>{const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};assert.equal(saveLook(storage,{...PRESETS.ocean,camera:'secret',audio:'secret'}),true);assert.deepEqual(loadLook(storage),PRESETS.ocean);assert(!m.get(STORAGE).includes('secret'));m.set(STORAGE,'bad');assert.deepEqual(loadLook(storage),ORIGINAL);assert.equal(saveLook({setItem(){throw Error('unavailable')}},ORIGINAL),false);});
test('manual smile, wink and tongue drive real independent pose channels',()=>{const base={blinkL:.1,blinkR:.2,jaw:0,smile:0};assert.equal(expressionPose(base,'wink').blinkL,1);assert.equal(expressionPose(base,'wink').blinkR,.2);assert.equal(expressionPose(base,'tongue',.8).tongue,.8);assert.equal(expressionPose(base,'smile').mouthR,.85);assert.equal(base.blinkL,.1);});
test('recording MIME chooses only supported format',()=>{assert.equal(mimeChoice(x=>x==='video/webm'),'video/webm');assert.equal(mimeChoice(()=>false),undefined);});
test('studio is reachable from Sonny and Coco Beans; camera is explicit and private',()=>{const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');assert.match(read('sonny/index.html'),/href="studio\/"[^>]*>✦ Avatar Studio/);assert.match(read('coco-beans/index.html'),/href="..\/sonny\/studio\//);const html=read('sonny/studio/index.html');assert.match(html,/No accounts, public chat, strangers/);assert.match(html,/Tongue is a manual expression/);assert.match(html,/id="camera"[^>]*aria-pressed="false" disabled/);const js=read('sonny/studio/studio.mjs');assert.match(js,/camera'\)\.onclick=\(\)=>tracking\.active\?tracking\.stop\(\):tracking\.start\(\)/);assert.match(js,/stage\.captureStream\(24\)/);assert.doesNotMatch(js,/fetch\(|WebSocket|RTCPeerConnection/);});

test('Sonny uses pinned MediaPipe and forwards local frames through the two-hand adapter',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const face=read('sonny/studio/tracker.mjs'),adapter=read('sonny/studio/orbit.mjs'),studio=read('sonny/studio/studio.mjs'),tracking=read('studio/tracking.js');
 assert.match(face,/tasks-vision@0\.10\.14/);
 assert.match(face,/vision_bundle\.mjs/);
 assert.match(face,/FaceLandmarker\.createFromOptions\(files,/);
 assert.match(face,/runningMode:\s*'VIDEO'/);
 assert.match(studio,/import\s*\{\s*createOrbit\s*,\s*performer\s*\}\s*from\s*'\.\/orbit\.mjs\?v=\w+'/);
 assert.match(studio,/const tracking=createTracking\([\s\S]*?\},performer\);/);
 assert.match(adapter,/import\s*\{\s*createSonnyTracker\s*\}\s*from\s*'\.\/tracker\.mjs\?v=\w+'/);
 assert.match(adapter,/export async function performer\(delegate\)\s*\{\s*const face=await createSonnyTracker\(delegate\)/);
 assert.match(adapter,/tasks-vision@0\.10\.14/);
 assert.match(adapter,/vision_bundle\.mjs/);
 assert.match(adapter,/HandLandmarker\.createFromOptions\(files,\{[^\n]*numHands:2,runningMode:'VIDEO'/);
 assert.match(adapter,/detectForVideo\(frame,now\)\s*\{\s*const result=face\.detectForVideo\(frame,now\);[\s\S]*?return result;/);
 assert.match(adapter,/close\(\)\{[^}]*face\.close\(\)/);
 assert.match(tracking,/const detector = await load\('CPU'\)/);
 assert.match(tracking,/s\.detector\.detectForVideo\(canvas, now\)/);
 assert.match(tracking,/s\.detector\?\.close\(\)/);
 assert.match(tracking,/getUserMedia\(\{[\s\S]*?audio: false/);
 assert.doesNotMatch(adapter,/fetch\(|WebSocket|RTCPeerConnection/);
});

test('pending permission locks recording; visible sensor controls and show focus stay reachable',()=>{const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');const html=read('sonny/studio/index.html'),js=read('sonny/studio/studio.mjs'),css=read('sonny/studio/studio.css');for(const id of ['sensorBar','sensorState','stopTake','stopSensors','exitShow'])assert.match(html,new RegExp('id="'+id+'"'));assert.match(js,/micPending\|\|recorder\|\|\$\('record'\)\.disabled/);assert.match(js,/if\(epoch!==micEpoch\)\{stream\.getTracks\(\)\.forEach\(t=>t\.stop\(\)\);return;/);assert.match(js,/\(active\?\$\('exitShow'\):\$\('show'\)\)\.focus\(\)/);assert.match(js,/recTracks\.filter\(t=>t\.kind==='audio'\)\.forEach\(t=>t\.stop\(\)\)/);assert.match(css,/\.show-mode \.sensor-bar\{position:fixed/);assert.match(html,/Ask a grown-up before sharing a video elsewhere/);});
