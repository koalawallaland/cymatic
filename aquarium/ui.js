import {EXHIBITS,ARRIVAL,PALETTES,aquariumStep} from './scene.js?v=shrine1';
import {createRitual,SEALS} from './temple.js?v=shrine1';
import {renderSanctuaryBackdrop} from './fallback-art.js?v=shrine1';
import {walkingPath,free} from '../zeptoverse/navigation.js?v=room2';
const $=id=>document.getElementById(id),canvas=$('view'),pond=$('pond'),map=$('map'),facts=$('facts'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
let chosen=null,ready=false,paused=reduce.matches,approach=null,engine=null,compat=false;
const labels=['I','II','III','IV'];
const find=id=>EXHIBITS.find(e=>e.id===id);
const seal=id=>SEALS.find(e=>e.id===id);
function refreshRitual(){if(!engine)return;const r=engine.ritual;$('seal-count').textContent=r.complete?'MOONWELL AWAKENED':r.count+' / 4 SEALS AWAKENED';$('seal-count').classList.toggle('awake',r.complete);$('attune').textContent=chosen&&r.has(chosen)?'Seal awakened':'Awaken seal';if(chosen) $('attune').disabled=r.has(chosen)||$('ripple').disabled;for(const e of EXHIBITS){const mark=$('seal-'+e.id);if(mark)mark.textContent=r.has(e.id)?'✧ Awake':'◇ Dormant';}}
function describe(id=null,moving=false){chosen=id;const e=find(id);$('number').textContent=e?'CURRENT / '+labels[EXHIBITS.indexOf(e)]+' · '+seal(id).name.toUpperCase():'HIDDEN SANCTUARY';$('title').textContent=e?e.name:'Where the moon meets the water.';$('hint').textContent=e?(moving?'Approaching…':e.subtitle):(compat?'Tap the basin · Explore the four currents':'Drag to look · Tap a basin or floor to walk');for(const name of ['feed','ripple','light','observe','attune']){$(name).hidden=!e;$(name).disabled=moving;}if(e&&!moving)$('light').textContent='Light · '+PALETTES[engine.palette(id)].name;$('note').textContent='';refreshRitual();}
function focus(id){if(!ready)return;if(map.open)map.close();describe(id,!compat);engine.go(find(id),()=>describe(id));}
function entrance(){if(!ready)return;if(map.open)map.close();engine.go(ARRIVAL,()=>describe());describe();}
function setPaused(on){paused=on;$('motion').textContent=paused?'Resume motion':'Pause motion';}
$('motion').onclick=()=>setPaused(!paused);setPaused(paused);
$('explore').onclick=()=>map.showModal();$('entrance').onclick=entrance;
for(const dlg of [map,facts])for(const b of dlg.querySelectorAll('[data-close]'))b.onclick=()=>dlg.close();
for(const [i,e] of EXHIBITS.entries()){const b=document.createElement('button');const n=document.createElement('span');n.className='place-number';n.textContent=labels[i];const txt=document.createElement('span');txt.className='place-text';const title=document.createElement('b');title.textContent=e.name;const sub=document.createElement('small');sub.textContent=e.subtitle;txt.append(title,sub);const badge=document.createElement('span');badge.id='seal-'+e.id;badge.className='map-seal';badge.textContent='◇ Dormant';b.append(n,txt,badge);b.onclick=()=>focus(e.id);$('places').append(b);}
$('feed').onclick=()=>{if(engine.feed(chosen)){setPaused(false);$('note').textContent='A few little morsels. Watch the fish gather.';}else $('note').textContent='Give them a moment before feeding again.';};
$('ripple').onclick=()=>{setPaused(false);engine.ripple(chosen);$('note').textContent='A quiet ripple moves through the water.';};
$('light').onclick=()=>{const p=PALETTES[(engine.palette(chosen)+1)%PALETTES.length];engine.setPalette(chosen,p.id);$('light').textContent='Light · '+p.name;};
$('attune').onclick=()=>{const result=engine.attune(chosen);$('note').textContent=result.message;refreshRitual();if(result.ok&&!result.already)setPaused(false);};
$('observe').onclick=()=>{const e=find(chosen);if(!e)return;$('fact-title').textContent=e.name;$('fact-subtitle').textContent=e.subtitle;$('fact-copy').textContent=e.desc;facts.showModal();};
function cooldown(){if(chosen&&!$('feed').hidden&&!$('ripple').disabled){const n=Math.ceil(engine.cooldown(chosen));$('feed').disabled=n>0;$('feed').textContent=n>0?'Feed · '+n+'s':'Feed fish';}}
async function live(){
 const [T,{buildAquarium}]=await Promise.all([import('three'),import('./scene.js?v=shrine1')]);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
 const scene=new T.Scene();scene.background=new T.Color('#1b3838');scene.fog=new T.Fog('#1b3838',20,42);scene.add(new T.HemisphereLight('#e1ecd1','#284846',1.65));const key=new T.DirectionalLight('#e5e0b5',.85);key.position.set(0,5,3);scene.add(key);
 const colliders=[],aquarium=buildAquarium({scene,colliders,quality:'low'});
 const camera=new T.PerspectiveCamera(65,1,.045,48);camera.rotation.order='YXZ';const goalQ=new T.Quaternion(),lookMat=new T.Matrix4(),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);let route=[],done=null,enabled=true;
 const orient=(look,p=camera.position)=>{lookMat.lookAt(p,new T.Vector3(...look),camera.up);goalQ.setFromRotationMatrix(lookMat);};camera.position.set(...ARRIVAL.p);orient(ARRIVAL.look);camera.quaternion.copy(goalQ);
 const hits=EXHIBITS.map(e=>{const low=e.id==='garden',o=new T.Mesh(new T.CylinderGeometry(e.r,e.r,low?1.2:2.9,24),new T.MeshBasicMaterial());o.position.set(e.x,low?.6:1.45,e.z);o.userData.exhibit=e;o.updateMatrixWorld();return o;});
 function resize(){const w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.fov=Math.min(110,Math.max(65,2*Math.atan(Math.tan(Math.PI/5)/(w/h))*180/Math.PI));camera.updateProjectionMatrix();renderer.setSize(w,h,false);}resize();addEventListener('resize',resize);
 const travel=(v,cb)=>{route=walkingPath(camera.position.toArray(),v.p,colliders);done=cb;orient(v.look,new T.Vector3(...v.p));if(!route.length){if(camera.position.distanceTo(new T.Vector3(...v.p))<.1)cb?.();else {describe();$('note').textContent='Path obstructed. Try another angle.';}return;}if(reduce.matches){camera.position.set(...v.p);camera.quaternion.copy(goalQ);route=[];done?.();done=null;}};
 function cancel(){route=[];done=null;describe();goalQ.copy(camera.quaternion);}
 let pointer=null;
 canvas.addEventListener('pointerdown',e=>{if(!enabled||map.open||facts.open)return;pointer={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!pointer)return;const dx=e.clientX-pointer.lastX,dy=e.clientY-pointer.lastY;if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>7&&!pointer.moved){pointer.moved=true;cancel();}if(pointer.moved){camera.rotation.y-=dx*.0046;camera.rotation.x=Math.max(-1.05,Math.min(1.05,camera.rotation.x-dy*.0046));goalQ.copy(camera.quaternion);}pointer.lastX=e.clientX;pointer.lastY=e.clientY;});
 canvas.addEventListener('pointercancel',()=>pointer=null);
 canvas.addEventListener('pointerup',e=>{if(!pointer)return;const tap=!pointer.moved;pointer=null;if(!tap)return;const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);const hit=ray.intersectObjects(hits,false)[0];if(hit){const d=hit.object.userData.exhibit;if(chosen===d.id&&!route.length){setPaused(false);aquarium.ripple(d.id,(hit.point.x-d.x)*.72,(hit.point.z-d.z)*.72);$('note').textContent='A ripple at your fingertips.';}else focus(d.id);return;}const p=ray.ray.intersectPlane(plane,new T.Vector3());if(p&&free(p.x,p.z,colliders)){cancel();route=walkingPath(camera.position.toArray(),[p.x,1.75,p.z],colliders);}});
 const keys=new Set();addEventListener('keydown',e=>{if(!enabled||map.open||facts.open||!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)||e.target.matches?.('button,input,textarea'))return;e.preventDefault();if(!keys.size)cancel();keys.add(e.code);});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();enabled=false;compatibility();});
 let previous=performance.now(),t=0;
 function tick(now){if(!enabled)return;requestAnimationFrame(tick);const dt=Math.min(.05,(now-previous)/1000);previous=now;if(document.hidden)return;
  if(!map.open&&!facts.open){if(route.length){const target=new T.Vector3(...route[0]),delta=target.clone().sub(camera.position),d=delta.length(),s=dt*4.3;if(d<s){camera.position.copy(target);route.shift();if(!route.length){done?.();done=null;}}else camera.position.addScaledVector(delta,s/d);}if(keys.size){const d=new T.Vector3((keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),0,(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)).normalize().applyAxisAngle(new T.Vector3(0,1,0),camera.rotation.y).multiplyScalar(dt*3.3);if(free(camera.position.x+d.x,camera.position.z,colliders))camera.position.x+=d.x;if(free(camera.position.x,camera.position.z+d.z,colliders))camera.position.z+=d.z;}camera.quaternion.slerp(goalQ,1-Math.exp(-dt*8));}
  if(!paused){t+=dt;aquarium.update(dt,t,reduce.matches);}cooldown();renderer.render(scene,camera);
 }
 renderer.render(scene,camera);canvas.hidden=false;pond.hidden=true;document.body.classList.remove('compat');$('mode').hidden=true;
 engine={go:travel,ritual:aquarium.ritual,attune:id=>aquarium.attune(id),feed:id=>aquarium.feed(id),ripple:id=>aquarium.ripple(id),setPalette:(id,p)=>aquarium.setPalette(id,p),palette:id=>aquarium.tanks.get(id)?.palette??0,cooldown:id=>aquarium.getCooldown(id)};
 ready=true;describe();requestAnimationFrame(tick);
}
// The alternate pond uses the same bounded simulation when WebGL is not available.
// No pretending a flat scene is the live 3D gallery.
function compatibility(){
 compat=true;canvas.hidden=true;pond.hidden=false;document.body.classList.add('compat');$('mode').hidden=false;
 const ctx=pond.getContext('2d'),data=new Map(),ritual=createRitual(),backdrop=document.createElement('canvas');let w=0,h=0,t=0,last=performance.now();
 for(const [idx,e] of EXHIBITS.entries()){const fish=[];for(let i=0;i<7;i++){const phase=i*6.2832/7,rad=.46+.06*(i%3);fish.push({phase,radius:rad,speed:.25+.038*(i%4),base:.62+i%3*.10,wave:.06,seed:i*1.7,limit:.84,minY:.4,maxY:.92,x:Math.cos(phase)*rad,z:Math.sin(phase)*rad,y:.7,yaw:0,c:i%5});}data.set(e.id,{fish,palette:0,food:null,dist:null,cd:0,ripples:[]});}
 function size(){w=innerWidth;h=innerHeight;const r=Math.min(devicePixelRatio,1.5);pond.width=w*r;pond.height=h*r;ctx.setTransform(r,0,0,r,0,0);backdrop.width=Math.round(w*r);backdrop.height=Math.round(h*r);const b=backdrop.getContext('2d');b.setTransform(r,0,0,r,0,0);renderSanctuaryBackdrop(b,w,h);}size();addEventListener('resize',size);
 function ripple(id,x=0,z=0){const d=data.get(id);if(!d)return false;d.ripples.push({x,z,t:0});d.dist={x,z,life:1};return true;}
 function feed(id){const d=data.get(id);if(!d||d.cd>0)return false;d.cd=8;d.food={x:.12,z:0,y:.75,life:5.4};ripple(id,.12,0);return true;}
 engine={go(v,cb){cb?.();},ritual,attune(id){const result=ritual.attune(id,PALETTES[data.get(id).palette].id);if(result.ok&&!result.already)ripple(id);return result;},feed,ripple,setPalette(id,p){data.get(id).palette=PALETTES.findIndex(x=>x.id===p);},palette:id=>data.get(id)?.palette??0,cooldown:id=>data.get(id)?.cd??0};ready=true;describe(chosen||null);
 const colors=['#e48855','#fff3da','#e2afc9','#c94b47','#88a4c3'];
 function fish(f,cx,cy,r){const x=cx+f.x*r,y=cy+f.z*r*.62,sz=r*(.105+f.y*.055);ctx.save();ctx.translate(x,y);ctx.rotate(-f.yaw);ctx.scale(sz,sz);const color=colors[f.c];ctx.fillStyle=color;ctx.strokeStyle='#ffe8c19a';ctx.lineWidth=.035;
  ctx.beginPath();ctx.moveTo(-.46,0);ctx.quadraticCurveTo(-.92,-.49,-1.44,-.42);ctx.quadraticCurveTo(-1.08,0,-1.42,.46);ctx.quadraticCurveTo(-.7,.47,-.46,0);ctx.fill();ctx.stroke();
  const g=ctx.createLinearGradient(0,-.42,0,.42);g.addColorStop(0,'#fff0cf');g.addColorStop(.36,color);g.addColorStop(1,'#735067');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,.82,.47,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#1c1324';ctx.beginPath();ctx.arc(.51,-.22,.065,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(.53,-.24,.021,0,Math.PI*2);ctx.fill();ctx.restore();}
 function draw(now){requestAnimationFrame(draw);const dt=Math.min(.05,(now-last)/1000);last=now;if(document.hidden)return;if(!paused)t+=dt;const e=find(chosen)||EXHIBITS[0],d=data.get(e.id),pal=PALETTES[d.palette];if(!paused){d.cd=Math.max(0,d.cd-dt);if(d.food&&(d.food.life-=dt)<=0)d.food=null;if(d.dist&&(d.dist.life-=dt)<=0)d.dist=null;for(const f of d.fish)aquariumStep(f,dt,t,d.food,d.dist);for(const r of d.ripples)r.t+=dt;d.ripples=d.ripples.filter(r=>r.t<1.8);}
  ctx.drawImage(backdrop,0,0,w,h);const cx=w/2,cy=h*.55,r=Math.min(w*.36,h*.275);
  // A carved stone cistern, glowing seals and a four-point rune path.
  ctx.save();ctx.shadowBlur=ritual.complete?35:12;ctx.shadowColor='#a4e9c1';ctx.strokeStyle='#70bda77a';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(cx,cy+16,r+23,r*.65+23,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  const plinth=ctx.createLinearGradient(cx-r,cy,cx+r,cy+r*.26);plinth.addColorStop(0,'#334e45');plinth.addColorStop(.45,'#89957d');plinth.addColorStop(.76,'#71836e');plinth.addColorStop(1,'#344b43');
  ctx.fillStyle=plinth;ctx.beginPath();ctx.ellipse(cx,cy+23,r+13,r*.65+14,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#30493f';ctx.beginPath();ctx.ellipse(cx,cy+8,r+17,r*.65+16,0,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.shadowBlur=22;ctx.shadowColor=pal.glow;ctx.strokeStyle='#b6b791';ctx.lineWidth=10;ctx.beginPath();ctx.ellipse(cx,cy,r+7,r*.65+7,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  for(let j=0;j<20;j++){const a=j*Math.PI/10;ctx.strokeStyle='#405b4c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx+(r+3)*Math.cos(a),cy+(r*.65+3)*Math.sin(a));ctx.lineTo(cx+(r+14)*Math.cos(a),cy+(r*.65+14)*Math.sin(a));ctx.stroke();}
  for(const [i,e] of EXHIBITS.entries()){const a=Math.PI/4+i*Math.PI/2,x=cx+(r+13)*Math.cos(a),y=cy+(r*.65+12)*Math.sin(a);ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle=ritual.has(e.id)?'#b6ffcc':'#688479';ctx.shadowBlur=ritual.has(e.id)?16:0;ctx.shadowColor='#9cf3c0';ctx.fillRect(-5,-5,10,10);ctx.restore();}
  if(ritual.complete){ctx.save();ctx.globalAlpha=.7;ctx.shadowBlur=30;ctx.shadowColor='#d5ffbf';ctx.fillStyle='#c7f8c2';ctx.beginPath();ctx.arc(cx,h*.18,7,0,Math.PI*2);ctx.fill();ctx.restore();}
  ctx.save();ctx.beginPath();ctx.ellipse(cx,cy,r,r*.65,0,0,Math.PI*2);ctx.clip();const water=ctx.createRadialGradient(cx-r*.28,cy-r*.3,0,cx,cy,r);water.addColorStop(0,'#4f8585');water.addColorStop(.48,'#2a6267');water.addColorStop(1,'#142f3f');ctx.fillStyle=water;ctx.fillRect(cx-r,cy-r,cx+r,cy+r);ctx.globalAlpha=.20;ctx.fillStyle=pal.color;ctx.fillRect(cx-r,cy-r,r*2,r*2);ctx.globalAlpha=1;
  for(let j=0;j<18;j++){const a=j*2.39996,rr=r*.83*Math.sqrt((j+.5)/18);ctx.strokeStyle='#cfedf11b';ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(cx+rr*Math.cos(a),cy+rr*Math.sin(a)*.6,16+5*Math.sin(j),5,0,0,Math.PI*2);ctx.stroke();}
  for(const f of [...d.fish].sort((a,b)=>a.y-b.y))fish(f,cx,cy,r);
  if(d.food){ctx.fillStyle='#ffcc81';for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(cx+r*(d.food.x+(i%3-1)*.04),cy+(i-2)*3,2.5,0,Math.PI*2);ctx.fill();}}
  for(const rr of d.ripples){ctx.strokeStyle='rgba(231,250,250,'+(.65*(1-rr.t/1.8))+')';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(cx+rr.x*r,cy+rr.z*r*.62,Math.max(4,rr.t*r*.55),Math.max(3,rr.t*r*.33),0,0,Math.PI*2);ctx.stroke();}ctx.restore();ctx.strokeStyle='#a4c2a4';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(cx,cy,r+10,r*.65+7,0,0,Math.PI*2);ctx.stroke();cooldown();
 }
 pond.onclick=e=>{const cx=w/2,cy=h*.55,r=Math.min(w*.36,h*.275),x=(e.clientX-cx)/r,z=(e.clientY-cy)/(r*.62);if(x*x+z*z>1)return;if(!chosen)describe('moon');setPaused(false);ripple(chosen,x,z);};requestAnimationFrame(draw);
}
live().catch(()=>compatibility());
