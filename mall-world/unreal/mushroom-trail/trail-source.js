import * as T from 'https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js';
import model from './scene.js';
import {EffectComposer} from 'https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/postprocessing/OutputPass.js';

const el=id=>document.getElementById(id), app=el('app'), world=el('world');
const inMall=window.parent!==window&&new URLSearchParams(location.search).get('passage')==='1';
const returnToMall=()=>window.parent.postMessage('mw-trail-return',location.origin);
if(inMall){
 app.classList.add('in-mall');
 document.querySelector('.identity small').textContent='CHAPTER ONE · TOKYO PASSAGE';
 document.querySelector('.identity a').hidden=true;
 document.querySelector('.sheet .desk').hidden=true;
 addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();returnToMall();}});
}
const spawnZ=inMall?-10.8:-9.1;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), pi=Math.PI;
let renderer;
try {renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});}
catch {el('status').textContent='This browser could not start WebGL. Try Safari, Chrome, or Firefox with 3D enabled.';throw Error('WebGL unavailable');}
renderer.setPixelRatio(Math.min(1.65,devicePixelRatio||1));renderer.setSize(world.clientWidth,world.clientHeight);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
world.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#191223');scene.fog=new T.FogExp2('#24161f',.022);
const camera=new T.PerspectiveCamera(67,1,.06,62);camera.rotation.order='YXZ';
// Look pass (2026-12-16): a soft coloured room for sheen, and bloom so the caps really glow.
{
 const env=new T.Scene(), pm=new T.PMREMGenerator(renderer);
 for(const [col,pos,sz] of [['#6b2fc0',[0,2,-7],[14,5]],['#16c08a',[-7,1,0],[5,7]],['#ff8a3d',[7,1,0],[5,7]],['#cf4f9e',[0,6,0],[10,10]],['#140c1c',[0,-5,0],[16,16]]]){
  const m=new T.Mesh(new T.PlaneGeometry(...sz),new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));m.position.set(...pos);m.lookAt(0,0,0);env.add(m);
 }
 scene.environment=pm.fromScene(env,.04).texture;scene.environmentIntensity=.14;pm.dispose();
}
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new T.Vector2(256,256),.32,.42,.82);composer.addPass(bloom);composer.addPass(new OutputPass());
let seed=20261216;const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function canvasTex(w,h,draw,repeat){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;}t.anisotropy=4;return t;}
// Mushrooms: a domed cap with a lip, gills underneath, and a stalk with a bulb, in the same unit box as the Unreal sphere and cylinder.
const lathe=(pts,seg=28)=>new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),seg);
const capGeo=lathe([[.5,-.13],[.535,-.085],[.53,.02],[.49,.15],[.41,.29],[.29,.405],[.15,.475],[.002,.5]]);
const gillGeo=lathe([[.002,-.025],[.14,-.045],[.31,-.08],[.45,-.11],[.505,-.13]]);
const stalkGeo=lathe([[.002,-.5],[.6,-.5],[.7,-.45],[.63,-.31],[.5,-.12],[.43,.14],[.41,.36],[.45,.5],[.002,.5]],18);
const gillMap=canvasTex(512,16,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<w;i+=4){g.fillStyle='rgba(60,30,70,.55)';g.fillRect(i,0,1.4,h);}},false);
const mapPos=(x,y,z)=>new T.Vector3(x-119,z+6,-y);
const materials={}, shapes={Cube:new T.BoxGeometry(),Cylinder:new T.CylinderGeometry(.5,.5,1,20),Sphere:new T.SphereGeometry(.5,20,13)};
const ambient=new T.HemisphereLight('#c9b0e0','#3a2412',.99);scene.add(ambient);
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
const blockers=[], lanterns=[], mushrooms=[];
function capMaterial(k,own){const b=materials[k],m=new T.MeshStandardMaterial({color:b.color,emissive:b.emissive,emissiveIntensity:b.emissiveIntensity*.42,roughness:.46,metalness:0});return m;}
let veinMat=null;
function veinWall(){ // faint mycelium veins climbing the trail walls, brighter near the floor
 if(veinMat)return veinMat;
 const tex=canvasTex(1024,256,(g,w,h)=>{const gr=g.createLinearGradient(0,h,0,0);gr.addColorStop(0,'#2b1838');gr.addColorStop(.45,'#140c1e');gr.addColorStop(1,'#07050c');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.globalCompositeOperation='lighter';g.lineCap='round';
  for(let i=0;i<60;i++){let x0=rnd()*w,y0=h-rnd()*40;g.strokeStyle='#a98ad6';g.globalAlpha=.07+rnd()*.11;g.lineWidth=.7+rnd();g.shadowColor=g.strokeStyle;g.shadowBlur=6;g.beginPath();g.moveTo(x0,y0);const n=4+Math.floor(rnd()*9);for(let j=0;j<n;j++){x0+=(rnd()-.5)*36;y0-=8+rnd()*22;g.lineTo(x0,y0);}g.stroke();}});
 veinMat=new T.MeshStandardMaterial({color:'#ffffff',map:tex,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:.3,roughness:.8});return veinMat;
}
const stalkMat=new T.MeshStandardMaterial({color:'#e9dccd',roughness:.62,emissive:'#ffe9f6',emissiveIntensity:.07});
for(const [name,x,y,z,w,d,h,k,hit=false,kind='Cube',yaw=0,pitch=0] of model.shape){
 if(name.startsWith("Mushroom trail north"))continue; // lounge wall spans the same doorway
 const isFloor=name.endsWith(' floor'), isCap=/^Mushroom \d\d (Mint|Lilac|Amber) cap$/.test(name);
 if(name==='Shoji lantern in trail'){lanterns.push(mapPos(x,y,z));continue;}
 const isStalk=/^Mushroom \d\d stalk$/.test(name);
 const isTrailWall=name==='Mushroom trail west'||name==='Mushroom trail east';
 const cue=cues.find(c=>c.match===name), mat=isCap?capMaterial(k,!!cue):isStalk?stalkMat:isTrailWall?veinWall():materials[k], geo=isCap?capGeo:isStalk?stalkGeo:(shapes[kind]||shapes.Cube);
 const m=new T.Mesh(geo,mat);
 if(name==='Mushroom trail floor'){m.material=materials.DarkGlass.clone();m.material.roughness=.42;} m.position.copy(mapPos(x,y,z)); m.scale.set(w,h,d);m.rotation.y=yaw*pi/180;m.rotation.z=pitch*pi/180;scene.add(m);
 if(hit&&!isFloor&&m.position.y-h/2<1.45&&m.position.y+h/2>.12){
  blockers.push({x:m.position.x,z:m.position.z,rx:w/2,rz:d/2,round:kind==='Cylinder'||kind==='Sphere'});
 }
 if(isStalk)mushrooms.push({base:new T.Vector3(m.position.x,0,m.position.z),h});
 if(isCap){
   const gm=new T.MeshStandardMaterial({color:mat.color.clone().lerp(new T.Color('#fff4ea'),.55),map:gillMap,emissive:mat.emissive,emissiveIntensity:.55,roughness:.7,side:T.DoubleSide});
   const gills=new T.Mesh(gillGeo,gm);gills.position.copy(m.position);gills.scale.copy(m.scale);gills.rotation.copy(m.rotation);scene.add(gills);
   mushrooms.at(-1)&&(mushrooms.at(-1).col=mat.emissive.clone(),mushrooms.at(-1).w=w);
   decal(new T.Vector3(m.position.x,.021,m.position.z),mat.emissive,Math.max(.9,w*3.4),.18);
   const halo=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:mat.emissive,opacity:.18,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
   halo.position.copy(m.position);halo.scale.setScalar(Math.max(.72,w*2.6));halo.material.opacity=.12;scene.add(halo);
   if(cue)Object.assign(cue,{obj:m,halo,gills,base:mat.emissiveIntensity});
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
// --- Mycelium: glowing threads under the trail floor that join each mushroom to its neighbours.
const myc=(()=>{
 const W=512,H=1024,px=v=>(v.x+4)*64,py=v=>(v.z+29)*64;
 const tex=canvasTex(W,H,(g)=>{
  g.globalCompositeOperation='lighter';g.lineCap='round';
  const col=c=>`rgb(${Math.round(c.r*255)},${Math.round(c.g*255)},${Math.round(c.b*255)})`;
  const thread=(a,b,c,w,alpha)=>{const mx=(a[0]+b[0])/2+(rnd()-.5)*70,my=(a[1]+b[1])/2+(rnd()-.5)*70;g.strokeStyle=c;g.globalAlpha=alpha;g.lineWidth=w;g.shadowColor=c;g.shadowBlur=10;g.beginPath();g.moveTo(...a);g.quadraticCurveTo(mx,my,...b);g.stroke();};
  for(const m of mushrooms){
   const a=[px(m.base),py(m.base)], c=col(m.col||new T.Color('#9cf'));
   const near=mushrooms.filter(n=>n!==m).sort((p,q)=>p.base.distanceTo(m.base)-q.base.distanceTo(m.base)).slice(0,3);
   for(const n of near)thread(a,[px(n.base),py(n.base)],c,1.4,.42);
   for(let i=0;i<9;i++){const ang=rnd()*pi*2,r=18+rnd()*46;thread(a,[a[0]+Math.cos(ang)*r,a[1]+Math.sin(ang)*r],c,1,.5);}
  }
  for(let i=0;i<160;i++){let x0=rnd()*W,y0=rnd()*H;g.strokeStyle='#b49ae0';g.globalAlpha=.11;g.lineWidth=.8;g.shadowBlur=4;g.beginPath();g.moveTo(x0,y0);for(let j=0;j<6;j++){x0+=(rnd()-.5)*40;y0+=(rnd()-.5)*40;g.lineTo(x0,y0);}g.stroke();}
 });
 const m=new T.Mesh(new T.PlaneGeometry(8,16),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}));
 m.rotation.x=-pi/2;m.position.set(0,.014,-21);scene.add(m);return m;
})();
// --- Paper lanterns (chōchin) in place of the flat lantern boxes, each on a cord with a warm light.
{
 const paper=canvasTex(256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ffd9a8');gr.addColorStop(.5,'#fff2dc');gr.addColorStop(1,'#ffc98f');g.fillStyle=gr;g.fillRect(0,0,w,h);g.strokeStyle='rgba(120,60,40,.55)';g.lineWidth=3;for(let y=16;y<h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}g.lineWidth=2;for(let x=0;x<w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}});
 const body=new T.SphereGeometry(.3,20,14);body.scale(1,1.28,1);
 const pm=new T.MeshStandardMaterial({map:paper,emissive:'#ffb877',emissiveMap:paper,emissiveIntensity:.62,roughness:.8,side:T.DoubleSide});
 const wood=materials.Wood, ring=new T.CylinderGeometry(.17,.17,.07,16), cordM=new T.LineBasicMaterial({color:'#3a2630'});
 for(const p of lanterns){
  const c=p.clone();c.y=3.55;
  const b=new T.Mesh(body,pm);b.position.copy(c);scene.add(b);
  for(const dy of [.4,-.4]){const r=new T.Mesh(ring,wood);r.position.set(c.x,c.y+dy,c.z);scene.add(r);}
  scene.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(c.x,c.y+.43,c.z),new T.Vector3(c.x,4.36,c.z)]),cordM));
  const l=new T.PointLight('#ffb36b',7.5,7.5,2);l.position.copy(c);scene.add(l);
 }
}
// --- Shelf fungi on the trail walls, and mycelium strands hanging from the ceiling with glowing tips.
{
 const shelf=new T.SphereGeometry(.5,18,6,0,pi,0,pi/2);shelf.scale(1,.46,1);
 const tints=['Mint','Lilac','Amber'].map(k=>new T.MeshStandardMaterial({color:materials[k].color,emissive:materials[k].emissive,emissiveIntensity:.32,roughness:.62}));
 for(let i=0;i<12;i++){
  const side=i%2?1:-1, z=-13.6-rnd()*15, y=.55+rnd()*2.3, mat=tints[Math.floor(rnd()*3)];
  for(let j=0,n=2+Math.floor(rnd()*3);j<n;j++){
   const s=.22+rnd()*.3, m=new T.Mesh(shelf,mat);m.scale.set(s,s,s*.85);m.rotation.y=side>0?-pi/2:pi/2;
   m.position.set(side*3.83,y+j*(.16+rnd()*.1),z+(rnd()-.5)*.5);scene.add(m);
  }
 }
 const pts=[],tips=[];
 for(let i=0;i<16;i++){const x=(rnd()-.5)*7.2,z=-13.4-rnd()*15.4,L=.25+rnd()*1.35;pts.push(x,4.35,z,x+(rnd()-.5)*.08,4.35-L,z);tips.push(x,4.35-L,z);}
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 scene.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:'#8d6fb3',transparent:true,opacity:.3})));
 const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(tips,3));
 scene.add(new T.Points(tg,new T.PointsMaterial({color:'#d9b8ff',size:.09,map:glowMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false})));
}
// --- Spores drifting up through the trail.
const spores=(()=>{
 const N=reduced?140:340,pos=new Float32Array(N*3),col=new Float32Array(N*3),meta=[];
 const pal=[new T.Color('#9fffd8'),new T.Color('#d8b8ff'),new T.Color('#ffd28f'),new T.Color('#ffffff')];
 for(let i=0;i<N;i++){pos.set([(rnd()-.5)*7.4,rnd()*4.2,-13.2-rnd()*15.6],i*3);col.set(pal[i%4].toArray(),i*3);meta.push([.05+rnd()*.14,rnd()*pi*2]);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));
 const p=new T.Points(g,new T.PointsMaterial({size:.06,map:glowMap,vertexColors:true,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}));
 scene.add(p);return {p,pos,meta,N,boost:0};
})();
// --- A ring of light runs out across the floor when a cap sings.
const ringGeo=new T.RingGeometry(.86,1,56);
for(const c of cues){const r=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:c.obj.material.emissive,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));r.rotation.x=-pi/2;r.position.set(c.obj.position.x,.03,c.obj.position.z);scene.add(r);c.ring=r;}
decal(new T.Vector3(0,.02,-36),new T.Color('#ff9a5a'),11,.16);
{ // a small tea set on the lounge's tea table
 const glaze=new T.MeshStandardMaterial({color:'#e9dccb',roughness:.35,emissive:'#3a2a20',emissiveIntensity:.25}), top=.585;
 const pot=new T.Mesh(new T.SphereGeometry(.11,20,14),glaze);pot.scale.set(1,.82,1);pot.position.set(0,top+.09,-39);scene.add(pot);
 const lid=new T.Mesh(new T.SphereGeometry(.03,10,8),glaze);lid.position.set(0,top+.185,-39);scene.add(lid);
 const spout=new T.Mesh(new T.CylinderGeometry(.012,.022,.13,8),glaze);spout.position.set(.12,top+.1,-39);spout.rotation.z=-1;scene.add(spout);
 const cupG=new T.CylinderGeometry(.045,.035,.06,14);
 for(const [dx,dz] of [[-.3,.22],[.28,.26]]){const c=new T.Mesh(cupG,glaze);c.position.set(dx,top+.03,-39+dz);scene.add(c);}
 const steam=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:'#ffe2c4',opacity:.12,transparent:true,depthWrite:false}));steam.position.set(0,top+.42,-39);steam.scale.set(.25,.5,1);scene.add(steam);
}
// The same voice always draws the same shape, even with audio muted.
const shapesOfSound=[
 'M20 51Q39 19 56 51T92 51M20 68Q39 36 56 68T92 68',
 'M56 17L91 56L56 95L21 56ZM56 34L76 56L56 78L36 56Z',
 'M28 73Q56 93 84 73M19 53Q56 82 93 53M34 34Q56 56 78 34'
];
for(const [i,c] of cues.entries()){
 const texture=canvasTex(112,112,g=>{
  const path=new Path2D(shapesOfSound[i]);
  g.lineWidth=9;g.lineCap='round';g.lineJoin='round';g.strokeStyle='rgba(255,255,255,.18)';g.stroke(path);
  g.lineWidth=4;g.strokeStyle='white';g.stroke(path);
 });
 const material=new T.SpriteMaterial({map:texture,color:c.obj.material.emissive,opacity:0,transparent:true,alphaTest:.012,depthWrite:false,toneMapped:false});
 c.glyph=new T.Sprite(material);c.glyph.visible=false;
 c.glyph.position.copy(c.obj.position);c.glyph.position.x-=Math.sign(c.obj.position.x)*.32;c.glyph.position.y+=c.obj.scale.y*.52+.29;
 c.glyph.scale.setScalar(.78);scene.add(c.glyph);
}
// Steady in-world footlights lead to the three existing caps, then the lounge.
if(inMall){
 const foot=new T.CircleGeometry(1,16);
 const lamps=[0xb2ffd5,0xd8bcff,0xffcd88].map(color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.65,toneMapped:false}));
 for(let i=0;i<20;i++){
  const m=new T.Mesh(foot,lamps[i<7?0:i<13?1:2]);
  m.rotation.x=-pi/2;m.scale.set(i%4===0?.07:.043,.045,1);
  m.position.set((i%2?1:-1)*(.5+.13*Math.sin(i)),.025,-12.2-i*1.01);
  scene.add(m);
 }
}
// --- Arrival: reaching the lounge opens a small card with where to go next.
const arrival=document.createElement('aside');arrival.id='arrival';arrival.hidden=true;arrival.setAttribute('aria-live','polite');
arrival.innerHTML='<p class="kicker">TOKYO / OBSERVATION LOUNGE</p><h2>You reached the lounge.</h2><p class="heard-line"></p><div class="row"><button type="button" data-again>Walk it again</button><a class="next" href="../../angel-machine.html">Next: the Angel Machine ▸</a></div><button type="button" class="x" aria-label="Close" data-close>×</button>';
if(inMall){
 const next=arrival.querySelector('.next'), exit=document.createElement('button');
 exit.type='button';exit.className='next';exit.textContent='Return to Mall';exit.onclick=returnToMall;
 next.replaceWith(exit);
}
app.append(arrival);let arrived=false,arrivalWait=0;
function arrive(){if(arrived)return;arrived=true;const n=cues.filter(c=>c.heard).length;arrival.querySelector('.heard-line').textContent=n===3?'You heard all three notes: mint, lilac and amber. '+(inMall?'The trail is quiet here. Stay for tea or return to the mall.':'Behind the Wing B fountain, a sealed machine is listening for the same songs.'):`You heard ${n} of 3 notes. Walk back through the trail slowly to hear the rest.`;arrival.hidden=false;}
arrival.querySelector('[data-close]').onclick=()=>{arrival.hidden=true;};
arrival.querySelector('[data-again]').onclick=()=>{reset();};
let ctx,master,started=false,muted=false,auto=false,trail=false,time=0,mode="synth",popTask;
let x=0,z=spawnZ,yaw=0,pitch=-.045,tick=performance.now(),walkPhase=0;
const keys=new Set(), touchKeys=new Set(), held=(...a)=>a.some(x=>keys.has(x)||touchKeys.has(x));
const status=el('status');
const clear=()=>{keys.clear();touchKeys.clear();};
let dragging=null;
function size(){const w=world.clientWidth,h=world.clientHeight;if(w&&h){renderer.setSize(w,h);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h);bloom.resolution.set(w/2,h/2);camera.aspect=w/h;camera.updateProjectionMatrix();}}
new ResizeObserver(size).observe(world);size();
function stopCue(c){if(c.voice&&ctx){c.voice.g.gain.cancelScheduledValues(ctx.currentTime);c.voice.g.gain.setTargetAtTime(0,ctx.currentTime,.023);try{c.voice.src.stop(ctx.currentTime+.12)}catch{}c.voice=null;}c.at=-100;}
function setAuto(v){auto=v;el('auto').setAttribute('aria-pressed',v);el('auto').textContent=v?'Stop auto-walk':'Auto-walk';}
function reset(){
 setAuto(false);clear();x=0;z=spawnZ;yaw=0;pitch=-.045;trail=false;walkPhase=0;
 arrived=false;arrivalWait=0;arrival.hidden=true;app.dataset.cueCount='0';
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
 stopCue(c);c.at=time;spores.boost=1;c.take=mode==="pops"?c.pop:null;c.fired=true;c.heard=true;el('meter').children[cues.indexOf(c)].classList.add('heard');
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
el('reset').onclick=()=>{if(started)reset();};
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
   if(!reduced)for(const c of cues){const cap=c.obj.position;look-=Math.sign(cap.x)*.83*Math.exp(-(((y+cap.z+1.12)/1.25)**2));}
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
  arrivalWait=yy>31.5&&!arrived?arrivalWait+dt:0;
  if(arrivalWait>=(auto?1.2:.5))arrive();
  if(zone!==app.dataset.zone){app.dataset.zone=zone;el('zone').textContent=zone==='lounge'?'Tokyo Observation Lounge':zone==='trail'?'Mushroom Trail':'Atrium';}
  if(!inTrail&&trail){for(const c of cues){stopCue(c);c.fired=false;}}
  trail=inTrail;
  if(inTrail)for(const c of cues){
   const p=c.obj.position, dz=Math.abs(z-p.z), dx=Math.abs(x-p.x);
   // Keep the center-line walk viable, but don't trigger from the far wall.
   if(dz>1.58||dx>4.7)c.fired=false;
   if(!c.fired&&dz<1.1&&dx<4.0&&time-c.at>1.3)sound(c);
  }
  for(const c of cues){
   const t=time-c.at,u=clamp(t<c.attack?t/c.attack:(c.dur-t)/(c.dur-c.attack),0,1),e=c.take?(c.take.curve[Math.floor(t*c.take.rate)]||0):.5-.5*Math.cos(pi*u);
   c.obj.material.emissiveIntensity=c.base+c.strength*e*(reduced?.40:1);c.halo.material.opacity=.12+e*(reduced?.13:.39);c.gills.material.emissiveIntensity=.55+1.2*e;
   const voiceAge=time-c.at, glyphLife=reduced?2.5:2.15;
   const glyphOpen=voiceAge>=0&&voiceAge<glyphLife;
   c.glyph.visible=glyphOpen;
   if(glyphOpen){
    c.glyph.material.opacity=reduced?.88:Math.min(.94,voiceAge*8,(glyphLife-voiceAge)*2.4);
    c.glyph.scale.setScalar(reduced?.78:.74+Math.min(.12,voiceAge*.3));
   }
   const rt=(time-c.at)/1.7;if(rt>=0&&rt<1){c.ring.scale.setScalar(.3+rt*(reduced?1.2:3.4));c.ring.material.opacity=(1-rt)*(reduced?.3:.65);}else c.ring.material.opacity=0;
  }
 }
 if(!reduced&&!document.hidden){
  spores.boost=Math.max(0,spores.boost-dt*.6);
  const a=spores.pos,sp=1+spores.boost*3.5;
  for(let i=0;i<spores.N;i++){const [v,ph]=spores.meta[i];a[i*3+1]+=v*dt*sp;a[i*3]+=Math.sin(time*.6+ph)*dt*.05;if(a[i*3+1]>4.25)a[i*3+1]=.05;}
  spores.p.geometry.attributes.position.needsUpdate=true;
  myc.material.opacity=.45+.08*Math.sin(time*.8)+spores.boost*.22;
 }
 camera.position.set(x,1.60,z);camera.rotation.set(pitch,yaw,0,'YXZ');
 if(ctx&&ctx.state==='running'){
  const l=ctx.listener,fx=-Math.sin(yaw),fz=-Math.cos(yaw);
  if(l.positionX){l.positionX.value=x;l.positionY.value=1.6;l.positionZ.value=z;l.forwardX.value=fx;l.forwardY.value=0;l.forwardZ.value=fz;l.upX.value=0;l.upY.value=1;l.upZ.value=0;}
  else {l.setPosition(x,1.6,z);l.setOrientation(fx,0,fz,0,1,0);}
 }
 composer.render(dt);
}
requestAnimationFrame(frame);
