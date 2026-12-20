import {startFlight,changeFlight} from './review-engine/dream-first-flight.js?v=lane2';
import {createScoutFlightView} from './review-engine/scout-flight-view.js?v=1';
const $=s=>document.querySelector(s);
const buttons=[...document.querySelectorAll('[data-action]')];
let state=startFlight(),view=null,alive=true;
const map=$('#map');
const tiles=Array.from({length:20},()=>document.createElement('span'));
map.replaceChildren(...tiles);
function paint(){
  const air=state.phase==='flying',home=state.x===1&&state.z===3,target=state.x===3&&state.z===1;
  $('#brief').textContent=state.phase==='logged'?'Scout home. Lantern Lane surveyed.':state.note;
  $('#reserve').textContent='Reserve: '+state.reserve+'%';
  for(const b of buttons){
    const a=b.dataset.action;
    b.disabled=a==='launch'?air:!air||(a==='scan'&&(!target||state.scan))||(a==='land'&&!home);
    if(a==='launch')b.textContent=state.phase==='logged'?'Fly again':'Launch scout';
  }
  tiles.forEach((t,i)=>{
    const scout=i===state.z*5+state.x;
    t.toggleAttribute('data-drone',scout);
    t.textContent=scout?'Scout':i===16?'Home':i===8?(state.scan?'Lane':'Scan'):'·';
  });
  view?.update(state);
}
function action(a){
  if(a==='launch'&&state.phase==='logged')state=startFlight();
  state=changeFlight(state,a);paint();
}
buttons.forEach(b=>b.onclick=()=>action(b.dataset.action));
document.addEventListener('keydown',e=>{
  const a={ArrowUp:'north',ArrowRight:'east',ArrowDown:'south',ArrowLeft:'west',w:'north',d:'east',s:'south',a:'west'}[e.key];
  if(!a||state.phase!=='flying'||e.metaKey||e.ctrlKey||e.altKey)return;
  e.preventDefault();if(!e.repeat)action(a);
});
function loadView(){
  createScoutFlightView($('#view'),()=>alive).then(v=>{
    view=v;if(v&&alive)map.hidden=true;paint();
  }).catch(()=>{}); // Route remains playable on its survey map without WebGL.
}
addEventListener('pagehide',()=>{alive=false;view?.destroy();view=null;map.hidden=false;});
addEventListener('pageshow',e=>{if(e.persisted){alive=true;loadView();}});
paint();loadView();
