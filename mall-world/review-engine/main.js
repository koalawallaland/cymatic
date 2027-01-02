import {mountCondoEco} from './condo-eco.js?v=look10';
import {createPadReader,navigatePadMenu} from './gamepad.js?v=pad1';
// Rendering and Player foundation adapted from Toby D's MIT Backrooms simulator.
import * as THREE from 'three';import {World,EYE} from '@mall/world';import {Player} from '@mall/player';
import {buildDreamMap,destinations} from '@mall/dream-map';
import {mountDreamLoop} from '@mall/dream-loop';
import {mountResonance} from '@mall/resonance';
import {mountCoast,coastDestinations} from '@mall/dream-coast';
import {mountAtlas} from '@mall/dream-atlas';
import {mountCatalina,catalinaDestinations} from '@mall/dream-catalina';
import {mountMorning,morningDestinations} from '@mall/dream-morning';
import {mountStreet,STREET} from '@mall/dream-street';
import {mountCondo} from '@mall/dream-condo';
import {updateModels} from '@mall/dream-glb';
import {mountDriverDoor} from './dream-driver-door.js';
import {mountAvatar} from '@mall/dream-avatar';
import {mountLiving} from '@mall/dream-living';
import {mountDash} from '@mall/dream-dash';
import {mountDirector,limboScene,arrivalScene,skyAnswerScene,shrineScene} from '@mall/dream-cutscene';
import {mountPixelPort} from '@mall/dream-pixel-port';
import {mountModes} from '@mall/dream-modes';
import {mountSequences} from '@mall/dream-sequences';
import {mountDeck} from '@mall/dream-deck';
import {mountKeys} from '@mall/dream-keys';
import {mountBloom} from '@mall/dream-bloom';
import {mountHail} from '@mall/dream-hail';
import {mountDentition} from '@mall/dream-dentition';
import {mountPolish} from '@mall/dream-polish';
import {mountCrystals} from '@mall/dream-crystals';
import {mountBook} from '@mall/dream-book';
import {mountDepths} from '@mall/dream-depths';
import {mountQuiet} from '@mall/dream-quiet';
import {mountChip} from './dream-chip.js?v=one-music1';
import {chooseMusic,musicDirector} from './dream-music.js?v=refuge1';
import {mountMorningExperience} from './dream-morning-experience.js?v=autobuild1';
import {mountWake} from './dream-wake.js?v=mckenna1';
import {mountTags} from './dream-tags.js?v=speed1';
import {mountConcourse} from './dream-concourse.js?v=look8';
import {mountEvent} from './dream-event.js?v=1';
import {mountPursuit} from './dream-pursuit.js?v=web14-mk1';
import {mountPoolFlowers} from './dream-poolflowers.js?v=look8';
import {mountZeptoverse} from './dream-zeptoverse.js?v=z2473';
import {mountAquarium} from './dream-aquarium.js?v=kingyo1';
import {mountKingyo,KINGYO_ENTRY,KINGYO_LABEL} from './dream-kingyo.js?v=7';
import {mountSkyNode,SKY_ENTRY,SKY_LABEL} from './dream-sky-node.js?v=3';
import {mountPinkShrine,SHRINE_ENTRY,SHRINE_AT} from './dream-shrine.js?v=14';
import {mountRoof} from './dream-roof.js?v=look8';import {mountLobby} from './dream-lobby.js?v=look8';   // relative, like dream-chip   // relative, so a stale import map can never break the page
import {mountField} from '@mall/dream-field';
import {mountWorkshop,workshopDestinations} from '@mall/dream-workshop';
Object.assign(destinations,workshopDestinations);
Object.assign(destinations,morningDestinations);
Object.assign(destinations,catalinaDestinations);let dreamAmount=0;
Object.assign(destinations,coastDestinations);
import {mountWilshireFlight} from './wilshire-flight.js?v=dash1';
import {mountScoutFollow} from './dream-scout-follow.js?v=1';
import {mountResume} from './dream-resume.js?v=1';
import {mountSpores} from './dream-spores.js?v=web14';
import {mountReaperAlly} from './dream-reaper-ally.js?v=3';
import {mountFoundTeeth} from './dream-found-teeth.js?v=2';
import {readDrones} from './chapter-drones.js?v=autobuild1';
import {mountChapterWorld,skipLower,chapterState,advanceChapter,chapterURL,inChapter} from '../chapter-demo.js?v=web14';
import {mountFountain} from './dream-fountain.js?v=rig2';
import {mountGrounds} from './dream-grounds.js?v=look11';   // lamps, lanterns, palms and pool chairs outdoors
import {mountLook} from './dream-look.js?v=look11';   // KT's six looks, room by room
import {mountAtmosphere} from '@mall/atmosphere';
import {mountPremium, PREMIUM_ENTRY, PREMIUM_LABEL} from '@mall/premium';
import {REGIONS as REAL_REGIONS,NAMES as REAL_NAMES,urlFor as realUrl} from '../district-data.js?v=2';
const $=id=>document.getElementById(id);let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'default'})}catch(e){$('introText').textContent='This browser could not start 3D graphics. Try opening in Safari with WebGL available.';$('enter').disabled=true;throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?2:1.5));renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMappingExposure=1.25;$('view').append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#191a27');scene.fog=new THREE.Fog('#262331',32,110);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,200);const world=new World(scene,1337,renderer.capabilities.getMaxAnisotropy());const player=new Player(camera,renderer.domElement,world);player.attach();
const hemi=new THREE.HemisphereLight('#f0d9e6','#6d6b65',1.8);scene.add(hemi);const light=new THREE.PointLight('#f8e9de',12,12);scene.add(light);
// Third person: the lamp hangs just inside the camera. When a wall pushes the camera up against her, the lamp stays back at arm's length or her hair burns white.
const LAMP_BACK=2.2,lampBehind=()=>{const x=camera.position.x-player.pos.x,z=camera.position.z-player.pos.z,k=Math.max(.95,LAMP_BACK/Math.max(.5,Math.hypot(x,z)));light.position.set(player.pos.x+x*k,Math.max(1.9,camera.position.y+.35),player.pos.z+z*k);};
if($('recenter'))$('recenter').onclick=()=>{studioFramed=false;player.pitch=0};
const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;let held=false,active=false,studioFramed=false,music=null,refuge=null,aquarium=null,padMode=false;
let lockTimer;
function setDragLook(enabled){
  player.dragLook=enabled;
  player.dom.style.cursor=enabled?'grab':'';
  if(enabled){
    player.locked=true;
    $('introText').textContent='WASD to walk. Drag to look. Shift to dash, hold to run. Escape to pause.';
  }
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&active&&player.dragLook&&!document.querySelector('dialog[open]')) pause();
});
function pause(){clearTimeout(lockTimer);setDragLook(false);music?.silence();player.touchInput=null;player.padInput=null;active=false;player.locked=false;player.keys.clear();$('intro').hidden=false;$('touch').hidden=true;if(document.pointerLockElement)document.exitPointerLock()}
function enter(){active=true;$('intro').hidden=true;if(mobile||padMode){player.locked=true;$('touch').hidden=!mobile}else {clearTimeout(lockTimer);
  player.lock();
  lockTimer=setTimeout(()=>{
    if(active&&!padMode&&!document.pointerLockElement) setDragLook(true);
  },700)}}
