import * as T from 'three';
import {normalizeStowed,moveOwned} from '../../zeptoverse/sanctuary.js?v=refuge1';

export const SALVAGE = [
  { x:870.1, z:6.85, name:'Mechanical tray', parts:['Airframe','Motor set ×4','Propeller set ×4'] },
  { x:876.5, z:6.85, name:'Electronics recycling box', parts:['ESC','Flight controller','IMU','Battery module'] },
  { x:882.3, z:6.85, name:'Optics and radio tray', parts:['Radio module','Camera module','GNSS receiver'] },
];
export const HHKB_STEPS = ['Prepare the case','Fit the plate and PCB','Seat the domes and sliders','Close the housing','Fit the keycaps','Run the key test'];
const TOTAL = SALVAGE.flatMap(s=>s.parts);

export function mountMorningExperience({scene,player,camera,morning,avatar,living,pause,enter}) {
  const {kettle,mug} = morning.apartment, kettleHome=kettle.position.clone(), mugHome=mug.position.clone();
  const target=new T.Vector3(), handle=new T.Vector3(), tip=new T.Vector3(), grip=new T.Vector3(), mid=new T.Vector3(), up=new T.Vector3(0,1,0);
  const water=new T.Mesh(new T.CylinderGeometry(.006,.009,1,8),new T.MeshBasicMaterial({color:0xc8e6f1,transparent:true,opacity:.75})); scene.add(water); water.visible=false;
  const sipTime=1.6;
  let pour=0, pourFor=0, carrying=false, sipping=0, filled=false;
  const sipLift=()=>sipping>0?Math.sin(Math.PI*sipping/sipTime):0;
  const resetPour=()=>{pourFor=0;water.visible=false;kettle.position.copy(kettleHome);kettle.rotation.set(0,0,0);};
  const cupLiquid=mug.children.at(-1); cupLiquid.material=cupLiquid.material.clone(); cupLiquid.material.color.set('#47302a');
  cupLiquid.visible=false;
  addEventListener('mallworld:step', e=>{
    if(e.detail.id!=='kettle')return;
    if(['bloom','pour'].includes(e.detail.fx)) {pour=0;pourFor=e.detail.fx==='pour'?3.5:3;}
    if(e.detail.fx==='take'){resetPour();carrying=true;filled=true;cupLiquid.visible=true;}
  });
  const storeKey='mw-morning-sidequests-v1'; let saved={caches:[],hhkb:0,stowed:[]};
  try { const raw=JSON.parse(localStorage.getItem(storeKey)||'null'); if(raw) saved={caches:Array.isArray(raw.caches)?raw.caches.filter(i=>Number.isInteger(i)&&i>=0&&i<SALVAGE.length):[],hhkb:Math.max(0,Math.min(HHKB_STEPS.length,Number(raw.hhkb)||0)),stowed:Array.isArray(raw.stowed)?raw.stowed:[]}; }catch{}
  const collected=new Set(saved.caches); let hhkb=Math.floor(saved.hhkb);
  const inventory=()=>SALVAGE.flatMap((s,i)=>collected.has(i)?s.parts:[]);
  let stowed=normalizeStowed(inventory(),saved.stowed);
  const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify({caches:[...collected],hhkb,stowed}));return true;}catch{return false;}};
  const moveArchive=(id,dest)=>{if(!id.startsWith('drone:'))return false;const next=moveOwned(inventory(),stowed,id.slice(6),dest);if(!next)return false;const old=stowed;stowed=next;if(!save()){stowed=old;return false;}return true;};
  const archiveItems=()=>inventory().map(name=>({id:'drone:'+name,name,kind:'material',symbol:'▧',description:'Eyes Above · recovered module',location:stowed.includes(name)?'01':'satchel'}));

  const make=(geo,color,x,y,z,parent,emissive=false)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.65,...(emissive?{emissive:color,emissiveIntensity:.8}:{})}));m.position.set(x,y,z);parent.add(m);return m;};
  const caches=SALVAGE.map((s,i)=>{
    const g=new T.Group();g.name='Drone salvage: '+s.name;g.position.set(s.x,.18,s.z);scene.add(g);g.visible=false;
    make(new T.BoxGeometry(.52,.18,.38),'#736781',0,.09,0,g);
    make(new T.BoxGeometry(.46,.04,.34),'#221e2b',0,.2,0,g);
    s.parts.forEach((p,j)=>{const x=-.16+(j%3)*.16,z=j===3?.09:-.06;make(i===0?new T.CylinderGeometry(.054,.054,.06,10):new T.BoxGeometry(.1,.045,.09),i===1?'#529a79':'#c6b9dc',x,.25,z,g);});
    const halo=make(new T.TorusGeometry(.10,.012,8,20),'#dcff87',0,.64,0,g,true);halo.rotation.x=Math.PI/2;
    return {g,halo};
  });
  morning.hooks.push(({dist})=>{
    if(morning.phase!=='day'||!morning.walkStage)return null;
    const i=SALVAGE.findIndex((s,i)=>!collected.has(i)&&dist(s.x,s.z)<1.45);
    if(i<0)return null;
    return {label:'Collect · '+SALVAGE[i].name,run(){collected.add(i);save();morning.say('Eyes Above · '+inventory().length+'/'+TOTAL.length+' modules recovered. '+SALVAGE[i].parts.join(' · '),6);const a=morning.sound;a.tone(660,a.now+.02,.2,.035);a.tone(880,a.now+.18,.3,.025);}};
  });
  const css=document.createElement('style');css.textContent=`
    #desk-actions{position:fixed;z-index:6;left:12px;top:105px;display:grid;gap:5px;max-width:145px}
    #desk-actions[hidden],#walk-salvage[hidden],#mug-action[hidden]{display:none}
    #desk-actions button,#mug-action{border:1px solid #b9a4c6;border-radius:11px;background:#282333e8;color:#fff1e7;font:12px system-ui;padding:9px 10px;touch-action:manipulation}
    #mug-action{position:fixed;z-index:7;left:12px;top:185px;min-height:44px}
    @media(pointer:coarse){#mug-action{left:auto;top:auto;right:max(12px,env(safe-area-inset-right));bottom:calc(116px + env(safe-area-inset-bottom));touch-action:none;user-select:none}}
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
  actions.innerHTML='<button id="desk-scoot">Scoot chair in · R</button><button id="desk-computer">Use computer · O</button><button id="desk-cup">Put mug down · H</button><button id="desk-sip">Sip coffee · U</button>';
  dlg.innerHTML='<header><div><small>KOALAWALLALAND / WORKSTATION</small><h2>Morning desktop</h2></div><button id="desk-close">Back to room</button></header><nav aria-label="Desktop apps"></nav><section id="desk-content" aria-live="polite"></section>';
  const tabs=[['pc','Inbox'],['news','News'],['sculpts','Projects'],['music','Music'],['hhkb','HHKB build'],['drone','Eyes Above']];
  let tab='pc', note='';try{note=localStorage.getItem('mw-desk-note')||''}catch{}
  const q=id=>document.getElementById(id);
  const nav=dlg.querySelector('nav'), content=q('desk-content');
  for(const [id,label] of tabs){const b=document.createElement('button');b.textContent=label;b.dataset.tab=id;b.onclick=()=>show(id);nav.append(b);}
  function show(id){
    tab=id; for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.tab===id));
    if(['pc','news','sculpts'].includes(id))morning.completeDesk(id);
    if(id==='pc')content.innerHTML='<article><small>INBOX · THIS MORNING</small><h3>Studio render finished</h3><p>The overnight render is ready for review.</p></article><article><h3>Project check-in</h3><p>Review the sculpt notes, then get breakfast.</p></article><button data-go="sculpts">Open projects</button>';
    if(id==='news')content.innerHTML='<article><small>LOCAL BRIEFING · FICTIONAL IN-GAME NEWS</small><h3>Small offshore seismic swarm</h3><p>No shaking reported. Scheduled utility maintenance continues downtown.</p></article><article><h3>Marine layer lingers</h3><p>Cool sidewalks this morning.</p></article>';
    if(id==='sculpts'){content.innerHTML='<article><small>STUDIO / PROJECT LOG</small><h3>Sculpt review</h3><p>The left ear is too thick. Leave yourself a note.</p><label>Personal notes<textarea id="desk-note" placeholder="Write a note…"></textarea></label><button id="desk-save-note">Save note</button><p id="desk-note-status"></p></article><button data-go="hhkb">Optional HHKB build</button><button data-go="drone">Drone inventory</button>';q('desk-note').value=note;q('desk-save-note').onclick=()=>{note=q('desk-note').value;try{localStorage.setItem('mw-desk-note',note)}catch{}q('desk-note-status').textContent='Saved in this browser.';};}
    if(id==='music'){content.innerHTML='<article><small>FM 89.9 / MORNING PLAYLIST</small><h3>Soft focus</h3><p>One soundtrack at a time. The playlist resumes when you return to the room.</p><button id="desk-music">'+(morning.playlistRequested?'Stop playlist':'Start playlist')+'</button></article><article><small>CRYNET / LOCAL RADIO</small><h3>Shelter radio</h3><p>Someone is still listening under Wilshire.</p><a href="./broadcast/" data-crynet-broadcast>Open shelter radio</a></article>';q('desk-music').onclick=()=>{if(!morning.done.includes('speaker'))morning.completeDesk('speaker');else morning.setPlaylist(!morning.playlistRequested);show('music');};}
    if(id==='hhkb'){content.innerHTML='<article><small>OPTIONAL SIDE QUEST · HHKB</small><h3>'+ (hhkb===HHKB_STEPS.length?'Keyboard ready':'Build your keyboard')+'</h3><progress max="'+HHKB_STEPS.length+'" value="'+hhkb+'"></progress><ol>'+HHKB_STEPS.map((s,i)=>'<li>'+(i<hhkb?'✓ ':'')+s+'</li>').join('')+'</ol><button id="hhkb-next" '+(hhkb===HHKB_STEPS.length?'disabled':'')+'>'+(HHKB_STEPS[hhkb]||'Build complete')+'</button></article><p>Take your time; this is not required to finish the morning.</p>';if(hhkb===HHKB_STEPS.length-1){const test=document.createElement('input');test.placeholder='Type HELLO';test.setAttribute('aria-label','Keyboard test: type HELLO');test.style.cssText='color:#f7e9ed;background:#191620;border:1px solid #72667e;border-radius:8px;padding:9px;margin:0 6px 8px 0';content.querySelector('article').insertBefore(test,q('hhkb-next'));q('hhkb-next').disabled=true;test.oninput=()=>{q('hhkb-next').disabled=test.value.trim().toUpperCase()!=='HELLO';};}q('hhkb-next').onclick=()=>{if(hhkb<HHKB_STEPS.length){hhkb++;save();show('hhkb');}};}
    if(id==='drone'){const got=inventory();content.innerHTML='<article><small>MISSION 001 · EYES ABOVE</small><h3>Drone salvage · '+got.length+'/'+TOTAL.length+'</h3><progress max="'+TOTAL.length+'" value="'+got.length+'"></progress><ul>'+TOTAL.map(p=>'<li>'+(got.includes(p)?(stowed.includes(p)?'◇ Vault · ':'✓ Satchel · '):'□ ')+p+'</li>').join('')+'</ul><p>'+(got.length===TOTAL.length?'All modules recovered. Assembly awaits a later mission.':'Look for three recycling trays along Boba’s morning walk.')+'</p></article>';}
    content.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.go));
  }
  function open(id='pc'){if(!player.seat?.desk||morning.phase!=='day'||dlg.open)return;pause();q('intro').hidden=true;dlg.showModal();show(id);}
  function close(){if(!dlg.open)return;dlg.close();enter();}
  q('desk-close').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
  morning.deskOpen=open;
  q('desk-scoot').onclick=()=>living.scoot();
  q('desk-computer').onclick=()=>open();
  function putCup(){if(!filled)return;if(carrying){carrying=false;sipping=0;mug.position.set(874.12,.845,4.08);mug.rotation.set(0,0,0);}else carrying=true;}
  function sip(){if(carrying&&morning.phase==='day'&&sipping===0)sipping=sipTime;}
  q('desk-cup').onclick=putCup;q('desk-sip').onclick=()=>{if(filled){carrying=true;sip();}};
  mugAction.type='button';
  mugAction.textContent=(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0)?'Sip coffee':'Sip coffee · U';
  // Keep the joystick's captured pointer down. A second finger may not generate a click.
  mugAction.onpointerdown=e=>{if(e.pointerType==='touch'){e.preventDefault();sip();}};
  mugAction.onclick=sip;
  addEventListener('keydown',e=>{if(e.repeat||dlg.open||document.querySelector('dialog[open]')||e.target.matches?.('input,textarea,select'))return;if(e.code==='KeyU'&&filled&&(!actions.hidden||!mugAction.hidden)){carrying=true;sip();}if(actions.hidden||!player.seat?.desk)return;if(e.code==='KeyR')living.scoot();if(e.code==='KeyO')open();if(e.code==='KeyH')putCup();});
  return {get archiveItems(){return archiveItems();},moveArchive,get storedDrone(){return stowed.length;},get carried(){return inventory().filter(i=>!stowed.includes(i));},get collected(){return inventory();},get hhkb(){return hhkb;},get carrying(){return carrying;},get sipping(){return sipping>0;},get pouring(){return pourFor>0;},open,
    beforeAvatar(dt,active){
      const day=morning.phase==='day', home=Math.abs(player.pos.x-870)<7.4&&Math.abs(player.pos.z)<5.4;
      const desk=!!player.seat?.desk&&day&&active;actions.hidden=!desk;
      q('desk-scoot').textContent=living.scooted?'Scoot chair out · R':'Scoot chair in · R';q('desk-cup').hidden=q('desk-sip').hidden=!filled;
      q('desk-cup').textContent=carrying?'Put mug down · H':'Pick up mug · H';mugAction.hidden=!(carrying&&day&&active&&!desk);
      walkHud.hidden=!(morning.walkStage&&day&&active&&player.pos.x<1000);walkHud.textContent='EYES ABOVE · '+inventory().length+'/'+TOTAL.length+' · reclaim parts along the sidewalk';
      caches.forEach(({g,halo},i)=>{g.visible=day&&!!morning.walkStage&&!collected.has(i);if(g.visible)halo.rotation.z+=dt;});
      if(!day&&carrying)putCup();
      // The brew timer belongs to morning.stepWait; walking away only cancels
      // this optional animation, never the completed action or the mug.
      if(pourFor>0&&(!day||!home||(active&&(player.hasMovementInput||player.airborne||player.seat))))resetPour();
      water.visible=false;
      if(pourFor>0){
        if(active){
          pour+=dt;
          // Counter ends at z=-4.10. Stay outside its .4 m walking radius,
          // and use collision-checked movement rather than setting coordinates.
          const k=1-Math.exp(-12*dt);
          const dx=(868.65-player.pos.x)*k, dz=(-3.60-player.pos.z)*k;
          const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15));
          for(let i=0;i<steps;i++){
            player.moveAxis('x',dx/steps);
            player.moveAxis('z',dz/steps);
          }
          player.vel.set(0,0,0);
        }
        const p=Math.min(1,pour/pourFor); // lift, pour, return
        const a=Math.min(1,p*6,(1-p)*5);
        kettle.position.copy(kettleHome).add(new T.Vector3(-.22*a,.38*a,Math.sin(p*13)*.045*a));kettle.rotation.z=.54*a;
        kettle.updateWorldMatrix(true,false);kettle.localToWorld(handle.set(.18,.02,0));
        if(home)avatar.setReach(handle,a,true);
        if(a>.85){kettle.localToWorld(tip.set(-.41,.23,0));target.set(868.17+Math.sin(p*13)*.04,1.358,-4.5+Math.cos(p*13)*.045);mid.copy(tip).add(target).multiplyScalar(.5);water.position.copy(mid);water.scale.y=tip.distanceTo(target);water.quaternion.setFromUnitVectors(up,target.clone().sub(tip).normalize());water.visible=true;}
        if(p>=1)resetPour();
      }
      if(carrying){if(active)sipping=Math.max(0,sipping-dt);const yaw=player.seat?.desk?player.seat.yaw:avatar.third?avatar.body.rotation.y-Math.PI:player.yaw;const height=sipLift();target.set(player.pos.x+Math.cos(yaw)*.24-Math.sin(yaw)*.30, 1.07+.40*height,player.pos.z-Math.sin(yaw)*.24-Math.cos(yaw)*.30);if(player.seat?.desk)target.y-=.30;avatar.setReach(target, .95,false);}
    },
    afterAvatar(){if(!carrying)return;mug.rotation.set(.24*sipLift(),player.seat?.desk?player.seat.yaw:avatar.third?avatar.body.rotation.y-Math.PI:player.yaw,0);if(avatar.gripWorld(grip)){mug.position.copy(grip).sub(new T.Vector3(.092,-.012,0).applyQuaternion(mug.quaternion));}else{const height=sipLift();target.set(.26-.16*height,-.28+.12*height,-.48+.12*height).applyQuaternion(camera.quaternion);mug.position.copy(camera.position).add(target);}}
  };
}
