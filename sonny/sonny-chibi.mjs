// Existing CC0 Kenney Mini Character mesh, skeleton and authored animation clips.
// Sonny's own art supplies her eye sprites and palette; accessories make the rig her own.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ART} from './art.js?v=2';
const surface=(color)=>new T.MeshStandardMaterial({color,roughness:.83});
const mesh=(p,g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
const tex=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export async function createChibiSonny(){
 const g=await new GLTFLoader().loadAsync(new URL('./assets/sonny-chibi.glb?v=1',import.meta.url).href);const root=g.scene;
 const head=root.getObjectByName('head'),torso=root.getObjectByName('torso'); const headMesh=root.getObjectByName('head-mesh');
 // Hide only the stock smile and eyes. The skinned head, sculpted hair and facial form are still Kenney's 3D mesh.
 const geo=headMesh.geometry.clone(),uv=geo.attributes.uv,ids=geo.index.array,keep=[];
 const stock=i=>uv.getX(i)<.125&&uv.getY(i)>.75;
 for(let i=0;i<ids.length;i+=3)if(![ids[i],ids[i+1],ids[i+2]].every(stock))keep.push(ids[i],ids[i+1],ids[i+2]);geo.setIndex(keep);headMesh.geometry=geo;
 const eyeImg=new Image();eyeImg.src=ART.eyes;await eyeImg.decode();const face=canvas(512,320),ctx=face.getContext('2d'),faceTex=tex(face);
 const faceMesh=mesh(head,new T.PlaneGeometry(.286,.179),new T.MeshBasicMaterial({map:faceTex,transparent:true,depthWrite:false,side:T.FrontSide}),0,.126,.174);faceMesh.renderOrder=6;
 const gold=surface('#efb94f'),cream=surface('#fff0d8'),pink=surface('#f5aba6'),brown=surface('#6a4636'),brown2=surface('#916247'),blue=surface('#79aec9');
 // The sunny blue dress and gold trim from Coco's original design, on the rig's torso.
 const skirt=mesh(torso,new T.CylinderGeometry(.124,.195,.126,16),blue,0,-.021,0);skirt.scale.z=.76;
 const bodice=mesh(torso,new T.CylinderGeometry(.137,.127,.086,16),blue,0,.073,0);bodice.scale.z=.92;const waist=mesh(torso,new T.CylinderGeometry(.136,.136,.018,24),gold,0,.031,0);waist.scale.z=.9;
 const sun=canvas(128,128),s=sun.getContext('2d');s.translate(64,64);s.fillStyle='#d99336';s.beginPath();for(let i=0;i<24;i++){const a=i*Math.PI/12,r=i%2?37:57;s.lineTo(Math.cos(a)*r,Math.sin(a)*r)}s.closePath();s.fill();s.fillStyle='#ffd66e';s.beginPath();s.arc(0,0,38,0,7);s.fill();s.fillStyle='#81502e';for(const x of [-13,13]){s.beginPath();s.ellipse(x,-5,4,7,0,0,7);s.fill()}s.beginPath();s.arc(0,3,13,.2,Math.PI-.2);s.lineWidth=4;s.strokeStyle='#81502e';s.stroke();
 mesh(torso,new T.PlaneGeometry(.107,.107),new T.MeshBasicMaterial({map:tex(sun),transparent:true,depthWrite:false}),0,.141,.147).renderOrder=6;
 // Original golden cat-ear headset, rebuilt as actual three-dimensional accessories.
 const band=mesh(head,new T.TorusGeometry(.206,.015,8,32,Math.PI),cream,0,.215,0);band.scale.y=.98;
 function triangle(w,h){const sh=new T.Shape();sh.moveTo(-w/2,0);sh.quadraticCurveTo(-w*.5,h*.36,0,h);sh.quadraticCurveTo(w*.5,h*.36,w/2,0);sh.closePath();return new T.ExtrudeGeometry(sh,{depth:.026,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1,steps:1});}
 const tails=[];
 for(const side of [-1,1]){
  const cup=mesh(head,new T.CylinderGeometry(.054,.054,.036,20),gold,side*.205,.135,.001);cup.rotation.z=Math.PI/2;
  const cap=mesh(head,new T.CylinderGeometry(.038,.038,.04,16),cream,side*.216,.135,.001);cap.rotation.z=Math.PI/2;
  const ear=mesh(head,triangle(.09,.09),gold,side*.12,.37,.016);ear.rotation.z=-side*.15;
  const inner=mesh(head,triangle(.052,.052),pink,side*.12,.385,.049);inner.rotation.z=-side*.15;
  const bow=new T.Group();head.add(bow);bow.position.set(side*.211,.22,-.008);for(const sign of[-1,1]){const a=mesh(bow,triangle(.07,.058),gold,sign*.031,0,.03);a.rotation.z=-sign*Math.PI/2;}mesh(bow,new T.SphereGeometry(.022,12,8),gold,0,.008,.038);
  const tail=new T.Group();tail.position.set(side*.195,.16,-.09);head.add(tail);tails.push(tail);
  const path=new T.CatmullRomCurve3([new T.Vector3(0,.04,0),new T.Vector3(side*.046,-.085,-.035),new T.Vector3(side*.041,-.22,-.012),new T.Vector3(side*.005,-.31,.015)]);
  mesh(tail,new T.TubeGeometry(path,14,.041,8,false),brown,0,0,0);mesh(tail,new T.SphereGeometry(.036,10,8),brown2,side*.005,-.307,.015).scale.set(.72,1.35,.8);
 }
 const mic=new T.CatmullRomCurve3([new T.Vector3(-.21,.13,.025),new T.Vector3(-.23,.077,.11),new T.Vector3(-.136,.063,.174)]);mesh(head,new T.TubeGeometry(mic,10,.008,6,false),cream,0,0,0);mesh(head,new T.SphereGeometry(.013,10,8),pink,-.136,.063,.174);
 const mixer=new T.AnimationMixer(root),actions={};for(const clip of g.animations){actions[clip.name]=mixer.clipAction(clip);}
 let active='idle',mood='Happy',lastFace=-1,hopUntil=0;actions.idle.play();
 function setMotion(name,speed){if(!actions[name])return;if(active!==name){actions[active].fadeOut(.18);actions[name].reset().fadeIn(.18).play();active=name;}if(name==='walk'||name==='sprint')actions[name].timeScale=T.MathUtils.clamp(speed/1.18,.65,1.75);}
 function drawFace(t){const blink=t%3.7<.14,key=blink?1:mood==='Giggle'?2:0;if(key===lastFace)return;lastFace=key;ctx.clearRect(0,0,512,320);
  // Two real iris cutouts from Sonny's original drawing, never from a different character.
  if(!blink){ctx.drawImage(eyeImg,299,521,196,166,25,45,205,173);ctx.drawImage(eyeImg,591,521,184,166,284,45,193,173);}else{ctx.strokeStyle='#523629';ctx.lineWidth=11;ctx.lineCap='round';for(const x of [125,385]){ctx.beginPath();ctx.moveTo(x-58,124);ctx.quadraticCurveTo(x,153,x+58,124);ctx.stroke();}}
  ctx.fillStyle='#eba395';for(const x of [61,451]){ctx.globalAlpha=.38;ctx.beginPath();ctx.ellipse(x,204,27,12,0,0,7);ctx.fill();}ctx.globalAlpha=1;ctx.strokeStyle='#925542';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();if(mood==='Giggle'){ctx.ellipse(256,270,32,15,0,0,7);ctx.fillStyle='#a54b4c';ctx.fill();}else{ctx.moveTo(227,257);ctx.quadraticCurveTo(256,276,285,257);ctx.stroke();}}
 return{root,mood:m=>{mood=m},hop(){hopUntil=performance.now()/1000+.45},get motion(){return active},get clips(){return Object.keys(actions)},update(t,dt,velocity=0){setMotion(velocity>1.75?'sprint':velocity>.08?'walk':t<hopUntil?'emote-yes':'idle',velocity);mixer.update(dt);drawFace(t);tails.forEach((q,i)=>{q.rotation.x=velocity>.08?Math.sin(t*8+i*Math.PI)*.08:Math.sin(t*2+i)*.03;});},leashPoint(target){root.updateMatrixWorld(true);const a=root.getObjectByName('arm-left'),b=root.getObjectByName('arm-right');const left=a.localToWorld(new T.Vector3(.145,-.015,.02)),right=b.localToWorld(new T.Vector3(-.145,-.015,.02));return left.distanceToSquared(target)<right.distanceToSquared(target)?left:right;}};
}
