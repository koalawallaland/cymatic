// The daycare's original Sonny (lightweight, authored dress and pigtails).
// The richer Live rig is available separately, including its manual tongue shape.
import * as T from 'three';
import {createSonny} from '../../mall-world/daycare-sonny.js?v=horse1';
import {ORIGINAL} from './model.mjs?v=2';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x||0));
function accent(root,head){
 const group=new T.Group();root.add(group);group.position.set(0,1.25,0);root.updateMatrixWorld(true);head.attach(group);
 const gold=new T.MeshStandardMaterial({color:'#edb940',roughness:.65}),cream=new T.MeshStandardMaterial({color:'#fff0ce',roughness:.68}),pink=new T.MeshStandardMaterial({color:'#f29bb7',roughness:.65});
 const add=(geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m;};
 const band=add(new T.TorusGeometry(.139,.009,10,40,Math.PI),cream,0,.035,0);band.scale.y=.9;
 const shape=new T.Shape();shape.moveTo(-.029,0);shape.quadraticCurveTo(-.02,.035,0,.061);shape.quadraticCurveTo(.02,.035,.029,0);shape.closePath();
 for(const s of [-1,1]){const cup=add(new T.CylinderGeometry(.036,.036,.026,24),gold,s*.14,0,0);cup.rotation.z=Math.PI/2;const pad=add(new T.CylinderGeometry(.027,.027,.03,24),cream,s*.15,0,0);pad.rotation.z=Math.PI/2;
 const ear=add(new T.ExtrudeGeometry(shape,{depth:.011,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2}),gold,s*.079,.143,0);ear.userData.ear=true;ear.rotation.z=-s*.18;const inner=add(new T.ShapeGeometry(shape),pink,s*.079,.147,.014);inner.scale.setScalar(.68);inner.userData.ear=true;inner.rotation.z=-s*.18;}
 const arm=new T.CatmullRomCurve3([new T.Vector3(-.14,-.012,0),new T.Vector3(-.15,-.055,.068),new T.Vector3(-.079,-.072,.106)]);
 add(new T.TubeGeometry(arm,12,.004,8,false),cream,0,0,0);add(new T.SphereGeometry(.009,12,8),pink,-.079,-.072,.106);return group;
}
const paintCache=new WeakMap();
function tintMaterial(m,hex,original){
 if(!m?.map?.image)return;
 let item=paintCache.get(m);
 if(!item){if(hex===original)return;const map=m.map,im=map.image,w=im.width,h=im.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,0,0);const source=g.getImageData(0,0,w,h),texture=new T.CanvasTexture(c);for(const key of ['colorSpace','flipY','wrapS','wrapT','magFilter','minFilter','anisotropy'])texture[key]=map[key];texture.offset.copy(map.offset);texture.repeat.copy(map.repeat);texture.rotation=map.rotation;item={map,g,source,texture,last:null};paintCache.set(m,item);}
 if(item.last===hex)return;item.last=hex;
 if(hex===original){m.map=item.map;m.needsUpdate=true;return;}
 const {g,source,texture}=item,d=g.createImageData(source.width,source.height),rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));d.data.set(source.data);
 for(let i=0;i<d.data.length;i+=4){const p=d.data,lo=Math.min(p[i],p[i+1],p[i+2]),hi=Math.max(p[i],p[i+1],p[i+2]);if(p[i+3]===0||(hi-lo<7&&hi>205))continue;const l=(.299*p[i]+.587*p[i+1]+.114*p[i+2])/255,shade=.23+l*1.62;for(let j=0;j<3;j++)p[i+j]=Math.min(255,Math.round(rgb[j]*shade+Math.max(0,l-.76)*100));}
 g.putImageData(d,0,0);texture.needsUpdate=true;m.map=texture;m.needsUpdate=true;
}
export async function createDaycareAvatar(){
 const base=createSonny();await base.ready;const model=base.root;
 const meshes=[],materials=new Map();model.traverse(o=>{if(o.isMesh){if(o.morphTargetDictionary)meshes.push(o);for(const m of [o.material].flat()){if(m?.name){if(!materials.has(m.name))materials.set(m.name,new Set());materials.get(m.name).add(m);}}}});
 const head=model.getObjectByName('Head'),neck=model.getObjectByName('Neck'),headset=accent(model,head);
 const box=new T.Box3().setFromObject(model),holder=new T.Group(),scale=1.49/(box.max.y-box.min.y);model.scale.setScalar(scale);model.position.y=-box.min.y*scale;holder.add(model);
 const target=(morph,p)=>({blinkLeft:p.blinkL,blinkRight:p.blinkR,joy:Math.max(0,Math.min(p.smile||0,.75)-.3),wide:Math.max(p.brow||0,p.browL||0,p.browR||0),smile:p.smile,grin:Math.max(0,(p.smile||0)-.35),aa:p.jaw,ou:p.pucker,ee:p.wide,browUp:Math.max(p.browL||0,p.browR||0),browSad:Math.max(-(p.browL||0),-(p.browR||0))}[morph]||0);
 return{root:holder,studioFace:{names:['eyeBlinkLeft','eyeBlinkRight']},supportsTongue:false,setLook(look){
 for(const name of ['Sonny_hair','Sonny_tail'])for(const m of materials.get(name)||[])tintMaterial(m,look.hair,ORIGINAL.hair);
 for(const m of materials.get('Sonny_iris')||[])tintMaterial(m,look.eyes,ORIGINAL.eyes);
 for(const m of materials.get('Sonny_dress')||[])tintMaterial(m,look.outfit,ORIGINAL.outfit);
 headset.visible=look.headset;
 },update(t,dt,speed,pose){
 base.update(t,dt,speed);if(!pose)return;
 if(head){head.rotation.x+=-clamp(pose.pitch,-.55,.55)*.6;head.rotation.y+=clamp(pose.yaw,-.65,.65)*.62;head.rotation.z+=-clamp(pose.roll,-.6,.6)*.55;}
 if(neck){neck.rotation.x+=-clamp(pose.pitch,-.55,.55)*.25;neck.rotation.y+=clamp(pose.yaw,-.65,.65)*.32;neck.rotation.z+=-clamp(pose.roll,-.6,.6)*.25;}
 for(const mesh of meshes)for(const [name,i] of Object.entries(mesh.morphTargetDictionary)){if(name==='blink')continue;mesh.morphTargetInfluences[i]=clamp(target(name,pose));}
 }};
}
