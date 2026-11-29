// Rendering and Player foundation adapted from Toby D's MIT Backrooms simulator.
import * as THREE from 'three';import {World,EYE} from './world.js?v=resonance-1';import {Player} from './player.js?v=gentle-1';
import {mountResonance} from './resonance.js';
import {mountLateShift} from './late-shift.js';
import {createPixelDream} from './pixel-dream.js';
import {mountDreamUI} from './dream-ui.js';
import {mountPortraits} from './portraits.js';
import {mountDrones} from './drones.js';
import {mountMission} from './mission.js';
import {mountMycelium} from './mycelium.js';
const $=id=>document.getElementById(id);let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'default'})}catch(e){$('introText').textContent='This browser could not start 3D graphics. Try opening in Safari with WebGL available.';$('enter').disabled=true;throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1:1.5));renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMappingExposure=1.25;$('view').append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#191a27');scene.fog=new THREE.Fog('#262331',32,110);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,200);const world=new World(scene,1337,renderer.capabilities.getMaxAnisotropy());const player=new Player(camera,renderer.domElement,world);player.attach();
scene.add(new THREE.HemisphereLight('#f0d9e6','#6d6b65',1.8));const light=new THREE.PointLight('#f8e9de',12,12);scene.add(light);
if($('recenter'))$('recenter').onclick=()=>{player.pitch=0};
const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const pixel=createPixelDream(renderer,scene,camera,{mobile});mountPortraits(scene);
const pixelBox=$('pixel');try{if(localStorage.getItem('mall-pixel')==='0')pixelBox.checked=false}catch(e){}
const syncPixel=()=>{pixel.enabled=pixelBox.checked;document.body.classList.toggle('pixel-dream',pixelBox.checked);try{localStorage.setItem('mall-pixel',pixelBox.checked?'1':'0')}catch(e){}};pixelBox.addEventListener('change',syncPixel);syncPixel();let active=false;
function pause(){player.touchInput=null;active=false;player.locked=false;player.keys.clear();$('intro').hidden=false;$('touch').hidden=true;if(document.pointerLockElement)document.exitPointerLock()}
function enter(){active=true;$('intro').hidden=true;if(mobile){player.locked=true;$('touch').hidden=false}else {player.lock();setTimeout(()=>{if(active&&!document.pointerLockElement){pause();$('introText').textContent='Mouse capture was unavailable. Tap Enter again, or use a touch device.'}},700)}}
$('enter').onclick=()=>{enter();$('shift-toggle').hidden=false;};$('pause').onclick=pause;document.addEventListener('pointerlockchange',()=>{if(!mobile&&!document.pointerLockElement&&active)pause()});
$('nightmare').onchange=()=>world.setNightmare($('nightmare').checked);
const positions={atrium:[0,16],toilets:[18,0],hotel:[-20,0],tokyo:[0,-30]};
function travel(destination){$('destination').value=destination;const p=positions[destination];player.pos.set(p[0],EYE,p[1]);player.vel.set(0,0,0);player.keys.clear();player.touchInput=null;player.pitch=0;player.yaw=0};
$('destination').onchange=()=>travel($('destination').value);
const room=()=>player.pos.z< -24?'tokyo':player.pos.x>16?'toilets':player.pos.x< -16?'hotel':'atrium';
const resonance=mountResonance({pause,enter,travel,room,unlockStall:()=>world.unlockResonanceStall()});
const shift = mountLateShift({ scene, room, travel });
const scopeLink=$('scopeLink');
let drones=null;
const dream=mountDreamUI({room,getLoad:()=>Math.max(shift.load,[0,34,67,100][drones?Math.min(3,drones.hits):0]),pause,scopeLink,relay:{can:z=>!drones||drones.relayOpen(z),need:z=>drones?drones.relayNeed(z):0}});
let myc=null;
drones=mountDrones({scene,world,player,camera,room,speak:dream.speak,travel,onEvent:n=>myc&&myc.onEvent(n)});
const mission=mountMission({scene,world,player,speak:dream.speak,say:drones.say});
myc=mountMycelium({scene,player,speak:dream.speak,drones,mission});
const dronesBox=$('drones');const syncDrones=()=>drones.setEnemies(dronesBox.checked);dronesBox.addEventListener('change',syncDrones);syncDrones();
// Only the local physical telescope (not the entire gallery) opens the observatory.
const scopeDistance=()=>Math.hypot(player.pos.x-world.telescope.position.x,player.pos.z-world.telescope.position.z);
const scopeNear=()=>active&&scopeDistance()<4.7&&room()==='tokyo';
function openObservatory(){window.location.assign('../observatory/index.html')}
const scopeRay=new THREE.Raycaster();
renderer.domElement.addEventListener('click',event=>{
  if(!scopeNear())return;
  const pointer=document.pointerLockElement===renderer.domElement
    ?new THREE.Vector2(0,0)
    :new THREE.Vector2(event.clientX/innerWidth*2-1,1-event.clientY/innerHeight*2);
  scopeRay.setFromCamera(pointer,camera);
  if(scopeRay.intersectObject(world.telescope,true).length)openObservatory();
});
document.addEventListener('keydown',event=>{
  if(event.code==='KeyE'&&!event.repeat&&scopeNear()&&
     !event.target.closest?.('input,select,textarea,button,a')){
    event.preventDefault();
    openObservatory();
  }
});

