import {ROOMS,empty,fetchRooms,advance,roomAt,clamp} from './data.js';
const $=id=>document.getElementById(id);
const cv=$('gallery'), ctx=cv.getContext('2d',{alpha:false});
const mq=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=mq.matches, cam={x:0,z:1.45,yaw:.28,pitch:0}, target=null,current=-1, readings=ROOMS.map((_,i)=>({...empty(i),state:'loading'})), last=0, anim=0, lastTextures=-1, dirty=true, refreshing=false;
const keys=new Set(), held=new Map(), pointer={x:.5,y:.5};
let W=0,H=0,scale=1,audio=null,tones=[],sounding=false;
const textures=ROOMS.map(()=>{const c=document.createElement('canvas');c.width=420;c.height=270;return c});
const fract=x=>x-Math.floor(x), hash=n=>fract(Math.sin(n*127.1+31.7)*43758.5453);
const mix=(a,b,t)=>a+(b-a)*t, lerpAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
function resize(){if(!ctx)return;scale=Math.min(devicePixelRatio||1,1.6);W=cv.clientWidth;H=cv.clientHeight;cv.width=Math.round(W*scale);cv.height=Math.round(H*scale);ctx.setTransform(scale,0,0,scale,0,0);dirty=true}
window.addEventListener('resize',resize);resize();
if(!ctx)$('fallback').hidden=false;
function line(g,points,color,width=1){g.beginPath();for(let i=0;i<points.length;i++)i?g.lineTo(...points[i]):g.moveTo(...points[i]);g.strokeStyle=color;g.lineWidth=width;g.stroke()}
function glow(g,x,y,r,color){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,color);gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}
function paintTexture(i,t){
 const c=textures[i],g=c.getContext('2d'),w=c.width,h=c.height,p=ROOMS[i].palette,m=readings[i].params,px=(pointer.x-.5)*10,py=(pointer.y-.5)*8;
 const bg=g.createLinearGradient(0,h, w,0);bg.addColorStop(0,p[3]);bg.addColorStop(.47,'#101624');bg.addColorStop(1,p[3]);g.fillStyle=bg;g.fillRect(0,0,w,h);
 g.globalCompositeOperation='screen';glow(g,w*.24,h*.28,w*.4,p[1]+'55');glow(g,w*.85,h*.78,w*.38,p[2]+'44');glow(g,w*.62,h*.18,w*.19,p[0]+'23');
 if(i===0){
  const speed=m?clamp(m.speed/8,.4,3):1,dir=m?m.dir*Math.PI/180:0;
  g.save();g.translate(w/2,h/2);g.rotate((dir-Math.PI/2)*.32);g.translate(-w/2,-h/2);
  for(let j=0;j<108;j++){
   const a=hash(j+3),b=hash(j+73),start=(a*1.6-.3)*h, phase=b*6.28+t*.18*speed;
   let pts=[];for(let x=-95;x<w+95;x+=9){const y=start+Math.sin(x*.012+phase)*28+Math.sin(x*.025-t*.3+b*8)*8+py;pts.push([x,y])}
   line(g,pts,p[j%3]+(j%4===0?'c8':'55'),j%7===0?1.5:.6);
   const ix=(fract(a+t*.021*speed)*1.3-.15)*w,iy=start+Math.sin(ix*.012+phase)*28+Math.sin(ix*.025-t*.3+b*8)*8+py;glow(g,ix,iy,j%7===0?7:3,p[j%3]+'cc');
  }g.restore();
  for(let j=0;j<15;j++){const x=hash(431+j)*w,y=hash(451+j)*h;g.fillStyle=p[j%3]+'60';g.beginPath();g.ellipse(x,y,10+hash(j)*15,2.3,dir+j*.15,0,Math.PI*2);g.fill()}
 }else if(i===1){
  const amp=m?clamp(m.height*8,8,45):20,period=m?clamp(m.period,2,20):7;
  for(let j=0;j<41;j++){
   const y=j*10+h*.13,ph=j*.21+t*2*Math.PI/period*.25,pts=[];
   for(let x=-20;x<=w+20;x+=5)pts.push([x,y+Math.sin(x*.014+ph)*amp*(.5+j*.016)+Math.sin(x*.027-ph*1.5)*8+py]);
   g.beginPath();g.moveTo(-20,h+70);for(const q of pts)g.lineTo(...q);g.lineTo(w+20,h+70);g.closePath();
   const fog=g.createLinearGradient(0,y-amp,0,y+35);fog.addColorStop(0,p[j%3]+'48');fog.addColorStop(1,p[3]+'02');g.fillStyle=fog;g.fill();line(g,pts,p[j%3]+'90',.85);
  }
  for(let j=0;j<100;j++){const x=hash(j+600)*w,y=hash(j+900)*h+Math.sin(t*.25+j)*3;g.fillStyle=p[j%3]+'90';g.beginPath();g.arc(x,y,.4+hash(j+300)*1.3,0,Math.PI*2);g.fill()}
 }else if(i===2){
  const spectrum=m?.spectrum||[],max=Math.max(1,...spectrum.map(x=>Math.log1p(x.power)));const cx=w*.53+px,cy=h*.51+py;
  for(let j=1;j<37;j++){
   const bin=spectrum.length?Math.log1p(spectrum[j%spectrum.length].power)/max:.4+hash(j)*.4, r=j*4.6,pts=[];
   for(let a=0;a<=Math.PI*2+.04;a+=.045){const rr=r*(1+.13*Math.sin(a*3+j*.12+t*.07)+.09*Math.sin(a*7-j*.12)*bin);pts.push([cx+Math.cos(a)*rr*1.48,cy+Math.sin(a)*rr*.85])}
   line(g,pts,p[j%3]+(j%5===0?'bb':'60'),j%5===0?1.8:.85)
  }
  for(let j=0;j<60;j++){const a=hash(j+705)*6.28,r=hash(j+820)*145,x=cx+Math.cos(a)*r*1.5,y=cy+Math.sin(a)*r*.9;g.fillStyle=p[j%3]+'ad';g.beginPath();g.arc(x,y,1+hash(j)*1.4,0,6.29);g.fill()}
 }else{
  const fs=m?.frequencies||[null,null,null,null],cx=w*.5+px,cy=h*.5+py;
  for(let j=0;j<4;j++){
   const count=fs[j]?clamp(Math.round(fs[j]/2),3,15):[4,7,10,13][j];
   for(let k=0;k<15;k++){
    const r=22+j*24+k*3.3,a0=t*.06*(j%2===0?1:-1),pts=[];
    for(let a=0;a<=Math.PI*2+.025;a+=.033){const rr=r*(.83+.17*Math.cos(a*count+a0+k*.09));pts.push([cx+Math.cos(a)*rr*1.13,cy+Math.sin(a)*rr*.82])}
    line(g,pts,p[(j+k)%3]+(k%5===0?'ba':'49'),k%5===0?1.45:.72);
   }
  }
  glow(g,cx,cy,43,p[0]+'b0');
 }
 g.globalCompositeOperation='source-over';
 // A quiet archival inscription, not a photo or a borrowed artwork.
 g.fillStyle='#0c102a7a';g.fillRect(0,h-24,w,24);g.fillStyle='#e2e9e5d0';g.font='9px monospace';g.fillText('CYMATIC   /   '+ROOMS[i].short+'   /   '+(readings[i].state==='fresh'?'SOURCE SNAPSHOT':readings[i].state==='stale'?'ARCHIVE':'ART ONLY'),10,h-9);
}
// Camera-space projection and coarse near-plane clipping allow the same
// walkable geometry to run without a WebGL context.
const P=(x,y,z)=>({x,y,z});
function view(q){const dx=q.x-cam.x,dz=q.z-cam.z,dy=q.y-1.56;
 const sn=Math.sin(cam.yaw),cs=Math.cos(cam.yaw),px=dx*cs-dz*sn,pz=dx*sn+dz*cs,sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch);
 return {x:px,y:dy*cp-pz*sp,z:dy*sp+pz*cp};
}
const near=.19;
function project(q){const f=Math.min(W*.83,H*.90);return [W*.5+q.x*f/q.z,H*.47-q.y*f/q.z]}
function clip(pts){
 const out=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],ina=a.z>near,inb=b.z>near;if(ina)out.push(a);if(ina!==inb){const t=(near-a.z)/(b.z-a.z);out.push({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:near})}}
 return out;
}
function path(pts){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath()}
function poly(world,fill,stroke=null,width=1){
 const p=clip(world.map(view)).map(project);if(p.length<3)return;path(p);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function lerp3(a,b,t){return P(mix(a.x,b.x,t),mix(a.y,b.y,t),mix(a.z,b.z,t))}
function planePoint(c,u,v){return lerp3(lerp3(c[0],c[1],u),lerp3(c[3],c[2],u),v)}
function triangle(tex,dst,src,opacity){
 // Source-to-screen affine transform, clipped to a small projected triangle.
 const [a,b,c]=dst, [s,t,u]=src,d=(t[0]-s[0])*(u[1]-s[1])-(u[0]-s[0])*(t[1]-s[1]);if(!d)return;
 const m11=((b[0]-a[0])*(u[1]-s[1])-(c[0]-a[0])*(t[1]-s[1]))/d;
 const m21=((b[1]-a[1])*(u[1]-s[1])-(c[1]-a[1])*(t[1]-s[1]))/d;
 const m12=((c[0]-a[0])*(t[0]-s[0])-(b[0]-a[0])*(u[0]-s[0]))/d;
 const m22=((c[1]-a[1])*(t[0]-s[0])-(b[1]-a[1])*(u[0]-s[0]))/d;
 ctx.save();path(dst);ctx.clip();ctx.globalAlpha=opacity;ctx.transform(m11,m21,m12,m22,a[0]-m11*s[0]-m12*s[1],a[1]-m21*s[0]-m22*s[1]);ctx.drawImage(tex,0,0);ctx.restore();
}
const planes=[];
for(let i=0;i<4;i++){
 const z=i*7+.3,zz=i*7+6.7;
 planes.push({i,kind:'wall',c:[P(-4,4.45,z),P(-4,4.45,zz),P(-4,.3,zz),P(-4,.3,z)]});
 planes.push({i,kind:'wall',c:[P(4,4.45,zz),P(4,4.45,z),P(4,.3,z),P(4,.3,zz)]});
 planes.push({i,kind:'floor',c:[P(-3.05,.015,zz),P(3.05,.015,zz),P(3.05,.015,z),P(-3.05,.015,z)]});
 planes.push({i,kind:'ceiling',c:[P(-2.85,4.78,z),P(2.85,4.78,z),P(2.85,4.78,zz),P(-2.85,4.78,zz)]});
}
planes.push({i:3,kind:'wall',c:[P(-3.8,4.45,28.6),P(3.8,4.45,28.6),P(3.8,.3,28.6),P(-3.8,.3,28.6)]});
planes.push({i:0,kind:'wall',c:[P(3.8,4.45,0),P(-3.8,4.45,0),P(-3.8,.3,0),P(3.8,.3,0)]});
function drawPanel(o){
 let {c,i,kind}=o;const t=textures[i],p=ROOMS[i].palette;
 poly(c,kind==='wall'?p[3]:'#161928',p[0]+'77',1);
 const n=kind==='floor'?5:4,m=kind==='wall'?2:3,opacity=kind==='wall'?1:kind==='floor'?.62:.43;
 for(let k=0;k<n;k++)for(let l=0;l<m;l++){
  const uv=[[k/n,l/m],[(k+1)/n,l/m],[(k+1)/n,(l+1)/m],[k/n,(l+1)/m]];
  const vv=uv.map(([u,v])=>view(planePoint(c,u,v)));
  if(vv.some(q=>q.z<=near))continue;
  const d=vv.map(project);if(Math.max(...d.map(p=>p[0]))<0||Math.min(...d.map(p=>p[0]))>W||Math.max(...d.map(p=>p[1]))<0||Math.min(...d.map(p=>p[1]))>H)continue;
  const s=uv.map(([u,v])=>[u*t.width,v*t.height]);for(const tri of [[0,1,2],[0,2,3]])triangle(t,tri.map(j=>d[j]),tri.map(j=>s[j]),opacity);
 }
 const pts=clip(c.map(view)).map(project);if(pts.length>=3){path(pts);ctx.strokeStyle=p[0]+'88';ctx.lineWidth=kind==='wall'?1.5:.65;ctx.stroke()}
}
function render(){
 if(!ctx||!W||!H)return;
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#151c32');grad.addColorStop(.51,'#101b31');grad.addColorStop(1,'#040916');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 poly([P(-4,0,0),P(4,0,0),P(4,0,28.6),P(-4,0,28.6)],'#111421');
 poly([P(-4,4.9,0),P(-4,4.9,28.6),P(4,4.9,28.6),P(4,4.9,0)],'#171c2b');
 poly([P(-4,0,0),P(-4,0,28.6),P(-4,4.9,28.6),P(-4,4.9,0)],'#121725');
 poly([P(4,0,0),P(4,4.9,0),P(4,4.9,28.6),P(4,0,28.6)],'#121725');
 const sorted=planes.map(o=>({...o,d:o.c.reduce((a,q)=>a+view(q).z,0)/4})).sort((a,b)=>b.d-a.d);
 for(const o of sorted)if(o.c.some(q=>view(q).z>near))drawPanel(o);
 // Original dark structural ribs and warm threshold lighting give the space scale.
 for(let k=1;k<4;k++){
  const z=k*7;poly([P(-4,.01,z-.045),P(4,.01,z-.045),P(4,.01,z+.045),P(-4,.01,z+.045)],'#ebdcb56b');
  poly([P(-4,4.65,z-.07),P(4,4.65,z-.07),P(4,4.9,z+.07),P(-4,4.9,z+.07)],'#262b3c','#c9c7b485',1);
 }
 // Small suspended, spatially anchored particles, gathered around each mural.
 const p=ROOMS[roomAt(cam.z)].palette;
 for(let j=0;j<65;j++){const z=roomAt(cam.z)*7+hash(j+19)*7,x=(hash(j+66)-.5)*7,y=.3+hash(j+83)*4;const q=view(P(x+Math.sin(anim*.15+j)*.08,y,z));if(q.z<near)continue;const [sx,sy]=project(q);if(sx<0||sx>W||sy<0||sy>H)continue;const r=clamp(2.2/q.z,.5,2.7);ctx.fillStyle=p[j%3]+'a8';ctx.beginPath();ctx.arc(sx,sy,r,0,6.29);ctx.fill()}
}
function statusText(s){return s==='fresh'?'Recent observation':s==='stale'?'Archived · stale':s==='loading'?'Checking sources…':'Art only · source unavailable'}
function dateText(t){if(!t)return 'No confirmed observation';return new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'})}
function updateUI(force=false){
 const index=roomAt(cam.z);if(index===current&&!force)return;
 const changed=index!==current;current=index;const r=ROOMS[index],d=readings[index];
 $('room-count').textContent=String(index+1).padStart(2,'0')+' / 04 · '+r.tag;
 $('room-name').textContent=r.name;$('room-description').textContent=r.desc;
 $('source-status').textContent=statusText(d.state);$('source-status').dataset.state=d.state;
 $('value').textContent=d.headline;$('time').textContent=r.source+' · '+dateText(d.t);
 document.querySelectorAll('[data-room]').forEach(b=>{if(Number(b.dataset.room)===index)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
 if(changed){$('announcer').textContent='Entered '+r.name;updateTone()}
 if($('exhibit').open)fillDialog();
}
function fillDialog(){
 const r=ROOMS[current],d=readings[current];$('exhibit-num').textContent=String(current+1).padStart(2,'0');$('exhibit-title').textContent=r.name;$('exhibit-text').textContent=r.desc;
 const list=$('data-lines');list.replaceChildren();
 for(const [label,value] of [['Source',r.source],['Status',statusText(d.state)],['Observed',dateText(d.t)],...d.metrics]){
  const row=document.createElement('div'),a=document.createElement('span'),b=document.createElement('strong');a.textContent=label;b.textContent=value;row.append(a,b);list.append(row)
 }
 $('mapping').textContent=r.mapping;$('scent').textContent=r.scent;$('provider').href=r.url;
}
async function refresh(){
 if(refreshing)return;refreshing=true;$('refresh').disabled=true;$('refresh').textContent='Checking…';
 try{readings=await fetchRooms()}catch{readings=ROOMS.map((_,i)=>empty(i))}
 finally{refreshing=false;$('refresh').disabled=false;$('refresh').textContent='↻ Refresh sources';lastTextures=-1;dirty=true;updateUI(true)}
}
function go(i){const dest={x:0,z:i*7+1.45,yaw:i%2===0?.28:-.28,pitch:0};if(reduced){cam=dest;target=null;dirty=true;updateUI()}else target=dest}
function tick(ms){
 const dt=last?Math.min((ms-last)/1000,.08):.016;last=ms;
 if(document.hidden){requestAnimationFrame(tick);return}
 if(!reduced)anim+=dt;
 if(target){const t=reduced?1:Math.min(1,dt*5.6);cam={x:mix(cam.x,target.x,t),z:mix(cam.z,target.z,t),yaw:lerpAngle(cam.yaw,target.yaw,t),pitch:mix(cam.pitch,target.pitch,t)};dirty=true;if(Math.abs(cam.z-target.z)<.025&&Math.abs(cam.x-target.x)<.025){cam=target;target=null}}
 if(keys.size){target=null;cam=advance(cam,keys,dt);dirty=true}
 updateUI();if(lastTextures<0||!reduced&&anim-lastTextures>.125){for(let i=0;i<4;i++)paintTexture(i,anim);lastTextures=anim;dirty=true}
 if(dirty){render();dirty=false}requestAnimationFrame(tick);
}
const keymap={w:'forward',s:'back',a:'left',d:'right',ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'};
window.addEventListener('keydown',e=>{if($('exhibit').open||e.target.closest?.('button,a,input,summary'))return;const k=keymap[e.key]||keymap[e.key.toLowerCase()];if(k){e.preventDefault();keys.add(k);target=null}});
window.addEventListener('keyup',e=>{const k=keymap[e.key]||keymap[e.key.toLowerCase()];if(k)keys.delete(k)});
window.addEventListener('blur',()=>{keys.clear();held.clear()});
for(const b of document.querySelectorAll('[data-move]')){
 const stop=e=>{const k=held.get(e.pointerId);if(k){keys.delete(k);held.delete(e.pointerId)}};
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.move);held.set(e.pointerId,b.dataset.move);target=null});
 b.addEventListener('pointerup',stop);b.addEventListener('pointercancel',stop);b.addEventListener('lostpointercapture',stop);
 b.addEventListener('click',e=>{if(e.detail===0){cam=advance(cam,new Set([b.dataset.move]),.1);dirty=true}});
}
let drag=null;
cv.addEventListener('pointerdown',e=>{cv.focus({preventScroll:true});cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};target=null});
cv.addEventListener('pointermove',e=>{pointer.x=clamp(e.clientX/Math.max(W,1),0,1);pointer.y=clamp(e.clientY/Math.max(H,1),0,1);if(drag?.id!==e.pointerId)return;cam.yaw-=(e.clientX-drag.x)*.005;cam.pitch=clamp(cam.pitch+(e.clientY-drag.y)*.004,-.55,.55);drag.x=e.clientX;drag.y=e.clientY;dirty=true});
cv.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;const tap=Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<6;drag=null;if(tap&&e.clientY>H*.2&&e.clientY<H*.65){fillDialog();$('exhibit').showModal()}});
cv.addEventListener('pointercancel',()=>{drag=null});
document.querySelectorAll('[data-room]').forEach(b=>b.addEventListener('click',()=>go(Number(b.dataset.room))));
$('reset').addEventListener('click',()=>go(0));$('details').addEventListener('click',()=>{fillDialog();$('exhibit').showModal()});$('close').addEventListener('click',()=>$('exhibit').close());
$('refresh').addEventListener('click',refresh);
function setMotion(value){reduced=value;$('motion').setAttribute('aria-pressed',String(reduced));$('motion').querySelector('span').textContent=reduced?'Still art':'Motion';if(target&&reduced){cam=target;target=null}dirty=true;lastTextures=-1}
$('motion').addEventListener('click',()=>setMotion(!reduced));mq.addEventListener?.('change',e=>setMotion(e.matches));setMotion(reduced);
function updateTone(){
 if(!sounding||!audio)return;
 const base=[110,130.81,98,146.83][Math.max(0,current)];
 for(let j=0;j<tones.length;j++)tones[j].frequency.setTargetAtTime(base*[1,1.5,2][j],audio.currentTime,.7);
}
function stopSound(){if(audio){for(const o of tones){try{o.stop()}catch{}}tones=[];audio.close().catch(()=>{});audio=null}sounding=false;$('sound').setAttribute('aria-pressed','false');$('sound').querySelector('span').textContent='Sound off'}
$('sound').addEventListener('click',async()=>{
 if(sounding){stopSound();return}
 try{const A=window.AudioContext||window.webkitAudioContext;if(!A)throw Error();audio=new A();await audio.resume();const mix=audio.createGain();mix.gain.value=.035;mix.connect(audio.destination);for(let j=0;j<3;j++){const o=audio.createOscillator(),v=audio.createGain();o.type='sine';v.gain.value=[1,.5,.18][j];o.connect(v);v.connect(mix);o.start();tones.push(o)}sounding=true;updateTone();$('sound').setAttribute('aria-pressed','true');$('sound').querySelector('span').textContent='Sound on'}catch{stopSound();$('announcer').textContent='Audio unavailable'}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();held.clear();stopSound()}});window.addEventListener('pagehide',stopSound);
updateUI(true);refresh();setInterval(()=>{if(!document.hidden)refresh()},60000);requestAnimationFrame(tick);
