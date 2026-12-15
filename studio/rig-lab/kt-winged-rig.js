import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:0));
// A user-selected local GLB. No file upload or telemetry; only the local
// render and the shared face solver. The original game character is untouched.
export async function createWingedKTRig(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength>64*1024*1024)throw Error('Choose the optimized Winged Innocence studio GLB (under 64 MB).');
 const view=new DataView(buffer);if(buffer.byteLength<28||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==buffer.byteLength||view.getUint32(16,true)!==0x4e4f534a)throw Error('Choose a valid GLB 2.0 file.');
 const jsonSize=view.getUint32(12,true);if(20+jsonSize>buffer.byteLength)throw Error('Invalid GLB header.');
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonSize)));
 if([...(meta.buffers||[]),...(meta.images||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('The portrait GLB must contain its own buffers and textures.');
 const gltf=await new GLTFLoader().parseAsync(buffer,'');
 const root=new T.Group();root.name='KT Winged stage';root.add(gltf.scene);
 const get=name=>gltf.scene.getObjectByName(name);
 const head=get('Head'),neck=get('Neck'),chest=get('Chest');
 const hair=['HairL','HairTipL','HairR','HairTipR'].map(get),wings=['WingL','WingR'].map(get),spirals=['SpiralLeft','SpiralRight'].map(get);
 const meshes=[];gltf.scene.traverse(o=>{if(o.morphTargetDictionary&&o.morphTargetInfluences)meshes.push(o);if(o.material?.name==='Soft mouth cavity')o.renderOrder=2;});
 if(!head?.isBone||!neck?.isBone||!chest?.isBone||hair.some(o=>!o?.isBone)||wings.some(o=>!o?.isBone)||spirals.some(o=>!o)||!meshes.some(m=>m.morphTargetDictionary.eyeBlinkLeft!==undefined))
   throw Error('This file is not the fitted Winged Innocence KT studio rig.');
 const tracked=[head,neck,chest,...hair,...wings,...spirals];const rest=new Map(tracked.map(o=>[o,o.quaternion.clone()]));
 const q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ');
 function turn(obj,x,y,z){obj.quaternion.copy(rest.get(obj)).multiply(q.setFromEuler(e.set(x,y,z)));}
 const set=(name,val)=>{for(const o of meshes){const i=o.morphTargetDictionary[name];if(i!==undefined)o.morphTargetInfluences[i]=clamp(val);}};
 let last=performance.now(),t=0,lagYaw=0,lagRoll=0,previousYaw=0,previousRoll=0;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
 function update(p={},state={}){
  const now=performance.now(),dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;t+=dt;
  const yaw=clamp(p.yaw,-.46,.46),pitch=clamp(p.pitch,-.38,.38),roll=clamp(p.roll,-.43,.43);
  const targetYaw=clamp((yaw-previousYaw)*3,-.18,.18),targetRoll=clamp((roll-previousRoll)*3,-.18,.18);
  lagYaw+=(targetYaw-lagYaw)*(1-Math.exp(-dt*5));lagRoll+=(targetRoll-lagRoll)*(1-Math.exp(-dt*5));previousYaw=yaw;previousRoll=roll;
  const idle=!!state.idle&&!reduced,breath=idle?Math.sin(t*1.55):0;
  turn(chest,breath*.008,yaw*.05,-roll*.09);turn(neck,-pitch*.18,yaw*.18,-roll*.18);turn(head,-pitch*.82,yaw*.82,-roll*.73);
  for(let i=0;i<hair.length;i++){const side=i<2?1:-1,tip=i%2===1?1.25:.64;turn(hair[i],reduced?0:(lagYaw*.2+Math.sin(t*1.55+i)*.010)*tip,reduced?0:-lagYaw*tip,reduced?0:(lagRoll*-.8+side*Math.sin(t*1.8+i)*.014)*tip);}
  for(let i=0;i<2;i++){const side=i===0?1:-1;turn(wings[i],0,reduced?0:lagYaw*.12,reduced?0:side*(Math.sin(t*1.9)*.022)+lagRoll*.27);turn(spirals[i],0,0,reduced?0:side*t*.78);}
  const auto=idle?Math.max(0,1-Math.abs(t%4.8-4.62)/.11):0;
  set('eyeBlinkLeft',Math.max(clamp(p.blinkL),auto));set('eyeBlinkRight',Math.max(clamp(p.blinkR),auto));
  set('eyeWideLeft',p.wideL);set('eyeWideRight',p.wideR);
  set('jawOpen',p.jaw);set('mouthSmileLeft',p.mouthL??p.smile);set('mouthSmileRight',p.mouthR??p.smile);
  set('mouthFrownLeft',p.frownL);set('mouthFrownRight',p.frownR);
  const bl=Number.isFinite(p.browL)?p.browL:p.brow||0,br=Number.isFinite(p.browR)?p.browR:p.brow||0;
  set('browOuterUpLeft',Math.max(0,bl));set('browOuterUpRight',Math.max(0,br));set('browDownLeft',Math.max(0,-bl));set('browDownRight',Math.max(0,-br));
  set('mouthPucker',p.pucker);set('mouthStretch',p.wide);
  root.position.x=clamp(p.leanX,-.4,.4)*.055;root.position.y=clamp(p.leanY,-.4,.4)*.055+breath*.008;
 }
 update();return {root,update,frame:{focus:.20,distance:3.06},supported:new Set(['blinkL','blinkR','jaw','smile','brow','yaw','pitch','roll']),animations:gltf.animations};
}