// The same sheet is reused for pause. Keep the controls and retire the opening line.
if (!$('preview-end')) $('enter').addEventListener('click', () => {
  if ($('enter').textContent !== 'Enter After Closing') return;
  $('enter').textContent = 'Resume';
  $('intro').querySelector('h1 + p').textContent = 'Paused';
}, {once:true});
$('enter').onclick=enter;$('pause').onclick=pause;document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement){clearTimeout(lockTimer);setDragLook(false);if(!active)document.exitPointerLock();return;}if(!mobile&&active){if(padMode)player.locked=true;else pause();}});

const positions={atrium:[0,16],studio:[-2.25,17],toilets:[18,0],premium:PREMIUM_ENTRY,hotel:[-20,0],tokyo:[0,-30]};
for(const [key,[label,x,z]] of Object.entries(destinations)){
  positions[key]=[x,z];
  $('destination').add(new Option(label,key));
}
// Real places: the Receiving Level and the OpenStreetMap districts are their own pages; picking one goes there.
for(const [region,ids] of Object.entries(REAL_REGIONS))for(const id of ids)$('destination').add(new Option(region==='Elsewhere'?`Elsewhere · ${REAL_NAMES[id]}`:`Real · ${region} · ${REAL_NAMES[id]}`,'page:'+realUrl(id)));
// Kingyo Hall (22 Dec), appended last so every place before it keeps its pitch on the map. Not in the teaser.
if(!$('preview-end')){$('destination').add(new Option(KINGYO_LABEL,'goldfish'));positions.goldfish=KINGYO_ENTRY;}
// Sky Node · 45F (22 Dec), appended after it for the same reason. Not in the teaser.
if(!$('preview-end')){$('destination').add(new Option(SKY_LABEL,'skynode'));positions.skynode=SKY_ENTRY;}
// The Pink Shrine (22 Dec, KT): its own place now, a pink tahoto in cherry blossom. The teaser keeps the old one.
if(!$('preview-end')&&!window.MallWorldPreview)positions.shrine=SHRINE_ENTRY;
const dreamMap=buildDreamMap(scene,world);
const coast=mountCoast({scene,world,player,camera,mobile,renderer});
const catalina=mountCatalina({scene,world,player,mobile});
// Frame both named characters from their front side, including portrait mobile displays.
function frameCharacters(){
  scene.updateMatrixWorld(true);
  const bounds=new THREE.Box3(),kt=scene.getObjectByName('KT-avatar'),koala=scene.getObjectByName('KOALA-avatar');
  if(kt)bounds.expandByObject(kt);if(koala)bounds.expandByObject(koala);
  if(bounds.isEmpty()){bounds.min.set(-3.1,0,12.8);bounds.max.set(-1.3,1.85,13.8);}
  const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
  const aspect=Math.max(.25,innerWidth/Math.max(1,innerHeight)),portrait=aspect<.9,half=Math.tan(THREE.MathUtils.degToRad(70*.5));
  const distance=Math.max(3.05,(size.x+.30)/(2*half*aspect*.80),(size.y+.28)/(2*half*(portrait?.63:.78)));
  const azimuth=.37,targetY=center.y+(portrait?.30:.06);
  player.pos.set(center.x+Math.sin(azimuth)*distance,EYE,center.z+Math.cos(azimuth)*distance);
  player.yaw=azimuth;player.pitch=Math.atan2(targetY-EYE,distance);
  player.vel.set(0,0,0);player.bobOffset=0;player.keys.clear();player.touchInput=null;
  player.fov=70;camera.fov=70;camera.updateProjectionMatrix();camera.position.copy(player.pos);camera.rotation.set(player.pitch,player.yaw,0);
}
function travel(destination){if(String(destination).startsWith('page:')){location.href=String(destination).slice(5);return;}if(catalina.aboard)catalina.stepOff();if(aquarium?.inside){$('destination').value=aquarium.returnDestination??'tokyo';return;}if(refuge?.inside){$('destination').value=refuge.returnDestination??'condo';return;}$('destination').value=destination;studioFramed=destination==='studio';if(studioFramed){frameCharacters();return;}const p=positions[destination];if(!p)return;player.pos.set(p[0],EYE,p[1]);player.vel.set(0,0,0);player.keys.clear();player.touchInput=null;player.pitch=0;player.yaw=0;dispatchEvent(new CustomEvent('mallworld:arrive',{detail:{destination}}));}
$('destination').onchange=()=>travel($('destination').value);
if($('characters'))$('characters').onclick=()=>travel('studio');
document.addEventListener('keydown',e=>{if(e.code==='KeyC'&&!e.repeat&&!document.querySelector('dialog[open]')&&!e.target.matches?.('input,textarea,select'))travel('studio');if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))studioFramed=false;});
if(new URLSearchParams(location.search).get('view')==='characters')travel('studio');
const premium=mountPremium({world,player,travel});
let concourse=null,kingyo=null,skynode=null,shrine=null;
const room=()=>{
  if(concourse?.inside)return concourse.inPools?'pools':'concourse';
  if(kingyo?.contains(player.pos))return 'goldfish';
  if(skynode?.contains(player.pos))return 'skynode';
  if(shrine?.contains(player.pos))return 'shrine';
  if(refuge?.inside)return 'zeptoverse';
  if(aquarium?.inside)return 'aquarium';
  if(premium.contains(player.pos))return 'premium';
  if(player.pos.x>90){
    return Object.keys(destinations).find(key=>{
      const [x,z]=positions[key];
      return Math.abs(player.pos.x-x)<24&&Math.abs(player.pos.z-z)<22;
    })??'airport';
  }
  return player.pos.z< -24?'tokyo':player.pos.x>16?'toilets':player.pos.x< -16?'hotel':'atrium';
};
const atlas=mountAtlas({places:[...$('destination').options].map(o=>[o.value,o.text]),travel,room,pause,enter,getAmount:()=>dreamAmount});
const morning=mountMorning({scene,world,player,camera,mobile,travel,pause,enter,positions,getHz:k=>atlas.stations.find(s=>s.key===k)?.hz??0,isDriving:()=>coast.driving,street:STREET,blockLit:()=>experience.laneRestored});
const isTeaser=!!$('preview-end');
const wilshire=mountWilshireFlight({scene,camera,preview:isTeaser,pause,enter,getActive:()=>active,onEnd:()=>window.MallWorldPreview?.end(),storage:globalThis.localStorage});
const forceDusk=new URLSearchParams(location.search).has('dusk');   // dusk: the real street once the ground is held (3 Dec 2026); ?dusk previews it
const street=mountStreet({scene,world,player,mobile,renderer,carModel:coast.carModel,carPaint:coast.carPaint,getPhase:()=>morning.phase,getLanternRestored:()=>experience.laneRestored,getViewPosition:()=>wilshire?.active?wilshire.lightPosition:player.pos,getBlackout:()=>!!wilshire?.blackout,getDusk:()=>{if((isTeaser&&wilshire?.active)||forceDusk)return true;try{return morning.phase==='limbo'&&bloom.healed>=1}catch{return false}}});
const condo=mountCondo({scene,world,getPhase:()=>morning.phase});
const balcony=isTeaser?null:mountCondoEco({world,scene,morning,storage:globalThis.localStorage,pause,enter});
const hiding=()=>!!pursuitRef?.hidden;let pursuitRef=null;
const avatar=mountAvatar({scene,world,player,camera,mobile,isDriving:()=>coast.driving,isFramed:()=>studioFramed||hiding(),onStep:sp=>{try{const s=morning.sound;if(s.now!==undefined)s.tone(70+Math.random()*30+sp*4,s.now+.001,.05,.025,'triangle')}catch{}}});
const living=mountLiving({scene,player,morning,mobile});
const dashFx=mountDash({player,sound:morning.sound,mobile,isQuiet:()=>!!$('dream-quiet')?.checked,isDriving:()=>coast.driving});
const director=mountDirector({camera,player,avatar,mobile,isQuiet:()=>!!$('dream-quiet')?.checked});
let cutPhase=morning.phase,skyReplies=0;
const NO_ARRIVAL=new Set(['studio','goldfish','skynode','shrine']);   // these have their own way in (the escalator, the lift, the shrine's own opening)
addEventListener('mallworld:shrine-first',()=>director.play('shrine-first',shrineScene({player,at:SHRINE_AT})));
addEventListener('mallworld:arrive',e=>{const d=e.detail?.destination;if(!d||NO_ARRIVAL.has(d)||director.active)return;const o=[...$('destination').options].find(x=>x.value===d);if(!o)return;
  requestAnimationFrame(()=>director.play('arrive:'+d,arrivalScene({player,avatar,title:o.textContent.trim(),sub:'first time here · '+($('zone')?.textContent||'').trim()})));});
