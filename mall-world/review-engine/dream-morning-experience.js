import { keyLabel } from './key-label.js?v=1';
import * as T from 'three';
import {mountDroneBench} from './drone-bench.js?v=guide1';
import {mountFirstFlight} from './dream-first-flight.js?v=lane2';
import {prop,mountStreetProps,mountHydrants} from './dream-props.js?v=bh1';
import {normalizeStowed,moveOwned} from '../../zeptoverse/sanctuary.js?v=refuge1';

export const SALVAGE = [
  { x:870.1, z:6.85, name:'Mechanical tray', parts:['Airframe','Motor set ×4','Propeller set ×4'] },
  { x:876.5, z:6.85, name:'Electronics recycling box', parts:['ESC','Flight controller','IMU','Battery module'] },
  { x:882.3, z:6.85, name:'Optics and radio tray', parts:['Radio module','Camera module','GNSS receiver'] },
];
export const HHKB_STEPS = ['Prepare the case','Fit the plate and PCB','Seat the domes and sliders','Close the housing','Fit the keycaps','Run the key test'];
const TOTAL = SALVAGE.flatMap(s=>s.parts);
// A completed walk unlocks the street permanently; Limbo saves resume after
// the morning. Neither a phase change nor returning home discards salvage.
export const salvageAvailable = ({phase,walkStage,done}) =>
  phase==='limbo'||(phase==='day'&&(!!walkStage||done.includes('door')));