document.addEventListener('keydown', event => {
  if (event.code !== 'KeyQ' || event.repeat || $('shift-toggle').hidden) return;
  if (event.target.closest('input,select,textarea,button,a')) return;
  if ($('late-shift').hidden && document.pointerLockElement) pause();
  $('shift-toggle').click();
});
let moving=null,looking=null;
const pad=$('move'),look=$('look');
pad.onpointerdown=e=>{moving={id:e.pointerId,x:e.clientX,y:e.clientY};pad.setPointerCapture(e.pointerId);e.preventDefault()};
pad.onpointermove=e=>{if(!moving||moving.id!==e.pointerId)return;const dx=e.clientX-moving.x,dy=e.clientY-moving.y;const distance=Math.hypot(dx,dy);const strength=Math.min(1,Math.max(0,(distance-7)/43));player.touchInput={forward:distance?-dy/distance*strength:0,side:distance?dx/distance*strength:0};for(const k of ['KeyW','KeyS','KeyA','KeyD'])player.keys.delete(k);if(dy< -12)player.keys.add('KeyW');if(dy>12)player.keys.add('KeyS');if(dx< -12)player.keys.add('KeyA');if(dx>12)player.keys.add('KeyD');$('thumb').style.transform='translate('+Math.max(-35,Math.min(35,dx))+'px,'+Math.max(-35,Math.min(35,dy))+'px)'};
function release(){moving=null;player.touchInput=null;player.keys.clear();$('thumb').style.transform='none'}pad.onpointerup=release;pad.onpointercancel=release;
look.onpointerdown=e=>{looking={id:e.pointerId,x:e.clientX,y:e.clientY};look.setPointerCapture(e.pointerId)};
look.onpointermove=e=>{if(!looking||looking.id!==e.pointerId)return;player.yaw-=(e.clientX-looking.x)*.0022;player.pitch-=(e.clientY-looking.y)*.0018;player.pitch=Math.max(-1.3,Math.min(1.3,player.pitch));looking.x=e.clientX;looking.y=e.clientY};
look.onpointerup=look.onpointercancel=()=>looking=null;
addEventListener('blur',()=>{release();looking=null});document.addEventListener('visibilitychange',()=>{if(document.hidden){resonance.pause();pause()}});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);pixel.resize()});
const clock=new THREE.Clock();let lastZone='';
let frame=0;function animate(){frame=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(active){player.update(dt);world.updateFlicker(clock.elapsedTime)}else{camera.position.copy(player.pos);camera.rotation.set(player.pitch,player.yaw,0)}
scopeLink.hidden=!scopeNear();
drones.update(active,dt,clock.elapsedTime);mission.update(active,dt,clock.elapsedTime);myc.update(active,dt,clock.elapsedTime);drones.applyCamera();
light.position.copy(camera.position);let zone=player.pos.z< -24?'TOKYO / NIGHT GALLERY':player.pos.x>16?'TOILET WORLD':player.pos.x< -16?'HOTEL LOBBY':'THE ATRIUM';if(zone!==lastZone){$('zone').textContent=zone;lastZone=zone}resonance.update(active);shift.update(active,dt);dream.update(active,dt);pixel.render()}animate();
$('enter').disabled=false;$('introText').textContent=mobile?'Left thumb to walk. Drag the right side to look. Tap Shift phone for jobs.':'WASD to walk. Mouse to look. Q opens the Shift phone. Escape pauses and releases the mouse.';

renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);pause();$('introText').textContent='3D graphics paused. Tap Reload to reconnect.';$('enter').disabled=false;$('enter').textContent='Reload';$('enter').onclick=()=>location.reload()});