const driverDoor=mountDriverDoor({car:street.playerCar,player,morning,avatar});
const wake=mountWake({scene,player,morning,pause,enter,getActive:()=>active});
const experience=mountMorningExperience({scene,player,camera,morning,avatar,living,pause,enter,getActive:()=>active});
// Once the scout is built it follows KT along Wilshire, and she can send it up from wherever she is standing.
const scoutFollow=isTeaser?null:mountScoutFollow({scene,camera,player,morning,wilshire,ready:()=>experience.droneBuilt});
const tags=mountTags({scene,camera,player,morning,avatar,getActive:()=>active,storySpot:()=>(Math.abs(player.pos.x-870)<7.4&&Math.abs(player.pos.z)<5.4)||depths.storySpot()||!!signal?.near||!!skynode?.riding||!!shrine?.inside});
concourse=mountConcourse({scene,world,player,morning,camera});   // the night plaza and the level under it (Dec 2026)
const rupture=mountEvent({scene,camera,morning,player,avatar,renderer,mobile,isQuiet:()=>!!$('dream-quiet')?.checked||matchMedia('(prefers-reduced-motion: reduce)').matches});
let depthsRef=null;const chapterOver=()=>!!depthsRef?.ended;
const pursuit=isTeaser?null:mountPursuit({scene,world,player,camera,avatar,morning,where:()=>concourse.inside?'concourse':chapterOver()&&['atrium','hotel','toilets','tokyo'].includes(room())&&!depthsRef.where()&&!depthsRef.riding&&!depthsRef.falling&&!studioFramed?'wings':null,enabled:()=>$('guards')?.checked!==false,mercy:()=>chapterState()==='lower'});   // guards and a W4TCHER: you're being followed (KT, 23 Dec)
pursuitRef=pursuit;try{const g=$('guards');if(g){g.checked=localStorage.getItem('mw-guards')!=='off';g.addEventListener('change',()=>localStorage.setItem('mw-guards',g.checked?'on':'off'));}}catch{}
const poolflowers=mountPoolFlowers({scene,camera,player,morning});
if (new URLSearchParams(location.search).get('playtest') === 'driver-door') {
  player.pos.set(STREET.carSpot[0] + .5, EYE, STREET.carSpot[1] + 3.3);
  player.vel.set(0,0,0); player.yaw = .12; player.pitch = 0;
}
const dream=mountDreamLoop({scene,renderer,world,travel,room,pause,enter,mobile});
const resonance=mountResonance({pause,enter,travel,room,unlockStall:()=>world.unlockResonanceStall()});
const atmosphere=mountAtmosphere({fog:scene.fog,hemi,baseHemi:1.8,reduced:()=>$('dream-quiet').checked||matchMedia('(prefers-reduced-motion: reduce)').matches});$('enter').addEventListener('click',()=>atmosphere.unlockAudio());
const atHome=()=>Math.abs(player.pos.x-870)<7.4&&Math.abs(player.pos.z)<5.4;
const keys=mountKeys({morning,player,mobile});
let field=null;const workshop=mountWorkshop({scene,world,player,morning,positions,pause,enter,keys,getResonance:()=>field?field.state.resonance:0,onCalm:()=>field?.calm()});
field=mountField({scene,world,morning,mobile,player,getInsanity:()=>+($('insanity')?.value??0),getBuilt:()=>workshop.built});
const port=mountPixelPort({renderer,scene,camera,world,player,room,travel,mobile,avatar:()=>avatar,getPhase:()=>morning.phase});
const bloom=mountBloom({scene,player,morning,keys,positions,field,mobile});
const hail=mountHail({scene,player,morning,bloom,mobile});
const dentition=mountDentition({scene,world,player,morning,keys,bloom,workshop,field,pause,enter});
const crystals=mountCrystals({scene,player,morning,bloom,field,mobile});
const depths=mountDepths({scene,world,player,camera,morning,field,bloom,pause,enter});depthsRef=depths;
const fountain=mountFountain({scene,world});const quietFrame=mountQuiet({morning,depths,mobile,openQuests:experience.openQuests,hold:v=>{held=v;player.touchInput=null;player.keys.clear();}});
let dronesAt=-1e9,dronesNow=null;const drones=()=>{const t=performance.now();if(t-dronesAt>500){dronesAt=t;dronesNow=readDrones();}return dronesNow;};   // the objective reads it every frame
const modes=mountModes({port,morning,field,bloom,dentition,workshop,mobile,depths,player,drones,family:()=>family,signal:()=>signal});
// After the Event: wake Sonny, eat together, set up the two decks. Not in the short public preview.
// Chapter I under the mall: past the guards, and the scout reaches Kudos.
let signal=null;if(!isTeaser&&chapterState()==='lower')import('./dream-signal.js?v=1').then(m=>m.mountSignal({scene,player,avatar,morning,concourse,pursuit,beat:chapterState,onward:()=>{if(!advanceChapter('lower','trail'))return false;setTimeout(()=>location.assign(chapterURL('trail')),900);return true;}})).then(s=>{signal=s;if(s.launched&&inChapter('lower')&&!active)s.place();}).catch(e=>{console.warn('the signal did not load',e);skipLower();signal={near:false,update(){},objective:()=>'The scout can’t reach anyone from here. Pause, and go on to the Mushroom Trail.'};});
let family=null;if(!isTeaser)import('./dream-family.js?v=web14').then(m=>m.mountFamily({scene,player,morning,street:STREET,relayDone:()=>experience.laneRestored,healed:()=>bloom.healed>0,further:()=>!!(depths.arrived||depths.exits||depths.ended),below:()=>!!depths.where(),talking:()=>!!sequences?.playing})).then(f=>{family=f;morning.family=f;}).catch(e=>console.warn('Sonny and breakfast did not load',e));
refuge=mountZeptoverse({scene,world,player,morning,experience,crystals,depths,coast,field,dream,pause,enter,mobile,onArrival:()=>{studioFramed=false;},getActive:()=>active,getProgress:()=>({connected:true,phase:morning.phase,step:morning.step,droneCount:experience.collected.length,storedDrone:experience.storedDrone,healed:bloom.healed,lower:depths.arrived,exits:depths.exits,ended:depths.ended,quietPath:quietFrame.on&&!depths.next,workshopCard:workshop.card,workshopBuilt:workshop.built,workshopDoor:workshop.door,toothHeard:dentition.heard>0,toothKey:dentition.key,door019:dentition.door})});
kingyo=mountKingyo({scene,world,player,camera,renderer,morning,hemi,light,pause,enter,travel,getActive:()=>active,mobile,lanternTide:()=>aquarium});
skynode=mountSkyNode({scene,world,player,camera,renderer,morning,hemi,light,pause,enter,travel,getActive:()=>active,mobile});
shrine=mountPinkShrine({scene,world,player,camera,renderer,morning,hemi,light,pause,enter,getActive:()=>active,mobile});
aquarium=mountAquarium({scene,world,player,morning,pause,enter,getActive:()=>active,blocked:()=>refuge.inside||coast.driving||!!depths.where()||depths.riding||depths.falling,onArrival:()=>{studioFramed=false;}});
const chip=mountChip({morning,modes,player});
music=musicDirector({playlist:morning.setPlaylistActive,chip:chip.setMusicActive,radio:dream.setMusicActive,depth:depths.setMusicActive,sanctuary:refuge.setMusicActive});
document.addEventListener('visibilitychange',()=>{if(document.hidden)music.silence()});
addEventListener('pagehide',()=>music.silence());
const updateMusic=()=>music.update(aquarium.inside?null:chooseMusic({active,visible:!document.hidden,dialog:!!document.querySelector('dialog[open]'),radioPanel:!!$('dream-panel')?.open,phase:morning.phase,blast:morning.eventT>=5,playlist:morning.playlistRequested,radio:dream.radioRequested,depth:depths.where(),refuge:refuge.inside,pixel:document.body.classList.contains('pixel-dream')&&modes.amount>.05}));
const lobby=mountLobby({scene,world,player,morning});
const roof=isTeaser?null:mountRoof({scene,world,player,morning,renderer});   // the egg ship is up there
const deck=mountDeck({morning,field,modes,refuge,objective:()=>modes.objective(),mobile,pause,enter,player,read:()=>({heard:dentition.heard,key:dentition.key,door019:dentition.door,healed:bloom.healed,lower:depths.arrived})});
const sequences=mountSequences({port,modes,morning,dentition,player,mobile});
const book=mountBook({morning,mobile,read:()=>({phase:morning.phase,step:morning.step,slipping:field.slipping,lucid:field.lucid,sight:field.state.sight,bpm:field.state.bpm,res:field.state.resonance,workshopDoor:workshop.door,built:workshop.built,hail:hail.cut,healed:bloom.healed,crystals:crystals.items.length,key:dentition.key,door019:dentition.door,heard:dentition.heard,lower:depths.arrived,exits:depths.exits,ended:depths.ended,place:$('zone')?.textContent||''})});
const polish=mountPolish({renderer,scene,player,morning,workshop,bloom,dentition,mobile,getPost:()=>port?.post});
// Reload puts KT back where she was standing (Chapter I release gate, item 1).
const resume=mountResume({player,morning,travel,eye:EYE,teaser:isTeaser,busy:()=>coast.driving||!!wilshire?.active||refuge.inside||aquarium.inside||premium.contains(player.pos)||studioFramed||!!depths.falling||!!depths.riding||!!skynode?.riding});
if(resume.restored==='saved'){const r=room();if([...$('destination').options].some(o=>o.value===r))$('destination').value=r;}   // the place picker agrees with where she came back
if(roof&&new URLSearchParams(location.search).has('roof'))roof.up();   // ?roof opens on the roof
// The mushroom network: built only once the Mushroom Trail has woken it. Mounted after resume, so a port in from another scene wins.
const spores=mountSpores({spots:{catalinabay:[catalina.pier[0]+1.3,catalina.pier[1]-2.4]},scene,world,player,morning,positions,travel,pause,enter,mobile,teaser:isTeaser,getActive:()=>active,drone:()=>port.drones.enemy,
  blocked:()=>coast.driving?'Get out of the car first':wilshire?.active?'Land the scout first':refuge.inside||aquarium.inside?'Leave this room first':depths.riding||depths.falling?'Wait for the elevator':morning.alertOpen?'Answer the alert first':'',
  news:()=>({condo:morning.powered?'The power is on at home.':'Home is dark. The car could run it.',...Object.fromEntries(bloom.patches.map(p=>[p.def.id==='street'?'condo':p.def.id,p.p>=1?'The ground here is healed and holding.':null]).filter(([,v])=>v))})});
