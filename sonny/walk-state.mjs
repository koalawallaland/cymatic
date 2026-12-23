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
