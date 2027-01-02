import * as T from 'three';
import { createSonnyTracker } from './tracker.mjs?v=1';
const clamp=T.MathUtils.clamp, V=T.Vector3, tau=2*Math.PI;
const hands=new Map();
const hint=msg=>document.getElementById('handHint').textContent=msg;
export async function performer(delegate){
 const face=await createSonnyTracker(delegate);
 let closed=false, detector, last=-Infinity;
 const fail=()=>{if(!closed)hint('Hands unavailable. Face tracking still works.');};
 const cdn='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
 async function load(){
  const {HandLandmarker,FilesetResolver}=await import(cdn+'/vision_bundle.mjs');
  const files=await FilesetResolver.forVisionTasks(cdn+'/wasm');
  if(closed)return;
  const model=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate},numHands:2,runningMode:'VIDEO'});
  if(closed)return model.close();
  detector=model;hint('Show your palms beside your face to move Sonny’s arms.');
 }
 let started=false;
 return {close(){closed=true;hands.clear();detector?.close();face.close();},
 detectForVideo(frame,now){
  const result=face.detectForVideo(frame,now);
  if(!started){started=true;hint('Loading hand tracking…');load().catch(fail);}
  if(detector&&now-last>94){
   last=now;
   try{
    const points=detector.detectForVideo(frame,now).landmarks;
    const nose=result.faceLandmarks?.[0]?.[1]||{x:.5,y:.42};
    const sorted=points.sort((a,b)=>a[0].x-b[0].x);
    sorted.forEach((p,i)=>{
     const s=sorted.length===2?(i===0?1:-1):(p[0].x<nose.x?1:-1);
     const x=clamp((nose.x-p[0].x)*s*2.8-.33,-.58,1);
     const y=clamp((nose.y-p[0].y)*2.9+.52,-.88,1);
     const tilt=clamp(Math.atan2(p[0].x-p[9].x,p[0].y-p[9].y),-.8,.8);
     hands.set(s,{x,y,tilt,now});
    });
   }catch{detector.close();detector=null;fail();}
  }
  return result;
 }};
}
// A circular rooftop above cloud level. Materials and geometry are shared between instances.
function rooftop(scene){
 const room=new T.Group();scene.add(room);
 const mats=new Map(),ball=new T.SphereGeometry(1,24,14),box=new T.BoxGeometry();
 function mesh(geo,color,x,y,z,w=1,h=w,d=w){
  if(!mats.has(color))mats.set(color,color[0]==='!'?new T.MeshBasicMaterial({color:color.slice(1)}):new T.MeshStandardMaterial({color,roughness:.65}));
  const m=new T.Mesh(geo,mats.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);room.add(m);return m;
 }
 const ring=(r,y,t,c)=>{const o=mesh(new T.TorusGeometry(r,t,8,96),c,0,y,0);o.rotation.x=Math.PI/2;return o;};
 const disk=(r,y,c)=>mesh(new T.CylinderGeometry(r,r,.035,96),c,0,y,0);
 disk(2.95,-.038,'#b6a2e8');disk(2.14,-.021,'#f7d2df');
 ring(2.15,0,.022,'!#fff3bb');ring(2.24,0,.012,'!#fff6fb');
 ring(2.88,.62,.034,'#ffc67e');ring(2.88,.22,.013,'!#fff0e5');
 const stars=[],pos=[],cols=[];
 for(let i=0;i<650;i++){
  const a=i*2.39996,y=(i*71%653)/653*1.45-.34;
  pos.push(15*Math.cos(a),15*y,15*Math.sin(a));cols.push(1,i%3?.91:.69,i%3?1:.54);
 }
 const field=new T.BufferGeometry();field.setAttribute('position',new T.Float32BufferAttribute(pos,3));field.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 room.add(new T.Points(field,new T.PointsMaterial({vertexColors:true,size:.042})));
 for(let i=0;i<24;i++){
  const a=(i+.5)*tau/24,x=Math.sin(a),z=Math.cos(a);
  mesh(box,'#f6bfdf',x*2.88,.29,z*2.88,.042,.65,.042);
  mesh(ball,'!#fff4bf',x*2.88,.66,z*2.88,.059);
  const h=.25+((i*31)%13)*.105;
  mesh(box,i%2?'!#a18cda':'!#bd9ee2',x*6,h/2-1,z*6,1,h,1).rotation.y=a;
  if(i%3===0)for(let j=-2;j<=2;j++)mesh(ball,'!#ffe0ee',x*5+j*z*.55,-.22+.14*Math.cos(j*2),z*5-j*x*.55,.86,.43+.15*Math.cos(j),.84);
 }
 const planet=mesh(ball,'#ffbb99',1.18,1.98,-4,.36);
 const halo=mesh(new T.TorusGeometry(.53,.024,10,72),'!#fff1bd',planet.position.x,planet.position.y,-4);halo.rotation.set(1.32,-.35,-.3);
 const star=new T.Shape();
 for(let i=0;i<10;i++){const r=i%2?.048:.111,a=Math.PI/2+tau*i/10;star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
 star.closePath();
 const gem=new T.ExtrudeGeometry(star,{depth:.025,bevelSize:.009,bevelThickness:.009,bevelSegments:2});
 for(let i=0;i<14;i++){const a=(i+.69)*tau/14;const m=mesh(gem,i%2?'!#fff2ad':'!#fff8fc',Math.sin(a)*2.48,1.55+(i*13%7)*.19,Math.cos(a)*2.48);m.rotation.y=a+Math.PI;stars.push(m);}
 // Batch repeated lights, balusters, clouds and buildings for mobile GPUs.
 const groups=new Map();
 for(const m of room.children){
  if(m.geometry!==ball&&m.geometry!==box)continue;
  const key=m.geometry.uuid+m.material.uuid;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(m);
 }
 for(const group of groups.values()){
  if(group.length<2)continue;
  const batch=new T.InstancedMesh(group[0].geometry,group[0].material,group.length);
  group.forEach((m,i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix);room.remove(m);});
  room.add(batch);
 }
 const shade=mesh(ball,'!#905c92',0,.005,0,.29,.004,.145);
 shade.material.transparent=true;shade.material.opacity=.24;
 return {room,shade,stars};
}
function pointBone(bone,end,direction,weight){
 if(!bone||!end||weight<.001)return;
 const from=end.getWorldPosition(new V()).sub(bone.getWorldPosition(new V())).normalize();
 const parent=bone.parent.getWorldQuaternion(new T.Quaternion());
 const delta=new T.Quaternion().setFromUnitVectors(from,direction.normalize());
 delta.premultiply(parent.clone().invert()).multiply(parent);
 bone.quaternion.slerp(bone.quaternion.clone().premultiply(delta),weight);
}
export function createOrbit(scene,canvas){
 const {room,shade,stars}=rooftop(scene),cam=new T.PerspectiveCamera(42,1,.025,40);
 const pos=new V(),goal=new V(),ray=new T.Raycaster(),floor=new T.Plane(new V(0,1,0),0);
 const cache=new WeakMap();
 let yaw=0,pitch=.12,zoom=1,turn=0,drag=null,waveTime=10,active=true,prevRoot,restore=[],spring=0,velocity=0;
 const arms=[-1,1].map(s=>({s,x:0,y:0,tilt:0,weight:0}));
 const el=id=>document.getElementById(id);
 function reset(){yaw=turn=0;pitch=.12;zoom=1;pos.set(0,0,0);goal.copy(pos);}
 el('orbitLeft').onclick=()=>yaw-=Math.PI/6;
 el('orbitRight').onclick=()=>yaw+=Math.PI/6;
 el('homeView').onclick=reset;
 el('wave').onclick=()=>waveTime=0;
 el('near').onclick=()=>zoom=clamp(zoom*.86,.66,1.52);
 el('far').onclick=()=>zoom=clamp(zoom/.86,.66,1.52);
 canvas.onpointerdown=e=>{if(!active||!e.isPrimary)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};};
 canvas.onpointermove=e=>{
  if(!drag||!e.isPrimary)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>5)drag.moved=true;
  if(drag.moved){yaw=drag.yaw-dx*.009;pitch=clamp(drag.pitch+dy*.006,-.09,.65);}
 };
 canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
 canvas.onpointerup=e=>{
  if(!drag||!e.isPrimary)return;
  const tap=!drag.moved;drag=null;if(!tap)return;
  const rect=canvas.getBoundingClientRect(),scale=Math.min(rect.width/canvas.width,rect.height/canvas.height);
  const x=(e.clientX-rect.left-rect.width/2)*2/(scale*canvas.width),y=(rect.height/2-e.clientY+rect.top)*2/(scale*canvas.height);
  if(Math.abs(x)>1||Math.abs(y)>1)return;
  ray.setFromCamera({x,y},cam);const hit=ray.ray.intersectPlane(floor,new V());
  if(hit&&y<-.18&&(Math.abs(x)>.29||y<-.73)&&hit.distanceTo(pos)<3.8)goal.copy(hit.clampLength(0,1.65));else waveTime=0;
 };
 function animate(rig,now,dt,pose,enabled,close,aspect,reduced){
  for(const [b,q] of restore)b.quaternion.copy(q);restore=[];
  if(prevRoot){prevRoot.rotation.y=0;prevRoot.position.set(0,0,0);}
  prevRoot=rig.root;
  room.visible=active=enabled;
  canvas.style.touchAction=enabled?'none':'auto';
  if(!enabled)reset();
  const move=goal.clone().sub(pos),dist=move.length(),speed=Math.min(1.05,dist/dt);
  if(dist>.001)pos.addScaledVector(move.normalize(),speed*dt);
  const target=dist>.03?Math.atan2(move.x,move.z):0;
  turn+=Math.atan2(Math.sin(target-turn),Math.cos(target-turn))*(1-Math.exp(-12*dt));
  rig.update(now/1000,dt,speed,pose);
  rig.root.position.copy(pos);rig.root.rotation.y=turn;
  if(!cache.has(rig)){
   const bones={},ears=[];
   rig.root.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.userData.ear)ears.push(o);});
   cache.set(rig,{bones,ears});
  }
  const {bones,ears}=cache.get(rig);
  const bone=n=>bones[n]||rig.root.getObjectByName(n),save=b=>{if(b)restore.push([b,b.quaternion.clone()]);};
  const lean=clamp(pose.roll||0,-.5,.5);
  const spine=bone('Spine1');save(spine);if(spine){spine.rotation.z-=lean*.27;spine.rotation.y+=(pose.yaw||0)*.24;}
  velocity+=(-lean*.28-spring)*95*dt;velocity*=Math.exp(-9*dt);spring+=velocity*dt;
  for(const ear of ears){save(ear);ear.rotation.z+=spring*.8+(reduced?0:Math.sin(now*.003)*.026);}
  waveTime+=dt;
  for(const a of arms){
   const s=a.s,k=s>0?'L':'R',hand=hands.get(s),t=waveTime;
   const wave=s===1&&t>=0&&t<2.35;
   const seen=hand&&now-hand.now<420;
   const mix=1-Math.exp(-18*dt);
   a.weight+=((wave||seen?1:0)-a.weight)*mix;
   if(wave||seen){
    a.x+=((wave?.84:hand.x)-a.x)*mix;
    a.y+=((wave?1:hand.y)-a.y)*mix;
    a.tilt+=((wave?Math.sin(t*12)*.54:hand.tilt)-a.tilt)*mix;
   }
   const tail=bone('Tail'+k+'0');save(tail);if(tail)tail.rotation.z+=spring;
   if(a.weight<.002)continue;
   const shoulder=bone('Shoulder'+k),elbow=bone('Elbow'+k),wrist=bone('Wrist'+k);
   save(shoulder);save(elbow);save(wrist);
   const dir=(x,y,z)=>new V(x,y,z).applyAxisAngle(new V(0,1,0),turn);
   pointBone(shoulder,elbow,dir(s*(.36+a.x*.6),a.y-.59,.41),a.weight);
   pointBone(elbow,wrist,dir(s*a.x*.18-a.tilt,a.y+.16,.44),a.weight);
   if(wrist)wrist.rotation.z+=a.tilt*a.weight*.46;
  }
  if(!enabled)return;
  shade.position.set(pos.x,.005,pos.z);
  if(!reduced)stars.forEach((m,i)=>m.rotation.z=.16*Math.sin(now*.001+i));
  const focus=pos.clone();focus.y=close?1.25:.78;
  const distance=(close?Math.max(.88,.59/aspect):Math.max(1.92,.83/aspect))*.5/Math.tan(cam.fov*Math.PI/360)*zoom;
  cam.aspect=aspect;cam.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(focus);
  cam.lookAt(focus);cam.updateProjectionMatrix();return cam;
 }
 return animate;
}
