// Fictional arcade flight, in the existing Mall World scene and renderer.
import * as T from 'three';
import {loadScout} from './scout-model.js?v=1';
export const SCOUT_HOME=Object.freeze([863.9, .52, 6.55]);
export const SCOUT_SITE=Object.freeze([880, 5.2, 12.2]);
export const SCOUT_SAVE='mw-eyes-above-survey-v1';
export const inRange=(p,point,r)=>Math.hypot(p.x-point[0],p.z-point[2])<=r;
// Steering uses +x for forward and +z for right, even while the camera eases.
export function flightCue(pos,target,returning){
 const x=target[0]-pos.x, z=target[2]-pos.z;
 if(inRange(pos,target,returning?2.4:2.25))return returning?'Land':'Scan';
 const directions=['↑ Forward','↗ Forward + right','→ Right','↘ Back + right','↓ Back','↙ Back + left','← Left','↖ Forward + left'];
 return directions[(Math.round(Math.atan2(z,x)*4/Math.PI)+8)%8];
}
export function surveySaved(storage){try{const s=JSON.parse(storage.getItem(SCOUT_SAVE));return s?.version===1&&s.street==='Lantern Lane';}catch{return false;}}
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function flightStep(p,x,z,dt){return {x:clamp(p.x+x*dt*7.1,858,889),z:clamp(p.z+z*dt*6.4,6.55,16.65)};}
// In the preview the scout lives on the balcony pad. In the full game it follows KT down the street (dream-scout-follow.js)
// and open(start) sends it up from wherever it is hovering; it comes back to that same spot.
export function mountWilshireFlight({scene,camera,preview,pause,enter,getActive,onEnd,storage}){
 let home=SCOUT_HOME,[hx,hy,hz]=home;const [sx,sy,sz]=SCOUT_SITE;
 const shelf=new T.Group();shelf.name='KT condo · Eyes Above balcony';shelf.position.set(hx,0,hz);scene.add(shelf);
 const material=(c)=>new T.MeshStandardMaterial({color:c,roughness:.72});
 const concrete=material('#ac99a7'),rail=material('#504254'),warm=material('#dcc4a2');
 const box=(x,y,z,w,h,d,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);shelf.add(o);};
 if(preview){
 box(0,.25,-.22,3.3,.38,2.65,concrete);
 box(0,.46,-.19,3.34,.12,2.65,warm);
 box(0,1.06,1.07,3.35,.075,.06,rail);
 for(const x of [-1.65,-1.1,-.55,0,.55,1.1,1.65])box(x,.77,1.07,.045,.64,.05,rail);
 for(const x of [-1.65,1.65]){box(x,1.06,-.20,.06,.075,2.55,rail);for(const z of [-1.43,-.8,-.2,.45])box(x,.77,z,.045,.64,.05,rail);}
 }
 const rings=new T.Group();rings.name='Eyes Above beacons';rings.visible=false;scene.add(rings);
 const ring=(x,y,z,c)=>{const m=new T.Mesh(new T.RingGeometry(.67,.75,56),new T.MeshBasicMaterial({color:c,side:T.DoubleSide,toneMapped:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);rings.add(m);return m;};
 const pad=ring(hx,hy+.02,hz,'#f8d2a8'), marker=ring(sx,sy-.05,sz,'#ffbde8');
 const eye=new T.Mesh(new T.OctahedronGeometry(.22),new T.MeshBasicMaterial({color:'#ffe0f8',toneMapped:false}));eye.position.set(sx,sy+.45,sz);rings.add(eye);
 let model=null,loading=null,mode='closed',scanned=false,black=false,resume=false,rest=0,hint='',lastText='',coolDown=0,auto=false,autoHold=0;
 const keys=new Set(),pressed=new Set();
 const pos=new T.Vector3(...SCOUT_HOME), desired=new T.Vector3(), look=new T.Vector3(), aim=new T.Vector3();
 const night=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const panel=document.createElement('section');panel.id='wilshire-flight';panel.hidden=true;panel.setAttribute('aria-label','Eyes Above flight controls');
 panel.innerHTML=`<style>
 #wilshire-flight[hidden]{display:none!important}
 #wilshire-flight{position:fixed;z-index:40;inset:max(13px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));pointer-events:none;display:flex;flex-direction:column;justify-content:space-between;color:#fff4f8;text-shadow:0 1px 2px #21132b;font:15px/1.38 system-ui}
 body.mw-flight :is(#quiet-bar,#hud,#dream-hud,#touch,#use,#jump,#alert,#mode-toast,#quest-button,#zone,#hint,#drones-hud,#dialogue){visibility:hidden!important}
 #wilshire-flight .brief,#wilshire-flight .deck{width:min(100%,460px);box-sizing:border-box;border:1px solid #d4a8c9;border-radius:14px;background:#20172bef;padding:10px 13px;pointer-events:auto}
 #wilshire-flight .deck{align-self:center;display:grid;gap:8px}
 #wilshire-flight .kicker{font:750 11px/1.2 ui-monospace,monospace;letter-spacing:.16em;color:#efbada}
 #wilshire-flight h2{font:700 25px/1.1 Georgia,serif;margin:4px 0}
 #wilshire-flight p{margin:3px 0}#wilshire-flight .row{display:flex;gap:6px;flex-wrap:wrap}
 #wilshire-flight button{min-height:44px;border:1px solid #d9b0d0;border-radius:8px;padding:6px 10px;background:#473251;color:#fff5fa;font:650 14px system-ui;touch-action:none}
 #wilshire-flight button:disabled{opacity:.45}#wilshire-flight button.anchor:not(:disabled){background:#f2cbe3;color:#211528}
 #wilshire-flight button:focus-visible{outline:3px solid #fff0a8;outline-offset:2px}
 @media(max-height:510px){#wilshire-flight h2{display:none}#wilshire-flight .deck{padding:6px 8px;gap:4px}#wilshire-flight button{min-height:44px}}
 </style><div class="brief"><div class="kicker">CRYNET / EYES ABOVE</div><h2>Wilshire after closing</h2><p data-note role="status" aria-live="polite"></p><p data-track aria-live="off"></p></div>
 <div class="deck"><div class="row" aria-label="Steer the scout"><button data-move="up" aria-label="Forward">↑ Forward</button><button data-move="left" aria-label="Glide left">← Left</button><button data-move="down" aria-label="Back">↓ Back</button><button data-move="right" aria-label="Glide right">→ Right</button></div>
 <div class="row"><button class="anchor" data-flight="launch">Launch scout</button><button data-flight="auto" aria-pressed="false">Auto-fly</button><button class="anchor" data-flight="scan">Scan</button><button class="anchor" data-flight="land">Land</button><button data-flight="exit">${preview?'Restart':'Call it back'}</button></div></div>`;
 document.body.append(panel);
 const q=(x)=>panel.querySelector(x), move=[...panel.querySelectorAll('[data-move]')], action=[...panel.querySelectorAll('[data-flight]')];
 const route=()=>scanned?home:SCOUT_SITE;
 const nearScan=()=>inRange(pos,SCOUT_SITE,2.25),nearHome=()=>inRange(pos,home,2.4);
 function paint(){
  const flying=mode==='air';
  const message=(auto&&flying?(scanned?(black?'Auto-fly · the street went dark. Returning to the balcony.':preview?'Auto-fly · returning to the balcony.':'Auto-fly · bringing the scout back to you.'):'Auto-fly · following the pink survey marker.'):'')||hint||(mode==='loading'?'Waking up the scout…':mode==='ready'?(preview?'There’s still light on Wilshire. Put your scout in the air.':'Your scout is beside you. Put it in the air.'):mode==='landing'?'Bringing the scout home.':mode==='done'?'Lantern Lane surveyed. Scout home.':(black?'The street just went dark. Follow the amber ring home.':scanned?'Survey recorded. Follow the amber ring back to you.':nearScan()?'Over Lantern Lane. Scan the block.':preview?'Fly toward the pink marker across Wilshire.':'Fly anywhere on the block. The pink marker is Lantern Lane.'));
  if(message!==lastText){q('[data-note]').textContent=message;lastText=message;}
  const v=route(),dist=Math.round(Math.hypot(pos.x-v[0],pos.z-v[2]));
  const feed=flying?(scanned?(preview?'RETURN TO BALCONY':'BACK TO KT'):'LANTERN LANE')+' · '+dist+' m · '+flightCue(pos,v,scanned):'';
  if(q('[data-track]').textContent!==feed)q('[data-track]').textContent=feed;
  move.forEach(b=>{b.disabled=!flying;});
  const toggle=q('[data-flight=auto]');
  const autoLabel=auto?'Stop auto-fly':'Auto-fly';
  if(toggle.textContent!==autoLabel){toggle.textContent=autoLabel;toggle.setAttribute('aria-pressed',String(auto));}
  for(const b of action){const a=b.dataset.flight;b.disabled=a==='auto'?mode!=='ready'&&!flying:a==='launch'?mode!=='ready':a==='scan'?(!flying||scanned||!nearScan()):a==='land'?(!flying||(preview&&!scanned)||!nearHome()):false;}
  pad.visible=scanned||!preview||mode==='ready'||mode==='landing';marker.visible=eye.visible=flying&&!scanned;
 }
 function stop(){
  mode='closed';auto=false;keys.clear();pressed.clear();rings.visible=false;if(model)model.visible=false;
  panel.hidden=true;document.body.classList.remove('mw-flight');hint='';
  if(resume)enter();else document.getElementById('intro').hidden=false;
 }
 function cancelAuto(){if(auto){auto=false;paint();}autoHold=0;}
 function toggleAuto(){
  if(auto){cancelAuto();paint();return;}
  if(mode!=='ready'&&mode!=='air')return;
  keys.clear();pressed.clear();auto=true;autoHold=0;
  if(mode==='ready')act('launch',true);
  paint();
 }
 function act(a,automatic=false){
  if(a==='auto'){toggleAuto();return;}
  if(!automatic)cancelAuto();
  if(a==='exit'){if(preview)location.reload();else stop();return;}
  if(a==='launch'&&mode==='ready'){mode='air';hint='';}
  if(a==='scan'&&mode==='air'&&!scanned&&nearScan()){
   scanned=true;
   // Only the spoiler-free dusk teaser loses local power here. The full chapter retains its canonical Event.
   if(preview)black=true;
   else hint='';
  }
  if(a==='land'&&mode==='air'&&(scanned||!preview)&&nearHome()){mode='landing';cancelAuto();rest=0;keys.clear();pressed.clear();hint='';}
  paint();
 }
 action.forEach(b=>b.onclick=()=>act(b.dataset.flight));
 move.forEach(b=>{
  const down=e=>{e.preventDefault();cancelAuto();pressed.add(b.dataset.move);b.setPointerCapture?.(e.pointerId);};
  const up=()=>pressed.delete(b.dataset.move);
  b.addEventListener('pointerdown',down);for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,up);
 });
 const dirs={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
 addEventListener('keydown',e=>{
  if(mode==='closed')return;
  const k=dirs[e.code];
  if(e.code==='Tab')return;
  if(e.target.closest?.('#wilshire-flight button')&&['Space','Enter'].includes(e.code))return;
  e.stopImmediatePropagation();e.preventDefault();
  if(k){cancelAuto();keys.add(k);}else if(!e.repeat&&e.code==='KeyE')act(mode==='ready'?'launch':scanned?'land':'scan');
  else if(!e.repeat&&e.code==='Escape'){if(auto){cancelAuto();paint();}else if(!preview)stop();}
 },true);
 addEventListener('keyup',e=>{if(dirs[e.code])keys.delete(dirs[e.code]);},true);
 const clearControls=()=>{cancelAuto();keys.clear();pressed.clear();};
 addEventListener('blur',clearControls);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearControls();});
 function open(start){
  if(mode!=='closed')return;
  home=Array.isArray(start)&&start.length===3&&start.every(Number.isFinite)?start:SCOUT_HOME;[hx,hy,hz]=home;pad.position.set(hx,preview?hy+.02:.06,hz);
  resume=getActive();pause();document.getElementById('intro').hidden=true;
  panel.hidden=false;document.body.classList.add('mw-flight');pos.set(...home);
  desired.set(hx-2.25,2.8,hz+3.4);look.set(hx+.65,.88,hz+.22);
  mode=model?(preview?'ready':'air'):'loading';rings.visible=true;scanned=black=false;cancelAuto();hint='';paint();
  if(model){model.visible=true;if(preview)q('[data-flight=launch]').focus();return;}
  loading??=loadScout(T,.90).then(obj=>{model=obj;model.name='KT Meshy scout · Wilshire';scene.add(model);model.visible=false;return obj;}).catch(()=>{loading=null;return null;});
  loading.then(obj=>{
   if(mode!=='loading')return;
   if(!obj){hint='The 3D scout could not load. Restart to try again.';paint();return;}
   obj.visible=true;mode=preview?'ready':'air';paint();if(preview)q('[data-flight=launch]').focus();
  });
 }
 function update(dt,time){
  if(mode==='closed')return;
  if(mode==='air'){
   const held=k=>pressed.has(k)||keys.has(k);
   const padInput=[...navigator.getGamepads?.()||[]].find(Boolean);
   const axis=n=>Math.abs(n||0)>.23?n:0;
   let a=Number(held('up'))-Number(held('down'))-axis(padInput?.axes[1]);
   let b=Number(held('right'))-Number(held('left'))+axis(padInput?.axes[0]);
   if(keys.size||pressed.size||a||b)cancelAuto();
   if(auto){
    autoHold=Math.max(0,autoHold-dt);
    if(!autoHold&&pos.y>=4.2){
     if(!scanned&&nearScan()){
      act('scan',true);autoHold=.7;
     }else if(scanned&&nearHome())act('land',true);
     else{
      const target=route(),dx=(target[0]-pos.x)/7.1,dz=(target[2]-pos.z)/6.4;
      const norm=Math.max(.2,Math.hypot(dx,dz));
      a=.72*dx/norm;b=.72*dz/norm;
     }
    }
   }
   const length=Math.max(1,Math.hypot(a,b));
   const step=flightStep(pos,a/length,b/length,dt);pos.x=step.x;pos.z=step.z;
   if(padInput){const hit=padInput.buttons[0]?.pressed;if(hit&&!coolDown){act(scanned?'land':'scan');}coolDown=Number(!!hit);}
   pos.y+=((5.2-pos.y)*(1-Math.exp(-4.4*dt)));
   if(model){model.rotation.y=Math.PI*.5+Math.atan2(-b,Math.abs(a)+1.8)*.51;model.rotation.z=(night?0:-b*.14);}
  }else if(mode==='landing'){
   rest+=dt;pos.lerp(aim.set(...home),1-Math.exp(-4.8*dt));
   if(rest>1.35){
    mode='done';pos.set(...home);
    if(!preview){if(scanned)try{storage.setItem(SCOUT_SAVE,JSON.stringify({version:1,street:'Lantern Lane'}));}catch{}stop();return;}
    else{panel.hidden=true;onEnd();}
   }
  }
  if(model){model.position.copy(pos);if(mode!=='air'){model.rotation.y=Math.PI*.5;model.rotation.z=0;}}
  eye.position.y=sy+.48+(night?0:.11*Math.sin(time*3));
  const f=night?1:1-Math.exp(-5*dt);
  const onPad=mode!=='air';
  desired.lerp(aim.set(pos.x-(onPad?2.25:5.4),pos.y+(onPad?2.28:2.35),pos.z+(onPad?3.4:1.9)),f);
  look.lerp(aim.set(pos.x+(onPad?.65:3.6),pos.y+(onPad?.36:-.18),pos.z+(onPad?.22:0)),f);
  paint();
 }
 return {open,update,applyCamera(){if(mode==='closed')return;camera.position.copy(desired);camera.lookAt(look);},get active(){return mode!=='closed';},get lightPosition(){return pos;},get blackout(){return black;},get state(){return mode;},get surveyed(){return scanned;}};
}
