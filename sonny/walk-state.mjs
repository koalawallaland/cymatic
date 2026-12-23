export const STOPS=[{x:0,label:'Ready to go?'},{x:4,label:'Boba is sniffing the flowers.'},{x:10,label:'Time for a little water break.'},{x:17,label:'Boba found his favorite hedge.'},{x:0,label:'Home again! Great walk, Sonny.'}];
export function newWalk(){return {x:0,dog:.85,stop:0,walking:false,pause:0,velocity:0,done:false};}
export function nextWalk(s){if(s.done)return; s.pause=0;s.walking=true;}
export function stepWalk(s,dt){
 if(s.done)return 0;const goal=STOPS[Math.min(s.stop+1,STOPS.length-1)].x;
 const dx=goal-s.x,dir=Math.sign(dx)||1,desired=s.walking?dir*Math.min(1.55,Math.abs(dx)*2.8):0;
 s.velocity+=(desired-s.velocity)*(1-Math.exp(-6*dt)); if(s.walking)s.x+=s.velocity*dt;
 if(s.walking&&Math.abs(goal-s.x)<.09){s.x=goal;s.velocity=0;s.walking=false;s.stop++;s.done=s.stop===STOPS.length-1;s.pause=s.done?0:1;}
 const target=s.x+(s.stop>=3?-1:1)*.85,dogDx=target-s.dog,dv=Math.max(-2.4,Math.min(2.4,dogDx*3));
 s.dog+=dv*dt;return dv;
}

// Real-world positions from WebXR, in metres. The companions have their own positions:
// they ease toward a spot ahead and to either side of the tracked visitor, rather than
// being stuck to a camera plane. Looking around in place leaves both where they are.
export function newFollow(viewer, floor){
 const f={last:{x:viewer.x,z:viewer.z},heading:{x:viewer.fx,z:viewer.fz},floor,sonny:{x:viewer.x,z:viewer.z},boba:{x:viewer.x,z:viewer.z},ready:false,paused:false};
 followStep(f,viewer,0,true);return f;
}
export function followStep(f,v,dt,recenter=false){
 const dx=v.x-f.last.x,dz=v.z-f.last.z,dist=Math.hypot(dx,dz);
 if(recenter||!f.ready||dist>.045){const n=Math.hypot(v.fx,v.fz)||1;f.heading={x:v.fx/n,z:v.fz/n};f.last={x:v.x,z:v.z};}
 const h=f.heading,rx=-h.z,rz=h.x;
 const goal=(side,lead)=>({x:f.last.x+h.x*lead+rx*side,z:f.last.z+h.z*lead+rz*side});
 const move=(p,g,max)=>{const x=g.x-p.x,z=g.z-p.z,d=Math.hypot(x,z);if(!f.ready){p.x=g.x;p.z=g.z;return {x:0,z:0,speed:0};}if(f.paused&&!recenter||d<.06||dt<=0)return{x:0,z:0,speed:0};const step=Math.min(d,max*dt,d*(1-Math.exp(-3.8*dt)));p.x+=x/d*step;p.z+=z/d*step;return{x:x/d*step/dt,z:z/d*step/dt,speed:step/dt};};
 const sonny=move(f.sonny,goal(-.6,2.2),1.65),boba=move(f.boba,goal(.62,2.05),2.1);f.ready=true;return{sonny,boba};
}
