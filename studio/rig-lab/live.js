import {neutralPose,readFace,makeBaseline,retarget,filterPose,clamp} from './face-solver.js?v=live4';
import {createTracker} from './face-engine.js?v=live4';
import {createPace} from './pace.js?v=pace1';
import {createIdleSong} from './idle-song.js?v=song2';
import {moodFromText,reactionTo,IDLE_FACES,FACE_BUTTONS} from './moods.js?v=moods3';
// Private visit totals. Loaded on the side, so the page works the same if it can't.
const visits=import('./visits.js?v=visits1').catch(()=>null),count=e=>visits.then(v=>v?.countVisit(e));visits.then(v=>v?.countOpen());
const $=id=>document.getElementById(id),video=$('trackingVideo'),feed=$('feed'),stage=$('stage');
const setStatus=(id,msg,bad=false)=>{const el=$(id);if(el.textContent!==msg)el.textContent=msg;el.classList.toggle('bad',bad)};
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const frameCanvas=document.createElement('canvas'),frameContext=frameCanvas.getContext('2d',{alpha:false});
const sampleCanvas=document.createElement('canvas');sampleCanvas.width=16;sampleCanvas.height=12;
const sampleContext=sampleCanvas.getContext('2d',{willReadFrequently:true,alpha:false});
let lastInputAt=0,inputCount=0,lastFrameNumber=-1,lastSignature=null,recoverAt=0,recoveryCount=0,frameError='',rendererWidth=0,rendererHeight=0;
let renderReady=false;
let T,renderer,scene,camera,rig,rigKind='kt3d',rigToken=0,loadPromise=null,zoom=1,show='host';
let framedSeat=-1;let pose=neutralPose(),target=neutralPose(),rehearsal='neutral',lastRender=0,renderCount=0,applied=0,healthTime=0;
let session=0,stream=null,capturing=false,loading=false,tracker=null,worker=null,workerPending=false,backend='',frameHandle=null,lastVideoTime=-1,lastInference=0,lastFaceAt=0,lastResultAt=0,baseline=null,calibrating=false,samples=[],results=0,errors=0,lastStamp=0,startedAt=0,workerWatch=null,initCancel=null;
let sourceStream=null,sourceToken=0;
const metrics=[['blinkL','Left eyelid'],['blinkR','Right eyelid'],['jaw','Mouth'],['smile','Smile'],['brow','Brows'],['yaw','Head turn'],['pitch','Head pitch'],['roll','Head tilt'],['gazeX','Eye gaze']];
for(const [key,label] of metrics){let row=document.createElement('div');row.className='meter';row.innerHTML='<span>'+label+'</span><div class="track"><i></i></div><output>0</output>';row.dataset.key=key;$('meters').append(row);}
function displayState(label,live=false,bad=false){$('topState').textContent=label;$('topState').classList.toggle('live',live);$('topState').classList.toggle('bad',bad);$('nameplate').textContent=(rigKind==='koala'?'KOALA ♡':'KT ♡')+' · '+label}
const rigName=k=>k==='koala'?'Koala':k==='kt3d'?'KT 3D':'KT';
// Keep it smooth: pace.js decides how sharply and how often to draw KT. Nothing is drawn while she's off screen.
const pace=createPace();let slowT=0,slowN=0,onScreen=true,skip=false;
// A fast screen asks for a drawing every refresh: 480 a second on KT's 480 Hz monitor. She needs 60, and 30 while she
// talks, because Haru makes her voice on the same Mac's GPU and stutters when the page takes it (KT, 19 Dec).
const DRAW_FPS=60,TALK_FPS=30;let lastTick=0;
new IntersectionObserver(e=>{onScreen=e.at(-1).isIntersecting;slowT=slowN=0}).observe(stage);
function watchSpeed(dt){
  if(document.hidden||dt>.09&&!slowN)return;slowT+=dt;slowN++;if(slowT<2.5)return;const fps=slowN/slowT;slowT=slowN=0;
  if(pace.read(fps)){rendererWidth=0;resize()}
}
function resize(){
  if(!renderer||!camera)return;
  const el=$('avatarWrap'),bounds=el.getBoundingClientRect(),w=Math.max(1,Math.round(bounds.width)),h=Math.max(1,Math.round(bounds.height));
  // Explicit CSS size and viewport in physical pixels. Avoid intrinsic canvas size widening the mobile grid.
  if(w!==rendererWidth||h!==rendererHeight){rendererWidth=w;rendererHeight=h;renderer.setPixelRatio(Math.min(devicePixelRatio||1,isIOS?2:1.5)*pace.sharp);renderer.setSize(w,h,true);camera.aspect=w/h;camera.updateProjectionMatrix();}
  frameRig();
}
function frameRig(){if(!camera||!rig)return;
  // Watching her play: a close webcam-style shot, so her face reads in the narrow column.
  const seat=rig.seat||0;framedSeat=seat;rig.desk?.setBackdrop(show==='host'&&!stage.classList.contains('has-feed'));
  if(stage.classList.contains('playing')&&seat){const h=Math.max(.72,.62/camera.aspect),y=rig.seatedFaceY+.42*(1-seat)-h*(h>.9?.23:.08);camera.position.set(0,y+.05,h/.592);camera.lookAt(0,y,0);return}
  if(stage.classList.contains('playing')){const k=rig.kind==='kt3d'?rig.height/1.9:1,y=rig.kind==='kt3d'?rig.faceY:(rig.root.getObjectByName('koala-head')?.position.y??1.48),h=Math.max(.72,.6/camera.aspect)*k;camera.position.set(0,y-h*.1,h/.592);camera.lookAt(0,y-h*.1,0);return}
  if(rig.kind==='kt3d'){const narrow=camera.aspect<1.5,focus=rig.faceY-(narrow?.36:.42)*rig.height/1.9,distance=2.9*rig.height/1.9*Math.max(1,1.15/camera.aspect)/zoom;
    // At her desk the camera comes in closer and looks slightly down on the desk top.
    const far=2.1*Math.max(1,1.02/camera.aspect)/zoom,mix=(a,b)=>a+(b-a)*seat;
    camera.position.set(0,mix(focus+.02,1.05+.138*Math.min(far,2.2)),mix(distance,far));camera.lookAt(0,mix(focus,1.05),0);return}
  const head=rig.root.getObjectByName(rigKind==='kt'?'KT-head':'koala-head'),y=head?.position.y??1.48;
  const focus=rigKind==='kt'?y-.105:y-.035;
  const distance=(rigKind==='kt'?1.92:1.65)*Math.max(1,1.15/camera.aspect)/zoom;
  camera.position.set(0,focus+.015,distance);camera.lookAt(0,focus,.02);
}
async function prepareRenderer(){
  if(loadPromise)return loadPromise;
  loadPromise=(async()=>{
    if(renderer){try{renderer.dispose()}catch{}}
    T=await import('three');
    rendererWidth=rendererHeight=0;renderer=new T.WebGLRenderer({canvas:$('avatarCanvas'),alpha:true,antialias:true,powerPreference:'high-performance'});
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.setClearColor(0,0);scene=new T.Scene();
    camera=new T.PerspectiveCamera(33,1,.01,50);
    scene.add(new T.HemisphereLight(0xffeaff,0xaca0bd,2.15));
    const light=new T.DirectionalLight(0xfff1ea,2.15);light.position.set(2,3,4);scene.add(light);
    const fill=new T.DirectionalLight(0xd9d8ff,1.15);fill.position.set(-3,1.5,1);scene.add(fill);
    const rim=new T.DirectionalLight(0xffd1ed,1.2);rim.position.set(-2,2,-3);scene.add(rim);
    resize();return import('../../mall-world/review-engine/dream-models.js?v=live5');
  })();try{return await loadPromise}catch(e){loadPromise=null;throw e}
}
function disposeRig(old){
  if(!old)return;scene.remove(old.root);
  const g=new Set(),m=new Set(),textures=new Set();old.root.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)for(const x of [o.material].flat()){m.add(x);for(const k of ['map','bumpMap','normalMap'])if(x[k])textures.add(x[k]);}});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());textures.forEach(x=>x.dispose());old.skeleton?.dispose();
}
function rigFailure(e){renderReady=false;$('fallback').hidden=false;$('fallbackTitle').textContent='3D avatar unavailable';$('fallbackText').textContent='The picture is only a reference. Retry 3D or open this page in Safari / Chrome with WebGL enabled.';$('retryRig').hidden=false;setStatus('rigStatus','Renderer error: '+String(e.message||e).slice(0,160),true);$('avatarCanvas').style.visibility='hidden';}
async function openRig(kind){
  const token=++rigToken;setStatus('rigStatus','Loading '+kind.toUpperCase()+'…');$('retryRig').hidden=true;try{
    const {createKTRig,createKoalaRig}=await prepareRenderer();if(token!==rigToken)return;
    let next;if(kind==='kt3d'){setStatus('rigStatus','Loading KT 3D model (6 MB)…');const {loadKTModel}=await import('./kt-model.js?v=night3');next=await loadKTModel();if(token!==rigToken){disposeRig(next);return}}
    else next=kind==='kt'?createKTRig():createKoalaRig();next.root.updateMatrixWorld(true);
    disposeRig(rig);rig=next;rigKind=kind;scene.add(rig.root);resize();rig.update(pose);renderer.render(scene,camera);renderCount=0;applied=0;
    renderReady=true;$('avatarCanvas').style.visibility='visible';$('fallback').hidden=true;
    $('stageTitle').textContent=rigName(kind)+' · Live stage';
    for(const id of ['kt3d','koala'])$(id).setAttribute('aria-pressed',String(kind===id));
    $('reactions').hidden=kind!=='kt3d';stage.classList.toggle('kt3d',kind==='kt3d');
    setStatus('rigStatus',kind==='kt3d'?'KT 3D · at her desk · she looks where you point':rigName(kind)+' · actual Mall World 3D rig');
    if(capturing)displayState(baseline&&performance.now()-lastFaceAt<500?'LIVE FACE':'CALIBRATING',!!baseline&&performance.now()-lastFaceAt<500);else if(!loading&&$('topState').textContent!=='CAMERA ERROR')displayState('ON STAGE');
  }catch(e){if(token===rigToken)rigFailure(e)}
}
$('kt3d').onclick=()=>openRig('kt3d');$('koala').onclick=()=>openRig('koala');$('retryRig').onclick=()=>openRig(rigKind);
$('avatarCanvas').addEventListener('webglcontextlost',e=>{e.preventDefault();rigFailure(Error('WebGL context lost'));});
$('avatarCanvas').addEventListener('webglcontextrestored',()=>openRig(rigKind));
new ResizeObserver(resize).observe($('avatarWrap'));window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);
$('zoom').oninput=()=>{zoom=+$('zoom').value/100;$('zoomVal').textContent=$('zoom').value+'%';frameRig()};$('smooth').oninput=()=>$('smoothVal').textContent=$('smooth').value+'%';
// Visitors: with the camera off, KT looks toward the pointer (or a finger) over the stage.
let look={x:0,y:0,at:0};
stage.addEventListener('pointermove',e=>{const b=stage.getBoundingClientRect();look={x:clamp((e.clientX-b.left)/b.width*2-1,-1,1),y:clamp((e.clientY-b.top)/b.height*2-1,-1,1),at:performance.now()}});
stage.addEventListener('pointerleave',()=>{look.at=0});
function doReact(name){if(!rig?.react||!renderReady)return;const done=rig.react(name);faceOn({wave:'hi_chat',hop:'victory',twirl:'laugh',walk:'happy',run:'victory'}[done],2.4);setStatus('rigStatus','KT · '+({wave:'waves hi',hop:rig.desk?'cheers':'hops',twirl:rig.desk?'spins her chair':'twirls',walk:'gets up for a walk',run:'gets up for a run'}[done]||done)+' ♡')}
stage.addEventListener('click',e=>{if(watching||e.target.closest('button'))return;doReact()});
$('reactions').querySelectorAll('button').forEach(b=>b.onclick=()=>doReact(b.dataset.react));
function rehearsalPose(t){const p=neutralPose(),w=Math.sin(t/700);
  if(rehearsal==='neutral'&&look.at&&performance.now()-look.at<4000){const fade=clamp(1-(performance.now()-look.at-2500)/1500);p.yaw=look.x*.55*fade;p.pitch=-look.y*.3*fade;p.gazeX=look.x*.8*fade;p.leanX=look.x*.25*fade;return p}if(rehearsal==='wink'){p.blinkL=.99;p.smile=.5}else if(rehearsal==='talk'){p.jaw=.2+Math.abs(Math.sin(t/140))*.75;p.pucker=.25*Math.max(0,w)}else if(rehearsal==='turn'){p.yaw=w*.49;p.pitch=Math.cos(t/940)*.25;p.roll=w*.22;p.gazeX=w*.75}else if(rehearsal==='smile'){p.smile=p.mouthL=p.mouthR=.95;p.brow=p.browL=p.browR=.6;p.jaw=.15}return p}
