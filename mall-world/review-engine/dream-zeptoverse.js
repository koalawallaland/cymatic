// Zeptoverse is a physical refuge, not a destination-map shortcut. Portal travel
// preserves the surface's location and progress; inventory never gets copied.
import * as T from 'three';
import {EYE} from '@mall/world';
import {SANCTUARY_STATIONS,refugeAvailable} from '../../zeptoverse/sanctuary.js?v=fmprism1';
import {mountSanctuaryPanel} from '../../zeptoverse/sanctuary-ui.js?v=fmprism1';

import {noteColor} from '../../zeptoverse/prism.js?v=fmprism1';

const CX=1720, THRESHOLD=[864.05,1.85], DISCOVERY='mw-refuge-discovered-v1';
const SPAWN=[0,4.3], REST={id:'zv-cushion',x:CX+4.5,z:3.6,yaw:0,height:.54,exit:[CX+4.5,2.5]};
const labelFor={vault:'Open the Material vault',echo:'Open the Echo library',guide:'Ask the White Koala',rest:'Sit and rest',future:'Inspect sealed chamber',prism:'Play the Prism organ',return:'Return to the world'};
export function mountZeptoverse({scene,world,player,morning,experience,crystals,depths,coast,field,dream,pause,enter,getActive,getProgress,mobile,onArrival=()=>{}}) {
 const preview=!!window.MallWorldPreview;
 // The public teaser does not instantiate the room or expose the refuge route.
 if(preview)return {inside:false,discovered:false,enter:()=>false,leave:()=>false,setMusicActive(){},update(){}};
 let inside=false,returnPoint=null,discovered=false,announced=false,activeMusic=0,phrase=0;
 try{discovered=!preview&&localStorage.getItem(DISCOVERY)==='1';}catch{}
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.58,...extra});
 const soft=mat('#d0c5e4',{metalness:.12,roughness:.4}),floor=mat('#766c96',{metalness:.25,roughness:.25}),rim=mat('#b7b6dd',{metalness:.42,roughness:.25}),wall=mat('#443956',{roughness:.68});
 const mint=mat('#a9f4d9',{emissive:'#a9f4d9',emissiveIntensity:.7}),rose=mat('#e4b8e1',{emissive:'#d1a1e5',emissiveIntensity:.4}),pearl=mat('#ede4f5',{metalness:.08});
 const ink=mat('#40324e'),cream=mat('#fff4ed'),plum=mat('#a88ab9'),velvet=mat('#d5afd8',{roughness:1});
 const group=new T.Group();group.name='Zeptoverse · sanctuary';group.position.x=CX;group.visible=false;scene.add(group);
 const mesh=(geo,m,x,y,z,parent=group)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;};
 const box=(x,y,z,w,h,d,m,solid=false,parent=group)=>{const o=mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent);if(solid)world.colliders.push({minX:CX+x-w/2,maxX:CX+x+w/2,minZ:z-d/2,maxZ:z+d/2});return o;};
 const sphere=(x,y,z,sx,sy,sz,m,parent=group)=>{const o=mesh(new T.SphereGeometry(1,16,12),m,x,y,z,parent);o.scale.set(sx,sy,sz);return o;};
 const ring=(x,y,z,r,t,m,parent=group,flat=false)=>{const o=mesh(new T.TorusGeometry(r,t,8,40),m,x,y,z,parent);if(flat)o.rotation.x=Math.PI/2;return o;};
 const light=(color,x,y,z,power,distance)=>{const l=new T.PointLight(color,power,distance,2);l.position.set(x,y,z);group.add(l);};
 function sign(text,small,x,y,z,yaw=0,width=2.9,parent=group){
  const c=document.createElement('canvas');c.width=768;c.height=192;const g=c.getContext('2d');
  g.fillStyle='#29233d';g.beginPath();g.roundRect(6,6,756,180,20);g.fill();g.strokeStyle='#ceb8df';g.lineWidth=3;g.stroke();
  g.fillStyle='#beeed8';g.textAlign='center';g.font='23px monospace';g.fillText(small.toUpperCase(),384,49);g.fillStyle='#fff3fc';g.font='39px Georgia';g.fillText(text,384,120);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const o=mesh(new T.PlaneGeometry(width,width/4),new T.MeshBasicMaterial({map:tex,toneMapped:false,transparent:true,side:T.DoubleSide}),x,y,z,parent);o.rotation.y=yaw;return o;
 }
 // Closed walls mean a player cannot walk off the map while exploring the room.
 box(0,-.14,0,16,.28,17,floor);
 box(-8,2.65,0,.22,5.3,17,wall,true);box(8,2.65,0,.22,5.3,17,wall,true);
 box(0,2.65,-8.5,16,5.3,.22,wall,true);box(0,2.65,8.5,16,5.3,.22,wall,true);
 box(0,5.3,0,16,.12,17,wall);
 for(let x=-7.5;x<=7.5;x+=1.5)box(x,.005,0,.018,.01,16.5,rim);
 for(let z=-7.5;z<=7.5;z+=1.5)box(0,.006,z,15.5,.01,.018,rim);
 for(const side of [-1,1]){
  box(side*7.78,.17,0,.27,.34,16.6,soft);box(side*7.77,4.78,0,.24,.13,16.6,mint);
  for(const z of [-6.8,-2.9,1,4.9,7.5]){
   box(side*7.56,2.5,z,.38,5,.38,pearl,true);box(side*7.56,.23,z,.65,.46,.65,rim);box(side*7.56,4.65,z,.58,.24,.58,rose);
  }
 }
 // A moon window: an abstract, non-real view into the archive.
 const windowM=new T.MeshBasicMaterial({color:'#666284',fog:false});const windowO=mesh(new T.CircleGeometry(2.6,64),windowM,0,2.9,-8.36);windowO.rotation.y=0;
 ring(0,2.9,-8.32,2.57,.055,pearl);ring(0,2.9,-8.29,2.35,.018,mint);
 mesh(new T.CircleGeometry(1.13,48),new T.MeshBasicMaterial({color:'#fbe8df',fog:false,toneMapped:false}),0,3.25,-8.27);
 box(0,2.9,-8.23,.035,5.1,.035,pearl);box(0,2.72,-8.23,4.6,.035,.035,pearl);
 // Reflecting/inlaid resonance pool, completely flush with the floor.
 const pool=mesh(new T.CircleGeometry(2.68,64),mat('#a7d3cf',{metalness:.38,roughness:.12,emissive:'#678694',emissiveIntensity:.24}),0,.015,0);pool.rotation.x=-Math.PI/2;
 ring(0,.035,0,2.72,.042,pearl,group,true);for(const r of [1.8,1.25,.55])ring(0,.023,0,r,.018,mint,group,true);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const dot=mesh(new T.OctahedronGeometry(.035),mint,Math.cos(a)*2.35,.04,Math.sin(a)*2.35);}
 // Crystal shelves; the real inventory is handled by the linked pedestal.
 function shelf(x,z,hue){
  box(x,.27,z,2.7,.54,1.05,soft,true);box(x,1.65,z-.43,2.72,2.8,.13,ink);
  for(const y of [.62,1.29,1.96]){box(x,y,z,2.7,.1,.95,rim);box(x,y+.055,z+.38,2.55,.025,.025,hue);}
  for(const side of [-1,1])box(x+side*1.34,1.67,z,.1,2.87,.94,pearl);
  box(x,3.07,z,2.83,.13,1.04,pearl);
 }
 function crystal(x,y,z,scale,m){
  const o=mesh(new T.OctahedronGeometry(.5,0),m,x,y,z);o.scale.set(.6*scale,1.65*scale,.7*scale);o.rotation.y=x*1.3;return o;
 }
 const stone=mat('#a7d8d7',{metalness:.22,roughness:.18,emissive:'#70bdc7',emissiveIntensity:.25,flatShading:true}),lilac=mat('#cabce8',{metalness:.2,roughness:.18,emissive:'#9780bf',emissiveIntensity:.32,flatShading:true});
 shelf(-5.4,-2.3,mint);sign('MATERIAL VAULT','110 · secure index',-5.4,3.43,-2.02,0,2.85);
 shelf(5.4,-2.3,rose);sign('ECHO LIBRARY','220 · memory shelf',5.4,3.43,-2.02,0,2.85);
 for(let row=0;row<3;row++)for(let i=0;i<3;i++){
  crystal(-6.25+i*.85,.97+row*.67,-2.22,.28+(i%2)*.1,i%2?lilac:stone);
  box(4.55+i*.66,.89+row*.67,-2.22,.35,.43,.25,[velvet,pearl,plum][i]);
 }
 for(const x of [-6.8,6.8])for(const z of [-6.5,5.7]){box(x,.2,z,.9,.4,.9,rim,true);crystal(x,1.1,z,1.2,x<0?stone:lilac);}
 // Prism organ: an original set of elongated glass resonators, with color-
 // mapped internal reflected rays. Static light, no flashing or strobing.
 const organ=new T.Group();organ.name='Prism organ';organ.position.set(-4.2,0,4.6);group.add(organ);
 box(-4.2,.24,4.6,2.65,.48,1.24,ink,true);
 box(0,.49,0,2.78,.10,1.34,rim,false,organ);
 const resonators=[];
 for(const [i,[x,z,h,r,tilt]] of [[0,[-.91,.16,1.2,.23,-.12]],[1,[-.34,-.13,1.65,.28,-.07]],[2,[.37,-.15,1.96,.32,.08]],[3,[.91,.19,1.1,.21,.18]]]){
  const g=new T.Group();g.position.set(x,.55,z);g.rotation.z=tilt;g.rotation.y=i*.8;organ.add(g);
  const shell=new T.MeshStandardMaterial({color:'#bfd9ed',metalness:.1,roughness:.18,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide});
  const shaft=h*.78,tip=h-shaft;
  const body=mesh(new T.CylinderGeometry(r,r*.78,shaft,6,1,true),shell,0,shaft/2,0,g);
  const cap=mesh(new T.ConeGeometry(r,tip,6,1,true),shell,0,shaft+tip/2,0,g);
  const edges=new T.LineBasicMaterial({color:'#b5e4f4',transparent:true,opacity:.65,toneMapped:false});
  for(const part of [body,cap]){const border=new T.LineSegments(new T.EdgesGeometry(part.geometry,18),edges);border.position.copy(part.position);g.add(border);}
  const rays=[];
  for(let j=0;j<15;j++){
   const a=j*2.399963,b=a+2.1,c=b+1.7;
   const vertices=[new T.Vector3(Math.cos(a)*r*.64,shaft*(.08+(j%4)*.13),Math.sin(a)*r*.64),new T.Vector3(Math.cos(b)*r*.72,shaft*(.7+(j%3)*.1),Math.sin(b)*r*.72),new T.Vector3(Math.cos(c)*r*.55,shaft*(.27+(j%5)*.08),Math.sin(c)*r*.55)];
   const m=new T.LineBasicMaterial({color:'#89d9ef',transparent:true,opacity:.83,toneMapped:false});const line=new T.Line(new T.BufferGeometry().setFromPoints(vertices),m);g.add(line);rays.push(m);
  }
  resonators.push({shell,edges,rays});
 }
 function lightOrgan(notes){const palette=notes.length?notes.map(noteColor):['#69677e'];for(const [i,r] of resonators.entries()){const c=palette[i%palette.length];r.shell.color.set(c);r.edges.color.set(c);r.edges.opacity=notes.length?.8:.32;r.rays.forEach((m,j)=>{m.color.set(palette[(i+j)%palette.length]);m.opacity=notes.length?.88:.18;});}}
 lightOrgan([0,7]);
 // A small pink FM-1 controller is physically on the organ's front shelf;
 // Use opens the actual existing FM-1 software instrument.
 const synth=new T.Group();synth.name='FM-1 controller';synth.position.set(0,.62,-.72);synth.rotation.y=Math.PI;organ.add(synth);
 box(0,0,0,1.38,.17,.73,mat('#dfb1b2',{roughness:.48}),false,synth);
 box(-.18,.095,-.17,.3,.018,.25,ink,false,synth);
 box(-.18,.108,-.17,.23,.004,.18,mint,false,synth);
 for(let k=0;k<6;k++)mesh(new T.CylinderGeometry(.045,.055,.085,12),ink,.23+(k%3)*.14,.12,-.26+Math.floor(k/3)*.16,synth);
 for(let k=0;k<14;k++)box(-.59+k*.09,.11,.12,.073,.047,.31,cream,false,synth);
 for(let k=0;k<13;k++)if(![2,6,9].includes(k))box(-.55+k*.09,.143,.04,.043,.042,.17,ink,false,synth);
 sign('PRISM ORGAN','sound into color',0,2.9,-.35,Math.PI,2.6,organ);
 // Soft couch, cushions, lamp and a physical sitting pose.
 box(4.7,.22,3.85,2.65,.44,1.55,velvet,true);box(4.7,.52,4.46,2.65,.58,.29,plum);box(4.7,.46,3.7,2.35,.17,1.05,pearl);
 for(const x of [3.7,5.68]){box(x,.69,3.84,.55,.38,.6,velvet);sphere(x,.88,3.84,.28,.13,.27,rose);}
 box(6.4,.39,3.97,.5,.78,.5,rim,true);sphere(6.4,.96,3.97,.25,.29,.25,mint);sign('REST ALCOVE','no hurry',4.7,1.83,4.46,0,2.4);
 // White Koala NPC. Original soft, rounded plush geometry, not a borrowed model.
 const koala=new T.Group();koala.position.set(0,0,-5.9);group.add(koala);
 sphere(0,.57,0,.37,.52,.29,cream,koala);
 for(const side of [-1,1]){sphere(side*.42,1.28,0,.27,.28,.19,cream,koala);sphere(side*.46,1.27,.126,.16,.17,.08,plum,koala);sphere(side*.28,.42,.17,.15,.23,.15,cream,koala);sphere(side*.24,.15,.19,.2,.14,.23,cream,koala);}
 sphere(0,1.15,.045,.44,.38,.34,cream,koala);for(const x of [-.16,.16]){sphere(x,1.18,.346,.045,.055,.028,ink,koala);sphere(x-.01,1.20,.368,.014,.016,.009,pearl,koala);}
 sphere(0,1.075,.365,.09,.128,.074,plum,koala);ring(0,.91,.015,.31,.022,mint,koala,true);
 sphere(0,.87,.31,.075,.07,.038,mint,koala);sign('WHITE KOALA','guide · online',0,2.13,-5.82,0,2.65);
 // Portal / sealed chamber geometry. Return doorway always remains in sight.
 function doorway(x,z,yaw,title,subtitle,color,parent=group){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;parent.add(g);
  mesh(new T.BoxGeometry(1.65,2.44,.10),mat('#51496a',{emissive:'#7973ae',emissiveIntensity:.23}),0,1.30,0,g);
  for(const side of [-1,1]){mesh(new T.BoxGeometry(.15,2.65,.2),pearl,side*.94,1.325,.02,g);mesh(new T.BoxGeometry(.036,2.48,.03),color,side*.82,1.26,.105,g);}
  mesh(new T.BoxGeometry(2.02,.16,.2),pearl,0,2.65,.02,g);ring(0,1.48,.11,.38,.025,color,g);ring(0,1.48,.115,.26,.011,pearl,g);
  const diamond=mesh(new T.OctahedronGeometry(.14),color,0,1.48,.15,g);
  sign(title,subtitle,0,3.02,.08,0,2.7,g);return {g,diamond};
 }
 const backDoor=doorway(0,7.95,Math.PI,'RETURN','same place · same path',mint);
 const future=doorway(-4.5,-7.95,0,'SEALED','330 · unresolved',rose);
 // Threshold in KT's actual condo: against the west wall, facing into the room.
 const entry=doorway(863.25,THRESHOLD[1],Math.PI/2,'ZEPTOVERSE','quiet threshold',mint,scene);entry.g.visible=false;
 light('#f6dbfe',0,4.6,-5,65,13);light('#b8ffed',-5,3,0,43,11);light('#fbd7e9',5,3,2,48,11);light('#f5e8f4',0,4,5,38,12);
 const starGeo=new T.BufferGeometry(),stars=[];for(let i=0;i<130;i++){const a=i*2.399963;const r=6.5*Math.sqrt((i+.5)/130);stars.push(Math.cos(a)*r,5.23,Math.sin(a)*r);}
 starGeo.setAttribute('position',new T.Float32BufferAttribute(stars,3));const star=new T.Points(starGeo,new T.PointsMaterial({color:'#f5ddfc',size:.043,transparent:true,opacity:.8}));group.add(star);
 const css=document.createElement('link');css.rel='stylesheet';css.href='../zeptoverse/sanctuary.css?v=fmprism1';document.head.append(css);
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
 const panel=mountSanctuaryPanel(dlg.querySelector('#zv-content'),{progress:getProgress,gameItems:()=>[...experience.archiveItems,...crystals.archiveItems],moveGameItem:(id,dest)=>id.startsWith('drone:')?experience.moveArchive(id,dest):crystals.moveArchive(id,dest),onPrismNotes:lightOrgan});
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
   if(!quiet){backDoor.diamond.rotation.y=time*.27;future.diamond.rotation.y=-time*.21;koala.position.y=.013*Math.sin(time*1.4);}
  }
 };
}
