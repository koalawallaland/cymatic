// Turn the Talk to KT model (studio/rig-lab/models/kt-3d.glb) into the game's KT: same body, face, 58 face shapes and
// painted textures. Bones get the names the game uses, and every bone's rest turn is made zero, so a pose laid over a clip
// turns about plain left-right, up-down and front-back. The mesh does not move: only how the skeleton is written down.
//   node kt_model.mjs kt-3d.glb base.glb kt.rig.json     then retarget.py and bake.mjs as in README.md
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune} from '@gltf-transform/functions';import * as T from 'three';import fs from 'fs';
const [,,inp,out,rj]=process.argv,io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read(inp),r=d.getRoot();
const NAME={pelvis:'Pelvis',spine_01:'Spine',spine_02:'Chest',neck_01:'Neck',head:'Head'};for(const [s,S] of [['l','L'],['r','R']])Object.assign(NAME,{['upperarm_'+s]:'Shoulder'+S,['lowerarm_'+s]:'Elbow'+S,['hand_'+s]:'Wrist'+S,['hand_grip_'+s]:'Grip'+S,['thigh_'+s]:'Hip'+S,['calf_'+s]:'Knee'+S,['foot_'+s]:'Ankle'+S});
const sk=r.listSkins()[0],J=sk.listJoints(),ibm=sk.getInverseBindMatrices(),P=new Map();
J.forEach((j,i)=>P.set(j,new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(ibm.getElement(i,[])).invert())));
for(const a of r.listAnimations()){a.listChannels().forEach(c=>c.dispose());a.listSamplers().forEach(s=>s.dispose());a.dispose()}
J.forEach((j,i)=>{const p=P.get(j),par=P.get(j.getParentNode())??new T.Vector3();j.setName(NAME[j.getName()]??j.getName()).setTranslation(p.clone().sub(par).toArray()).setRotation([0,0,0,1]).setScale([1,1,1]);ibm.setElement(i,new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z).toArray())});
for(const s of r.listSkins().slice(1))console.log('another skin, joints',s.listJoints().length,s.getInverseBindMatrices()===ibm);
for(const j of J){let n=j.getParentNode();while(n&&!J.includes(n)){n.setTranslation([0,0,0]).setRotation([0,0,0,1]).setScale([1,1,1]);n=n.getParentNode()}}
const N=Object.fromEntries(J.map(j=>[j.getName(),P.get(j)])),v=(a,b)=>N[b].clone().sub(N[a]).toArray(),I=[0,0,0,1],R={Pelvis:{role:'pelvis',parent:null,pq:I,q:I},Spine:{role:'spine',parent:'Pelvis',q:I},Chest:{role:'chest',parent:'Spine',q:I},Neck:{role:'neck',parent:'Chest',q:I},Head:{role:'head',parent:'Neck',q:I}};
for(const s of ['L','R']){R['Shoulder'+s]={role:'shoulder'+s,parent:'Chest',q:I,dir:v('Shoulder'+s,'Elbow'+s)};R['Elbow'+s]={role:'elbow'+s,parent:'Shoulder'+s,q:I,dir:v('Elbow'+s,'Wrist'+s)};R['Wrist'+s]={role:'wrist'+s,parent:'Elbow'+s,q:I,dir:v('Wrist'+s,'Grip'+s)};R['Hip'+s]={role:'hip'+s,parent:'Pelvis',q:I,dir:v('Hip'+s,'Knee'+s)};R['Knee'+s]={role:'knee'+s,parent:'Hip'+s,q:I,dir:v('Knee'+s,'Ankle'+s)};R['Ankle'+s]={role:'ankle'+s,parent:'Knee'+s,q:I}}
fs.writeFileSync(rj,JSON.stringify(R));console.log('leg',(N.HipL.distanceTo(N.KneeL)+N.KneeL.distanceTo(N.AnkleL)).toFixed(3),Object.entries(N).map(([k,p])=>k+' '+p.toArray().map(x=>x.toFixed(2))).join(' | '));
await d.transform(prune({keepAttributes:true}));await io.write(out,d);
