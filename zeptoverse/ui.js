import {mountSanctuaryPanel} from './sanctuary-ui.js?v=z2472';
import {SANCTUARY_STATIONS} from './sanctuary.js?v=room2';
import {arrival,views,free,walkingPath} from './navigation.js?v=room2';
const $=id=>document.getElementById(id);
const view=$('refuge'),canvas=$('world'),still=$('still'),explore=$('explore-dialog'),dialog=$('station-dialog'),use=$('use');
let room=null,travel=null,current=null,webgl=false;
const byId=id=>SANCTUARY_STATIONS.find(s=>s.id===id);
const panel=mountSanctuaryPanel($('sanctuary-content'),{standalone:true,onReturn:()=>location.href='../mall-world/',onPrismNotes:notes=>room?.lightOrgan(notes),onRelicAngle:angle=>room?.setRelicAngle(angle)});
function describe(id=null,moving=false){
 current=id;const s=byId(id);
 $('station-kicker').textContent=s?('REFUGE / '+(s.id==='vault'?'110':s.id==='echo'?'220':s.id==='future'?'330':'01')):'THE SANCTUARY';
 $('station-title').textContent=s?s.title:'Nothing can follow you here.';
 $('station-hint').textContent=s?(moving?'Walking to the station…':s.subtitle):(webgl?'Drag to look · Tap an object or floor to walk':'Tap an object or choose a place to explore');
 use.hidden=!s;use.disabled=moving;if(s)use.textContent=views[id].action;
}
function focusStation(id){
 if(explore.open)explore.close();
 if(webgl){describe(id,true);travel(views[id],()=>describe(id));}
 else{still.src='renders/'+id+'.webp';describe(id);}
}
function reset(){if(explore.open)explore.close();if(webgl)travel(arrival,()=>describe());else still.src='renders/arrival.webp';describe();}
function openStation(){if(!current||use.disabled)return;panel.show(current);dialog.showModal();}
// The compatibility view is a render of the real geometry. Select visible
// objects directly there too, without adding labels or a second button grid.
still.addEventListener('click',e=>{
 if(webgl)return;if(current){openStation();return;}
 const b=still.getBoundingClientRect(),contain=matchMedia('(max-aspect-ratio:3/4)').matches;
 const iw=still.naturalWidth||1,ih=still.naturalHeight||1,scale=(contain?Math.min:Math.max)(b.width/iw,b.height/ih);
 const w=iw*scale,h=ih*scale,x=(e.clientX-b.left-(b.width-w)*.5)/w,y=(e.clientY-b.top-(b.height-h)*.48)/h;
 for(const [id,l,r,t,bot] of [['vault',.087,.285,.40,.61],['echo',.71,.92,.40,.61],['guide',.43,.57,.48,.59],['future',.31,.38,.45,.57],['prism',0,.055,.60,.80],['rest',.94,1,.60,.80]])if(x>=l&&x<=r&&y>=t&&y<=bot){focusStation(id);return;}
});
use.onclick=openStation;$('explore').onclick=()=>explore.showModal();$('overview').onclick=reset;
for(const d of [dialog,explore]){d.querySelector('[data-close]').onclick=()=>d.close();}
dialog.addEventListener('close',()=>panel.stop());
for(const s of SANCTUARY_STATIONS){const b=document.createElement('button'),g=document.createElement('span'),text=document.createElement('span'),title=document.createElement('strong'),small=document.createElement('small');b.type='button';g.textContent=s.glyph;g.setAttribute('aria-hidden','true');title.textContent=s.title;small.textContent=s.subtitle;text.append(title,small);b.append(g,text);b.onclick=()=>focusStation(s.id);$('station-list').append(b);}
$('export').onclick=()=>{panel.exported();$('save-status').textContent='Archive exported.';};
$('import').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(!window.confirm('Replace this browser’s archive signatures and memories? Your game equipment is not affected.'))return;await panel.imported(f);$('save-status').textContent='Archive imported.';}catch{$('save-status').textContent='That file is not a valid Zeptoverse archive.';}};
addEventListener('storage',e=>{if(e.key==='crynet.zeptoverse.v1'&&dialog.open)panel.render();});
function fallback(){webgl=false;view.classList.remove('live');canvas.tabIndex=-1;canvas.style.pointerEvents='none';$('view-mode').hidden=false;still.src='renders/'+(current||'arrival')+'.webp';describe(current);}
async function init(){
 const [T,{buildRefugeRoom},{createKoalaRig}]=await Promise.all([import('three'),import('./room.js?v=z2473'),import('@mall/dream-models')]);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color('#191629');scene.fog=new T.Fog('#39334e',20,38);
 scene.add(new T.HemisphereLight('#d9d0f5','#2a2738',.55));const fill=new T.DirectionalLight('#fff0dc',.35);fill.position.set(1,5,3);scene.add(fill);
 const colliders=[];room=buildRefugeRoom({scene,colliders,koalaFactory:createKoalaRig,shadows:true});renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const camera=new T.PerspectiveCamera(65,1,.05,45);camera.rotation.order='YXZ';const goalQ=new T.Quaternion(),lookMat=new T.Matrix4();let route=[],done=null;
 const orient=(look,p=camera.position)=>{lookMat.lookAt(p,new T.Vector3(...look),camera.up);goalQ.setFromRotationMatrix(lookMat);};
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 camera.position.set(...arrival.p);orient(arrival.look);camera.quaternion.copy(goalQ);
 const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0),hitTargets=[];
 for(const [id,v] of Object.entries(views)){const [x,y,z,w,h,d]=v.hit,o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());o.position.set(x,y,z);o.updateMatrixWorld();o.userData.id=id;hitTargets.push(o);}
 function size(){const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);camera.aspect=w/h;camera.fov=Math.min(112,Math.max(65,2*Math.atan(Math.tan(Math.PI/5)/(w/h))*180/Math.PI));camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
 addEventListener('resize',size);size();
 travel=(v,callback)=>{route=walkingPath(camera.position.toArray(),v.p,colliders);done=callback;orient(v.look,new T.Vector3(...v.p));if(!route.length){if(camera.position.distanceTo(new T.Vector3(...v.p))<.1){callback?.();done=null;}else{describe();$('station-hint').textContent='The path is blocked. Try approaching from another side.';done=null;}return;}if(motion.matches){camera.position.set(...v.p);camera.quaternion.copy(goalQ);route=[];done?.();done=null;}};
 const cancelTravel=()=>{route=[];done=null;describe();goalQ.copy(camera.quaternion);};
 let pointer=null;
 canvas.addEventListener('pointerdown',e=>{if(dialog.open||explore.open||!webgl)return;pointer={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!pointer)return;const dx=e.clientX-pointer.lastX,dy=e.clientY-pointer.lastY;if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>7&&!pointer.moved){pointer.moved=true;cancelTravel();}
  if(pointer.moved){camera.rotation.y-=dx*.0048;camera.rotation.x=Math.max(-1.06,Math.min(1.06,camera.rotation.x-dy*.0048));goalQ.copy(camera.quaternion);}
  pointer.lastX=e.clientX;pointer.lastY=e.clientY;});
 canvas.addEventListener('pointercancel',()=>pointer=null);
 canvas.addEventListener('pointerup',e=>{if(!pointer)return;const tap=!pointer.moved;pointer=null;if(!tap)return;const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);const hit=ray.intersectObjects(hitTargets,false)[0];
  if(hit){const id=hit.object.userData.id;if(current===id&&!use.disabled)openStation();else focusStation(id);return;}
  const p=ray.ray.intersectPlane(floor,new T.Vector3());if(p&&free(p.x,p.z,colliders)){cancelTravel();route=walkingPath(camera.position.toArray(),[p.x,1.75,p.z],colliders);}
 });
 const keys=new Set();addEventListener('keydown',e=>{if(!webgl||dialog.open||explore.open||!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)||e.target.matches?.('button,input,textarea,summary'))return;e.preventDefault();if(!keys.size)cancelTravel();keys.add(e.code);});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();});
 let prev=performance.now(),frames=0;function tick(now){
  if(!webgl)return;requestAnimationFrame(tick);const dt=Math.min(.05,(now-prev)/1000);prev=now;if(document.hidden)return;
  if(!dialog.open&&!explore.open){
   if(route.length){const target=new T.Vector3(...route[0]),delta=target.clone().sub(camera.position),d=delta.length(),step=dt*4.8;if(d<step){camera.position.copy(target);route.shift();if(!route.length){done?.();done=null;}}else camera.position.addScaledVector(delta,step/d);}
   if(keys.size){const d=new T.Vector3((keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),0,(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0));d.normalize().applyAxisAngle(new T.Vector3(0,1,0),camera.rotation.y).multiplyScalar(dt*3.7);if(free(camera.position.x+d.x,camera.position.z,colliders))camera.position.x+=d.x;if(free(camera.position.x,camera.position.z+d.z,colliders))camera.position.z+=d.z;}
   camera.quaternion.slerp(goalQ,1-Math.exp(-dt*8));
  }
  room.update(now/1000,motion.matches);if(++frames%4===0)renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);
 }
 await renderer.compileAsync?.(scene,camera).catch(()=>{});renderer.render(scene,camera);webgl=true;view.classList.add('live');$('view-mode').hidden=true;canvas.tabIndex=0;canvas.style.pointerEvents='auto';describe();requestAnimationFrame(tick);
}
fallback();init().catch(()=>fallback());
