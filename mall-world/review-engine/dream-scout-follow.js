// The finished scout keeps KT company on Wilshire. It hovers just ahead of her right shoulder as she walks,
// and "Send the scout up" hands it to the flight (wilshire-flight.js) from wherever it is hovering.
// It appears only once the workbench fit check has passed, and only out on the street.
import * as T from 'three';
import {loadScout} from './scout-model.js?v=1';
export const FOLLOW_ZONE=Object.freeze({x0:858.5,x1:888.5,z0:6.6,z1:16.6});   // inside the flight's own limits, so launching never snaps the scout
export const inFollowZone=p=>p.x>FOLLOW_ZONE.x0&&p.x<FOLLOW_ZONE.x1&&p.z>FOLLOW_ZONE.z0&&p.z<FOLLOW_ZONE.z1;
export function mountScoutFollow({scene,camera,player,morning,wilshire,ready}){
 let model=null,loading=null,shown=false,turn=0;
 const pos=new T.Vector3(),want=new T.Vector3(),fwd=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(0,1,0);
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const out=()=>ready()&&!wilshire.active&&!player.seat&&morning.phase==='day'&&inFollowZone(player.pos);
 function update(dt,time){
  if(!out()){if(model)model.visible=false;shown=false;return;}
  if(!model){loading??=loadScout(T,.8).then(o=>{o.name='KT Meshy scout · following';o.visible=false;scene.add(o);model=o;}).catch(()=>{loading=null;});return;}
  camera.getWorldDirection(fwd);fwd.y=0;if(fwd.lengthSq()<1e-6)fwd.set(0,0,-1);fwd.normalize();right.crossVectors(fwd,up);
  want.copy(player.pos).addScaledVector(fwd,.45).addScaledVector(right,.9);want.y=player.pos.y+.2+(calm?0:.045*Math.sin(time*2.3));
  if(!shown){pos.copy(want);shown=true;}else pos.lerp(want,calm?1:1-Math.exp(-4.2*dt));
  const face=Math.atan2(fwd.x,fwd.z);let d=face-turn;d=Math.atan2(Math.sin(d),Math.cos(d));turn+=d*(calm?1:1-Math.exp(-6*dt));
  model.position.copy(pos);model.rotation.set(0,turn,calm?0:T.MathUtils.clamp((want.x-pos.x)*right.x+(want.z-pos.z)*right.z,-.5,.5)*-.5);model.visible=true;
 }
 morning.hooks.push(()=>out()&&model&&shown?{label:'Send the scout up',low:true,run(){model.visible=false;shown=false;wilshire.open([pos.x,pos.y,pos.z]);}}:null);
 return {update,get visible(){return !!model&&model.visible;},get position(){return pos;}};
}
