import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assembleKT} from './kt-glb.js?v=ktface1';
const sourceURL=new URL('../../mall-world/models/kt.glb?v=walk1',import.meta.url);
const patchURL=new URL('./kt-face-patch.json?v=ktface1',import.meta.url);
let cached;
async function fetchChecked(url,method){const r=await fetch(url);if(!r.ok)throw Error('Could not load '+url.pathname+' ('+r.status+')');return r[method]();}
export function getDetailedGLB(){
  cached??=Promise.all([fetchChecked(sourceURL,'arrayBuffer'),fetchChecked(patchURL,'json')]).then(([src,patch])=>assembleKT(src,patch)).catch(e=>{cached=null;throw e});
  return cached;
}
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:0));
export async function createDetailedKTRig(){
  const buffer=await getDetailedGLB();
  const gltf=await new GLTFLoader().parseAsync(buffer,'');
  const root=new T.Group();root.name='KT-detailed';root.add(gltf.scene);gltf.scene.position.y=.965485;
  const head=gltf.scene.getObjectByName('Head');
  const meshes=[];gltf.scene.traverse(o=>{if(o.morphTargetDictionary&&o.morphTargetInfluences)meshes.push(o);});
  if(!head||meshes.length!==2)throw Error('Detailed KT rig did not load correctly');
  // An optional mouth insert follows Head automatically; no fake eyeball gaze
  // or hair dynamics are advertised because source art has neither joint.
  const base=head.quaternion.clone(),rotation=new T.Quaternion(),euler=new T.Euler(0,0,0,'YXZ');
  const set=(name,val)=>{for(const mesh of meshes){const i=mesh.morphTargetDictionary[name];if(i!==undefined)mesh.morphTargetInfluences[i]=clamp(val);}};
  function update(p={}){
    euler.set(-clamp(p.pitch,-.55,.55),clamp(p.yaw,-.65,.65),-clamp(p.roll,-.6,.6));
    head.quaternion.copy(base).multiply(rotation.setFromEuler(euler));
    root.position.x=clamp(p.leanX,-.4,.4)*.05;root.position.y=clamp(p.leanY,-.4,.4)*.05;
    set('eyeBlinkLeft',p.blinkL);set('eyeBlinkRight',p.blinkR);
    set('jawOpen',p.jaw);set('mouthSmileLeft',p.mouthL??p.smile);set('mouthSmileRight',p.mouthR??p.smile);
    set('browOuterUpLeft',p.browL??p.brow);set('browOuterUpRight',p.browR??p.brow);
    set('mouthPucker',p.pucker);set('mouthStretch',p.wide);
  }
  update();return {root,update,frame:{focus:1.64,distance:1.50},supported:new Set(['blinkL','blinkR','jaw','smile','brow','yaw','pitch','roll']),animations:gltf.animations};
}
export async function downloadDetailedKT(){
  const buffer=await getDetailedGLB(),url=URL.createObjectURL(new Blob([buffer],{type:'model/gltf-binary'})),a=document.createElement('a');
  a.href=url;a.download='KT-face-prototype.glb';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
