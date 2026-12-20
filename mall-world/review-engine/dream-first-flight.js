import {LANTERN_KEY,lanternSaved} from './dream-lantern-lane.js?v=lane2';
import {mountLaneMission} from './lantern-mission.js?v=autofly2';
// Eyes Above: a small, fictional survey rather than a real-flight trainer.
export const FLIGHT_KEY='mw-eyes-above-survey-v1';
const HOME=[1,3], TARGET=[3,1], STREET='Lantern Lane';
const DELTA={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
const same=(s,p)=>s.x===p[0]&&s.z===p[1];
const initialSignal='The scout is at the balcony. Follow the marker to Lantern Lane.';
export const startFlight=()=>({x:HOME[0],z:HOME[1],reserve:100,phase:'ready',scan:false,note:initialSignal});
export function changeFlight(s,action){
  if(action==='launch'&&s.phase==='ready')return {...s,phase:'flying',note:'Signal steady. Fly north and east toward the survey marker.'};
  if(s.phase!=='flying')return s;
  if(action==='scan'&&same(s,TARGET)&&!s.scan){
    return {...s,scan:true,reserve:s.reserve-8,note:'Lantern Lane resolved. Return southwest to the balcony and land to log it.'};
  }
  if(action==='land'&&same(s,HOME)){
    return {...s,phase:s.scan?'logged':'ready',reserve:s.scan?s.reserve:100,note:s.scan?'Scout home. The lights were out. The street was still there. Lantern Lane logged.':'Scout home. No street recorded; you can launch again.'};
  }
  if(action==='recall')return {...startFlight(),note:'Scout recalled. The partial survey was not saved.'};
  const d=DELTA[action];if(!d)return s;
  const x=s.x+d[0],z=s.z+d[1];
  if(x<0||x>4||z<0||z>3)return {...s,note:'That is the edge of this survey. Try another direction.'};
  const reserve=s.reserve-7;
  if(reserve<14)return {...startFlight(),note:'Reserve low. The scout returned to the balcony. Try a shorter route.'};
  const next={...s,x,z,reserve};
  return {...next,note:same(next,TARGET)&&!s.scan?'Marker reached. Scan the street.':same(next,HOME)?'Over the balcony. You can land.':s.scan?'Survey in hand. Return to the balcony.':'Move toward the survey marker.'};
}
// Only steps within the existing playable grid and consumes the same reserve.
export function nextSurveyAutoAction(s){
  if(s.phase==='ready'||s.phase==='logged')return 'launch';
  if(s.phase!=='flying')return null;
  const [x,z]=s.scan?HOME:TARGET;
  if(s.x!==x)return s.x<x?'east':'west';
  if(s.z!==z)return s.z<z?'south':'north';
  return s.scan?'land':'scan';
}
export function readSurvey(storage){
  try {const x=JSON.parse(storage?.getItem(FLIGHT_KEY)||'null');return x?.version===1&&x.street===STREET;}catch{return false;}
}
function rememberSurvey(storage){
  try {storage.setItem(FLIGHT_KEY,JSON.stringify({version:1,street:STREET}));return true;}catch{return false;}
}
export function mountFirstFlight({player,morning,pause,enter,getActive,ready,storage}){
  let s=startFlight(), completed=readSurvey(storage), resumed=false, writeOK=completed, auto=0;
  const dialog=document.createElement('dialog');dialog.id='eyes-flight';dialog.setAttribute('aria-labelledby','eyes-flight-title');
  dialog.innerHTML=`<style>
    #eyes-flight{box-sizing:border-box;width:min(93vw,560px);max-height:86dvh;padding:16px;border:1px solid #af91b9;border-radius:18px;background:#221a30;color:#fdf0f7;font:14px/1.4 system-ui}
    #eyes-flight::backdrop{background:#160d25c9}
    #eyes-flight header{position:sticky;top:0;z-index:3;background:#221a30;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:6px}
    #eyes-flight h2{margin:2px 0;font:700 24px Georgia,serif}
    #eyes-flight small{color:#efd1ee}#eyes-flight p{margin:.55rem 0}
    #eyes-flight svg{display:block;width:100%;height:auto;background:#101324;border:1px solid #63557c;border-radius:12px}
    #eyes-flight button{color:#fdf0f7;background:#433253;border:1px solid #9c82b3;padding:8px 10px;border-radius:9px;min-height:44px;font:inherit}
    #eyes-flight button:focus-visible{outline:3px solid #ddeabe;outline-offset:2px}#eyes-flight button[disabled]{opacity:.45}
    #eyes-flight .flight-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
    #eyes-flight .course{font-weight:700;color:#d0efd7}#eyes-flight [hidden]{display:none!important}
  </style>
  <header><div><small>CRYNET · EYES ABOVE / 001</small><h2 id="eyes-flight-title">First flight</h2></div><button type="button" data-close>Back to condo</button></header>
  <div data-survey-panel><p class="course">Balcony → Lantern Lane → balcony</p>
  <svg viewBox="0 0 400 248" role="img" aria-label="Fictional survey map"><defs><pattern id="eyes-grid" width="66" height="51" patternUnits="userSpaceOnUse"><path d="M66 0H0V51" fill="none" stroke="#4a3e61"/></pattern></defs>
    <rect x="28" y="20" width="330" height="205" fill="url(#eyes-grid)"/><path d="M60 179H326M60 77H326M126 40V203M259 40V203" stroke="#534465" stroke-width="8" opacity=".45" fill="none"/>
    <circle cx="127" cy="198" r="18" stroke="#e8c0ef" stroke-width="2" fill="none"/><text x="23" y="214" fill="#e8c0ef" font-size="13">BALCONY</text>
    <g data-target><path d="M259 78l11 12-11 12-11-12z" stroke="#e2eac6" stroke-width="2" fill="none"/><text x="276" y="96" fill="#e2eac6" font-size="13">MARKER</text></g>
    <g data-reveal hidden><path d="M204 90h123" stroke="#bcebd4" stroke-width="5" stroke-linecap="round"/><text x="210" y="73" fill="#bcebd4" font-size="13">LANTERN LANE</text></g>
    <g data-scout><circle r="10" fill="#c8f3db"/><circle r="15" fill="none" stroke="#c8f3db" stroke-opacity=".45"/></g>
  </svg>
  <p data-state role="status"></p><p data-reserve></p><div class="flight-actions">
    <button type="button" data-flight="launch">Launch scout</button><button type="button" data-auto aria-pressed="false">Auto-fly</button><button type="button" data-flight="north">North ↑</button><button type="button" data-flight="east">East →</button><button type="button" data-flight="south">South ↓</button><button type="button" data-flight="west">West ←</button><button type="button" data-flight="scan">Scan street</button><button type="button" data-flight="land">Land at balcony</button><button type="button" data-flight="recall">Recall scout</button>
  </div><p data-save></p><button type="button" data-lantern hidden>Open Lantern Lane relay</button></div><div data-lantern-panel hidden></div>`;
  document.body.append(dialog);
  const q=x=>dialog.querySelector(x),buttons=[...dialog.querySelectorAll('[data-flight]')];
  const relayReady=()=>morning.phase==='limbo'&&morning.step==='powered';
  let laneRestored=lanternSaved(storage), mission=null;
  const autoButton=q('[data-auto]');
  function stopAuto(){
    clearTimeout(auto);auto=0;autoButton.textContent='Auto-fly';autoButton.setAttribute('aria-pressed','false');
  }
  function startAuto(){
    if(auto){stopAuto();return;}
    if(!dialog.open||!q('[data-lantern-panel]').hidden)return;
    autoButton.textContent='Stop auto-fly';autoButton.setAttribute('aria-pressed','true');
    function advance(){
      if(!dialog.open||document.hidden||!q('[data-lantern-panel]').hidden){stopAuto();return;}
      const a=nextSurveyAutoAction(s);
      if(!a){stopAuto();return;}
      act(a,true);
      if(s.phase==='logged'||(a!=='launch'&&s.phase==='ready')){stopAuto();return;}
      auto=setTimeout(advance,a==='scan'?650:320);
    }
    auto=setTimeout(advance,0);
  }
  autoButton.onclick=startAuto;
  window.addEventListener('blur',stopAuto);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAuto();});
  function showLantern(on){
    stopAuto();
    const panel=q('[data-lantern-panel]');
    mission?.destroy();mission=null;panel.replaceChildren();
    q('[data-survey-panel]').hidden=on;panel.hidden=!on;
    q('[data-lantern]').textContent=laneRestored?'Revisit Lantern Lane':'Fly the Lantern Lane mission';
    q('#eyes-flight-title').textContent=on?'Balcony relay':'First flight';
    if(on){
      mission=mountLaneMission(panel,{restored:laneRestored,onFinish(){
        // Chapter I, drones first: the relay flight is where the scout finds the way to the mall, then loses it. [ph] for Astra
        if(!laneRestored)setTimeout(()=>morning.say('The scout turns toward the mall on its own. Something there answers. Then the feed goes black.',9),1800);
        laneRestored=true;
        completed=true;writeOK=rememberSurvey(storage);
        try{storage?.setItem(LANTERN_KEY,JSON.stringify({version:1,restored:true}));}catch{}
      }});
      panel.querySelector('[data-only]:not([hidden]) button')?.focus();
    }
  }
  q('[data-lantern]').onclick=()=>{if(relayReady())showLantern(true);};
  function render(){
    q('[data-lantern]').hidden=!relayReady();
    const show=completed||s.scan;
    q('[data-scout]').setAttribute('transform','translate('+(61+s.x*66)+' '+(39+s.z*53)+')');
    q('[data-target]').toggleAttribute('hidden',show);
    q('[data-reveal]').toggleAttribute('hidden',!show);
    q('[data-state]').textContent=s.note;
    q('[data-reserve]').textContent='Reserve: '+s.reserve+'% · Map grid: '+(s.x+1)+', '+(s.z+1);
    q('[data-save]').textContent=completed?((writeOK?'Survey saved in this browser.':'Survey recorded for this session only.')+(relayReady()?'':' Restore your condo power after the outage to open the relay.')):'The street is logged after a scan and a safe landing.';
    for(const b of buttons){
      const a=b.dataset.flight;
      b.hidden=a==='launch'?s.phase==='flying':s.phase!=='flying';
      b.disabled=a==='scan'&&(!same(s,TARGET)||s.scan)||a==='land'&&!same(s,HOME);
      if(a==='launch')b.textContent=s.phase==='logged'?'Fly again':'Launch scout';
    }
  }
  function act(a,automatic=false){
    if(!automatic)stopAuto();
    if(a==='launch'&&s.phase==='logged')s=startFlight();
    const previous=s.phase;s=changeFlight(s,a);
    if(s.phase==='logged'&&previous!=='logged'){
      completed=true;writeOK=rememberSurvey(storage);
      const sound=morning.sound;
      [110,220,330].forEach((hz,i)=>sound.tone(hz,sound.now+.06+i*.18,.4,.025,'sine'));
    }
    render();
    if(a==='launch'&&!automatic)q('[data-flight="north"]').focus();
    if((a==='scan'||a==='land'||a==='recall'||s.phase==='ready')&&document.activeElement?.matches('[disabled],[hidden]'))
      (buttons.find(b=>!b.hidden&&!b.disabled)||q('[data-close]')).focus();
  }
  const open=()=>{
    if(!ready()||dialog.open||document.querySelector('dialog[open]'))return;
    s=startFlight();resumed=getActive();pause();const intro=document.getElementById('intro');if(intro)intro.hidden=true;
    showLantern(false);dialog.showModal();render();(relayReady()?q('[data-lantern]'):q('[data-flight="launch"]')).focus();
  };
  const close=()=>{if(!dialog.open)return;showLantern(false);dialog.close();if(resumed)enter();};
  q('[data-close]').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  for(const b of buttons)b.onclick=()=>act(b.dataset.flight);
  dialog.addEventListener('keydown',e=>{
    const a={ArrowUp:'north',ArrowRight:'east',ArrowDown:'south',ArrowLeft:'west'}[e.key];
    if(a&&q('[data-lantern-panel]').hidden&&s.phase==='flying'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();e.stopPropagation();if(!e.repeat)act(a);}
  });
  return {open,get complete(){return completed;},get laneRestored(){return laneRestored;},get relayReady(){return relayReady();}};
}
