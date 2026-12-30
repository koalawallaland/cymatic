// Sonny reuses KT's public Mall World armature, original 3D base mesh and CMU-sourced
// Idle / Walk / Run / Fidget motion clips. Her own art drives the palette and eyes.
// This is a separate instance; the KT model file and talking Sonny page are never changed.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {dressKT,ktCel} from '../mall-world/review-engine/kt-look.js?v=night4';
import {createSonny} from './sonny.js?v=3';
import {ART} from './art.js?v=3';
const surface=(color)=>new T.MeshStandardMaterial({color,roughness:.75,metalness:.04});
const mesh=(p,g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const image=async src=>{const i=new Image();i.src=src;await i.decode();return i};
const makeTex=(c)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4;return t};
function repaintSkin(skin,sourceFace,studio=false){
 const original=skin.material.map,src=original.image,c=canvas(src.width,src.height),g=c.getContext('2d');g.drawImage(src,0,0);const d=g.getImageData(0,0,c.width,c.height),p=d.data;
 const m=canvas(c.width,c.height),mg=m.getContext('2d'),v=skin.geometry.attributes.position,u=skin.geometry.attributes.uv,ix=skin.geometry.index.array;
 // UV islands are irregular. Classify by mesh position and the original painted material, not a global hue shift.
 const groups=[new Path2D(),new Path2D(),new Path2D(),new Path2D(),new Path2D()];const clip=[],regionIndices=[[],[],[],[]],hairVerts=new Set();const W=c.width,H=c.height;
 const getColor=(i)=>{const px=Math.min(W-1,Math.max(0,Math.floor(u.getX(i)*W))),py=Math.min(H-1,Math.max(0,Math.floor(u.getY(i)*H))),n=(py*W+px)*4;return [p[n],p[n+1],p[n+2]]};
 // Pale and beside the hip is not enough to be a hand: KT's skirt is pale too. A hand hangs from an arm.
 const si=skin.geometry.attributes.skinIndex,sw=skin.geometry.attributes.skinWeight,armBones=new Set(skin.skeleton.bones.flatMap((b,i)=>/^(Elbow|Wrist|Grip|ForeTwist|Thumb|Index|Middle|Ring|Pinky)/.test(b.name)?[i]:[])),onArm=i=>[0,1,2,3].reduce((t,k)=>t+(armBones.has(si.getComponent(i,k))?sw.getComponent(i,k):0),0)>.5;
 for(let i=0;i<ix.length;i+=3){const ids=[ix[i],ix[i+1],ix[i+2]],x=ids.reduce((s,a)=>s+v.getX(a),0)/3,y=ids.reduce((s,a)=>s+v.getY(a),0)/3,colors=ids.map(getColor),[r,bg,b]=[0,1,2].map(k=>colors.reduce((s,a)=>s+a[k],0)/3),a=Math.abs(x),gray=Math.max(r,bg,b)-Math.min(r,bg,b)<27;
  // The spiral-ear ornament belongs to KT, not Sonny. Drop its grey high side facets only.
  if(y>1.76&&a>.07&&r>145&&Math.abs(r-bg)<45&&Math.abs(bg-b)<45){continue;}
  const z=ids.reduce((s,a)=>s+v.getZ(a),0)/3;const hand=a>.18&&y>.79&&y<1.10&&r>190&&bg>145&&b>125&&ids.every(onArm);
  // One coherent blue cloth body instead of inheriting the donor's piecemeal jacket texture.
  let k=-1;if(y<.35)k=3;
  else if(y>1.20&&r>bg*1.13&&bg>b*1.03&&r<212&&bg<168&&b<160&&(y>1.53||a>.17||z<-.04))k=0;
  else if(y<1.535&&!hand)k=1;
  if(k===0&&y<1.54&&a<.075&&ids.reduce((s,a)=>s+v.getZ(a),0)/3<-.04)continue;clip.push(...ids);regionIndices[k===1?1:k===2?2:k===3?3:0].push(...ids);if(k===0)ids.forEach(i=>hairVerts.add(i));if(k<0)continue;const path=groups[k];path.moveTo(u.getX(ids[0])*W,u.getY(ids[0])*H);path.lineTo(u.getX(ids[1])*W,u.getY(ids[1])*H);path.lineTo(u.getX(ids[2])*W,u.getY(ids[2])*H);path.closePath();
 }
 const geo=skin.geometry.clone();geo.setIndex(regionIndices.flat());geo.clearGroups();let idx=0;regionIndices.forEach((a,k)=>{geo.addGroup(idx,a.length,k);idx+=a.length;});const P=geo.attributes.position;for(const i of hairVerts){const y=P.getY(i),x=P.getX(i),z=P.getZ(i);if(y<1.66&&y>1.12&&Math.abs(x)>.075){const amount=T.MathUtils.smoothstep(1.68-y,0,.22)*.63,target=Math.sign(x)*(.17+.045*Math.sin((1.66-y)*7));P.setXYZ(i,T.MathUtils.lerp(x,target,amount),y-(1.66-y)*.30*amount,z-.055*amount);}}P.needsUpdate=true;geo.computeBoundingSphere();skin.geometry=geo;
 for(const [k,group] of groups.entries()){mg.fillStyle=`rgb(${(k+1)*45},0,0)`;mg.strokeStyle=mg.fillStyle;mg.lineWidth=3.6;mg.lineJoin="round";mg.fill(group);mg.stroke(group);}
 const mask=mg.getImageData(0,0,W,H).data;for(let i=0;i<p.length;i+=4){const k=Math.round(mask[i]/45)-1;if(k<0||k>3||mask[i+3]<60)continue;const r=p[i],gg=p[i+1],b=p[i+2],l=.299*r+.587*gg+.114*b;
  let rgb;if(k===0)rgb=[l*.68+22,l*.49+14,l*.36+10];else if(k===1)rgb=[l*.48+10,l*.67+31,l*.83+34];else if(k===2)rgb=[191+l*.18,167+l*.23,119+l*.28];else rgb=[160+l*.56,135+l*.56,105+l*.55];
  for(let j=0;j<3;j++)p[i+j]=Math.min(255,Math.max(0,rgb[j]));
 }g.putImageData(d,0,0);
 // Preserve the functioning face geometry/morphs: softly transfer Sonny's original nose and mouth paint onto the mapped face panel.
 if(sourceFace){const paint=canvas(W,H),pg=paint.getContext('2d');const sx=W/1143,sy=H/1536;pg.save();pg.scale(sx,sy);pg.beginPath();pg.rect(0,1144,370,321);pg.clip();pg.drawImage(sourceFace,-154,817,694,686);pg.restore();
   // Fit her original brow, cheeks, nose and mouth using the same facial landmarks.
   // The irises/lids use their own animated 3D geometry, so don't paint over those holes.
   pg.globalCompositeOperation='destination-in';pg.save();pg.scale(sx,sy);const grad=pg.createRadialGradient(182,1307,69,182,1307,182);grad.addColorStop(0,'#fff');grad.addColorStop(.7,'#fff');grad.addColorStop(1,'#fff0');pg.fillStyle=grad;pg.fillRect(0,1144,370,321);pg.restore();pg.globalCompositeOperation='destination-out';pg.save();pg.scale(sx,sy);for(const x of[88,274]){pg.beginPath();pg.ellipse(x,1256,50,37,0,0,Math.PI*2);pg.fill();}pg.restore();g.drawImage(paint,0,0);}

 skin.material.map=makeTex(c);skin.material.needsUpdate=true;const base=skin.material;const clean=(color)=>ktCel(new T.MeshToonMaterial({color,gradientMap:base.gradientMap,side:T.FrontSide}));skin.material=[base,clean('#78b1cf'),clean('#e1c692'),clean('#dbbd8e')];
 if(studio){const original=g.getImageData(0,0,W,H);return (hex)=>{const d=clonePixels(g,original),rgb=hexRgb(hex);if(hex!=='#6b412b')for(let i=0;i<d.data.length;i+=4){if(Math.abs(mask[i]-45)<14&&mask[i+3]>120)tintPixel(d.data,i,rgb,.82);}g.putImageData(d,0,0);base.map.needsUpdate=true;};}
}
function repaintEyes(parts,eyes,studio=false){const original=parts.material.map,src=original.image,c=canvas(src.width,src.height),g=c.getContext('2d');g.drawImage(src,0,0);const d=g.getImageData(0,0,c.width,c.height),p=d.data;for(let i=0;i<p.length;i+=4){const r=p[i],gg=p[i+1],b=p[i+2];if(b>r*1.13&&b>gg*1.04&&gg>r*.94){const l=.3*r+.5*gg+.2*b;p[i]=Math.min(255,l*1.08+44);p[i+1]=Math.min(255,l*.83+26);p[i+2]=l*.45+8;}}g.putImageData(d,0,0);
 // Iris disks use the actual amber iris pixels from Sonny's original art. The eyelids and
 // facial morphs continue using the existing mapped parts on the realistic 3D head.
 for(const [i,x] of [426,686].entries()){const w=c.width/4;g.save();g.beginPath();g.arc((i+.5)*w,w*.5,w*.498,0,Math.PI*2);g.clip();g.drawImage(eyes,x-49,544,98,124,i*w,0,w,w);g.restore();}parts.material.map=makeTex(c);parts.material.needsUpdate=true;
 if(studio){const original=g.getImageData(0,0,c.width,c.height);return hex=>{const d=clonePixels(g,original),w=c.width/4,rgb=hexRgb(hex); if(hex!=='#b37a35')for(let y=0;y<Math.min(w,c.height);y++)for(let x=0;x<2*w;x++){const dx=(x%w)-w/2,dy=y-w/2,i=(y*c.width+x)*4;const [r,b,a]=[d.data[i],d.data[i+1],d.data[i+2]];if(dx*dx+dy*dy<w*w*.248&&Math.max(r,b,a)-Math.min(r,b,a)>14)tintPixel(d.data,i,rgb,.95);}g.putImageData(d,0,0);parts.material.map.needsUpdate=true;};}
}
// Preserve luminance, painted highlights and alpha when changing colors in the creator only.
function clonePixels(ctx,source){const copy=ctx.createImageData(source.width,source.height);copy.data.set(source.data);return copy;}
const hexRgb=hex=>[1,3,5].map(k=>parseInt(hex.slice(k,k+2),16));
function tintPixel(p,i,rgb,amount){const l=(p[i]*.299+p[i+1]*.587+p[i+2]*.114)/255,shade=Math.min(1.8,.24+l/.42);for(let j=0;j<3;j++){const tone=Math.min(255,rgb[j]*shade+(l>.70?(l-.70)*180:0));p[i+j]=Math.round(p[i+j]*(1-amount)+tone*amount);}}
function attachAccessories(root,head,chest){
 root.updateMatrixWorld(true);const group=new T.Group();root.add(group);group.position.set(0,1.72,-.02);group.updateMatrixWorld(true);head.attach(group);
 const gold=surface('#e9b446'),cream=surface('#fff1d5'),pink=surface('#f1a9a4');
 const band=mesh(group,new T.TorusGeometry(.145,.011,10,44,Math.PI),cream,0,.08,0);band.scale.y=.91;
 const tri=(w,h)=>{const sh=new T.Shape();sh.moveTo(-w/2,0);sh.quadraticCurveTo(-w*.45,h*.28,0,h);sh.quadraticCurveTo(w*.45,h*.28,w/2,0);sh.closePath();return new T.ExtrudeGeometry(sh,{depth:.018,bevelEnabled:true,bevelSize:.004,bevelThickness:.003,bevelSegments:2});};
 for(const side of[-1,1]){const x=side*.145,cup=mesh(group,new T.CylinderGeometry(.043,.043,.028,32),gold,x,-.018,0);cup.rotation.z=Math.PI/2;const outer=mesh(group,new T.CylinderGeometry(.033,.033,.034,32),cream,x+side*.009,-.018,0);outer.rotation.z=Math.PI/2;const e=mesh(group,tri(.061,.065),gold,side*.084,.193,0);e.rotation.z=-side*.2;const inside=mesh(group,tri(.036,.038),pink,side*.084,.206,.019);inside.rotation.z=-side*.2;
  const bow=new T.Group();bow.position.set(side*.135,.055,.018);group.add(bow);for(const f of[-1,1])mesh(bow,tri(.054,.055),gold,f*.025,0,.014).rotation.z=-f*Math.PI/2;mesh(bow,new T.SphereGeometry(.015,16,10),gold,0,0,.022);}
 const mic=new T.CatmullRomCurve3([new T.Vector3(-.146,-.027,.012),new T.Vector3(-.158,-.067,.063),new T.Vector3(-.083,-.086,.117)]);mesh(group,new T.TubeGeometry(mic,16,.005,8,false),cream,0,0,0);mesh(group,new T.SphereGeometry(.01,14,10),pink,-.083,-.086,.117);
 const badge=new T.Group();root.add(badge);badge.position.set(0,1.40,.142);badge.updateMatrixWorld(true);chest.attach(badge);
 const sun=canvas(128,128),s=sun.getContext('2d');s.translate(64,64);s.fillStyle='#e0a238';s.beginPath();for(let i=0;i<24;i++){const a=i*Math.PI/12,r=i%2?34:55;s.lineTo(Math.cos(a)*r,Math.sin(a)*r)}s.closePath();s.fill();s.fillStyle='#ffdb74';s.beginPath();s.arc(0,0,36,0,7);s.fill();s.fillStyle='#81502e';for(const x of[-13,13]){s.beginPath();s.ellipse(x,-5,4,7,0,0,7);s.fill()}s.beginPath();s.arc(0,3,12,.2,Math.PI-.2);s.lineWidth=4;s.strokeStyle='#81502e';s.stroke();const t=new T.CanvasTexture(sun);t.colorSpace=T.SRGBColorSpace;mesh(badge,new T.PlaneGeometry(.115,.115),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),0,0,0);return group;
}
export async function createRealSonny({studio=false}={}){
 const [g,eyes,art]=await Promise.all([new GLTFLoader().loadAsync(new URL('../mall-world/models/kt.glb?v=rig4',import.meta.url).href),image(ART.eyes),createSonny({still:true})]);const root=g.scene;
 art.update(1,.016,[0,0],false);const faceSource=art.root.children[3]?.material?.uniforms?.t?.value?.image;const face=dressKT(root,{tone:[.89,.88,.87]});const skin=root.getObjectByName('Mesh_0'),parts=root.getObjectByName('Mesh_0_1');const lining=root.getObjectByName('KT_Lining');if(lining)lining.visible=false;const hairTint=repaintSkin(skin,faceSource,studio),eyeTint=repaintEyes(parts,eyes,studio);
 const head=root.getObjectByName('Head'),chest=root.getObjectByName('Chest');const headset=attachAccessories(root,head,chest);
 const mixer=new T.AnimationMixer(root),actions={};for(const c of g.animations)actions[c.name.toLowerCase()]=mixer.clipAction(c);for(const a of Object.values(actions))a.play();let gait=0,run=0,phase=0,mood='Happy',hop=0;for(const key of ['walk','run'])if(actions[key])actions[key].timeScale=0;
 const B=new T.Box3().setFromObject(root);const scale=1.49/(B.max.y-B.min.y);const holder=new T.Group();root.scale.setScalar(scale);root.position.y=-B.min.y*scale;holder.add(root);let active='idle';
 const bone=n=>root.getObjectByName(n),neck=bone('Neck'),restHead=head.quaternion.clone(),restNeck=neck?.quaternion.clone(),q=new T.Quaternion(),pq=new T.Quaternion(),e=new T.Euler();
 const rot=(b,pitch,yaw,roll)=>{if(!b)return;b.parent.getWorldQuaternion(pq);q.setFromEuler(e.set(pitch,yaw,roll,'YXZ'));q.premultiply(pq.clone().invert()).multiply(pq);b.quaternion.premultiply(q);};
 let previousLook={hair:'#6b412b',eyes:'#b37a35',outfit:'#78b1cf',headset:true};const setLook=look=>{if(!studio)return;if(look.hair!==previousLook.hair)hairTint?.(look.hair);if(look.eyes!==previousLook.eyes)eyeTint?.(look.eyes);if(look.outfit!==previousLook.outfit)skin.material[1].color.set(look.outfit);headset.visible=look.headset;previousLook={...look};};
 return{root:holder,studioFace:studio?face:null,setLook,mood:m=>{mood=m},hop(){hop=.6;face?.express('Giggle',1,.6)},get motion(){return active},get clips(){return Object.keys(actions)},update(t,dt,speed=0,pose=null){if(pose){head.quaternion.copy(restHead);if(neck&&restNeck)neck.quaternion.copy(restNeck);}const move=speed>.08;gait+=(Number(move)-gait)*(1-Math.exp(-10*dt));const want=T.MathUtils.smoothstep(speed,2,3.4);run+=(want-run)*(1-Math.exp(-9*dt));const stride=(1.29*scale)*(1-run)+(2.35*scale)*run;phase=(phase+speed*dt/stride)%1;actions.walk?.setEffectiveWeight(gait*(1-run));actions.run?.setEffectiveWeight(gait*run);const gesture=hop>0&&!move?Math.min(.35,hop*.6):0;actions.idle?.setEffectiveWeight((1-gait)*(1-gesture));actions.fidget?.setEffectiveWeight((1-gait)*gesture);for(const a of [actions.walk,actions.run])if(a)a.time=phase*a.getClip().duration;mixer.update(dt);active=move?(run>.5?'run':'walk'):'idle';hop=Math.max(0,hop-dt);if(pose){face?.update(pose,dt);rot(neck,-(pose.pitch||0)*.4,(pose.yaw||0)*.38,-(pose.roll||0)*.35);rot(head,-(pose.pitch||0)*.55,(pose.yaw||0)*.5,-(pose.roll||0)*.55);
  if(pose.tongue>0)for(const mesh of face?.meshes||[]){const i=mesh.morphTargetDictionary.tongueOut;if(i!==undefined)mesh.morphTargetInfluences[i]=Math.max(mesh.morphTargetInfluences[i],Math.min(1,pose.tongue));}
 }else face?.update({smile:mood==='Giggle'?.58:mood==='Excited'?.30:.15,gazeX:Math.sin(t*.6)*.09,gazeY:.02},dt);},leashPoint(target){root.updateWorldMatrix(true,true);const l=bone('GripL').getWorldPosition(new T.Vector3()),r=bone('GripR').getWorldPosition(new T.Vector3());return l.distanceToSquared(target)<r.distanceToSquared(target)?l:r;}};
}