$('poses').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(capturing||loading)return;rehearsal=b.dataset.pose;$('poses').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));displayState(rehearsal==='neutral'?'STANDBY':'RIG TEST')});
function setButtons(on){$('start').disabled=on;$('stageStart').hidden=on;$('stop').disabled=!on;$('camera').disabled=on;$('calibrate').disabled=!capturing;$('poses').querySelectorAll('button').forEach(x=>x.disabled=on)}
function closeTracker(){clearTimeout(workerWatch);workerWatch=null;initCancel?.();initCancel=null;worker?.terminate();worker=null;workerPending=false;try{tracker?.close()}catch{}tracker=null}
function stopFace(msg='Camera off. Tap Start face tracking.',bad=false){
  ++session;capturing=loading=false;closeTracker();
  if(frameHandle!==null){clearTimeout(frameHandle);frameHandle=null}
  const old=stream;stream=null;old?.getTracks().forEach(t=>t.stop());video.pause();video.srcObject=null;
  $('cameraMonitor').classList.remove('active');$('resumeVideo').hidden=true;$('cameraDetail').textContent='Camera off';
  lastInputAt=0;inputCount=0;lastFrameNumber=-1;lastSignature=null;recoverAt=0;recoveryCount=0;frameError='';applied=0;
  target=neutralPose();pose=neutralPose();baseline=null;samples=[];calibrating=false;lastFaceAt=lastResultAt=0;lastVideoTime=-1;lastInference=0;results=0;backend='';errors=0;rehearsal='neutral';
  $('poses').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.pose==='neutral')));
  setButtons(false);displayState(bad?'CAMERA ERROR':'ON STAGE',false,bad);setStatus('trackStatus',msg,bad);
}
async function refreshDevices(){
  try{
    const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId);
    const face=$('camera'),work=$('workCamera'),old=face.value,old2=work.value,used=stream?.getVideoTracks()[0]?.getSettings().deviceId;
    face.replaceChildren(new Option('Front / default camera',''));work.replaceChildren(new Option('Select separate hands camera',''));
    for(const [i,d] of devices.entries()){face.add(new Option(d.label||'Camera '+(i+1),d.deviceId));if(d.deviceId!==used)work.add(new Option(d.label||'Camera '+(i+1),d.deviceId))}
    if([...face.options].some(o=>o.value===old))face.value=old;
    if([...work.options].some(o=>o.value===old2))work.value=old2;
  }catch{}
}
function recenter(){baseline=null;samples=[];calibrating=true;target=neutralPose();setStatus('trackStatus','Look straight ahead with relaxed eyes and mouth…');displayState('CALIBRATING');}
function acceptFace(face,timestamp){
  lastResultAt=performance.now();results++;errors=0;
  if(!face){if(lastResultAt-lastFaceAt>350){target=neutralPose();displayState('NO FACE');setStatus('trackStatus','Face not found. Face the camera in even light.');}return}
  lastFaceAt=lastResultAt;
  if(!baseline){samples.push(face);if(samples.length<9){if(!calibrating)recenter();return}baseline=makeBaseline(samples);calibrating=false;samples=[];}
  target=retarget(face,baseline);
  if(renderReady){displayState('LIVE FACE',true);setStatus('trackStatus','Live · your face drives '+rigName(rigKind)+(rigKind==='kt3d'?' (head and body; her face shapes come later).':'.'))}
  else{displayState('TRACKER ONLY',false,true);setStatus('trackStatus','Face detected, but 3D rig is unavailable. Retry 3D.',true);}
}
function startWorker(token){
  return new Promise((resolve,reject)=>{
    let ready=false;let w;try{w=new Worker(new URL('./face-worker.js?v=live4',import.meta.url),{type:'module'});worker=w}catch(e){reject(e);return}
    const timer=setTimeout(()=>fail(Error('Worker startup timeout')),10000);
    function fail(e){clearTimeout(timer);if(worker===w){w.terminate();worker=null;workerPending=false}if(!ready){initCancel=null;reject(e)}else if(capturing&&token===session){fallbackTracking(token,String(e.message||e))}}
    initCancel=()=>{clearTimeout(timer);reject(Error('Cancelled'))};
    w.onerror=e=>fail(Error(e.message||'Worker unavailable'));
    w.onmessage=({data})=>{
      if(token!==session)return;
      if(data.type==='ready'){clearTimeout(timer);ready=true;initCancel=null;backend='WORKER CPU';resolve();return}
      if(data.type==='error'){fail(Error(data.message));return}
      if(data.type==='result'){clearTimeout(workerWatch);workerPending=false;acceptFace(data.face,data.timestamp)}
    };
    w.postMessage({type:'init'});
  });
}
async function mainTracker(token,preferGPU=true){
  const delegates=preferGPU?['GPU','CPU']:['CPU'];let last;
  for(const d of delegates){
    try{const tr=await createTracker(d);if(token!==session){tr.close();throw Error('Cancelled')}tracker=tr;backend=d+' / MAIN';return}
    catch(e){last=e;if(token!==session)throw e}
  }
  throw last;
}
async function fallbackTracking(token,reason,preferGPU=true){
  if(token!==session||loading)return;
  capturing=false;loading=true;clearTimeout(frameHandle);frameHandle=null;closeTracker();target=neutralPose();setStatus('trackStatus','Switching tracking engine for this browser…');
  try{await mainTracker(token,preferGPU);if(token!==session)return;loading=false;capturing=true;lastVideoTime=-1;lastFrameNumber=-1;lastSignature=null;lastInputAt=0;startedAt=performance.now();errors=0;setButtons(true);scheduleFrame(token)}
  catch(e){if(token===session)stopFace('Tracking engine unavailable: '+String(e.message||reason).slice(0,130),true)}
}
// Do not depend on requestVideoFrameCallback: iOS WebKit may never deliver it
// for an offscreen or uncomposited camera. Poll independently, dedupe real input,
// then send a copied canvas frame through MediaPipe (avoids video texture bugs).
function scheduleFrame(token){
  if(!capturing||token!==session||frameHandle!==null)return;
  frameHandle=setTimeout(()=>{
    frameHandle=null;if(token!==session||!capturing)return;
    frame(performance.now(),token).catch(e=>{frameError=String(e.message||e)});scheduleFrame(token);
  },isIOS?48:32);
}
function frameNumber(){
  try{const q=video.getVideoPlaybackQuality?.();if(q?.totalVideoFrames>0)return q.totalVideoFrames}catch{}
  return (video.webkitDecodedFrameCount>0)?video.webkitDecodedFrameCount:-1;
}
function pixelSignature(){
  sampleContext.drawImage(frameCanvas,0,0,16,12);const d=sampleContext.getImageData(0,0,16,12).data;
  let hash=2166136261;for(let i=0;i<d.length;i+=4){hash=Math.imul(hash^d[i],16777619);hash=Math.imul(hash^d[i+1],16777619);hash=Math.imul(hash^d[i+2],16777619)}
  return hash>>>0;
}
async function frame(t,token){
  const track=stream?.getVideoTracks()[0];
  if(!track||track.readyState!=='live'||track.muted||video.readyState<2||!video.videoWidth||!video.videoHeight||video.paused||t-lastInference<29||workerPending)return;
  const vt=video.currentTime,fn=frameNumber(),clockMoved=Number.isFinite(vt)&&vt!==lastVideoTime,counterMoved=fn>=0&&fn!==lastFrameNumber;
  const scale=Math.min(1,(isIOS?480:640)/Math.max(video.videoWidth,video.videoHeight)),w=Math.max(2,Math.round(video.videoWidth*scale)),h=Math.max(2,Math.round(video.videoHeight*scale));
  if(frameCanvas.width!==w||frameCanvas.height!==h){frameCanvas.width=w;frameCanvas.height=h;lastSignature=null}
  try{frameContext.drawImage(video,0,0,w,h)}catch(e){frameError='Camera frame copy: '+String(e.message||e);return}
  // Some live-stream implementations report a constant currentTime/frame count.
  // Check actual pixels in that case; never manufacture advancing frames.
  let sig;try{sig=pixelSignature()}catch(e){frameError='Camera pixels unavailable: '+String(e.message||e);return}
  const pixelMoved=lastSignature!==sig;
  if(!clockMoved&&!counterMoved&&!pixelMoved)return;
  lastSignature=sig;lastVideoTime=vt;lastFrameNumber=fn;lastInference=t;lastInputAt=performance.now();inputCount++;frameError='';$('resumeVideo').hidden=true;
  const stamp=Math.max(lastStamp+1,Math.round(performance.now()));lastStamp=stamp;
  if(worker){
    const wk=worker;workerPending=true;
    try{
      const bitmap=await createImageBitmap(frameCanvas);
      if(token!==session||wk!==worker){bitmap.close();return}
      workerWatch=setTimeout(()=>{if(token===session&&worker===wk)fallbackTracking(token,'Worker frame timeout')},2400);
      wk.postMessage({type:'frame',bitmap,timestamp:stamp},[bitmap]);
    }catch(e){if(token===session&&wk===worker)fallbackTracking(token,e.message)}
  }else if(tracker){
    try{const r=tracker.detectForVideo(frameCanvas,stamp);acceptFace(readFace(r,w/h),stamp)}
    catch(e){frameError='Inference: '+String(e.message||e);if(++errors>=3){if(backend.startsWith('GPU'))fallbackTracking(token,e.message,false);else stopFace('Face engine interrupted. Restart tracking. '+String(e.message).slice(0,70),true)}}
  }
}
function resumeCapture(){
  if(!stream||!capturing)return;
  const saved=stream;recoverAt=performance.now();recoveryCount++;
  video.muted=true;video.playsInline=true;
  // Reattach the existing stream once if the browser stalled its playback.
  if(recoveryCount>1){video.pause();video.srcObject=null;video.srcObject=saved;lastVideoTime=-1;lastFrameNumber=-1;lastSignature=null;}
  video.play().catch(e=>{frameError='Playback blocked: '+String(e.message||e);$('resumeVideo').hidden=false});
}
$('resumeVideo').onclick=()=>startFace();
async function startFace(){
  if(!navigator.mediaDevices?.getUserMedia){displayState('CAMERA ERROR',false,true);setStatus('trackStatus','Camera access is unavailable in this browser. Open the link directly in Safari and try again.',true);return}
  stopFace();const token=session;loading=true;setButtons(true);displayState('PERMISSION');setStatus('trackStatus','Allow the front camera.');
  try{
    const id=$('camera').value;
    const s=await navigator.mediaDevices.getUserMedia({video:{...(id?{deviceId:{exact:id}}:{facingMode:{ideal:'user'}}),width:{ideal:640},height:{ideal:480},frameRate:{ideal:30,max:30}},audio:false});
    if(token!==session){s.getTracks().forEach(t=>t.stop());return;}
    stream=s;$('cameraMonitor').classList.add('active');
    video.muted=true;video.defaultMuted=true;video.playsInline=true;video.autoplay=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');
    video.srcObject=s;await video.play();if(token!==session)return;
    if(isIOS&&!document.fullscreenElement&&!stage.classList.contains('theater')){$('cameraMonitor').scrollIntoView({block:'nearest',behavior:'auto'});}
    s.getVideoTracks()[0].addEventListener('ended',()=>{if(token===session)stopFace('Face camera disconnected.',true)},{once:true});
    setStatus('trackStatus','Loading MediaPipe face tracking…');displayState('LOADING TRACKER');refreshDevices();
    try{if(!isIOS&&typeof Worker!=='undefined'&&typeof createImageBitmap==='function'&&typeof OffscreenCanvas!=='undefined')await startWorker(token);else throw Error('Worker unsupported')}
    catch(e){if(token!==session)return;await mainTracker(token)}
    if(token!==session)return;loading=false;capturing=true;startedAt=performance.now();recoverAt=startedAt;recenter();setButtons(true);scheduleFrame(token);
  }catch(e){if(token===session)stopFace('Unable to start: '+(e.name==='NotAllowedError'?'camera permission denied. Allow camera access in browser settings.':String(e.message||e).slice(0,140)),true)}
}
$('start').onclick=startFace;
// The stage chip leads visitors to Talk to KT; face tracking lives under Studio tools.
$('stageStart').onclick=()=>{if(document.fullscreenElement||stage.classList.contains('theater'))exitStage();$('talk').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});($('talkConsent').checked?$('talkStart'):$('talkConsent')).focus({preventScroll:true})};$('stop').onclick=()=>stopFace();$('calibrate').onclick=()=>{if(capturing)recenter()};
navigator.mediaDevices?.addEventListener?.('devicechange',refreshDevices);refreshDevices();
function tick(t){
  requestAnimationFrame(tick);const talking=!!talk?.active;if(t-lastTick<1000/(talking?TALK_FPS:DRAW_FPS)-3)return;lastTick=t;
  const dt=Math.min(.1,(t-(lastRender||t-16))/1000);lastRender=t;
  if(capturing){
    const now=performance.now(),sinceInput=now-Math.max(lastInputAt,startedAt);
    if(now-Math.max(lastFaceAt,startedAt)>500)target=neutralPose();
    if(sinceInput>2000){
      const track=stream?.getVideoTracks()[0];displayState(track?.muted?'CAMERA MUTED':'CAMERA STALLED',false,true);
      setStatus('trackStatus',track?.muted?'Browser has muted the camera. Check camera permission.':'Camera has not delivered frames. Trying to resume playback…',true);
      if(now-recoverAt>2200&&recoveryCount<2)resumeCapture();
      if(recoveryCount>=2&&now-recoverAt>2200){$('resumeVideo').hidden=false;setStatus('trackStatus','No camera frames received. Tap Reconnect beside the camera preview.',true);}
    } else if(now-Math.max(lastResultAt,startedAt)>2500&&inputCount>0){
      displayState('ENGINE WAIT',false,true);setStatus('trackStatus','Camera frames received; waiting for face inference.',true);
    }
  }
  if(!capturing&&!loading)target=rehearsalPose(t);
  if(watching&&!capturing&&!loading)target=watchPose(t);
  if(voice){const v=voice.level();if(v>target.jaw)target.jaw=v}
  hum.tick();if(hum.singing)Object.assign(target,humPose(t,target));else if(performance.now()<caughtUntil&&!rig?.face)for(const k in MOODS.shy)target[k]+=MOODS.shy[k];
  idleFace(t,talking);
  filterPose(pose,target,dt,+$('smooth').value/100);
  // Beside a game she needs only half the frames: the game gets the rest of the phone.
  skip=!skip;const draw=onScreen&&!((pace.half||watching)&&skip);if(onScreen&&renderReady&&!talking)watchSpeed(dt);
  if(draw&&renderReady&&rig&&renderer&&!renderer.getContext().isContextLost()){
    try{rig.update(pose);if((rig.seat||0)!==framedSeat)frameRig();renderer.render(scene,camera);renderCount++;if(capturing&&baseline&&performance.now()-lastFaceAt<500)applied++}
    catch(e){rigFailure(e);disposeRig(rig);rig=null}
  }
  if(t-healthTime>850){
    const elapsed=Math.max(.85,(t-healthTime)/1000);healthTime=t;
    $('health').textContent=(renderReady?'3D ✓ ':'3D unavailable · ')+(capturing?backend+' · '+Math.round(results/elapsed)+' tracking fps · '+inputCount+' camera frames · '+applied+' applied':'Camera off · '+Math.round(renderCount/elapsed)+' render fps');
    if(stream){const tr=stream.getVideoTracks()[0];$('cameraDetail').textContent=(video.videoWidth?video.videoWidth+' × '+video.videoHeight:'Waiting for video')+' · '+inputCount+' frames · '+(tr?.muted?'muted':video.paused?'paused':'playing')+(frameError?' · '+frameError.slice(0,100):'');}
    results=0;renderCount=0;
    for(const row of $('meters').children){const k=row.dataset.key,v=renderReady?clamp(Math.abs(pose[k])/(k==='yaw'||k==='pitch'||k==='roll'?.65:1)):0;row.querySelector('i').style.width=(v*100).toFixed(0)+'%';row.querySelector('output').textContent=Math.round(v*100)}
  }
}
// ---- She sings to herself when nobody needs her (KT, 18 Dec). Any tap or key and she stops, a little shy.
// ?sing starts her 3 seconds after the first tap, for checking on a phone.
let caughtUntil=0;
const alone=()=>renderReady&&rigKind==='kt3d'&&(rig?.seat||0)>.98&&onScreen&&!document.hidden&&show==='host'&&!stage.classList.contains('has-feed')&&!capturing&&!loading&&rehearsal==='neutral'&&!watching&&!talk?.active;
const hum=createIdleSong({free:alone,first:new URLSearchParams(location.search).has('sing')?3:undefined,onChange:on=>{
  if(on){displayState('SINGING');setStatus('rigStatus','KT · singing to herself ♪')}
  else if($('topState').textContent==='SINGING'){displayState('ON STAGE');setStatus('rigStatus','KT 3D · at her desk · she looks where you point')}}});
