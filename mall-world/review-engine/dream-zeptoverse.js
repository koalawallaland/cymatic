// Zeptoverse is a physical refuge, not a destination-map shortcut. Portal travel
// preserves the surface's location and progress; inventory never gets copied.
import * as T from 'three';
import {EYE} from '@mall/world';
import {SANCTUARY_STATIONS,refugeAvailable} from '../../zeptoverse/sanctuary.js?v=room2';
import {mountSanctuaryPanel} from '../../zeptoverse/sanctuary-ui.js?v=z2471';

import {buildRefugeRoom} from '../../zeptoverse/room.js?v=z2471';
import {createKoalaRig} from '@mall/dream-models';

const CX=1720, THRESHOLD=[864.05,1.85], DISCOVERY='mw-refuge-discovered-v1';
const SPAWN=[0,4.3], REST={id:'zv-cushion',x:CX+4.5,z:3.6,yaw:0,height:.54,exit:[CX+4.5,2.5]};
const labelFor={vault:'Open the Material vault',echo:'Open the Echo library',guide:'Ask the White Koala',rest:'Sit and rest',future:'Inspect sealed chamber',prism:'Play the Prism organ',return:'Return to the world'};
export function mountZeptoverse({scene,world,player,morning,experience,crystals,depths,coast,field,dream,pause,enter,getActive,getProgress,mobile,onArrival=()=>{}}) {
 const preview=!!window.MallWorldPreview;
 // The public teaser does not instantiate the room or expose the refuge route.
 if(preview)return {inside:false,discovered:false,enter:()=>false,leave:()=>false,setMusicActive(){},update(){}};
 let inside=false,returnPoint=null,discovered=false,announced=false,activeMusic=0,phrase=0;
 try{discovered=!preview&&localStorage.getItem(DISCOVERY)==='1';}catch{}
 const room=buildRefugeRoom({scene,colliders:world.colliders,cx:CX,visible:false,koalaFactory:createKoalaRig});
 const {group,lightOrgan}=room,entry=room.createEntry(863.25,THRESHOLD[1]);entry.g.visible=false;
 const css=document.createElement('link');css.rel='stylesheet';css.href='../zeptoverse/sanctuary.css?v=z2471';document.head.append(css);
 const style=document.createElement('style');style.textContent=`
 #zv-dialog{box-sizing:border-box;width:min(94vw,630px);max-height:84dvh;padding:16px;border:1px solid #d2b8de;border-radius:20px;color:#fff4fc;background:linear-gradient(140deg,#352c4a,#19283d);overflow:auto;box-shadow:0 24px 80px #100a22bb}
 #zv-dialog::backdrop{background:#1d14349e;backdrop-filter:blur(3px)}#zv-close{display:block;margin:0 0 12px auto;border:1px solid #b7a2ca;border-radius:12px;background:#42354f;color:#fff2f9;padding:10px 13px;font:12px system-ui}
 #zv-route{position:fixed;z-index:6;left:max(12px,env(safe-area-inset-left));top:105px;max-width:145px;background:#2c2941dc;border:1px solid #c8edda;border-radius:12px;color:#e8ffeb;font:12px system-ui;padding:10px 11px;touch-action:manipulation}
 #zv-route[hidden],#zv-hush[hidden]{display:none}#zv-hush{position:fixed;z-index:4;left:50%;transform:translateX(-50%);bottom:max(100px,calc(env(safe-area-inset-bottom) + 84px));color:#e0f7eb;text-shadow:0 1px 6px #16162e;background:#25263bae;border:1px solid #c7e7db77;border-radius:99px;padding:6px 12px;font:11px Georgia,serif;pointer-events:none;text-align:center;white-space:nowrap}
 body.mw-refuge #dream-hud,body.mw-refuge #chatwin,body.mw-refuge #atmosphere,body.mw-refuge #pd-dock,body.mw-refuge #drone-prompt,body.mw-refuge #alert-vig,body.mw-refuge #thread,body.mw-refuge #deck-btn,body.mw-refuge #field-pulse,body.mw-refuge #field-stats{display:none!important}
 @media(pointer:coarse){#zv-route{top:150px;max-width:103px;font-size:11px}#zv-dialog{padding:12px}}
 `;document.head.append(style);
 const dlg=document.createElement('dialog');dlg.id='zv-dialog';dlg.setAttribute('aria-label','Zeptoverse station');dlg.innerHTML='<button id="zv-close" type="button">Back to room</button><div id="zv-content"></div>';document.body.append(dlg);
 const route=document.createElement('button');route.id='zv-route';route.type='button';route.hidden=true;document.body.append(route);
 const hush=document.createElement('div');hush.id='zv-hush';hush.hidden=true;hush.textContent='PROTECTED · Tension easing · Anchor recovering';document.body.append(hush);
 const panel=mountSanctuaryPanel(dlg.querySelector('#zv-content'),{progress:getProgress,gameItems:()=>[...experience.archiveItems,...crystals.archiveItems],moveGameItem:(id,dest)=>id.startsWith('drone:')?experience.moveArchive(id,dest):crystals.moveArchive(id,dest),onPrismNotes:lightOrgan,onRelicAngle:room.setRelicAngle});
 function showStation(id){if(!inside||dlg.open)return;pause();document.getElementById('intro').hidden=true;panel.show(id);dlg.showModal();}
 function close(){if(!dlg.open)return;panel.stop?.();dlg.close();enter();}
 dlg.querySelector('#zv-close').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
 const available=()=>refugeAvailable({preview,phase:morning.phase,alertOpen:morning.alertOpen,driving:coast.driving,depth:depths.where(),movingLift:depths.riding||depths.falling});
 const canEnter=(fromDeck=false)=>!inside&&available()&&!player.airborne&&(!player.frozen||fromDeck)&&(getActive()||fromDeck);
 const go=(x,z,yaw,pitch=0)=>{player.stand?.();player.pos.set(x,EYE,z);player.vel.set(0,0,0);player.lift=0;player.vy=0;player.keys.clear();player.touchInput=null;player.yaw=yaw;player.pitch=pitch;};
 function arrive(fromDeck=false,local=false){
  if(!canEnter(fromDeck)||(!local&&!discovered))return false;
  player.stand?.();returnPoint={x:player.pos.x,z:player.pos.z,yaw:player.yaw,pitch:player.pitch,destination:document.getElementById('destination')?.value};
  inside=true;discovered=true;onArrival();try{localStorage.setItem(DISCOVERY,'1');}catch{}
  group.visible=true;document.body.classList.add('mw-refuge');go(CX+SPAWN[0],SPAWN[1],0);morning.say('The field falls quiet. The room smells of rain and old books. The return door remembers you.',5);return true;
 }
 function leave(){if(!inside||!returnPoint)return false;const p=returnPoint;panel.stop?.();inside=false;returnPoint=null;group.visible=false;document.body.classList.remove('mw-refuge');go(p.x,p.z,p.yaw,p.pitch);morning.say('The same place. The things you left behind are still waiting.',4);return true;}
 route.onclick=()=>inside?leave():arrive();addEventListener('keydown',e=>{if(e.code==='KeyZ'&&!e.repeat&&getActive()&&!document.querySelector('dialog[open]')&&!e.target.matches?.('input,textarea,select')){if(inside)leave();else if(discovered)arrive();}});
 morning.hooks.push(({dist,home})=>{
  if(inside){
   if(player.seat?.id===REST.id)return {label:'Stand up',run:()=>player.stand()};
   const near=SANCTUARY_STATIONS.filter(s=>dist(CX+s.x,s.z)<(s.id==='return'?2.1:1.65)).sort((a,b)=>dist(CX+a.x,a.z)-dist(CX+b.x,b.z))[0];if(!near)return null;
   return {label:labelFor[near.id],run:()=>{if(near.id==='return')leave();else if(near.id==='rest'){player.sit(REST);morning.say('You can stay as long as you need.',5);}else showStation(near.id);}};
  }
  if(home&&available()&&dist(...THRESHOLD)<1.55)return {label:'Enter Zeptoverse · refuge',run:()=>arrive(false,true)};
  return null;
 });
 const S=morning.sound;
 function setMusicActive(on){if(!!activeMusic===on)return;clearInterval(activeMusic);activeMusic=0;S.stopMusic('sanctuary');if(!on)return;
  const notes=[[110,220,329.6],[130.8,261.6,392],[98,196,293.7],[110,220,330]];
  const play=()=>{if(!inside||document.hidden)return;const ac=S.ctx;if(!ac||ac.state!=='running')return;const t=S.now+.05;for(const [i,hz] of notes[phrase++%notes.length].entries())S.musicTone('sanctuary',hz,t+i*.13,3.8,.018/(i+1),'sine');};
  play();activeMusic=setInterval(play,4500);
 }
 return {get inside(){return inside;},get discovered(){return discovered;},get returnDestination(){return returnPoint?.destination;},get group(){return group;},enter:arrive,leave,setMusicActive,
  update(dt,time,active,quiet){entry.g.visible=available()&&!inside;route.hidden=preview||!active||(!inside&&!(discovered&&canEnter()));route.textContent=inside?(mobile?'Return to world':'Return to world · Z'):(mobile?'Zeptoverse':'Zeptoverse · Z');hush.hidden=!inside||!active;
   if(!announced&&!discovered&&entry.g.visible&&Math.abs(player.pos.x-870)<7.4&&Math.abs(player.pos.z)<5.4){announced=true;morning.say('A quiet light by the window. Something is holding the door open.',6);}
   if(!inside)return;group.visible=true;scene.fog.color.set('#66617f');scene.fog.near=29;scene.fog.far=100;
   room.update(time,quiet);
  }
 };
}
