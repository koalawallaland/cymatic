import {perform} from './roam-performances.mjs?v=1';
import {createMemory} from './roam-memory.mjs?v=1';
import {route,diveBeat,narrator,observation,passGate} from './roam-route.mjs?v=3';
import {NAMES} from '../../mall-world/district-data.js?v=2';
const $=id=>document.getElementById(id);
const path='../../mall-world/',menu=$('places'),log=$('log'),screenBox=$('screen');
let storage;try{storage=localStorage}catch{}
const memory=createMemory(storage),map=route(NAMES);
let current=null,auto=true,audio=false,speakingUntil=0,rig;
const status=t=>{$('state').textContent=t};
function line(text,user=false){
 const p=document.createElement('p');p.textContent=text;if(user)p.className='user';
 log.append(p);while(log.children.length>32)log.firstChild.remove();log.scrollTop=log.scrollHeight
}
function hush(){speakingUntil=0;if(audio)window.speechSynthesis?.cancel()}
function speaker(text){
 line(text);hush();speakingUntil=performance.now()+Math.min(6100,420+text.length*54);
 if(audio&&window.speechSynthesis){
  const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=1.02;
  u.voice=speechSynthesis.getVoices().find(v=>v.localService&&/^en/.test(v.lang)&&/Samantha|Karen|Nicky|Ava/.test(v.name))||null;
  speechSynthesis.speak(u)
 }
}
let say=narrator(speaker);
$('voice').onclick=()=>{
 if(!window.speechSynthesis)return status('Voice unavailable here. Captions are on.');
 hush();audio=!audio;$('voice').textContent=audio?'Voice on':'Voice off';$('voice').setAttribute('aria-pressed',audio)
};
function journal(){
 const list=memory.history();$('count').textContent='Travel diary · '+list.length+ (list.length===1?' place':' places');
 $('journal').replaceChildren();
 for(const p of list){
  const b=document.createElement('button');b.textContent=p.label+' × '+p.count+(p.details[0]?' · '+p.details[0]:'');
  b.onclick=()=>{if(map.stops.has(p.id))go(p.id);else status('Open the Atrium to refresh the destination list.')};
  $('journal').append(b)
 }
}
function options(){
 const selected=current?.stop.id||menu.value;
 menu.replaceChildren(...[...map.stops.values()].map(s=>new Option((s.type==='district'?'Map · ':'')+s.label,s.id)));
 menu.value=map.stops.has(selected)?selected:map.stops.keys().next().value
}
function record(run,detail=''){
 if(run!==current||run.terminal)return;
 const s=run.stop;
 if(!run.entered){
  run.entered=performance.now();status(s.label+' · '+(auto?'Exploring':'Staying here'));
  say(memory.visit(s.id,s.label,detail));journal()
 }else if(detail&&detail!==run.last){
  const note=memory.encounter(detail);if(note){journal();say(note)}
 }
 run.last=detail
}
function dispose(){
 const old=current;current=null;memory.leave();hush();
 if(!old)return;
 clearInterval(old.timer);
 try{old.frame.contentWindow.stop()}catch{}
 old.frame.remove()
}
function go(id){
 const stop=map.stops.get(id);if(!stop)return;
 dispose();menu.value=id;$('cover').hidden=true;status('Opening '+stop.label+'…');
 const frame=document.createElement('iframe');frame.title=stop.label;
 frame.tabIndex=-1;frame.style.pointerEvents='none';frame.allow='autoplay';frame.setAttribute('sandbox','allow-scripts allow-same-origin');
 const run=current={stop,frame,start:performance.now(),entered:0,seen:new Set()};
 const special=stop.type==='performance';
 const games={trail:'unreal/mushroom-trail/index.html',angel:'angel-machine.html',night:'reaper-chase.html',backrooms:'backrooms.html'};
 const page=special?games[id]:stop.type==='dive'?'dive.html':stop.type==='district'?(stop.arg==='hillsdale'?'hillsdale.html':'district.html'):'index.html';
 frame.src=path+'kt-visit.html?v=2&page='+page+'&a='+encodeURIComponent(stop.arg)+(id==='refuge'?'&era=limbo':'');
 frame.addEventListener('kt-backrooms',()=>{if(current===run)go('backrooms')},{once:true});
 screenBox.prepend(frame);
 run.timer=setInterval(()=>{
  if(current!==run||document.hidden)return;
  if(run.terminal){if(auto&&performance.now()>run.terminal)next();return}
  try{tick(run)}catch(e){fail(run,'Could not read '+stop.label+'. Try Next.');console.warn(e)}
 },200)
}
function fail(r,message){
 if(r!==current||r.terminal)return;
 r.terminal=performance.now()+4000;status(message);memory.leave();r.frame.remove()
}
function next(){go(map.next(current?.stop.id||menu.value,memory.history()).id)}
function walk(r,obj,keys,age){
 if(!obj||!keys)return;
 const moving=age%9<2.1;
 if(moving)keys.add('KeyW');else keys.delete('KeyW');
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  r.yaw??=obj.yaw||0;obj.yaw=r.yaw+Math.floor(age/9)*1.25+Math.sin(age*.55)*.46
 }
}
// Offsets from the condo entry, matching the morning interaction anchors.
const targets={radio:[3.6,2.2],purifier:[-5.8,-1.55],garden:[-5.8,-2.7],shoes:[-5.4,4]};
function tick(r){
 const w=r.frame.contentWindow,d=w.document,el=id=>d.getElementById(id),s=r.stop;
 const now=performance.now(),age=r.entered?(now-r.entered)/1000:0;
 if(w.visitFailed||(!r.entered&&now-r.start>90000))return fail(r,'Couldn’t confirm entry to '+s.label+'. Try Next.');
 if(s.type==='performance'){
  if(!r.playing&&w.location.pathname.endsWith('.html')&&!w.location.pathname.endsWith('kt-visit.html')&&d.readyState==='complete'){
   r.playing=true;
   perform(s.id,w,()=>current===r&&!r.terminal,t=>record(r,t)).then(()=>{
    if(current!==r||r.terminal)return;
    r.terminal=performance.now()+1800;status('Scene complete · '+s.label)
   }).catch(()=>fail(r,'Scene stopped. Try Next.'))
  }
  if(!r.playing)return;
  if(s.id==='backrooms'&&w.__br){
   const st=w.__br.st();record(r,'Level '+st.level+(st.level===3?' · Dream Archive':'')+' · '+st.receipts.length+' receipts')
  }else if(s.id==='angel'&&w.__angel){
   const a=w.__angel();if(a.state==='play')record(r,a.locked.filter(Boolean).length+' locks left on the Angel Machine')
  }else if(s.id==='night'&&w.__chase){
   const a=w.__chase();if(a.mode==='play'||a.mode==='run')record(r,'Night Run · '+a.cams+' cameras passed')
  }else if(s.id==='trail'&&w.__spores&&w.__spores.turn)record(r,'The mushrooms are playing a colour sequence');
  return
 }
 if(s.type==='dive'){
  if(!w.__dive||!el('go')||el('go').disabled&&!r.started)return;
  if(!r.started){r.started=true;d.body.dataset.next='';el('go').click()}
  if(passGate(w.__dive,el('skip')))return;
  const a=w.__dive.S;
  if(a.on||a.done)record(r,a.t<3?'':diveBeat(a.t));
  if(a.done){if(auto)go('condo');else{r.terminal=now;status('Dive complete · choose Next to wake up')}}
  return
 }
 if(s.type==='district'){
  if(!r.started&&el('start')&&el('title')&&!el('title').hidden&&!el('start').disabled){
   el('start').click();r.started=true
  }
  if(!r.started||!el('title')?.hidden)return;
  if(s.arg==='hillsdale'&&w.__hd){
   record(r,w.__hd.me.level==='under'?'I reached the receiving level':'I’m on the surface');
   d.dispatchEvent(new w.KeyboardEvent(age<2?'keydown':'keyup',{code:'KeyW',bubbles:true}))
  }
  else if(w.__dt){
   if(d.body.classList.contains('noclip'))return go('backrooms');
   const dt=w.__dt;
   if(age<.5&&!r.aimed&&dt.map.art?.length){
    const distance=p=>Math.hypot(p.x-dt.me.x,p.z-dt.me.z);
    const target=[...dt.map.art].sort((a,b)=>distance(a)-distance(b))[0];
    r.aimed=true;r.yaw=Math.atan2(dt.me.x-target.x,dt.me.z-target.z)
   }
   walk(r,dt.me,dt.keys,age);
   const art=dt.near().find(n=>n.kind==='art');record(r,art?'I spotted '+art.o.a.name:'')
  }
 }else{
  const game=w.__t,picker=el('destination'),target=s.arg||s.id;
  if(!game||!picker||!el('enter')||el('enter').disabled)return;
  if(!r.started){
   map.discover(picker.options);options();
   if(![...picker.options].some(o=>o.value===target))return fail(r,'This stop is not on the current map.');
   el('enter').click();picker.value=target;picker.dispatchEvent(new w.Event('change'));
   r.started=now;return
  }
  if(s.type==='room'){
   if(!r.opened){
    if(s.id==='balcony')game.balcony.open();
    if(s.id==='roof')game.roof.up();
    if(s.id==='refuge'&&!game.refuge.enter(false,true))return;
    if(s.id==='aquarium'&&!game.aquarium.enter())return;
    r.opened=true
   }
   if(s.id==='balcony'?!el('balcony-box')?.open:!game[s.id].inside)return
  }
  if(s.type!=='room'&&picker.value!==target&&!r.entered)return fail(r,'The game redirected this trip. Choose a new stop.');
  if(s.id==='goldfish'&&(!game.kingyo?.inside||!game.kingyo.ready))return;
  if(!r.entered&&now-r.started<(s.id==='condo'?1400:5200))return;
  // Stop walking when near an interaction instead of holding a movement key into a wall.
  if(s.id==='condo'&&!r.origin)r.origin={x:game.player.pos.x,z:game.player.pos.z};
  if(game.kingyo?.card?.shown)game.kingyo.card.close();
  // New places greet you with a card. Leave it up long enough to read, then close it so the view is clear.
  const card=d.querySelector('dialog[open]');
  if(card&&s.id!=='balcony'){r.card??=now;if(now-r.card>3500){card.close();r.card=undefined}}else r.card=undefined;
  record(r,s.id==='roof'?'I’m up on the roof':s.id==='balcony'?'I opened the balcony garden':observation(game,d,s.id==='condo'||age>9));
  if(s.id==='condo'&&game.morning.phase==='day'){
   const task=game.morning.tasks.find(t=>t.ready&&!t.done&&targets[t.id]);
   if(task){
    const [x,z]=targets[task.id],p=game.player,dx=r.origin.x+x-p.pos.x,dz=r.origin.z+z-p.pos.z;
    p.yaw=Math.atan2(-dx,-dz);
    if(Math.hypot(dx,dz)>.93)p.keys.add('KeyW');else p.keys.delete('KeyW')
   }else game.player.keys.delete('KeyW')
  }else if(s.id!=='studio'&&s.id!=='balcony')walk(r,game.player,game.player.keys,age);
  if(s.id==='goldfish'&&age>3){
   const hall=game.kingyo.hall;
   const fish=hall?.interact.find(i=>i.kind==='tank'&&!r.seen.has(i.id)&&game.kingyo.where(i.id));
   if(fish&&(!r.fed||now-r.fed>6500)){r.seen.add(fish.id);r.fed=now;game.kingyo.act(fish.id)}
  }
  const use=el('use');
  if(use&&!use.hidden&&/radio|purifier|shoes|garden|boba/i.test(use.textContent)&&!r.seen.has(use.textContent)){
   r.seen.add(use.textContent);use.click()
  }
 }
 if(auto&&age>=(s.id==='condo'?45:24))next()
}
menu.onchange=()=>go(menu.value);$('begin').onclick=()=>go(menu.value);$('next').onclick=next;
$('auto').onclick=()=>{auto=!auto;$('auto').textContent=auto?'Auto':'Stay';$('auto').setAttribute('aria-pressed',auto);status(auto?'Auto · exploring new places':'Staying here until you choose Next')};
$('stop').onclick=()=>{dispose();memory.end();$('ask').value='';log.replaceChildren();$('cover').hidden=false;status('Tour ended. The diary stays on this device.');say=narrator(speaker)};
$('forget').onclick=()=>{if(confirm('Clear KT’s travel diary on this device?')){$('stop').click();memory.clear();journal()}};
function chat(value){
 const q=value.trim();if(!q)return;line(q,true);
 const target=/^(?:go to|visit|show me|take me to) (.+)/i.exec(q)?.[1]?.replace(/[?!.]+$/,'').toLowerCase();
 if(target){
  const s=[...map.stops.values()].find(p=>p.label.toLowerCase().includes(target));
  if(s){go(s.id);say('Let’s try '+s.label+'.',true);return}
 }
 if(current&&!current.entered&&/where (are you|are we)/i.test(q)){say('Still on my way to '+current.stop.label+'.',true);return}
 if(!current&&/where (are you|are we)/i.test(q)){say('I’m between trips. Pick a stop and I’ll head there.',true);return}
 if(/^(hi|hey|hello)\b/i.test(q)){say('Hey! Want to pick a stop or see what I remember?',true);return}
 if(/where next/i.test(q)){say('I’d try '+map.next(menu.value,memory.history()).label+' next.',true);return}
 say(memory.answer(q),true)
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();chat($('ask').value);$('ask').value=''};
for(const b of document.querySelectorAll('#hints button'))b.onclick=()=>chat(b.textContent);
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden||!current)return;
 const w=current.frame.contentWindow;
 w?.__dt?.keys.delete('KeyW');w?.__t?.player.keys.delete('KeyW');hush()
});
addEventListener('pagehide',()=>$('stop').click());
options();journal();line('Pick a stop. I’ll keep a little diary as we go.');