export function mountMorningExperience({scene,player,camera,morning,avatar,living,pause,enter,getActive=()=>true}) {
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
  const installed=(part)=>bench?.state().seated.includes(part)??false;
  const moveArchive=(id,dest)=>{if(!id.startsWith('drone:')||(dest==='01'&&installed(id.slice(6))))return false;const next=moveOwned(inventory(),stowed,id.slice(6),dest);if(!next)return false;const old=stowed;stowed=next;if(!save()){stowed=old;return false;}return true;};
  const archiveItems=()=>inventory().filter(name=>!installed(name)).map(name=>({id:'drone:'+name,name,kind:'material',symbol:'▧',description:'Eyes Above · recovered module',location:stowed.includes(name)?'01':'satchel'}));

  const make=(geo,color,x,y,z,parent,emissive=false)=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.65,...(emissive?{emissive:color,emissiveIntensity:.8}:{})}));m.position.set(x,y,z);parent.add(m);return m;};
  const caches=SALVAGE.map((s,i)=>{
    const g=new T.Group();g.name='Drone salvage: '+s.name;g.position.set(s.x,.18,s.z);scene.add(g);g.visible=false;
    make(new T.BoxGeometry(.52,.18,.38),'#736781',0,.09,0,g);
    make(new T.BoxGeometry(.46,.04,.34),'#221e2b',0,.2,0,g);
    s.parts.forEach((p,j)=>{const x=-.16+(j%3)*.16,z=j===3?.09:-.06;make(i===0?new T.CylinderGeometry(.054,.054,.06,10):new T.BoxGeometry(.1,.045,.09),i===1?'#529a79':'#c6b9dc',x,.25,z,g);});
    const halo=make(new T.TorusGeometry(.10,.012,8,20),'#dcff87',0,.64,0,g,true);halo.rotation.x=Math.PI/2;
    // KT's Meshy trays (5 Dec 2026) take the place of the plain boxes; the floating ring still marks a pickup.
    prop(g,['tray-mech','box-elec','tray-optics'][i],{length:.66,y:-.02,yaw:Math.PI}).then(h=>{if(h)for(const c of g.children)if(c!==halo&&c!==h)c.visible=false;});
    return {g,halo};
  });
  const deskRing=make(new T.TorusGeometry(.22,.03,10,32),'#dcff87',872.7,1.05,3.23,scene,true);deskRing.visible=false;
  const windowRing=make(new T.TorusGeometry(.3,.04,10,32),'#dcff87',864.3,1.35,-1.2,scene,true);windowRing.visible=false;
  mountStreetProps(scene);mountHydrants(scene);
  // The finished drone waits on the desk once the bench's fit check has passed.
  let deskDrone=null;
  prop(scene,'drone',{length:.5,x:876.25,y:.86,z:4.2,yaw:-Math.PI/2*.8})
    .then(h=>{deskDrone=h;if(h)h.visible=!!bench?.complete;});
  morning.hooks.push(({dist})=>{
    if(!salvageAvailable(morning))return null;
    const i=SALVAGE.findIndex((s,i)=>!collected.has(i)&&dist(s.x,s.z)<1.45);
    if(i<0)return null;
    return {label:'Collect · '+SALVAGE[i].name,optionalPickup:true,run(){collected.add(i);save();morning.say('Eyes Above · '+inventory().length+'/'+TOTAL.length+' modules recovered. '+SALVAGE[i].parts.join(' · '),6);const a=morning.sound;a.tone(660,a.now+.02,.2,.035);a.tone(880,a.now+.18,.3,.025);}};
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
    #desk-terminal.drone-workbench-active{width:min(96vw,1050px)}
    #desk-terminal .eyes-glow{outline:2px solid #d8ed87;outline-offset:2px;animation:eyes-glow 1.4s ease-in-out infinite}@keyframes eyes-glow{50%{box-shadow:0 0 0 5px #d8ed8755}}@media (prefers-reduced-motion:reduce){#desk-terminal .eyes-glow{animation:none}}
    #desk-terminal h2{font-size:19px;margin:0;color:#e8c5e4}#desk-terminal small{color:#b5a6c9}
    #desk-terminal nav{display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid #54495f;padding:12px 0}
    #desk-terminal button{border:1px solid #8d789c;color:#f8eeed;background:#3b314b;border-radius:8px;padding:8px 10px;font:inherit;cursor:pointer}
    #desk-terminal button[aria-pressed=true]{background:#d9c1eb;color:#211e2a}
    #desk-terminal button:disabled{opacity:.5;cursor:default}#desk-terminal article{background:#2d2838;border-radius:10px;padding:12px;margin:12px 0}
    #desk-terminal textarea{width:100%;box-sizing:border-box;color:#f7e9ed;background:#191620;border:1px solid #72667e;padding:8px;border-radius:8px;min-height:65px;font:inherit}
    #desk-terminal .quest-done{color:#c5dba4}#desk-terminal .quest-actions{display:flex;gap:8px;flex-wrap:wrap}#desk-terminal progress{width:100%;accent-color:#d7b9ef}#desk-terminal ul{padding-left:20px}
  `;document.head.append(css);
  const el=(tag,id)=>{const e=document.createElement(tag);e.id=id;document.body.append(e);return e;};
  const actions=el('div','desk-actions'), walkHud=el('div','walk-salvage'), mugAction=el('button','mug-action'), dlg=el('dialog','desk-terminal');
  actions.hidden=walkHud.hidden=mugAction.hidden=true;
  actions.innerHTML=keyLabel('<button id="desk-scoot">Scoot chair in · R</button><button id="desk-computer">Use computer · O</button><button id="desk-cup">Put mug down · H</button><button id="desk-sip">Sip coffee · U</button>');
  dlg.innerHTML='<header><div><small>KOALAWALLALAND / WORKSTATION</small><h2 id="desk-title">Morning desktop</h2></div><button id="desk-close">Back to room</button></header><nav aria-label="Desktop apps"></nav><section id="desk-content" aria-live="polite"></section>';
  dlg.setAttribute('aria-labelledby','desk-title');
  const tabs=[['quests','Quest log'],['pc','Inbox'],['news','News'],['sculpts','Projects'],['music','Music'],['hhkb','HHKB build'],['drone','Eyes Above']];
  let tab='pc', note='', questMode=false, resumeOnClose=true;try{note=localStorage.getItem('mw-desk-note')||''}catch{}
  const q=id=>document.getElementById(id), isPreview=!!q('preview-end');let fromDesk=false;
  const nav=dlg.querySelector('nav'), content=q('desk-content');
  const bench=isPreview?null:mountDroneBench({getInventory:()=>inventory().filter(part=>!stowed.includes(part)),storage:globalThis.localStorage});
  const flightReady=()=>!!bench?.complete&&['day','limbo'].includes(morning.phase)&&!player.seat;
  const flight=isPreview?null:mountFirstFlight({player,morning,pause,enter,getActive,ready:flightReady,storage:globalThis.localStorage});
  const flightStatus=()=>flight?.laneRestored?'Lantern Lane · one window lit. The main grid is still down.':flight?.relayReady?'Lantern Lane · reopen Eyes Above at the west window to restore one shared circuit.':flight?.complete?'Lantern Lane surveyed. After the outage, restore your place’s power to open the relay.':bench?.complete?'Fit check complete. Stand up and go to the west window for the balcony survey.':null;
  if(flight)morning.hooks.push(({dist})=>flightReady()&&dist(864.3,-1.2)<1.35?{label:flight.relayReady?'Open Eyes Above · Lantern Lane':flight.complete?'Reopen Eyes Above survey':'Open Eyes Above · first flight',run:flight.open}:null);
  let announcedBench=false, announcedFlight=false;
  for(const [id,label] of tabs){const b=document.createElement('button');b.textContent=label;b.dataset.tab=id;b.onclick=()=>show(id);nav.append(b);}
  const canBuild=()=>!!player.seat?.desk&&['day','limbo'].includes(morning.phase);
  const benchWaiting=()=>!!bench&&!bench.complete&&inventory().some(part=>!stowed.includes(part));
  function show(id){
    if((isPreview&&id==='quests')||(questMode&&!['quests','drone','hhkb'].includes(id)))return;
    bench?.unmount();dlg.classList.remove('drone-workbench-active');
    tab=id; for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.tab===id));
    nav.querySelector('[data-tab=drone]').classList.toggle('eyes-glow',benchWaiting()&&id!=='drone');
    if(['pc','news','sculpts'].includes(id))morning.completeDesk(id);
    if(id==='quests'){
      const day=morning.phase==='day', limbo=morning.phase==='limbo';
      const got=inventory(), tasks=morning.tasks;
      const status=day?'<ol>'+tasks.map(t=>'<li class="'+(t.done?'quest-done':'')+'">'+(t.done?'✓ ':t.ready?'○ ':'· ')+t.label+'</li>').join('')+'</ol>'
        :limbo?'<ul>'+[...q('sig-body').querySelectorAll('li')].map(li=>'<li></li>').join('')+'</ul>':'<p>Stay with Boba while the event unfolds.</p>';
      content.innerHTML='<article><small>MAIN QUEST</small><h3>'+(day?'Morning routine':limbo?'The signal · restore power':'The event')+'</h3><p id="quest-current"></p>'+status+'</article>'
        +'<article><small>MISSION 001 · EYES ABOVE</small><h3>Drone modules · '+got.length+'/'+TOTAL.length+'</h3><progress max="'+TOTAL.length+'" value="'+got.length+'"></progress><p>'+(flightStatus()||(got.length===TOTAL.length?'All modules recovered. Sit at your condo desk and open Eyes Above to start assembly.':salvageAvailable(morning)?'Return to the street outside the condo; the uncollected trays are still there.':'Start Boba’s walk to find the three sidewalk trays.'))+'</p><button data-go="drone">Drone inventory &amp; locations</button></article>'
        +'<article><small>OPTIONAL SIDE QUEST</small><h3>HHKB build · '+hhkb+'/'+HHKB_STEPS.length+'</h3><progress max="'+HHKB_STEPS.length+'" value="'+hhkb+'"></progress><p>'+(canBuild()?'Continue your keyboard at the desk.':'Sit at your home desk to build or continue your keyboard.')+'</p><button data-go="hhkb">'+(canBuild()?'Continue build':'View build checklist')+'</button></article>'
        +'<article><small>MALL EXPLORATION · LIMBO</small><h3>Dew Engine &amp; drone companions</h3><p id="quest-dew"></p><ul id="quest-dew-parts"></ul><p>Find the scout in the Atrium, the hauler in the Hotel and the jammer in Toilet World. Befriend nearby drones with F or tap the prompt. X opens drone cameras; G jams with the jammer.</p><button id="quest-controls">Show full controls</button><p><small>Full controls also restore patrol drones if enabled in settings.</small></p></article>';
      q('quest-current').textContent=q('objective')?.textContent.trim()||'';
      if(limbo){
        const source=q('sig-body').querySelectorAll('li');
        content.querySelectorAll('article:first-child li').forEach((li,i)=>li.textContent=source[i]?.textContent||'');
        q('quest-dew').textContent=q('mission-sub')?.textContent||'Find parts and install them at the Atrium bench.';
        for(const item of q('mission-list')?.children||[]){const li=document.createElement('li');li.textContent=item.textContent;q('quest-dew-parts').append(li);}
      }else q('quest-dew').textContent='Available in Limbo. Rebuild the Dew Engine at the Atrium bench.';
      q('quest-controls').onclick=()=>{const menu=q('quiet-menu');if(menu&&document.body.classList.contains('mw-quiet'))menu.click();close();};
    }
    if(id==='pc')content.innerHTML='<article><small>INBOX · THIS MORNING</small><h3>Studio render finished</h3><p>The overnight render is ready for review.</p></article><article><h3>Project check-in</h3><p>Review the sculpt notes, then get breakfast.</p></article><button data-go="sculpts">Open projects</button>';
    if(id==='pc'&&!questMode&&benchWaiting())content.insertAdjacentHTML('afterbegin','<article class="eyes-nudge"><small>MISSION 001 · EYES ABOVE</small><h3>Salvage on the desk</h3><p>Build the scout drone from the parts you recovered.</p><button data-go="drone" class="eyes-glow">Open Eyes Above</button></article>');
    if(id==='news')content.innerHTML='<article><small>LOCAL BRIEFING · FICTIONAL IN-GAME NEWS</small><h3>Small offshore seismic swarm</h3><p>No shaking reported. Scheduled utility maintenance continues downtown.</p></article><article><h3>Marine layer lingers</h3><p>Cool sidewalks this morning.</p></article>';
    if(id==='sculpts'){content.innerHTML='<article><small>STUDIO / PROJECT LOG</small><h3>Sculpt review</h3><p>The left ear is too thick. Leave yourself a note.</p><label>Personal notes<textarea id="desk-note" placeholder="Write a note…"></textarea></label><button id="desk-save-note">Save note</button><p id="desk-note-status"></p></article><button data-go="hhkb">Optional HHKB build</button><button data-go="drone">Drone inventory</button>';q('desk-note').value=note;q('desk-save-note').onclick=()=>{note=q('desk-note').value;try{localStorage.setItem('mw-desk-note',note)}catch{}q('desk-note-status').textContent='Saved in this browser.';};}
    if(id==='music'){content.innerHTML='<article><small>FM 89.9 / MORNING PLAYLIST</small><h3>Soft focus</h3><p>One soundtrack at a time. The playlist resumes when you return to the room.</p><button id="desk-music">'+(morning.playlistRequested?'Stop playlist':'Start playlist')+'</button></article><article><small>CRYNET / LOCAL BROADCAST</small><h3>Eyes Above</h3><p>A short signal capture from Wilshire, then the shelter radio. Optional.</p><a href="./broadcast/" data-crynet-broadcast>Watch broadcast</a></article>';q('desk-music').onclick=()=>{if(!morning.done.includes('speaker'))morning.completeDesk('speaker');else morning.setPlaylist(!morning.playlistRequested);show('music');};}
    if(id==='hhkb'){content.innerHTML='<article><small>OPTIONAL SIDE QUEST · HHKB</small><h3>'+ (hhkb===HHKB_STEPS.length?'Keyboard ready':'Build your keyboard')+'</h3><progress max="'+HHKB_STEPS.length+'" value="'+hhkb+'"></progress><ol>'+HHKB_STEPS.map((s,i)=>'<li>'+(i<hhkb?'✓ ':'')+s+'</li>').join('')+'</ol><button id="hhkb-next" '+(hhkb===HHKB_STEPS.length||!canBuild()?'disabled':'')+'>'+(HHKB_STEPS[hhkb]||'Build complete')+'</button></article><p>'+(canBuild()?'Take your time; this is not required to finish the morning.':'Sit at your home desk to continue the build.')+'</p>';if(hhkb===HHKB_STEPS.length-1&&canBuild()){const test=document.createElement('input');test.placeholder='Type HELLO';test.setAttribute('aria-label','Keyboard test: type HELLO');test.style.cssText='color:#f7e9ed;background:#191620;border:1px solid #72667e;border-radius:8px;padding:9px;margin:0 6px 8px 0';content.querySelector('article').insertBefore(test,q('hhkb-next'));q('hhkb-next').disabled=true;test.oninput=()=>{q('hhkb-next').disabled=test.value.trim().toUpperCase()!=='HELLO';};}q('hhkb-next').onclick=()=>{if(canBuild()&&hhkb<HHKB_STEPS.length){hhkb++;save();show('hhkb');}};}
    if(id==='drone'){const got=inventory();content.innerHTML='<article><small>MISSION 001 · EYES ABOVE</small><h3>Drone salvage · '+got.length+'/'+TOTAL.length+'</h3><progress max="'+TOTAL.length+'" value="'+got.length+'"></progress><ul>'+TOTAL.map(p=>'<li>'+(got.includes(p)?(installed(p)?'✓ Fitted · ':stowed.includes(p)?'◇ Vault · ':'✓ Satchel · '):'□ ')+p+'</li>').join('')+'</ul><p>'+(flightStatus()||(got.length===TOTAL.length?'All modules recovered. Sit at your condo desk and open Eyes Above to start assembly.':'Look for three recycling trays on the sidewalk outside your condo. You can return after Boba’s walk, including in Limbo.'))+'</p><ol>'+SALVAGE.map((s,i)=>'<li class="'+(collected.has(i)?'quest-done':'')+'">'+(collected.has(i)?'✓ ':'○ ')+s.name+' · '+s.parts.join(', ')+'</li>').join('')+'</ol></article>';}
    if(id==='drone'&&bench){
      const heading=content.querySelector('h3');
      if(bench.complete)heading.textContent='Scout drone assembled';
      if((canBuild()||fromDesk)&&inventory().some(part=>!stowed.includes(part))){
        const launch=document.createElement('button');launch.type='button';launch.textContent=bench.complete?'Review your drone':'Open salvage boxes · 3D workbench';
        launch.onclick=()=>{
          dlg.classList.add('drone-workbench-active');
          const back=document.createElement('button');back.type='button';back.textContent='Back to inventory';back.onclick=()=>show('drone');
          const host=document.createElement('div');host.id='crynet-drone-workbench';content.replaceChildren(back,host);
          bench.mount(host);
        };
        launch.classList.toggle('eyes-glow',!bench.complete);
        heading.after(launch);
      }else if(inventory().some(part=>!stowed.includes(part))){
        const tip=document.createElement('p');tip.textContent='Open your desk computer at the condo to build: sit at the desk, then tap the computer.';heading.after(tip);
      }else if(inventory().length&&inventory().every(part=>stowed.includes(part))){
        const tip=document.createElement('p');tip.textContent='Retrieve your modules from Zeptoverse’s vault first.';heading.after(tip);
      }
    }
    content.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.go));
  }
  function launch(id,journal){fromDesk=!journal;
    if((journal&&isPreview)||document.querySelector('dialog[open],#preview-end:not([hidden])'))return;
    questMode=journal;resumeOnClose=getActive();pause();q('intro').hidden=true;
    dlg.querySelector('header small').textContent=journal?'MALL WORLD / JOURNAL':'KOALAWALLALAND / WORKSTATION';
    dlg.querySelector('h2').textContent=journal?'Quest log':'Morning desktop';
    q('desk-close').textContent=journal?'Return to world':'Back to room';
    for(const b of nav.children)b.hidden=(isPreview&&b.dataset.tab==='quests')||(journal&&!['quests','hhkb','drone'].includes(b.dataset.tab));
    dlg.showModal();show(id);
  }
  function open(id='pc'){
    if(!canBuild()||(isPreview&&morning.phase!=='day'))return;
    if(id==='pc'&&!isPreview&&morning.phase==='limbo')id='drone';
    launch(id,false);
  }
  function openQuests(){launch('quests',true);}
  function close(){if(!dlg.open)return;bench?.unmount();dlg.classList.remove('drone-workbench-active');dlg.close();if(bench?.complete&&flight&&!flight.complete&&!announcedFlight){announcedFlight=true;morning.say('Drone built. Stand up and follow the lime ring to the west window to fly it.',8);}if(resumeOnClose)enter();else q('intro').hidden=false;}
  q('desk-close').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
  if(!isPreview){const journalButton=document.createElement('button');journalButton.type='button';journalButton.id='pause-quests';journalButton.textContent='Quest log';journalButton.onclick=openQuests;q('enter').after(journalButton);}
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
  addEventListener('keydown',e=>{if(e.repeat||dlg.open||document.querySelector('dialog[open]')||e.target.matches?.('input,textarea,select'))return;if(e.code==='KeyQ'){e.preventDefault();openQuests();return;}if(e.code==='KeyU'&&filled&&(!actions.hidden||!mugAction.hidden)){carrying=true;sip();}if(actions.hidden||!player.seat?.desk)return;if(e.code==='KeyR')living.scoot();if(e.code==='KeyO')open();if(e.code==='KeyH')putCup();});
  return {get droneBuilt(){return !!bench?.complete;},get laneRestored(){return !!flight?.laneRestored;},get archiveItems(){return archiveItems();},moveArchive,get storedDrone(){return stowed.length;},get carried(){return inventory().filter(i=>!stowed.includes(i));},get collected(){return inventory();},get hhkb(){return hhkb;},get carrying(){return carrying;},get sipping(){return sipping>0;},get pouring(){return pourFor>0;},open,openQuests,
    beforeAvatar(dt,active){
      const day=morning.phase==='day', home=Math.abs(player.pos.x-870)<7.4&&Math.abs(player.pos.z)<5.4;
      const desk=canBuild()&&(day||!isPreview)&&active;actions.hidden=!desk;
      q('desk-computer').textContent=keyLabel(day?'Use computer · O':'Open drone workbench · O');
      if(bench&&!announcedBench&&day&&home&&active&&!morning.walkStage&&morning.done.includes('door')&&inventory().length&&!bench.complete){
        announcedBench=true;morning.say('Back with the salvage. Sit at the condo desk and open Eyes Above to unpack the boxes.',8);
      }
      q('desk-scoot').textContent=keyLabel(living.scooted?'Scoot chair out · R':'Scoot chair in · R');q('desk-cup').hidden=q('desk-sip').hidden=!filled;
      q('desk-cup').textContent=keyLabel(carrying?'Put mug down · H':'Pick up mug · H');mugAction.hidden=!(carrying&&day&&active&&!desk);
      const salvage=salvageAvailable(morning);
      const onStreet=player.pos.x>864&&player.pos.x<886&&player.pos.z>5.4&&player.pos.z<11;
      walkHud.hidden=!(salvage&&active&&onStreet&&collected.size<SALVAGE.length);walkHud.textContent='EYES ABOVE · '+inventory().length+'/'+TOTAL.length+' · reclaim parts along the sidewalk';
      caches.forEach(({g,halo},i)=>{g.visible=salvage&&!collected.has(i);if(g.visible)halo.rotation.z+=dt;});
      deskRing.visible=benchWaiting()&&['day','limbo'].includes(morning.phase)&&!morning.walkStage&&!player.seat;
      windowRing.visible=!!flight&&flightReady()&&!flight.complete;
      // Upright rings that face the camera and breathe, so they read as markers from any side.
      for(const r of [deskRing,windowRing])if(r.visible){r.lookAt(camera.position);r.scale.setScalar(1+.12*Math.sin(performance.now()/260));}
      if(deskDrone)deskDrone.visible=!!bench?.complete;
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