function humPose(t,now){
  // Eyes closed the way you do when you think you're alone, with a look up now and then; a slow sway, chin up a touch.
  const s=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1,sway=Math.sin(t/1150),lift=hum.level(),shut=Math.sin(t/1700)>-.72?.96:0;
  return {jaw:lift,roll:now.roll+sway*.085*s,yaw:now.yaw+Math.sin(t/2300)*.07*s,pitch:now.pitch+.03+lift*.07,leanX:now.leanX+sway*.22*s,blinkL:shut,blinkR:shut,brow:.3,browL:.3,browR:.3,smile:.25,mouthL:.25,mouthR:.25};
}
const humBack=e=>{hum.touch();if(hum.singing&&!e.target.closest?.('#hum')){hum.hush();caughtUntil=performance.now()+1600;faceOn('fluster',1.8)}};
for(const e of ['pointerdown','keydown'])addEventListener(e,humBack,{capture:true});
for(const e of ['pointerup','click','keydown'])addEventListener(e,v=>{if(v.isTrusted)hum.unlock()},{capture:true});   // the page taps its own Wave button as a hello; that isn't a visitor
for(const e of ['pointermove','wheel','scroll'])addEventListener(e,()=>hum.touch(),{capture:true,passive:true});
function humButton(){$('hum').setAttribute('aria-pressed',String(hum.on));$('hum').title=hum.on?'KT sings when it\'s quiet. Tap to turn her singing off':'Singing is off. Tap to turn it on'}
$('hum').onclick=()=>{hum.on=!hum.on;humButton()};humButton();
requestAnimationFrame(tick);openRig('kt3d');
const shows={host:'CYMATIC / LIVE',game:'CYMATIC / GAME NIGHT',makers:'CYMATIC / MAKERSPACE',afterhours:'AFTER HOURS / SIGNAL IN THE NIGHT',crynet:'CRYNET / TECHNOLOGY BRIEFING'};
function stopFeed(){
  ++sourceToken;const s=sourceStream;sourceStream=null;s?.getTracks().forEach(t=>t.stop());feed.pause();feed.srcObject=null;feed.hidden=true;stage.classList.remove('has-feed');$('feedControls').hidden=true;setStatus('feedStatus','');resize();
}
function switchShow(next){if(next!==show)stopFeed();show=next;stage.dataset.show=next;frameRig();$('showTitle').textContent=shows[next];$('gameControls').hidden=next!=='game';$('makersControls').hidden=next!=='makers';$('newsControls').hidden=!['afterhours','crynet'].includes(next);$('presets').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.show===next)));refreshDevices();}
$('presets').querySelectorAll('button').forEach(b=>b.onclick=()=>switchShow(b.dataset.show));
async function startSource(kind){
  if(kind==='screen'&&!navigator.mediaDevices?.getDisplayMedia){setStatus('feedStatus','Window sharing is unavailable here. Use desktop Chrome or Safari with screen-share support.',true);return}
  const id=$('workCamera').value;
  if(kind==='camera'&&!id){setStatus('feedStatus','Choose a separate workbench camera. Connect it before starting.',true);return}
  if(kind==='camera'&&!navigator.mediaDevices?.getUserMedia){setStatus('feedStatus','Camera unavailable in this browser.',true);return}
  if(kind==='camera'&&id===stream?.getVideoTracks()[0]?.getSettings().deviceId){setStatus('feedStatus','That is the face camera. Choose a different one for your hands.',true);return}
  stopFeed();const token=sourceToken;try{
    const s=kind==='screen'?await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:30}},audio:false}):await navigator.mediaDevices.getUserMedia({video:{deviceId:{exact:id},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:30}},audio:false});
    if(token!==sourceToken){s.getTracks().forEach(t=>t.stop());return;}
    sourceStream=s;feed.srcObject=s;feed.hidden=false;stage.classList.add('has-feed');await feed.play();if(token!==sourceToken)return;
    $('feedControls').hidden=false;setStatus('feedStatus',kind==='screen'?'Game/window feed active.':'Workbench camera active.');s.getVideoTracks()[0].addEventListener('ended',()=>{if(token===sourceToken)stopFeed()},{once:true});resize();
  }catch(e){if(token===sourceToken){stopFeed();setStatus('feedStatus','Could not connect: '+String(e.message||e).slice(0,125),true)}}
}
$('share').onclick=()=>$('shareNews').onclick();$('shareNews').onclick=()=>startSource('screen');$('startHands').onclick=()=>startSource('camera');$('stopFeed').onclick=stopFeed;
$('theater').onclick=async()=>{if(stage.requestFullscreen){try{await stage.requestFullscreen();resize();return}catch{}}stage.classList.add('theater');resize()};
function exitStage(){if(document.fullscreenElement)document.exitFullscreen();stage.classList.remove('theater');resize()}
$('exitTheater').onclick=exitStage;document.addEventListener('fullscreenchange',resize);document.addEventListener('keydown',e=>{if(e.key==='Escape')exitStage()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&capturing){video.play().catch(()=>{});scheduleFrame(session)}});window.addEventListener('pagehide',()=>{stopFace();stopFeed()});



