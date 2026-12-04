import {createWitchSynth} from './dream-witch-synth.js';
import {createAngelcore} from './dream-angelcore.js';
import * as T from 'three';
import {createHHKBBench} from './dream-hhkb.js?v=bench1';

export const SALVAGE = [
  { x:870.1, z:6.85, name:'Mechanical tray', parts:['Airframe','Motor set ×4','Propeller set ×4'] },
  { x:876.5, z:6.85, name:'Electronics recycling box', parts:['ESC','Flight controller','IMU','Battery module'] },
  { x:882.3, z:6.85, name:'Optics and radio tray', parts:['Radio module','Camera module','GNSS receiver'] },
];
const LEGACY_HHKB_STEPS = 6;
const TOTAL = SALVAGE.flatMap(s=>s.parts);
const CACHE_NOTES = [
  'A lightweight frame with spare propulsion parts. The tray is marked FREE TO TAKE.',
  'The circuit modules are tagged tested. The sealed power module has an intact casing.',
  'Lens cap on, connectors covered. Whoever set these out packed them carefully.',
];

export function mountMorningExperience({scene,player,camera,morning,avatar,living,pause,enter,onHHKBComplete = () => {}, onMusicComplete = () => {}, wasSideClaimed = () => false, hushMusic = () => {}}) {
  const {kettle,mug} = morning.apartment, kettleHome=kettle.position.clone(), mugHome=mug.position.clone();
  const target=new T.Vector3(), handle=new T.Vector3(), tip=new T.Vector3(), grip=new T.Vector3(), mid=new T.Vector3(), up=new T.Vector3(0,1,0);
  const water=new T.Mesh(new T.CylinderGeometry(.006,.009,1,8),new T.MeshBasicMaterial({color:0xc8e6f1,transparent:true,opacity:.75})); scene.add(water); water.visible=false;
  let pour=0, pourFor=0, carrying=false, sipping=0, filled=false;
  const cupLiquid=mug.children.at(-1); cupLiquid.material=cupLiquid.material.clone(); cupLiquid.material.color.set('#47302a');
  cupLiquid.visible=false;
  addEventListener('mallworld:step', e=>{
    if(e.detail.id!=='kettle')return;
    if(['bloom','pour'].includes(e.detail.fx)) {pour=0;pourFor=e.detail.fx==='pour'?3.5:3;}
    if(e.detail.fx==='take'){carrying=true;filled=true;cupLiquid.visible=true;}
  });
  const storeKey='mw-morning-sidequests-v1'; let saved={caches:[],hhkb:0};
  try { const raw=JSON.parse(localStorage.getItem(storeKey)||'null'); if(raw) saved={caches:Array.isArray(raw.caches)?raw.caches.filter(i=>Number.isInteger(i)&&i>=0&&i<SALVAGE.length):[],hhkb:Math.max(0,Math.min(LEGACY_HHKB_STEPS,Number(raw.hhkb)||0))}; }catch{}
  const collected=new Set(saved.caches), inspected=new Set();
  const hhkb=Math.floor(saved.hhkb);
  let benchStorage; try { benchStorage=localStorage; } catch {}
  const hhkbBench=createHHKBBench({storage:benchStorage,legacy:hhkb,onComplete:()=>{onHHKBComplete();updateKeyboardEffect();}});
  const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify({caches:[...collected],hhkb}));}catch{}};
  const inventory=()=>SALVAGE.flatMap((s,i)=>collected.has(i)?s.parts:[]);
  const make=(geo,color,x,y,z,parent,emissive=false)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.65,...(emissive?{emissive:color,emissiveIntensity:.8}:{})}));m.position.set(x,y,z);parent.add(m);return m;};
  const caches=SALVAGE.map((s,i)=>{
    const g=new T.Group();g.name='Drone salvage: '+s.name;g.position.set(s.x,.18,s.z);scene.add(g);g.visible=false;
    make(new T.BoxGeometry(.52,.18,.38),'#736781',0,.09,0,g);
    make(new T.BoxGeometry(.46,.04,.34),'#221e2b',0,.2,0,g);
    s.parts.forEach((p,j)=>{const x=-.16+(j%3)*.16,z=j===3?.09:-.06;make(i===0?new T.CylinderGeometry(.054,.054,.06,10):new T.BoxGeometry(.1,.045,.09),i===1?'#529a79':'#c6b9dc',x,.25,z,g);});
    const halo=make(new T.TorusGeometry(.10,.012,8,20),'#dcff87',0,.64,0,g,true);halo.rotation.x=Math.PI/2;
    return {g,halo};
  });
  morning.hooks.push(({dist,active})=>{
    if(!active||morning.phase!=='day'||!morning.walkStage)return null;
    const i=SALVAGE.findIndex((s,i)=>!collected.has(i)&&dist(s.x,s.z)<1.45);
    if(i<0)return null;
    const cache=SALVAGE[i];
    if(!inspected.has(i))return {label:'Inspect · '+cache.name,run(){
      inspected.add(i);
      morning.say(CACHE_NOTES[i]+' '+cache.parts.join(' · '),7);
    }};
    return {label:'Collect · '+cache.name,run(){
      if(collected.has(i))return;
      collected.add(i);save();
      morning.say('Packed for the bench · '+inventory().length+'/'+TOTAL.length+' modules. '+cache.parts.join(' · '),6);
      const a=morning.sound;a.tone(660,a.now+.02,.2,.035);a.tone(880,a.now+.18,.3,.025);
    }};
  });
  const css=document.createElement('style');css.textContent=`
    #desk-actions{position:fixed;z-index:6;left:12px;top:105px;display:grid;gap:5px;max-width:145px}
    #desk-actions[hidden],#walk-salvage[hidden],#mug-action[hidden]{display:none}
    #desk-actions button,#mug-action{border:1px solid #b9a4c6;border-radius:11px;background:#282333e8;color:#fff1e7;font:12px system-ui;padding:9px 10px;touch-action:manipulation}
    #mug-action{position:fixed;z-index:6;left:12px;top:185px}
    #walk-salvage{position:fixed;z-index:4;left:12px;top:105px;background:#282333df;color:#e8ffc2;border:1px solid #9fae78;border-radius:9px;padding:8px 10px;font:12px system-ui;max-width:160px;pointer-events:none}
    #desk-terminal{width:min(92vw,680px);max-height:84dvh;box-sizing:border-box;background:#211e2a;color:#f4e8ed;border:1px solid #b6a2c9;border-radius:17px;padding:clamp(13px,3vw,24px);font:14px/1.5 system-ui;overflow:auto}
    #desk-terminal::backdrop{background:#151221c9;backdrop-filter:blur(5px)}
    #desk-terminal header{display:flex;justify-content:space-between;align-items:center;gap:10px}
    #desk-terminal h2{font-size:19px;margin:0;color:#e8c5e4}#desk-terminal small{color:#b5a6c9}
    #desk-terminal nav{display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid #54495f;padding:12px 0}
    #desk-terminal button{border:1px solid #8d789c;color:#f8eeed;background:#3b314b;border-radius:8px;padding:8px 10px;font:inherit;cursor:pointer}
    #desk-terminal button[aria-pressed=true]{background:#d9c1eb;color:#211e2a}
    #desk-terminal button:disabled{opacity:.5;cursor:default}#desk-terminal article{background:#2d2838;border-radius:10px;padding:12px;margin:12px 0}
    #desk-terminal textarea{width:100%;box-sizing:border-box;color:#f7e9ed;background:#191620;border:1px solid #72667e;padding:8px;border-radius:8px;min-height:65px;font:inherit}
    #desk-terminal progress{width:100%;accent-color:#d7b9ef}#desk-terminal ul{padding-left:20px}
  `;document.head.append(css);
  const el=(tag,id)=>{const e=document.createElement(tag);e.id=id;document.body.append(e);return e;};
  const actions=el('div','desk-actions'), walkHud=el('div','walk-salvage'), mugAction=el('button','mug-action'), dlg=el('dialog','desk-terminal');
  actions.hidden=walkHud.hidden=mugAction.hidden=true;
  walkHud.setAttribute('role','status');
  actions.innerHTML='<button id="desk-scoot">Scoot chair in · R</button><button id="desk-computer">Use computer · O</button><button id="desk-cup">Put mug down · H</button><button id="desk-sip">Sip coffee · U</button>';
  dlg.innerHTML='<header><div><small>KOALAWALLALAND / WORKSTATION</small><h2>Morning desktop</h2></div><button id="desk-close">Back to room</button></header><nav aria-label="Desktop apps"></nav><section id="desk-content" aria-live="polite"></section>';
  const tabs=[['pc','Inbox'],['news','News'],['sculpts','Projects'],['music','Music'],['hhkb','HHKB build'],['drone','Eyes Above']];
  const witch=createWitchSynth({quietMusic:hushMusic});
  const angelcore=createAngelcore({claim:onMusicComplete,wasClaimed:()=>wasSideClaimed('angelcore'),quietMusic:hushMusic});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){angelcore.stop();if(dlg.open&&tab==='music')show('music');}});
  let tab='pc', note='';try{note=localStorage.getItem('mw-desk-note')||''}catch{}
  const q=id=>document.getElementById(id);
  const nav=dlg.querySelector('nav'), content=q('desk-content');
  for(const [id,label] of tabs){const b=document.createElement('button');b.textContent=label;b.dataset.tab=id;b.onclick=()=>show(id);nav.append(b);}
  function updateKeyboardEffect(){
    const clue=content.querySelector('[data-hhkb-effect]');
    if(!clue)return;
    const claimed=wasSideClaimed('hhkb');
    clue.textContent=claimed?'First build: sanity −6 · resonance +12.':'On the first completed key test: sanity −6 · resonance +12.';
    const calibrate=content.querySelector('[data-hhkb-calibrate]');
    if(calibrate)calibrate.hidden=claimed;
  }
  function show(id){
    angelcore.stop();witch.stop();
    tab=id; for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.tab===id));
    if(['pc','news','sculpts'].includes(id))morning.completeDesk(id);
    if(id==='pc')content.innerHTML='<article><small>INBOX · THIS MORNING</small><h3>Studio render finished</h3><p>The overnight render is ready for review.</p></article><article><h3>Project check-in</h3><p>Review the sculpt notes, then get breakfast.</p></article><button data-go="sculpts">Open projects</button>';
    if(id==='news')content.innerHTML='<article><small>LOCAL BRIEFING · FICTIONAL IN-GAME NEWS</small><h3>Small offshore seismic swarm</h3><p>No shaking reported. Scheduled utility maintenance continues downtown.</p></article><article><h3>Marine layer lingers</h3><p>Cool sidewalks this morning.</p></article>';
    if(id==='sculpts'){content.innerHTML='<article><small>STUDIO / PROJECT LOG</small><h3>Sculpt review</h3><p>The left ear is too thick. Leave yourself a note.</p><label>Personal notes<textarea id="desk-note" placeholder="Write a note…"></textarea></label><button id="desk-save-note">Save note</button><p id="desk-note-status"></p></article><button data-go="hhkb">Optional HHKB build</button><button data-go="drone">Drone inventory</button>';q('desk-note').value=note;q('desk-save-note').onclick=()=>{note=q('desk-note').value;try{localStorage.setItem('mw-desk-note',note)}catch{}q('desk-note-status').textContent='Saved in this browser.';};}
    if(id==='music'){content.innerHTML='<article><small>FM 89.9 / MORNING PLAYLIST</small><h3>Soft focus</h3><p>One soundtrack at a time. The playlist resumes when you return to the room.</p><button id="desk-music">'+(morning.playlistRequested?'Stop playlist':'Start playlist')+'</button></article>';q('desk-music').onclick=()=>{if(!morning.done.includes('speaker'))morning.completeDesk('speaker');else morning.setPlaylist(!morning.playlistRequested);show('music');};angelcore.render(content);
      const lesson=document.createElement('button');lesson.type='button';lesson.textContent='Play Afterimage · synth lesson';
      lesson.onclick=()=>{angelcore.stop();content.replaceChildren();witch.render(content);content.querySelector('#witch-lesson')?.focus();};
      content.append(lesson);
    }
    if(id==='hhkb'){
      hhkbBench.render(content);
      const clue=document.createElement('p');clue.dataset.hhkbEffect='';clue.setAttribute('role','status');content.append(clue);
      if(hhkbBench.progress>LEGACY_HHKB_STEPS-1&&!wasSideClaimed('hhkb')){
        const calibrate=document.createElement('button');calibrate.type='button';calibrate.dataset.hhkbCalibrate='';calibrate.textContent='Calibrate finished keyboard';
        calibrate.onclick=()=>{onHHKBComplete();updateKeyboardEffect();};content.append(calibrate);
      }
      updateKeyboardEffect();
    }
    if(id==='drone'){const got=inventory();content.innerHTML='<article><small>MISSION 001 · EYES ABOVE</small><h3>Drone salvage · '+got.length+'/'+TOTAL.length+'</h3><progress max="'+TOTAL.length+'" value="'+got.length+'"></progress><ul>'+TOTAL.map(p=>'<li>'+(got.includes(p)?'✓ ':'□ ')+p+'</li>').join('')+'</ul><p>'+(got.length===TOTAL.length?'All spare modules are set aside at the bench.':'Spare modules from the sidewalk swap boxes go here. Missed a box? You can still finish the morning.')+'</p></article>';}
    content.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.go));
  }
  function open(id='pc'){if(!player.seat?.desk||morning.phase!=='day'||dlg.open)return;pause();q('intro').hidden=true;dlg.showModal();show(id);}
  function close(){if(!dlg.open)return;angelcore.stop();witch.stop();dlg.close();enter();}
  q('desk-close').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
  morning.deskOpen=open;
  q('desk-scoot').onclick=()=>living.scoot();
  q('desk-computer').onclick=()=>open();
  function putCup(){if(!filled)return;if(carrying){carrying=false;sipping=0;mug.position.set(874.12,.845,4.08);mug.rotation.set(0,0,0);}else carrying=true;}
  q('desk-cup').onclick=putCup;q('desk-sip').onclick=()=>{if(filled){carrying=true;sipping=1.6;}};
  mugAction.onclick=()=>{sipping=1.6;};mugAction.textContent='Sip coffee · U';
  addEventListener('keydown',e=>{if(e.repeat||dlg.open||document.querySelector('dialog[open]')||e.target.matches?.('input,textarea,select'))return;if(e.code==='KeyU'&&filled&&(!actions.hidden||!mugAction.hidden)){carrying=true;sipping=1.6;}if(actions.hidden||!player.seat?.desk)return;if(e.code==='KeyR')living.scoot();if(e.code==='KeyO')open();if(e.code==='KeyH')putCup();});
  return {get collected(){return inventory();},get hhkb(){return hhkbBench.progress;},get carrying(){return carrying;},get pouring(){return pourFor>0;},open,
    beforeAvatar(dt,active){
      const day=morning.phase==='day', home=Math.abs(player.pos.x-870)<7.4&&Math.abs(player.pos.z)<5.4;
      const desk=!!player.seat?.desk&&day&&active;actions.hidden=!desk;
      q('desk-scoot').textContent=living.scooted?'Scoot chair out · R':'Scoot chair in · R';q('desk-cup').hidden=q('desk-sip').hidden=!filled;
      q('desk-cup').textContent=carrying?'Put mug down · H':'Pick up mug · H';mugAction.hidden=!(carrying&&home&&day&&active&&!desk);
      walkHud.hidden=!(morning.walkStage&&day&&active&&player.pos.x<1000);
      if(!walkHud.hidden){
        const walkText='SPARE MODULES · '+inventory().length+'/'+TOTAL.length+' · Optional sidewalk finds';
        if(walkHud.textContent!==walkText)walkHud.textContent=walkText;
      }
      caches.forEach(({g,halo},i)=>{g.visible=day&&!!morning.walkStage&&!collected.has(i);if(g.visible)halo.rotation.z+=dt;});
      if(!day||!home){if(carrying){carrying=false;mug.position.set(874.12,.845,4.08);mug.rotation.set(0,0,0);}pourFor=0;kettle.position.copy(kettleHome);kettle.rotation.set(0,0,0);}
      water.visible=false;
      if(pourFor>0){
        if(active){pour+=dt; const k=1-Math.exp(-12*dt); player.pos.x+=(868.65-player.pos.x)*k; player.pos.z+=(-3.74-player.pos.z)*k; player.vel.set(0,0,0);}
        const p=Math.min(1,pour/pourFor); // lift, pour, return
        const a=Math.min(1,p*6,(1-p)*5);
        kettle.position.copy(kettleHome).add(new T.Vector3(-.22*a,.38*a,Math.sin(p*13)*.045*a));kettle.rotation.z=.54*a;
        kettle.updateWorldMatrix(true,false);kettle.localToWorld(handle.set(.18,.02,0));
        if(home)avatar.setReach(handle,a,true);
        if(a>.85){kettle.localToWorld(tip.set(-.41,.23,0));target.set(868.17+Math.sin(p*13)*.04,1.358,-4.5+Math.cos(p*13)*.045);mid.copy(tip).add(target).multiplyScalar(.5);water.position.copy(mid);water.scale.y=tip.distanceTo(target);water.quaternion.setFromUnitVectors(up,target.clone().sub(tip).normalize());water.visible=true;}
        if(p>=1){pourFor=0;kettle.position.copy(kettleHome);kettle.rotation.set(0,0,0);water.visible=false;}
      }
      if(carrying&&home){if(active)sipping=Math.max(0,sipping-dt);const yaw=player.seat?.desk?player.seat.yaw:avatar.third?avatar.body.rotation.y-Math.PI:player.yaw;const sip=sipping>0?Math.sin(Math.PI*sipping/1.6):0;target.set(player.pos.x+Math.cos(yaw)*.24-Math.sin(yaw)*.30, 1.07+.40*sip,player.pos.z-Math.sin(yaw)*.24-Math.cos(yaw)*.30);if(player.seat?.desk)target.y-=.30;avatar.setReach(target, .95,false);}
    },
    afterAvatar(){if(!carrying)return;mug.rotation.set(sipping>0?.20:0,player.seat?.desk?player.seat.yaw:avatar.third?avatar.body.rotation.y-Math.PI:player.yaw,0);if(avatar.gripWorld(grip)){mug.position.copy(grip).sub(new T.Vector3(.092,-.012,0).applyQuaternion(mug.quaternion));}else{mug.position.copy(camera.position).add(new T.Vector3(.26,-.28,-.48).applyQuaternion(camera.quaternion));}}
  };
}
