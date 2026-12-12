import * as T from 'https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js';
import model from './scene.js';

const el=id=>document.getElementById(id), app=el('app'), world=el('world');
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), pi=Math.PI;
let renderer;
try {renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});}
catch {el('status').textContent='This browser could not start WebGL. Try Safari, Chrome, or Firefox with 3D enabled.';throw Error('WebGL unavailable');}
renderer.setPixelRatio(Math.min(1.65,devicePixelRatio||1));renderer.setSize(world.clientWidth,world.clientHeight);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
world.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#191223');scene.fog=new T.FogExp2('#201529',.022);
const camera=new T.PerspectiveCamera(67,1,.06,62);camera.rotation.order='YXZ';
const mapPos=(x,y,z)=>new T.Vector3(x-119,z+6,-y);
const materials={}, shapes={Cube:new T.BoxGeometry(),Cylinder:new T.CylinderGeometry(.5,.5,1,20),Sphere:new T.SphereGeometry(.5,20,13)};
const ambient=new T.HemisphereLight('#bfabe8','#392039',.99);scene.add(ambient);
const cues=[
 {match:'Mushroom 00 Mint cap',hz:110,dur:2,attack:.40,k:'mint',strength:.85},
 {match:'Mushroom 07 Lilac cap',hz:330,dur:1.5,attack:.12,k:'lilac',strength:3.8},
 {match:'Mushroom 20 Amber cap',hz:440,dur:1.15,attack:.08,k:'amber',strength:3.4}
].map(c=>({...c,fired:false,heard:false,at:-100,voice:null}));
for(const [k,[rgb,em,r]] of Object.entries(model.palette)){
 const col=new T.Color(...rgb);
 materials[k]=new T.MeshStandardMaterial({color:col,roughness:r,emissive:col,emissiveIntensity:em*.82,metalness:k==='DarkGlass'?.12:0});
}
const soft=document.createElement('canvas');soft.width=soft.height=64;
const cx=soft.getContext('2d'), grd=cx.createRadialGradient(32,32,0,32,32,32);grd.addColorStop(0,'rgba(255,255,255,.77)');grd.addColorStop(.36,'rgba(255,255,255,.22)');grd.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=grd;cx.fillRect(0,0,64,64);
const glowMap=new T.CanvasTexture(soft);
function decal(p,col,r,opacity){
 const m=new T.Mesh(new T.PlaneGeometry(r,r),new T.MeshBasicMaterial({color:col,map:glowMap,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}));
 m.position.copy(p);m.rotation.x=-pi/2;scene.add(m);return m;
}
const blockers=[];
for(const [name,x,y,z,w,d,h,k,hit=false,kind='Cube',yaw=0,pitch=0] of model.shape){
 if(name.startsWith("Mushroom trail north"))continue; // lounge wall spans the same doorway
 const isFloor=name.endsWith(' floor'), isCap=/^Mushroom \d\d (Mint|Lilac|Amber) cap$/.test(name);
 const cue=cues.find(c=>c.match===name), mat=cue?materials[k].clone():materials[k], geo=shapes[kind]||shapes.Cube;
 const m=new T.Mesh(geo,mat); m.position.copy(mapPos(x,y,z)); m.scale.set(w,h,d);m.rotation.y=yaw*pi/180;m.rotation.z=pitch*pi/180;scene.add(m);
 if(hit&&!isFloor&&m.position.y-h/2<1.45&&m.position.y+h/2>.12){
  blockers.push({x:m.position.x,z:m.position.z,rx:w/2,rz:d/2,round:kind==='Cylinder'||kind==='Sphere'});
 }
 if(isCap){
   const halo=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:mat.emissive,opacity:.18,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
   halo.position.copy(m.position);halo.scale.setScalar(Math.max(.72,w*2.6));scene.add(halo);
   if(cue)Object.assign(cue,{obj:m,halo,base:mat.emissiveIntensity});
 }
}
for(const [name,x,y,z,rgb,w,r] of model.lamp){
 const k=name.startsWith('Mushroom pool'), lounge=name==='Lounge lantern', col=new T.Color(...rgb);
 const light=new T.PointLight(col,k?5:lounge?35:38,k?3.4:lounge?10:13,2);light.position.copy(mapPos(x,y,z));scene.add(light);
 if(k)decal(new T.Vector3(x-119,.017,-y),col,4.3,.36);
 if(lounge)decal(new T.Vector3(x-119,.019,-y),col,8,.30);
}
for(const [name,label,x,y,z,yaw,size] of model.text){
 if(name==='Atrium landmark')continue;
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
 const g=canvas.getContext('2d');g.font='600 44px monospace';g.fillStyle='#ffd1ed';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#d96cb0';g.shadowBlur=12;g.fillText(label,512,64);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(size/7, size/56), new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}));sign.position.copy(mapPos(x,y-.06,z));scene.add(sign);
}
let ctx,master,started=false,muted=false,auto=false,trail=false,time=0,mode="synth",popTask;
let x=0,z=-9.1,yaw=0,pitch=-.045,tick=performance.now(),walkPhase=0;
const keys=new Set(), touchKeys=new Set(), held=(...a)=>a.some(x=>keys.has(x)||touchKeys.has(x));
const status=el('status');
const clear=()=>{keys.clear();touchKeys.clear();};
let dragging=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function size(){const w=world.clientWidth,h=world.clientHeight;if(w&&h){renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}}
new ResizeObserver(size).observe(world);size();
function stopCue(c){if(c.voice&&ctx){c.voice.g.gain.cancelScheduledValues(ctx.currentTime);c.voice.g.gain.setTargetAtTime(0,ctx.currentTime,.023);try{c.voice.src.stop(ctx.currentTime+.12)}catch{}c.voice=null;}c.at=-100;}
function setAuto(v){auto=v;el('auto').setAttribute('aria-pressed',v);el('auto').textContent=v?'Stop auto-walk':'Auto-walk';}
function reset(){
 setAuto(false);clear();x=0;z=-9.1;yaw=0;pitch=-.045;trail=false;walkPhase=0;
 cues.forEach((c,i)=>{stopCue(c);c.fired=false;c.heard=false;el('meter').children[i].classList.remove('heard');});
 app.dataset.cues='0';
}
function audioBuffer(c,i){
 const rate=48000,n=Math.round(rate*c.dur),b=ctx.createBuffer(1,n,rate),a=b.getChannelData(0);
 for(let j=0;j<n;j++){
  const t=j/rate,u=t<c.attack?t/c.attack:((n-1)/rate-t)/(c.dur-c.attack),env=.5-.5*Math.cos(pi*u),p=2*pi*c.hz*t;
  const v=i===0?.77*Math.sin(p)+.19*Math.sin(2*p+.18*Math.sin(2*pi*1.65*t))+.04*Math.sin(p*.5)
      :i===1?.79*Math.sin(p+.5*Math.exp(-t*3.3)*Math.sin(p*2))+.12*Math.sin(2*p)+.07*Math.sin(p*.749)
      :.78*Math.sin(p+.71*Math.exp(-t*4.6)*Math.sin(p*2.71))+.14*Math.sin(2*p)+.06*Math.sin(p*1.5);
  a[j]=.33*env*v;
 }
 return b;
}
function audioStart(){
 if(!ctx){
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C){el('mute').textContent='Sound unavailable';el('mute').disabled=true;return;}
  ctx=new C();master=ctx.createGain();master.gain.value=muted?0:.84;master.connect(ctx.destination);
  cues.forEach((c,i)=>{c.sound=audioBuffer(c,i);});
 }
 if(!popTask)popTask=Promise.all(['mint','lilac','amber'].map(async k=>{
  const r=await fetch('./'+k+'-pop.mp3');if(!r.ok)throw Error('Clip not loaded');
  const b=await ctx.decodeAudioData(await r.arrayBuffer()), a=b.getChannelData(0), curve=[];
  for(let i=0;i<a.length;i+=400){
   let p=0;for(let j=i;j<Math.min(i+600,a.length);j++)p=Math.max(p,Math.abs(a[j]));
   curve.push(p);
  }
  const peak=Math.max(...curve)||1;
  return {b,curve:curve.map(n=>Math.pow(n/peak,.72)),rate:b.sampleRate/400};
 })).then(data=>{data.forEach((d,i)=>cues[i].pop=d);return true;}).catch(()=>false);
 if(ctx.state!=='running') ctx.resume().catch(()=>{el('mute').textContent='Enable sound';});
}
function sound(c){
 c.at=time;c.take=mode==="pops"?c.pop:null;c.fired=true;c.heard=true;el('meter').children[cues.indexOf(c)].classList.add('heard');
 app.dataset.cues=cues.filter(n=>n.heard).length;app.dataset.cueCount=String(+(app.dataset.cueCount||0)+1);
 if(!ctx||!c.sound||ctx.state!=='running')return;
 const src=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createPanner(),p=c.obj.position;
 src.buffer=c.take?.b||c.sound;pan.panningModel='HRTF';pan.distanceModel='linear';pan.refDistance=1.4;pan.maxDistance=6.5;pan.rolloffFactor=1;
 if(pan.positionX){pan.positionX.value=p.x;pan.positionY.value=p.y;pan.positionZ.value=p.z;}
 else pan.setPosition(p.x,p.y,p.z);
 src.connect(pan);pan.connect(g);g.connect(master);src.start();c.voice={src,g};
 src.onended=()=>{if(c.voice?.src===src)c.voice=null;src.disconnect();pan.disconnect();g.disconnect();};
}
el('start').textContent='Enter the trail';el('start').disabled=false;
el('start').onclick=()=>{
 try{audioStart();}catch{el('mute').textContent='Sound unavailable';el('mute').disabled=true;}
 started=true;el('entry').hidden=true;el('auto').focus({preventScroll:true});
};
el('mute').onclick=()=>{
 if(!started)return;
 const retry=ctx&&ctx.state!=='running';
 muted=retry?false:!muted; try{audioStart();}catch{return;}
 if(ctx&&master)master.gain.setTargetAtTime(muted?0:.84,ctx.currentTime,.035);
 el('mute').textContent=muted?'Unmute':'Mute';el('mute').setAttribute('aria-pressed',muted);
};
el('mix').onclick=async()=>{
 if(!started||!ctx)return;
 if(mode==='synth'){
  el('mix').disabled=true;
  const ok=await popTask;el('mix').disabled=false;
  if(!ok){el('mix').textContent='Pops unavailable';return;}
  mode='pops';
 }else mode='synth';
 app.dataset.mix=mode;
 el('mix').textContent='Sound: '+mode;
 el('mix').setAttribute('aria-label',mode==='synth'?'Switch to public-domain pops':'Switch to original synth');
};
el('auto').onclick=()=>{if(!started)return;if(!auto&&-z>=34)reset();setAuto(!auto);try{if(ctx&&ctx.state!=='running')audioStart();}catch{}};
el('reset').onclick=()=>{if(started){app.dataset.cueCount='0';reset();}};
const mapKey={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',w:'w',a:'a',s:'s',d:'d',q:'q',e:'e'};
addEventListener('keydown',e=>{const k=mapKey[e.key.toLowerCase()];if(started&&k&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();keys.add(k);if(auto)setAuto(false);}});
addEventListener('keyup',e=>keys.delete(mapKey[e.key.toLowerCase()]));
addEventListener('blur',()=>{clear();dragging=null;});document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();setAuto(false);}});
for(const b of document.querySelectorAll('[data-dir]')){
 const k=b.dataset.dir;b.onpointerdown=e=>{if(started){e.preventDefault();b.setPointerCapture(e.pointerId);touchKeys.add(k);if(auto)setAuto(false);}};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>touchKeys.delete(k);
 b.onclick=e=>{if(started&&e.detail===0&&can(x,z)){setAuto(false);const f=k==='w'?.35:k==='s'?-.35:0,s=k==='d'?.35:k==='a'?-.35:0;move(-Math.sin(yaw)*f+Math.cos(yaw)*s,-Math.cos(yaw)*f-Math.sin(yaw)*s);}};
}
renderer.domElement.onpointerdown=e=>{if(started&&dragging===null){dragging=[e.pointerId,e.clientX,e.clientY];renderer.domElement.setPointerCapture(e.pointerId);}};
renderer.domElement.onpointermove=e=>{if(dragging?.[0]===e.pointerId){if(auto)setAuto(false);yaw-=(e.clientX-dragging[1])*.0036;pitch=clamp(pitch-(e.clientY-dragging[2])*.0036,-1.25,1.25);dragging=[e.pointerId,e.clientX,e.clientY];}};
renderer.domElement.onpointerup=renderer.domElement.onpointercancel=renderer.domElement.onlostpointercapture=()=>{dragging=null;};
function within(x,z){const y=-z,r=.25;return (y>-10+r&&y<13&&x>-14+r&&x<13-r)||(y>=13&&y<29&&Math.abs(x)<4-r)||(y>=29&&y<43-r&&Math.abs(x)<8-r);}
function can(x,z){
 if(!within(x,z))return false;
 for(const b of blockers){
  if(b.round){if(Math.hypot(x-b.x,z-b.z)<Math.max(b.rx,b.rz)+.26)return false;}
  else {const dx=Math.max(0,Math.abs(x-b.x)-b.rx),dz=Math.max(0,Math.abs(z-b.z)-b.rz);if(dx*dx+dz*dz<.26*.26)return false;}
 }
 return true;
}
function move(dx,dz){if(can(x+dx,z))x+=dx;if(can(x,z+dz))z+=dz;}
function wrap(v){return Math.atan2(Math.sin(v),Math.cos(v));}
function frame(now){
 requestAnimationFrame(frame);
 const dt=clamp((now-tick)*.001,0,.05);tick=now;time+=dt;
 if(started&&!document.hidden){
  const y=-z;
  if(auto){
   const aim=Math.abs(x)>.10?Math.atan2(x,Math.max(1,34-y)):0;
   let look=aim;
   if(!reduced)for(const c of cues){const cap=c.obj.position;look-=Math.sign(cap.x)*.65*Math.exp(-(((y+cap.z+.15)/1.04)**2));}
   yaw+=wrap(look-yaw)*dt*4; pitch+=(-.10-pitch)*dt*2;
   if(y<34.2){
    // Follow the center line without passing through an obstacle.
    const dx=clamp(-x,-dt*1.15,dt*1.15);move(dx,-dt*1.48);
   }else setAuto(false);
  }else{
   yaw+=(held('q')?1:0)*dt*1.8-(held('e')?1:0)*dt*1.8;
   const f=+held('w')-+held('s'),s=+held('d')-+held('a'),n=Math.max(1,Math.hypot(f,s)),step=dt*2.15/n;
   move((-Math.sin(yaw)*f+Math.cos(yaw)*s)*step,(-Math.cos(yaw)*f-Math.sin(yaw)*s)*step);
  }
  const yy=-z;const inTrail=yy>13&&yy<29&&Math.abs(x)<3.8,zone=yy>=29?'lounge':inTrail?'trail':'atrium';
  if(zone!==app.dataset.zone){app.dataset.zone=zone;el('zone').textContent=zone==='lounge'?'Tokyo Observation Lounge':zone==='trail'?'Mushroom Trail':'Atrium';}
  if(!inTrail&&trail){for(const c of cues){stopCue(c);c.fired=false;}}
  trail=inTrail;
  if(inTrail)for(const c of cues){if(!c.fired&&Math.abs(yy+c.obj.position.z)<.43)sound(c);}
  for(const c of cues){
   const t=time-c.at,u=clamp(t<c.attack?t/c.attack:(c.dur-t)/(c.dur-c.attack),0,1),e=c.take?(c.take.curve[Math.floor(t*c.take.rate)]||0):.5-.5*Math.cos(pi*u);
   c.obj.material.emissiveIntensity=c.base+c.strength*e*(reduced?.40:1);c.halo.material.opacity=.18+e*(reduced?.13:.39);
  }
 }
 camera.position.set(x,1.60,z);camera.rotation.set(pitch,yaw,0,'YXZ');
 if(ctx&&ctx.state==='running'){
  const l=ctx.listener,fx=-Math.sin(yaw),fz=-Math.cos(yaw);
  if(l.positionX){l.positionX.value=x;l.positionY.value=1.6;l.positionZ.value=z;l.forwardX.value=fx;l.forwardY.value=0;l.forwardZ.value=fz;l.upX.value=0;l.upY.value=1;l.upZ.value=0;}
  else {l.setPosition(x,1.6,z);l.setOrientation(fx,0,fz,0,1,0);}
 }
 renderer.render(scene,camera);
}
requestAnimationFrame(frame);