// ---- Talk to KT (Haru voice, via KT's bridge). Loaded on demand.
let voice=null,talk=null,haruURL='';
const captionEl=$('caption');let captionTimer=0;
// Always ends on her newest words: whole words drop off the front until it fits the box.
let captionWords='';
function showCaption(t){captionEl.hidden=false;captionWords=((captionEl.dataset.live==='1'?captionWords:'')+t).slice(-400);captionEl.dataset.live='1';
  const w=captionWords.trim().split(/\s+/);captionEl.textContent=w.join(' ');let cut=false;
  while(w.length>1&&captionEl.scrollHeight>captionEl.clientHeight+1){w.shift();cut=true;captionEl.textContent='… '+w.join(' ')}
  if(cut)captionWords=w.join(' ')+(/\s$/.test(captionWords)?' ':'');
  clearTimeout(captionTimer);captionTimer=setTimeout(()=>{captionEl.dataset.live='';captionEl.hidden=true;captionEl.textContent=''},3500)}
import('./learn.js?v=learn2').then(({createLearn})=>createLearn($('learnView'),{onCorrect:()=>doReact('hop'),onComplete:()=>doReact('twirl')})).catch(e=>console.warn('lessons unavailable',e));
let oracle=null;
async function getOracle(){if(!oracle){const {createOracle}=await import('./oracle.js?v=oracle1');oracle=createOracle($('oracleView'),{onDraw:k=>doReact(k==='tarot'?'twirl':'hop')})}return oracle}
$('pullTarot').onclick=async()=>(await getOracle()).tarot();
$('castIching').onclick=async()=>(await getOracle()).iching();
function showDraws(d){getOracle().then(o=>o.setKTDraw(d));const el=$('talkDraws');el.hidden=false;el.textContent='KT\'s draw for you · Tarot: '+d.tarot.join(' / ')+' · I Ching: '+d.iching+' · Ask her for a reading, a science lesson or the news, or tap Pull tarot / Cast I Ching to see it.'}
$('typeForm').onsubmit=e=>{e.preventDefault();const t=$('typeText').value.trim();if(t&&talk?.say(t)){const r=reactionTo(t);faceOn(r.name,r.secs,r.strength);$('typeText').value='';captionEl.dataset.live='';showCaption('You: '+t+'  ')}};
const ORD=['','You\'re next','You\'re 2nd in line','You\'re 3rd in line'],pageTitle=document.title;let lineWait=()=>'',lineNow=null;
// Waiting in line: your place, the longest it could take, and what happens next.
function queueWords(m){if(!m.place)return 'It\'s your turn! KT is getting ready…';const p=ORD[m.place]||`You're ${m.place}th in line`;return m.testing&&m.place===1?`${p}! KT will be right with you.`:`${p}, ${lineWait(m.wait)}. Keep this page open and KT will say hi. She can't hear you yet.`}
function showLine(l){lineNow=l;const el=$('talkLine'),n=l?.waiting||0,on=!!(l&&(l.talking||n));el.hidden=!on;if(on)el.textContent=`KT is chatting with someone${n?`, and ${n} ${n===1?'person is':'people are'} waiting`:''}. ${$('talkConsent').checked?'Tap':'Tick the recording box, then tap'} Talk to KT to get in line (${lineWait(l.wait)}).`}
function talkUI(s,m){
  if(s==='closed'&&m?.waiting){s='error';m={message:'You lost your place in line because the connection dropped. Tap to join again.'}}
  const inLine=s==='queue';if(s!=='closed')document.title=inLine?(m.place?`#${m.place} in line · KT Live`:'KT is ready for you! · KT Live'):pageTitle;
  $('talkStop').textContent=inLine?'Leave the line':'End chat';if(inLine||s==='live')$('talkLine').hidden=true;
  // What you agreed to when you joined holds until the chat is over.
  $('talkConsent').disabled=s==='connecting'||s==='live'||inLine;$('libraryMode').disabled=s==='connecting'||inLine;
  const on=s==='live'||s==='connecting'||inLine;watchButtons(on);
  $('typeForm').hidden=!(s==='live'&&$('libraryMode').checked);if(s==='live'&&$('libraryMode').checked)$('typeText').focus();$('talkStart').hidden=on;$('talkStop').hidden=!on;$('myTurn').hidden=s!=='live';
  const msg={connecting:'Connecting to KT…',queue:inLine?queueWords(m):'',live:$('libraryMode').checked?'Library mode: type below and KT answers out loud.':'You\'re live with KT. Just talk!',busy:'KT is busy with other visitors. Try again in a few minutes.',ended:m?.reason==='time limit'?'Time\'s up! Thanks for visiting KT.':m?.reason==='left'?'You left the line. Come back any time!':m?.reason==='quiet'?'KT couldn\'t hear anyone, so she went to see the next person in line. Tap to come back.':'Chat ended. Thanks for visiting!',closed:'',error:m?.message||'Something went wrong.'}[s];
  if(msg!==undefined&&!(s==='closed'&&$('talkStatus').textContent))setStatus('talkStatus',msg,s==='error'||s==='busy');
  $('stageStart').hidden=on||capturing;
  if(s==='live')count('talk');else if(s==='busy'||inLine&&m.place)count('busy');
  if(s==='live')displayState('TALKING',true);else if(inLine)displayState('IN LINE');else if(!on&&!capturing)displayState('ON STAGE');
}
async function checkHaru(){
  const {haruEndpoint,haruOnline,haruLine,waitWords}=await import('./haru-talk.js?v=talk5');haruURL=await haruEndpoint();
  lineWait=waitWords;const up=await haruOnline(haruURL);const line=up?await haruLine(haruURL):null;if(!talk?.active)showLine(line);$('haruState').textContent=up?'ONLINE':'OFFLINE';$('haruState').classList.toggle('live',up);
  $('talkStart').dataset.up=up?'1':'';talkReady();
  const offMsg='KT\'s voice is offline right now. You can still pull tarot, cast the I Ching or do today\'s lessons.';
  if(!up)setTimeout(()=>{if(!document.hidden&&!$('talkStart').dataset.up)count('offline')},3000);
  if(!up)setStatus('talkStatus',offMsg);else if($('talkStatus').textContent===offMsg)setStatus('talkStatus','');
}
$('libraryMode').onchange=()=>{const lib=$('libraryMode').checked;$('talkStart').textContent=lib?'Type to KT ⌨':'Talk to KT 🎙';if(talk?.active&&lib){$('typeForm').hidden=false;$('typeText').focus()}};
$('talkConsent').onchange=()=>{talkReady();if(!talk?.active)showLine(lineNow)};
$('talkStart').onclick=async()=>{
  if(watching||!$('talkConsent').checked)return;
  try{const [{createHaruTalk},{createVoiceDrive}]=await Promise.all([import('./haru-talk.js?v=talk5'),import('./voice-drive.js?v=voice4')]);
    voice??=createVoiceDrive();heardBuf='';talk??=createHaruTalk({voice,onHold:held=>{$("myTurn").textContent=held?"Resume KT":"My turn";if(held)heardBuf=""},onState:(s,m)=>{heardBuf='';talkUI(s,m)},onText:t=>{showCaption(t);hearKT(t)},onDraws:d=>{showDraws(d);faceOn('wow',2.5)}});await talk.start(haruURL,{library:$('libraryMode').checked})}
  catch(e){talkUI('error',{message:e.name==='NotAllowedError'?'Microphone permission denied. Allow the mic to talk to KT.':'Couldn\'t start: '+String(e.message||e).slice(0,120)});talk?.stop()}
};
$('myTurn').onclick=()=>talk?.interrupt();
$('talkStop').onclick=()=>{const left=$('talkStop').textContent==='Leave the line';talk?.stop();talkUI('ended',{reason:left?'left':''})};
checkHaru();setInterval(()=>{if(!talk?.active&&!watching&&!document.hidden)checkHaru()},20000);

