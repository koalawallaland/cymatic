import {AR} from './fiducial.mjs';
import * as T from 'three';

// Recover a square's pose from its four corners. Marker width is one scene unit.
export function pose(points,w,h,f){
 const [a,b,c,d]=points;
 const dx=b.x-c.x,dy=b.y-c.y,ex=d.x-c.x,ey=d.y-c.y;
 const sx=a.x-b.x+c.x-d.x,sy=a.y-b.y+c.y-d.y,det=dx*ey-ex*dy;
 if(Math.abs(det)<100)return null;
 const u=(sx*ey-sy*ex)/det,v=(dx*sy-dy*sx)/det;
 const ray=p=>new T.Vector3((p.x-w/2)/f,(h/2-p.y)/f,-1);
 const origin=ray(a),x=ray(b).multiplyScalar(1+u).sub(origin),z=ray(d).multiplyScalar(1+v).sub(origin);
 const s=2/(x.length()+z.length());
 const center=origin.addScaledVector(x,.5).addScaledVector(z,.5).multiplyScalar(s);
 if(!Number.isFinite(s)||center.z>=-.1||Math.abs(x.dot(z)*s*s)>.45)return null;
 x.normalize();const y=z.clone().cross(x).normalize();z.crossVectors(x,y);
 return {center,q:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
}
export function tracker(video,group){
 const detector=new AR.Detector(),image=document.createElement('canvas'),ctx=image.getContext('2d',{willReadFrequently:true});
 const camera=new T.PerspectiveCamera(50,1,.02,150);
 let last=-Infinity,seen=-Infinity,stamp=-1,locked=false;
 function reset(){seen=last=-Infinity;stamp=-1;locked=false}
 function update(now,W,H,scale){
  const w=video.videoWidth,h=video.videoHeight;
  if(!w||!h||video.readyState<2){group.visible=false;return false}
  const factor=Math.max(W/w,H/h),focal=Math.max(w,h)*.83;
  camera.fov=2*Math.atan(H/(2*focal*factor))*180/Math.PI;camera.aspect=W/H;camera.updateProjectionMatrix();
  if(now-last>=42&&video.currentTime!==stamp){
   last=now;stamp=video.currentTime;
   const k=Math.min(1,640/Math.max(w,h)),iw=Math.round(w*k),ih=Math.round(h*k);
   if(image.width!==iw||image.height!==ih){image.width=iw;image.height=ih}
   ctx.drawImage(video,0,0,iw,ih);
   const mark=detector.detect(ctx.getImageData(0,0,iw,ih)).find(m=>m.id===3&&m.hammingDistance<=2);
   const result=mark&&pose(mark.corners,iw,ih,focal*k);
   if(result){
    const blend=now-seen>160?1:.73;
    group.position.lerp(result.center,blend);group.quaternion.slerp(result.q,blend);
    seen=now;
   }
  }
  group.scale.setScalar(1.35*scale);
  locked=now-seen<155;group.visible=locked;return locked;
 }
 return {camera,update,reset}
}