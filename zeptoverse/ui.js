import {mountSanctuaryPanel} from './sanctuary-ui.js?v=fmprism1';
import {SANCTUARY_STATIONS} from './sanctuary.js?v=fmprism1';
import {noteColor} from './prism.js?v=fmprism1';
const $=id=>document.getElementById(id);
// Positions are visual waypoints on the illustrated surface room. The actual
// playable room has matching stations and a physical walk between them.
const anchors={vault:[19,48],echo:[81,48],guide:[50,44],rest:[75,76],future:[31,28],prism:[19,72],return:[50,79]};
const panel=mountSanctuaryPanel($('sanctuary-content'),{standalone:true,onReturn:()=>location.href='../mall-world/',onPrismNotes:notes=>{const colors=notes.length?notes.map(noteColor):['#62607e'];for(const [i,e] of document.querySelectorAll('#prism-art [data-ray]').entries())e.setAttribute('stroke',colors[i%colors.length]);}});
const btns=[];
function select(id){panel.show(id);const station=SANCTUARY_STATIONS.find(s=>s.id===id),[x,y]=anchors[id];$('traveler').style.left=x+'%';$('traveler').style.top=(y+6)+'%';$('station-status').textContent=station.title.toUpperCase();$('station-caption').textContent=station.subtitle;for(const b of btns)b.setAttribute('aria-pressed',String(b.dataset.station===id));}
for(const station of SANCTUARY_STATIONS){for(const [root,hot] of [[$('hotspots'),true],[$('station-nav'),false]]){const b=document.createElement('button');b.type='button';b.dataset.station=station.id;const icon=document.createElement('span');icon.textContent=station.glyph;icon.setAttribute('aria-hidden','true');b.append(icon,document.createTextNode(station.title));if(hot){const [x,y]=anchors[station.id];b.style.left=x+'%';b.style.top=y+'%';}b.onclick=()=>select(station.id);root.append(b);btns.push(b);}}
$('export').onclick=()=>{panel.exported();$('save-status').textContent='Archive exported.';};
$('import').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(!window.confirm('Replace this browser’s archive signatures and memories? Your game equipment is not affected.'))return;await panel.imported(f);$('save-status').textContent='Archive imported.';}catch{$('save-status').textContent='That file is not a valid Zeptoverse archive.';}};
addEventListener('storage',e=>{if(e.key==='crynet.zeptoverse.v1')panel.render();});
select('guide');