// ---- Watch KT play (KT, 17 Dec). mall-world/haru-plays.html?stage runs the scene in a frame on the stage;
// her voice is made here, so her 3D model lip-syncs and reacts next to the game.
let watching=null,playMood={face:'soft',until:0};
function talkReady(){$('talkStart').disabled=!!watching||!$('talkStart').dataset.up||!$('talkConsent').checked;watchButtons(!!talk?.active)}
function watchButtons(busy){
  const up=!!$('talkStart').dataset.up,need=up&&!$('talkConsent').checked;
  document.querySelectorAll('[data-watch]').forEach(b=>b.disabled=busy||need||!!watching);
  if(watching)return;
  $('watchNote').textContent=up?'KT tries Mall World on her stage and tells you what she thinks. She hears the game described, and an autopilot does the fast parts. About 2 to 5 minutes.'+(need?' Tick the recording box above first. Your microphone stays off.':' Your microphone stays off.'):'KT\'s voice is offline, so she plays quietly: the autopilot runs the game and she reacts without talking. Nothing is recorded.';
}
// The scenes are laid out for a whole screen, so the frame is drawn bigger and shrunk to fit: the watcher sees all of it.
const ROOM={trail:[400,430],angel:[430,640],night:[460,470],backrooms:[430,520]};
function sizePlay(){const f=$('play');if(!watching){f.style.cssText='';return}
  const phone=matchMedia('(max-width:780px)').matches,w=stage.clientWidth-(phone?0:250),h=stage.clientHeight-(phone?150:0),[rw,rh]=ROOM[watching.id],s=Math.min(2.4,Math.max(1,rw/w,rh/h));
  f.style.cssText=`width:${w*s}px;height:${h*s}px;transform-origin:0 0;transform:scale(${1/s})`}
