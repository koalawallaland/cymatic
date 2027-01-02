import * as T from 'three';
import {createDaycareAvatar} from './avatar.mjs?v=orbit1';
import {createTracking} from '../../studio/tracking.js?v=1';
import {createOrbit,performer} from './orbit.mjs?v=1';
let orbit;
import {neutralPose} from '../../studio/rig-lab/face-solver.js?v=live4';
import {ORIGINAL,PRESETS,validateLook,loadLook,saveLook,expressionPose,mimeChoice} from './model.mjs?v=2';
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)], stage=$('stage'), ctx=stage.getContext('2d',{alpha:false});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let look=loadLook(localStorage),rig,renderer,scene,camera,ready=false;
let desiredBase='classic';try{if(localStorage.getItem('sonny-studio-base-v1')==='live')desiredBase='live';}catch{}
let base='classic', rigs=new Map(), switching=false;
let framing='body',ratio='portrait',set='roof',expression='',expressionAt=0,recorder=null,recTracks=[],chunks=[],startAt=0,takeUrl=null,recordFrame=null,framesRecorded=0,recordStoppedAt=0, mic=null,micEpoch=0,micPending=false,trackerState='off',analyser=null,audioCtx=null,audioData=null,failed=false;
let last=0,raf=0,lookTimer=0,loading=false,renderScale=.78,slowFrames=0,fastFrames=0;
const status=msg=>{$('status').textContent=msg;};
const select=(selector,key,attr)=>all(selector).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===key)));
const colors=['hair','eyes','outfit'];
all('[data-base]').forEach(b=>b.onclick=()=>switchBase(b.dataset.base));
function refreshLook(){
 for(const c of colors)$(c).value=look[c];
 $('headset').checked=look.headset;
 all('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(JSON.stringify(PRESETS[b.dataset.preset])===JSON.stringify(look))));
}
function changeLook(next){look=validateLook(next);refreshLook();clearTimeout(lookTimer);lookTimer=setTimeout(()=>{if(rig)rig.setLook(look)},45);$('saveState').textContent='Tap Save my look to keep these choices.';}
refreshLook();
all('[data-preset]').forEach(b=>b.onclick=()=>changeLook(PRESETS[b.dataset.preset]));
for(const c of colors)$(c).addEventListener('input',()=>changeLook({...look,[c]:$(c).value}));
$('headset').onchange=()=>changeLook({...look,headset:$('headset').checked});
$('save').onclick=()=>{try{localStorage.setItem('sonny-studio-base-v1',base)}catch{}$('saveState').textContent=saveLook(localStorage,look)?'Saved! This look will be here next time.':'This browser could not save the look. You can still play.';};
$('reset').onclick=()=>changeLook(ORIGINAL);
for(const id of ['look','perform'])$('tab-'+id).onclick=()=>{for(const name of ['look','perform']){$(name).hidden=name!==id;$('tab-'+name).setAttribute('aria-selected',String(name===id));}};
const tracking=createTracking((state,message)=>{
 trackerState=state;const on=!['off','error'].includes(state);
 $('camera').setAttribute('aria-pressed',String(on));
 $('camera').textContent=on?'Stop tracking':'Face + hands';
 $('recenter').disabled=!on||state==='starting';$('stageState').textContent=state==='live'?'Face tracking live':ready?'Avatar ready':'Loading avatar…';
 if(!on)$('handHint').textContent='Use your camera for face and hand tracking. No headset needed.';status(message);refreshSensors();
},performer);
$('camera').onclick=()=>tracking.active?tracking.stop():tracking.start();
$('recenter').onclick=()=>tracking.recenter();
all('[data-expression]').forEach(b=>b.onclick=()=>{if(!ready)return;if(b.dataset.expression==='tongue'&&base!=='live'){status('Choose Sonny Live to try the tongue expression.');return;}expression=b.dataset.expression;expressionAt=performance.now();status('Trying '+expression+'!');});
all('[data-frame]').forEach(b=>b.onclick=()=>{framing=b.dataset.frame;select('[data-frame]',framing,'frame');});
all('[data-ratio]').filter(b=>b.tagName==='BUTTON').forEach(b=>b.onclick=()=>{if(recorder?.state==='recording')return;ratio=b.dataset.ratio;stage.width=ratio==='portrait'?540:960;stage.height=ratio==='portrait'?960:540;$('stageWrap').dataset.ratio=ratio;select('button[data-ratio]',ratio,'ratio');});
all('[data-set]').forEach(b=>b.onclick=()=>{set=b.dataset.set;$('orbitTools').hidden=set!=='roof';select('[data-set]',set,'set');});
function show(active){document.body.classList.toggle('show-mode',active);$('exitShow').hidden=!active;$('show').setAttribute('aria-pressed',String(active));refreshSensors();(active?$('exitShow'):$('show')).focus();}
$('show').onclick=()=>show(true);$('exitShow').onclick=()=>show(false);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('show-mode'))show(false)});
async function init(){
 if(loading||ready)return;loading=true;
 try{
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:false});
  renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  scene=new T.Scene();orbit=createOrbit(scene,stage);camera=new T.OrthographicCamera(-1,1,1,-1,.01,10);
  scene.add(new T.HemisphereLight(0xfff4e9,0x8f799e,1.6));
  for(const [color,intensity,pos] of [[0xfff1e4,1.65,[2,3,4]],[0xdad9ff,.85,[-3,1.8,2]],[0xffc9dc,.80,[-2,2,-3]]]){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l);}
  rig=await createDaycareAvatar();rigs.set('classic',rig);if(!rig.studioFace?.names?.includes('eyeBlinkLeft'))throw Error('Face rig unavailable');
  rig.setLook(look);scene.add(rig.root);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;ready=false;shutdown();$('loading').hidden=false;$('loading').querySelector('p').textContent='3D paused. Reload to try again.';updateEnabled();});
  ready=true;$('stageState').textContent='Avatar ready';$('loading').hidden=true;updateEnabled();status('Ready! Style your avatar or start face tracking.');if(desiredBase==='live')void switchBase('live');
 }catch(e){console.error('Sonny studio:',e);renderer?.dispose();failed=true;$('stageState').textContent='3D unavailable';$('loading').querySelector('p').textContent='This browser could not load Sonny. Try a refresh in Safari or Chrome.';status('Camera and recording remain off.');updateEnabled();}
 finally{loading=false;}
}
async function switchBase(key){
 if(key===base||switching||!ready||recorder?.state==='recording')return;
 switching=true;all('[data-base]').forEach(b=>b.disabled=true);$('stageState').textContent='Loading new avatar…';
 try{let next=rigs.get(key);if(!next&&key==='live'){const {createRealSonny}=await import('../sonny-real.mjs?v=studio1');next=await createRealSonny({studio:true});rigs.set(key,next);}if(!next)return;scene.remove(rig.root);rig=next;rig.setLook(look);scene.add(rig.root);base=key;select('[data-base]',base,'base');status(key==='live'?'Sonny Live ready. Try the tongue button!':'Original Sonny ready.');}
 catch(e){console.error('Avatar switch',e);status('That avatar could not load. Your current one stays on stage.');}
 finally{switching=false;all('[data-base]').forEach(b=>b.disabled=false);$('stageState').textContent='Avatar ready';updateEnabled();}
}
function refreshSensors(){
 const cameraOn=!['off','error'].includes(trackerState);
 const cameraLabel=trackerState==='starting'?'Camera starting':cameraOn?'Camera on':'Camera off';
 const micLabel=micPending?'Mic awaiting permission':mic?'Mic on':'Mic off';
 const recording=recorder?.state==='recording',finalizing=!!recorder&&!recording;
 $('sensorState').textContent=cameraLabel+' · '+micLabel+' · '+(recording?'Recording':finalizing?'Finishing take':'Not recording');
 $('stopTake').hidden=!recording;$('stopSensors').disabled=!(cameraOn||micPending||mic||recorder);
}
function updateEnabled(){
 const captureSupported=!!window.MediaRecorder&&typeof stage.captureStream==='function';
 $('camera').disabled=!ready;$('show').disabled=!ready;
 $('mic').disabled=!ready||!!recorder;
 $('record').disabled=!ready||!captureSupported||micPending||!!recorder&&recorder.state!=='recording';
 if(ready&&!captureSupported)status('Recording is not supported in this browser. Show mode and face tracking still work.');
 for(const b of all('[data-expression]'))b.disabled=!ready;
 refreshSensors();
}
function ellipse(x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();}
function backdrop(w,h){
 if(set==='roof'){const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#6655ab');g.addColorStop(.43,'#b994ec');g.addColorStop(.68,'#ffd1d7');g.addColorStop(1,'#ffe7bf');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);return;}
 if(set==='green'){ctx.fillStyle='#00c946';ctx.fillRect(0,0,w,h);return;}
 const p={candy:['#ffe9f4','#d2c6fd','#f6bada'],sky:['#bfe9fa','#e5f7ff','#b3d8f3'],moon:['#241b43','#564a98','#cda8e5']}[set];
 const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,p[0]);g.addColorStop(.65,p[1]);g.addColorStop(1,p[2]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 // Original toy-room motif: a cushioned circular stage with a soft horizon.
 const halo=ctx.createRadialGradient(w*.5,h*.44,0,w*.5,h*.44,w*.61);halo.addColorStop(0,'#ffffff95');halo.addColorStop(1,'#ffffff00');ctx.fillStyle=halo;ctx.fillRect(0,0,w,h);
 for(let i=0;i<20;i++){const x=((i*167+29)%97)/97*w,y=((i*113+8)%81)/81*h*.82,r=w*(.004+(i%3)*.002);if(i%3===0){ctx.fillStyle=set==='moon'?'#ffe6b8b0':'#ffffffdb';ctx.beginPath();ctx.moveTo(x,y-r*3);ctx.lineTo(x+r*.7,y-r*.7);ctx.lineTo(x+r*3,y);ctx.lineTo(x+r*.7,y+r*.7);ctx.lineTo(x,y+r*3);ctx.lineTo(x-r*.7,y+r*.7);ctx.lineTo(x-r*3,y);ctx.lineTo(x-r*.7,y-r*.7);ctx.closePath();ctx.fill();}else ellipse(x,y,r,r,'#ffffff77');}
 if(set==='moon')ellipse(w*.76,h*.20,w*.09,w*.09,'#ffeacee8');
 if(set==='sky'){for(let i=0;i<5;i++)ellipse(w*(.13+i*.17),h*(.36+(i%2)*.05),w*.12,h*.018,'#ffffff88');}
 ellipse(w*.5,h*.88,w*.43,h*.075,set==='moon'?'#9d84ce88':'#fff9ff91');ellipse(w*.5,h*.875,w*.34,h*.055,'#ffffff48');
}
function render(now){
 raf=requestAnimationFrame(render);if(document.hidden||now-last<1000/(tracking.active||recorder?.state==='recording'?24:15))return;const renderStart=performance.now();
 const dt=Math.min(.08,Math.max(1/120,(now-last||33)/1000));last=now;
 const w=stage.width,h=stage.height;backdrop(w,h);
 if(ready&&!failed){
  let pose=tracking.active?{...tracking.pose(now)}:{...neutralPose(),smile:.12,mouthL:.12,mouthR:.12};
  let volume=0;if(analyser){analyser.getByteTimeDomainData(audioData);let energy=0;for(const b of audioData)energy+=((b-128)/128)**2;volume=Math.min(1,Math.sqrt(energy/audioData.length)*4);$('micMeter').value=volume;if(!tracking.active)pose.jaw=Math.max(pose.jaw||0,volume);}
  const t=(now-expressionAt)/1000;
  if(expression&&t<1.5){const strength=Math.min(1,t*8,(1.5-t)*5);pose=expressionPose(pose,expression,Math.max(0,strength));}
  const view=orbit(rig,now,dt,pose,set==='roof',framing==='face',w/h,reduced.matches);
  // Sonny's existing rig is normalized to 1.49 m. Keep the cat ears inside the close frame.
  const aspect=w/h,vertical=framing==='face'?Math.max(.70,.50/aspect):Math.max(1.83,.75/aspect),focus=framing==='face'?1.27:.79;
  Object.assign(camera,{left:-vertical*aspect/2,right:vertical*aspect/2,top:vertical/2,bottom:-vertical/2});camera.position.set(0,focus,3.2);camera.lookAt(0,focus,0);camera.updateProjectionMatrix();
  const rw=Math.max(1,Math.round(w*renderScale)),rh=Math.max(1,Math.round(h*renderScale));
  if(renderer.domElement.width!==rw||renderer.domElement.height!==rh)renderer.setSize(rw,rh,false);
  renderer.render(scene,view||camera);ctx.drawImage(renderer.domElement,0,0,w,h);
  const cost=performance.now()-renderStart;if(cost>52){slowFrames++;fastFrames=0;}else if(cost<17){fastFrames++;slowFrames=0;}else{slowFrames=0;fastFrames=0;}
  if(slowFrames>8&&renderScale>.51){renderScale=Math.max(.5,renderScale-.08);slowFrames=0;}else if(fastFrames>150&&renderScale<.9){renderScale=Math.min(.9,renderScale+.04);fastFrames=0;}
 }
 if(recorder?.state==='recording'){framesRecorded++;recordFrame?.();const sec=Math.floor((now-startAt)/1000);$('elapsed').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');if(sec>=180)stopRecord();}
}
async function toggleMic(){
 if(!ready||recorder)return;
 if(micPending){stopMic();status('Microphone request cancelled.');return;}
 if(mic){stopMic();status('Microphone off.');return;}
 if(!navigator.mediaDevices?.getUserMedia){status('Microphone unavailable in this browser.');return;}
 let stream;const epoch=++micEpoch;micPending=true;$('mic').textContent='Cancel mic request';$('micState').textContent='waiting';status('Waiting for microphone permission. Cancel to record silently.');updateEnabled();
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
  if(epoch!==micEpoch){stream.getTracks().forEach(t=>t.stop());return;}
  if(!stream.getAudioTracks().some(t=>t.readyState==='live'))throw Error('No live microphone');
  mic=stream;micPending=false;mic.getAudioTracks().forEach(t=>t.addEventListener('ended',onMicEnded,{once:true}));$('mic').setAttribute('aria-pressed','true');$('mic').textContent='Turn mic off';$('micState').textContent='on';status('Mic on. Your voice is included if you record.');updateEnabled();
  try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){const context=new Audio();audioCtx=context;await context.resume();if(epoch===micEpoch){analyser=context.createAnalyser();analyser.fftSize=256;audioData=new Uint8Array(analyser.fftSize);context.createMediaStreamSource(stream).connect(analyser);}}}catch{}
 }catch{stream?.getTracks().forEach(t=>t.stop());if(epoch===micEpoch){mic=null;micPending=false;$('mic').textContent='Turn mic on';$('micState').textContent='off';$('mic').setAttribute('aria-pressed','false');status('Microphone permission denied or unavailable.');}}
 finally{if(epoch===micEpoch){micPending=false;updateEnabled();}}
}
function onMicEnded(){if(recorder?.state==='recording')stopRecord();stopMic();status('Microphone disconnected.');}
function stopMic(){
 micEpoch++;micPending=false;const stream=mic;mic=null;stream?.getTracks().forEach(t=>{t.removeEventListener('ended',onMicEnded);t.stop();});audioCtx?.close().catch(()=>{});audioCtx=null;analyser=null;audioData=null;$('micMeter').value=0;$('micState').textContent='off';$('mic').textContent='Turn mic on';$('mic').setAttribute('aria-pressed','false');updateEnabled();
}
$('mic').onclick=toggleMic;
function recUI(active){all('[data-base]').forEach(b=>b.disabled=active||switching);$('record').classList.toggle('active',active);$('record').textContent=active?'■ Stop recording':'● Record a show';$('badge').hidden=!active;all('button[data-ratio]').forEach(b=>b.disabled=active);updateEnabled();}
function stopRecord(){if(recorder?.state==='recording'){try{recordStoppedAt=performance.now();recorder.stop();updateEnabled();}catch{}}}
$('stopTake').onclick=()=>{stopRecord();(document.body.classList.contains('show-mode')?$('exitShow'):$('camera')).focus();};
$('stopSensors').onclick=()=>{shutdown();status('Camera, microphone and recording stopped.');(document.body.classList.contains('show-mode')?$('exitShow'):$('camera')).focus();};
function clearTake(){if(takeUrl)URL.revokeObjectURL(takeUrl);takeUrl=null;$('playback').pause();$('playback').removeAttribute('src');$('playback').load();$('download').removeAttribute('href');$('take').hidden=true;}
$('discard').onclick=clearTake;
function record(){
 if(recorder?.state==='recording'){stopRecord();return;}if(!ready||micPending||recorder||$('record').disabled)return;
 try{
  const stream=stage.captureStream(24);const track=stream.getVideoTracks()[0];recordFrame=typeof track?.requestFrame==='function'?()=>{if(track.readyState==='live')track.requestFrame();}:null;recTracks=stream.getVideoTracks();if(mic)for(const tr of mic.getAudioTracks().filter(t=>t.readyState==='live')){const c=tr.clone();recTracks.push(c);stream.addTrack(c);}
  const mime=mimeChoice(x=>MediaRecorder.isTypeSupported(x));const r=recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);chunks=[];
  r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  r.onstop=()=>{const fps=framesRecorded/Math.max(.1,(recordStoppedAt-startAt)/1000);recordFrame=null;recTracks.forEach(t=>t.stop());recTracks=[];recorder=null;recUI(false);const blob=new Blob(chunks,{type:r.mimeType||'video/webm'});chunks=[];if(!blob.size){status('No recording was produced. Try again.');return;}clearTake();takeUrl=URL.createObjectURL(blob);$('playback').src=takeUrl;$('download').href=takeUrl;$('download').download='sonny-studio-take.'+(blob.type.includes('mp4')?'mp4':'webm');$('take').hidden=false;status(fps<8?'Take saved locally, but the picture ran slowly. Preview it before sharing.':'Take ready. Play it here or save it. Nothing was posted.');};
  r.onerror=()=>{status('Recording interrupted.');stopRecord();};
  framesRecorded=0;recordStoppedAt=0;r.start(1000);startAt=performance.now();recordFrame?.();$('elapsed').textContent='0:00';recUI(true);status(mic?'Recording avatar and voice (up to 3 minutes).':'Recording avatar only (up to 3 minutes).');
 }catch{recordFrame=null;recTracks.forEach(t=>t.stop());recTracks=[];recorder=null;recUI(false);status('Recording unavailable. Show mode still works.');}
}
$('record').onclick=record;
function shutdown(){tracking.stop();stopRecord();stopMic();recTracks.filter(t=>t.kind==='audio').forEach(t=>t.stop());refreshSensors();}
document.addEventListener('visibilitychange',()=>{if(document.hidden)shutdown();});
window.addEventListener('pagehide',()=>{shutdown();cancelAnimationFrame(raf);clearTake();});
window.addEventListener('pageshow',e=>{if(e.persisted){cancelAnimationFrame(raf);raf=requestAnimationFrame(render);}});
if(reduced.matches)expressionAt=-1000;
updateEnabled();backdrop(stage.width,stage.height);init().then(()=>{raf=requestAnimationFrame(render);});
