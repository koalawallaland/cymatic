// Optional Tokyo gallery. The live game and public entrance share the same
// fish, tank geometry and physical simulation; no new audio source or mission gate.
import * as T from 'three';
import {EYE} from '@mall/world';
import {buildAquarium,EXHIBITS,PALETTES,ARRIVAL} from '../../aquarium/scene.js?v=lantern1';
const CENTER=1760,PORTAL=[17,-49.1],RETURN=[0,7.1];
export function mountAquarium({scene,world,player,morning,pause,enter,getActive,blocked=()=>false,onArrival=()=>{}}){
 if(window.MallWorldPreview)return {inside:false,update(){},leave(){return false;}};
 let inside=false,previous=null,selected=null;
 const aquarium=buildAquarium({scene,colliders:world.colliders,cx:CENTER,visible:false,quality:'low'});
 // Physical threshold in Tokyo's existing gallery, away from the skyline path.
 const gold=new T.MeshStandardMaterial({color:'#d4aa89',metalness:.63,roughness:.35}),glow=new T.MeshStandardMaterial({color:'#c2d8e6',emissive:'#85b6d3',emissiveIntensity:.9});
 const box=(x,y,z,w,h,d,mat)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);scene.add(o);};
 for(const side of [-1,1])box(PORTAL[0]+side*.91,1.35,PORTAL[1]-.8,.15,2.7,.18,gold);
 box(PORTAL[0],2.78,PORTAL[1]-.8,1.95,.13,.18,gold);
 const r=new T.Mesh(new T.TorusGeometry(.53,.036,8,48),glow);r.position.set(PORTAL[0],1.45,PORTAL[1]-.86);scene.add(r);
 world.sign('GINZA / LANTERN TIDE',PORTAL[0],3.12,PORTAL[1]-.75,0,3.4);
 const dlg=document.createElement('dialog');dlg.id='at-dialog';dlg.setAttribute('aria-label','Aquarium station');dlg.innerHTML='<header><small>GINZA / LANTERN TIDE</small><button type="button" id="at-close">Back to gallery ×</button></header><h2></h2><p id="at-sub"></p><p id="at-desc"></p><div class="at-controls"><button id="at-feed" type="button">Feed fish</button><button id="at-ripple" type="button">Make ripple</button><button id="at-light" type="button">Change light</button></div><small id="at-status" role="status"></small>';document.body.append(dlg);
 const css=document.createElement('style');css.textContent=`
 #at-dialog{box-sizing:border-box;padding:18px;width:min(92vw,420px);max-height:80dvh;overflow:auto;border:1px solid #b49186;border-radius:14px;background:linear-gradient(155deg,#302133,#171523);color:#f9e6d7;box-shadow:0 16px 80px #110c1db8;font:14px/1.5 system-ui}
 #at-dialog::backdrop{background:#110b1d5f}#at-dialog header{display:flex;gap:8px;justify-content:space-between;align-items:center}#at-dialog small{font:10px/1.5 monospace;color:#e4b99f}#at-dialog h2{font:400 32px Georgia,serif;margin:14px 0 9px}#at-dialog p{margin:6px 0 12px;color:#dfcdd4}#at-dialog button{background:#30263a;color:#f8eadc;border:1px solid #b48f8c;border-radius:7px;min-height:40px;padding:8px 11px;font:12px system-ui}#at-dialog button:disabled{opacity:.5}.at-controls{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:13px}#at-feed{background:#bce9de!important;color:#1f3034!important}
 body.mw-aquarium #dream-hud,body.mw-aquarium #chatwin,body.mw-aquarium #atmosphere,body.mw-aquarium #pd-dock,body.mw-aquarium #alert-vig{display:none!important}
 `;document.head.append(css);
 const $=id=>document.getElementById(id);
 const place=(x,z,yaw,pitch=0)=>{player.stand?.();player.pos.set(x,EYE,z);player.yaw=yaw;player.pitch=pitch;player.vel.set(0,0,0);player.keys.clear();player.touchInput=null;player.lift=0;player.vy=0;};
 const allowed=()=>!inside&&getActive()&&!blocked()&&!morning.alertOpen&&!player.airborne&&!player.frozen;
 function arrive(){if(!allowed())return false;previous={x:player.pos.x,z:player.pos.z,yaw:player.yaw,pitch:player.pitch,destination:$('destination')?.value};inside=true;onArrival();aquarium.group.visible=true;document.body.classList.add('mw-aquarium');place(CENTER+ARRIVAL.p[0],ARRIVAL.p[2],0);morning.say('Moonlight arrives on the surface of the water. Explore the four habitats.',4);return true;}
 function leave(){if(!inside||!previous)return false;const p=previous;previous=null;inside=false;aquarium.group.visible=false;document.body.classList.remove('mw-aquarium');place(p.x,p.z,p.yaw,p.pitch);morning.say('You return to the Tokyo night gallery.',3);return true;}
 function status(s){$('at-status').textContent=s;}
 function updateControls(){if(!selected)return;const t=aquarium.tanks.get(selected.id),n=Math.ceil(t.feedCooldown);$('at-feed').disabled=n>0;$('at-feed').textContent=n>0?'Feed · '+n+'s':'Feed fish';$('at-light').textContent='Light · '+PALETTES[t.palette].name;}
 function show(e){if(dlg.open)return;selected=e;pause();$('intro').hidden=true;dlg.querySelector('h2').textContent=e.name;$('at-sub').textContent=e.subtitle;$('at-desc').textContent=e.desc;status('Observe the simulated fish, feed a few morsels or make a ripple.');updateControls();dlg.showModal();}
 function close(){if(!dlg.open)return;dlg.close();selected=null;enter();}
 $('at-close').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
 $('at-feed').onclick=()=>{if(aquarium.feed(selected.id))status('The fish gather near the food.');updateControls();};
 $('at-ripple').onclick=()=>{aquarium.ripple(selected.id);status('A gentle ripple crosses the surface.');};
 $('at-light').onclick=()=>{const t=aquarium.tanks.get(selected.id),p=PALETTES[(t.palette+1)%PALETTES.length];aquarium.setPalette(selected.id,p.id);status(p.name);updateControls();};
 morning.hooks.push(({dist})=>{
  if(inside){if(dist(CENTER+RETURN[0],RETURN[1])<1.45)return {label:'Return to Tokyo gallery',run:leave};
   const close=EXHIBITS.map(e=>({e,d:dist(CENTER+e.x,e.z)})).filter(x=>x.d<x.e.r+1.6).sort((a,b)=>a.d-b.d)[0];if(close)return {label:'Observe '+close.e.name,run:()=>show(close.e)};return null;}
  if(allowed()&&dist(...PORTAL)<1.65)return {label:'Enter Ginza · Lantern Tide',run:arrive};return null;
 });
 return {get inside(){return inside;},get returnDestination(){return previous?.destination;},get group(){return aquarium.group;},leave,update(dt,t,quiet){if(!inside)return;aquarium.update(dt,t,quiet);if(dlg.open)updateControls();scene.fog.color.set('#292434');scene.fog.near=24;scene.fog.far=65;}};
}