new ResizeObserver(sizePlay).observe(stage);
// Her face follows what she says: each finished bit of speech picks a face from her sheet (moods.js).
function faceOn(name,secs=3,strength=1){return !!(name&&rig?.face?.express(name,secs,strength))}
let heardBuf='';
function hearKT(t){heardBuf=(heardBuf+t).slice(-240);if(!/[.!?…♡~)]["')\s]*$|[\u{1F300}-\u{1FAFF}]\s*$/u.test(heardBuf)&&heardBuf.length<120)return;
  const m=moodFromText(heardBuf);heardBuf='';if(m)faceOn(m.name,m.secs,m.strength)}
// Between visitors (no camera, not talking or playing) she pulls a small face now and then.
let idleAt=0;
function idleFace(t,talking){if(capturing||talking||watching||!rig?.face||rig.face.mood!=='soft'){idleAt=Math.max(idleAt,t+6000);return}if(!idleAt)idleAt=t+5000;
  if(t<idleAt)return;idleAt=t+7000+Math.random()*7000;faceOn(IDLE_FACES[Math.floor(Math.random()*IDLE_FACES.length)],2.6,.65)}
{const row=$('faces');if(row)for(const [id,emoji,label] of FACE_BUTTONS){const b=document.createElement('button');b.type='button';b.dataset.face=id;const e=document.createElement('span');e.ariaHidden='true';e.textContent=emoji+' ';b.append(e,label);b.onclick=()=>{if(!faceOn(id,4))setStatus('rigStatus','Faces need KT 3D.')};row.append(b)}}
const MOODS={soft:{},happy:{smile:.8,mouthL:.8,mouthR:.8},wink:{blinkL:.99,smile:.6,mouthL:.6,mouthR:.6},wow:{brow:1,browL:1,browR:1,jaw:.35,pucker:.3},shy:{smile:.4,mouthL:.4,mouthR:.4,pitch:-.14,roll:.1},laugh:{smile:1,mouthL:1,mouthR:1,jaw:.3,brow:.4,browL:.4,browR:.4},sad:{brow:-.5,browL:-.5,browR:-.5,pitch:-.12},pout:{pucker:.6,brow:-.6,browL:-.6,browR:-.6}};
function watchPose(t){
  // She watches the game (beside her on a computer, above her on a phone) and turns to you when she talks.
  const p=neutralPose(),above=matchMedia('(max-width:780px)').matches,away=voice?.speaking()?.25:1,sway=Math.sin(t/1900)*.05;
  if(above){p.pitch=.2*away;p.gazeY=.5*away}else{p.yaw=-.34*away;p.gazeX=-.6*away}
  p.yaw+=sway;p.roll=sway*.6;const m=!rig?.face&&performance.now()<playMood.until?MOODS[playMood.face]||{}:{};
  for(const k in m)p[k]+=m[k];return p;
}
async function watchKT(id){
  if(watching||talk?.active)return;
  const up=!!$('talkStart').dataset.up;if(up&&!$('talkConsent').checked)return;
  const run=watching={id};let url='',v=null;count('watch');
  talkReady();$('watchStop').hidden=$('playStop').hidden=false;setStatus('watchStatus','Setting up the game…');
  const frame=$('play');frame.hidden=false;stage.classList.add('playing');rig?.setPlaying?.(true);resize();sizePlay();displayState('PLAYING',true);
  stage.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  const end=(msg,bad)=>{if(watching!==run)return;watching=null;heardBuf='';sizePlay();frame.hidden=true;frame.src='about:blank';stage.classList.remove('playing');rig?.setPlaying?.(false);resize();
    $('watchStop').hidden=$('playStop').hidden=true;playMood={face:'soft',until:0};captionEl.hidden=true;captionEl.textContent='';captionEl.dataset.live='';displayState('ON STAGE');setStatus('watchStatus',msg,bad);talkReady()};
  run.end=end;
  try{
    if(up){const {createVoiceDrive}=await import('./voice-drive.js?v=voice4');voice??=createVoiceDrive();v=voice;await v.context.resume();url=haruURL}
    await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('the game took too long to load')),30000);frame.onload=()=>{if(frame.contentWindow.haruStage){clearTimeout(timer);frame.onload=null;ok()}};frame.src='../../mall-world/haru-plays.html?stage'});
    if(watching!==run)return;
    run.stage=frame.contentWindow.haruStage;
    run.stage.play(id,{voice:v,url,
      status:m=>{if(watching===run)setStatus('watchStatus',m)},
      face:(f,s)=>{playMood={face:f,until:performance.now()+s*1000};faceOn(f,s)},
      text:t=>{showCaption(t);hearKT(t)},game:m=>{captionEl.dataset.live='';showCaption(m)},
      done:({finished,why,qa})=>{const t=qa?` KT's test pass: ${qa.pass?'passed':'found problems'}, ${qa.passed} of ${qa.of} checks.`:'';end((finished?'That\'s a wrap!'+t+' Try it yourself in Mall World.':why+t),!finished&&why!=='Stopped.');if(finished)doReact('wave')}});
  }catch(e){end('Couldn\'t start: '+String(e.message||e).slice(0,120),true)}
}
document.querySelectorAll('[data-watch]').forEach(b=>b.onclick=()=>watchKT(b.dataset.watch));
$('watchStop').onclick=$('playStop').onclick=()=>{const w=watching;if(!w)return;if(w.stage)w.stage.stop();else w.end('Stopped.')};