// The Reaper, once recruited on the drive, flies with KT. Found teeth are the currency.
const reaperAlly=mountReaperAlly({scene,camera,player,morning,tags,drones:port.drones,teaser:isTeaser,has:id=>foundTeeth.has(id),hidden:()=>atHome()||coast.driving||!!wilshire?.active||!!depths.where()||depths.riding||depths.falling||refuge.inside||aquarium.inside||concourse.inPools||premium.contains(player.pos)});
const foundTeeth=mountFoundTeeth({scene,world,player,morning,pause,enter,heal:()=>port.drones.heal(),getActive:()=>active,ally:()=>reaperAlly.on,blinded:()=>tags.blinded,machines:()=>morning.parts,teaser:isTeaser});
if(!isTeaser)morning.purse=foundTeeth;
mountChapterWorld({ morning, street: STREET, teaser: isTeaser, healed: () => bloom.healed > 0, resume, travel, blocked: () => coast.driving || !!wilshire?.active || !!depths.where(), below: () => { player.pos.set(690, EYE, -307.6); player.vel.set(0, 0, 0); player.yaw = 0; player.pitch = 0; } });
mountGrounds({scene,world});
const looks=mountLook({renderer,scene,camera,player,mobile,street,coast,concourse,morning,hemi,lamp:light,colliders:world.colliders,getPost:()=>port.post,places:polish});
// ?debug exposes the running game to the playthrough test in mall-world/tests. Nothing reads it otherwise.
if(new URLSearchParams(location.search).has('debug'))window.__t={looks,get family(){return family;},get signal(){return signal;},rupture,pursuit,director,kingyo,skynode,shrine,renderer,wake,camera,balcony,roof,reaperAlly,foundTeeth,tags,spores,resume,scoutFollow,wilshire,aquarium,refuge,experience,music,living,chip,lobby,quietFrame,deck,sequences,modes,depths,book,crystals,player,morning,street,coast,scene,avatar,field,workshop,keys,bloom,hail,dentition,port,polish,condo,concourse,poolflowers};
let moving=null,looking=null;
const pad=$('move'),look=$('look');
pad.onpointerdown=e=>{studioFramed=false;moving={id:e.pointerId,x:e.clientX,y:e.clientY};pad.setPointerCapture(e.pointerId);e.preventDefault()};
pad.onpointermove=e=>{if(!moving||moving.id!==e.pointerId)return;const dx=e.clientX-moving.x,dy=e.clientY-moving.y;const distance=Math.hypot(dx,dy);const strength=Math.min(1,Math.max(0,(distance-7)/43));player.touchInput={forward:distance?-dy/distance*strength:0,side:distance?dx/distance*strength:0,run:distance>(player.touchInput?.run?54:64)};pad.classList.toggle('run',player.touchInput.run);for(const k of ['KeyW','KeyS','KeyA','KeyD'])player.keys.delete(k);if(dy< -12)player.keys.add('KeyW');if(dy>12)player.keys.add('KeyS');if(dx< -12)player.keys.add('KeyA');if(dx>12)player.keys.add('KeyD');$('thumb').style.transform='translate('+Math.max(-35,Math.min(35,dx))+'px,'+Math.max(-35,Math.min(35,dy))+'px)'};
function release(){moving=null;player.touchInput=null;pad.classList.remove('run');player.keys.clear();$('thumb').style.transform='none'}pad.onpointerup=release;pad.onpointercancel=release;
look.onpointerdown=e=>{studioFramed=false;looking={id:e.pointerId,x:e.clientX,y:e.clientY};look.setPointerCapture(e.pointerId)};
look.onpointermove=e=>{if(!looking||looking.id!==e.pointerId)return;player.yaw-=(e.clientX-looking.x)*.0022;player.pitch-=(e.clientY-looking.y)*.0018;player.pitch=Math.max(-1.3,Math.min(1.3,player.pitch));looking.x=e.clientX;looking.y=e.clientY};
look.onpointerup=look.onpointercancel=()=>looking=null;
addEventListener('blur',()=>{release();looking=null});document.addEventListener('visibilitychange',()=>{if(document.hidden){resonance.pause();dream.suspend();pause()}});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);port.resize();if(studioFramed)frameCharacters()});
document.addEventListener('mousemove',e=>{if(player.locked&&(e.movementX||e.movementY))studioFramed=false});
const pollPad=createPadReader();
const visibleButton=id=>{const b=$(id);return b?.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&!b.closest('[hidden],[inert]')?b:null;};
const padHelp='Controller: left stick move, right stick look, A/✕ use, B/○ dash (hold to sprint; back in menus), X/□ jump, Y/△ quest log, LB/L1 instrument, Menu pause. D-pad navigates menus.';
let padHelpShown=false;
function updatePad(dt){
  if($('preview-end')||document.hidden)return;
  const state=pollPad();
  player.padInput=null;
  if(!state){
    if(padMode){padMode=false;if(active&&!mobile&&!document.pointerLockElement)pause();}
    return;
  }
  const {edge,pressed,used,side,forward,lookX,lookY}=state;
  if(!used&&!padMode)return;
  if(used&&!padMode){
    padMode=true;
    if(active)player.locked=true;
    if(!padHelpShown&&$('introText')){$('introText').textContent=padHelp;padHelpShown=true;}
  }
  const dialog=document.querySelector('dialog[open]');
  if(dialog){
    if(edge[1]||edge[9]){
      // Native Escape fires cancel and lets the owning dialog resume the scene.
      if(!dialog.requestClose){if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();}
      else dialog.requestClose();
    }else navigatePadMenu(dialog,edge);
    return;
  }
  if(!active){
    if(edge[9]||edge[0]&&!$('intro').contains(document.activeElement)){visibleButton('enter')?.click();return;}
    navigatePadMenu($('intro'),edge);return;
  }
  if(director.active&&(edge[0]||edge[1])){director.skip();return;}
  if(edge[9]){pause();return;}
  if(coast.driving)return; // driving already samples the pad: triggers, steer, A brake, Y exit
  if(!player.frozen){
    if(forward||side)player.padInput={forward,side,run:!!(pressed[10]||pressed[1])};
    if(edge[1])player.dash();   // B/○: dash, hold to sprint
    if(lookX||lookY){
      studioFramed=false;
      player.yaw-=lookX*2.2*dt;
      player.pitch=Math.max(-1.3,Math.min(1.3,player.pitch-lookY*1.65*dt));
    }
    if(edge[2])player.jump();
  }
  if(edge[3]&&!visibleButton('coast-drive'))experience.openQuests();
  if(edge[4]&&morning.phase==='limbo')$('keys-btn')?.click();
  if(edge[0]){
    const alert=visibleButton('alert');
    if(alert)alert.click();
    else if(player.seat?.desk)experience.open();
    else (visibleButton('use')||visibleButton('drone-prompt')||visibleButton('coast-drive'))?.click();
  }
}
const paceNow=()=>{const p=avatar.pace;if(!foundTeeth.has('shoes')||morning.phase!=='limbo')return p;return {walk:(p?.walk??3)*1.25,run:(p?.run??8)*1.25};};   // night-shift shoes
const clock=new THREE.Clock();let lastZone='';
let frame=0;function animate(){frame=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);updatePad(dt);if(held)return;if(active){if(!coast.driving && !driverDoor.busy)player.update(dt,paceNow());if(!refuge.inside&&!$('dream-quiet').checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches)world.updateFlicker(clock.elapsedTime)}else{camera.position.copy(player.pos);camera.rotation.set(player.pitch,player.yaw,0)}
if(active&&premium.atEntrance(player.pos)){
  travel('premium');
  camera.position.copy(player.pos);
  camera.rotation.set(0,0,0);
}
const reduced=$('dream-quiet').checked||matchMedia('(prefers-reduced-motion: reduce)').matches;
const premiumRisk=premium.update(dt,room()==='premium',active,reduced);
light.position.copy(camera.position);light.intensity=morning.phase==='event'&&morning.eventT>6.4&&director.active?3.5:12;skynode.update(dt,clock.elapsedTime,active);shrine.update(dt,clock.elapsedTime,active);const here=room();const zone=here==='concourse'||here==='pools'&&concourse.inside?concourse.label:here==='aquarium'?'GINZA / LANTERN TIDE':here==='goldfish'?kingyo.label:here==='skynode'?skynode.label:here==='shrine'&&shrine.inside?shrine.label:here==='zeptoverse'?'Zeptoverse · Refuge':$('destination').value==='studio'&&here==='atrium'?'STUDIO / CHARACTER VIEW':destinations[here]?.[0]??({tokyo:'TOKYO / NIGHT GALLERY',toilets:'TOILET WORLD',premium:PREMIUM_LABEL,hotel:'HOTEL LOBBY',atrium:'THE ATRIUM'})[here];
const horror=!refuge.inside&&!aquarium.inside&&$('nightmare').checked;const {amount,quiet}=dream.update(dt,camera,active,horror,premiumRisk);
dreamMap.update(clock.elapsedTime,camera,amount,horror,quiet);dreamAmount=amount;coast.update(dt,clock.elapsedTime,amount,active,quiet);catalina.update(dt,clock.elapsedTime,amount,active,quiet);resume.update(dt);morning.update(dt,clock.elapsedTime,amount,active,quiet,refuge.inside||aquarium.inside);rupture.update(dt,active);wake.update(dt,active,quiet);living.update(dt,active);street.update(dt,clock.elapsedTime,amount,active,quiet);family?.update(dt,active);signal?.update(dt,active,quiet);lobby.update(dt);roof?.update(dt,clock.elapsedTime,quiet);condo.update(clock.elapsedTime,quiet);updateModels(dt,quiet);if(zone!==lastZone||$('zone').dataset.over==='0'){$('zone').textContent=zone;lastZone=zone;delete $('zone').dataset.over}resonance.update(active);atmosphere.update(dt,here,active&&!refuge.inside&&!aquarium.inside);field.update(dt,clock.elapsedTime,active,atHome(),quiet,refuge.inside||aquarium.inside);workshop.update(dt,clock.elapsedTime,quiet);keys.update();bloom.update(dt,clock.elapsedTime,quiet);spores.update(dt,clock.elapsedTime,quiet);fountain.update(dt,clock.elapsedTime,quiet);reaperAlly.update(dt,clock.elapsedTime);foundTeeth.update(dt,clock.elapsedTime,quiet);morning.deckLife=foundTeeth.has('cell')?3:1;hail.update(dt,clock.elapsedTime,quiet);dentition.update(dt,clock.elapsedTime,quiet);crystals.update(dt,clock.elapsedTime,quiet);depths.update(dt,clock.elapsedTime,quiet);quietFrame.update();if(active)book.update(dt);polish.update(dt,active);driverDoor.update(dt,active);experience.beforeAvatar(dt,active);avatar.update(dt,active,quiet);if(avatar.third&&avatar.body.visible)lampBehind();dashFx.update(dt,active);if(morning.phase!==cutPhase){if(morning.phase==='event')director.play('limbo',limboScene({player}));cutPhase=morning.phase;}const sr=skynode.hall?.control?.st?.replies||0;if(sr>skyReplies){if(!skyReplies)director.play('sky-answer',skyAnswerScene({player}));skyReplies=sr;}if(active)director.update(dt);experience.afterAvatar();modes.update(active);updateMusic();sequences.update(active);deck.update(active);port.update(active,dt,clock.elapsedTime);port.applyCamera();refuge.update(dt,clock.elapsedTime,active,quiet);aquarium.update(dt,clock.elapsedTime,quiet);kingyo.update(dt,clock.elapsedTime,active);skynode.look();shrine.look();scoutFollow?.update(dt,clock.elapsedTime);wilshire?.update(dt,clock.elapsedTime);wilshire?.applyCamera();polish.beforeDraw(camera);try{
// Everything has moved: place it once here, for the mirror and the picture both.
scene.updateMatrixWorld();scene.matrixWorldAutoUpdate=false;looks.draw(here,dt,quiet,amount,horror);port.render(dt)}finally{scene.matrixWorldAutoUpdate=true;polish.afterDraw()}}animate();
if(isTeaser)$('enter').onclick=()=>wilshire.open();
if(!isTeaser&&$('introStory')){   // coming back: say where you are, not always the first morning
  const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}},route=read('mw-chapter-demo-v1').beat,d=read('mw-depths');
  const line=d.ended===true?'Chapter I is behind you. The mall is still open.':d.arrived===true||route==='return'||route==='complete'?'You’re inside the mall. There is a way further down.':['lower','trail','other','shrine'].includes(route)?'Sonny is safe in her room. The rest of the mall is waiting.':morning.phase==='limbo'?'Wilshire is dark. Your place still has a little light.':'';
  if(line)$('introStory').textContent=line;
}
$('enter').disabled=false;$('introText').textContent=isTeaser?'Hold the arrows to fly. On a keyboard, use WASD and E.':mobile?'Left thumb to walk; push past the edge of the circle to run. Drag the right side to look. DASH for a burst.':'WASD to walk. Mouse to look. Shift to dash, hold to run. Escape to pause.';

renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);pause();$('introText').textContent='3D graphics paused. Tap Reload to reconnect.';$('enter').disabled=false;$('enter').textContent='Reload';$('enter').onclick=()=>location.reload()});