// Same performance rig and framing as KT Live, with the original portrait on low-memory devices.
async function face(){
 const [T,{loadKTModel},{neutralPose}]=await Promise.all([import('three'),import('./kt-model.js?v=night4'),import('./face-solver.js?v=live4')]);
 const canvas=$('face'),scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.01,50);
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 scene.add(new T.HemisphereLight(0xffeaff,0xaca0bd,2.15));
 const key=new T.DirectionalLight(0xfff1ea,2.15);key.position.set(2,3,4);scene.add(key);
 const fill=new T.DirectionalLight(0xd9d8ff,1.15);fill.position.set(-3,1.5,1);scene.add(fill);
 rig=await loadKTModel();rig.setPlaying?.(true);scene.add(rig.root);
 function resize(){
  const {clientWidth:w,clientHeight:h}=$('portrait');
  camera.aspect=w/Math.max(1,h);const height=Math.max(.72,.6/camera.aspect)*rig.height/1.9;
  const y=(rig.seatedFaceY??rig.faceY)-height*.08; // she sits at her desk, lower than when she stands
  camera.position.set(0,y,height/.592);camera.lookAt(0,y,0);camera.updateProjectionMatrix();
  renderer.setSize(Math.max(1,w),Math.max(1,h),false)
 }
 resize();new ResizeObserver(resize).observe($('portrait'));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let last=0;
 function draw(t){
  if(t-last>50&&!document.hidden){
   const p=neutralPose();last=t;
   if(!reduced.matches){
    const talking=t<speakingUntil;p.yaw=talking?0:-.24+.04*Math.sin(t/1440);p.gazeX=talking?0:-.36;
    p.jaw=talking?.15+.14*Math.sin(t/61):0
   }
   rig.update(p);renderer.render(scene,camera);canvas.hidden=false;document.querySelector('#portrait img').hidden=true
  }
  requestAnimationFrame(draw)
 }
 requestAnimationFrame(draw)
}
face().catch(()=>{$('face').hidden=true});
