// Opt-in Auto-walk. Where the game knows the next thing (the morning, Boba's walk, the quiet path through limbo:
// auto-walk-route.js), it walks KT there on its own path round the furniture and stops for her to press Use; it stays on
// through doors, chairs and the lift until she moves or stops it. Anywhere else it is Astra's hold-forward: look to steer.
// The regular Player still owns speed, surfaces, collisions, and all interactions.
import {findPath,clearLine} from './auto-walk-path.js?v=guide1';
const MOVE=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space']);
const WALK=Object.freeze({forward:1,side:0}),IDLE=Object.freeze({forward:0,side:0});
const motion=(stick)=>stick&&Math.hypot(stick.forward,stick.side)>.12;
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function mountAutoWalk({player,canWalk,world=null,route=()=>null}){
 let walking=false,guided=false,stoppedFor=0,lastX=0,lastZ=0,path=null,goal=null,fails=0,here='';
 const button=document.createElement('button');
 button.id='auto-walk';button.type='button';button.hidden=true;
 button.title='Auto-walk (Y). Walks you to the next thing, or look to steer. Move or jump to stop.';
 button.setAttribute('aria-keyshortcuts','Y');
 const style=document.createElement('style');
 style.textContent=`
 #auto-walk{position:fixed;z-index:12;right:max(12px,env(safe-area-inset-right));bottom:calc(max(20px,env(safe-area-inset-bottom)) + 65px);max-width:42vw;min-height:44px;padding:7px 12px;border:1px solid #d7a8cc;border-radius:10px;background:#261b32ed;color:#fff2fa;font:650 14px system-ui;white-space:nowrap;cursor:pointer}
 #auto-walk[hidden],body.mw-flight #auto-walk{display:none!important}
 #auto-walk[aria-pressed="true"]{background:#f2c7e2;color:#23152d}
 #auto-walk:focus-visible{outline:3px solid #fff0aa;outline-offset:3px}
 @media(pointer:coarse){#auto-walk{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 236px)}}   /* above View · eyes */
 `;
 document.head.append(style);document.body.append(button);
 const allowed=()=>player.locked&&!player.frozen&&!player.seat&&!document.hidden&&document.activeElement?.tagName!=='SELECT'&&canWalk();
 const realMove=()=>motion(player.touchInput)||motion(player.padInput)||[...MOVE].some(k=>player.keys.has(k));
 const target=()=>{try{return route()}catch{return null}};
 function show(){
   button.hidden=!allowed();
   const state=String(walking),text=walking?'Stop auto-walk':'Auto-walk',where=guided?(here?'Here: '+here:'Walking to '+(target()?.label??'the next thing')):'';
   if(button.dataset.where!==where){button.dataset.where=where;button.setAttribute('aria-label',where?text+'. '+where:text);}
   if(button.getAttribute('aria-pressed')!==state)button.setAttribute('aria-pressed',state);
   if(button.textContent!==text)button.textContent=text;
 }
 function stop(){
   if(walking){walking=false;guided=false;path=null;goal=null;stoppedFor=0;player.vel.x=player.vel.z=0;}
   show();
 }
 function toggle(){
   if(walking){stop();return false;}
   if(!allowed()||realMove())return false;
   walking=true;guided=!!target();fails=0;path=null;stoppedFor=0;lastX=player.pos.x;lastZ=player.pos.z;show();return true;
 }
 button.addEventListener('click',e=>{toggle();if(e.detail>0)button.blur();});button.addEventListener('pointerdown',e=>e.stopPropagation());
 addEventListener('keydown',e=>{
   if(e.code==='KeyY'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.target.matches?.('input,textarea,select,button,[contenteditable]')&&allowed()){
     e.preventDefault();toggle();
   } else if(walking&&(MOVE.has(e.code)||e.code==='Escape'))stop();
 },true);
 addEventListener('blur',stop);addEventListener('pagehide',stop);
 addEventListener('mallworld:sit',()=>{if(!guided)stop();});                  // guided: sit down, do the desk, carry on
 document.getElementById('move')?.addEventListener('pointerdown',stop);
 // One frame of steering toward the goal: plan round the colliders, turn toward the next waypoint, walk when facing it.
 function steer(dt,t){
   const p=player.pos;
   if(Math.hypot(t.x-p.x,t.z-p.z)<=t.r){path=null;here=t.label;return IDLE;}
   here='';
   if(!path||!goal||goal.x!==t.x||goal.z!==t.z){
     goal=t;const cs=world?.colliders||[];
     path=clearLine(cs,[p.x,p.z],[t.x,t.z],.42)?[[t.x,t.z]]:(findPath(cs,[p.x,p.z],[t.x,t.z])||[[t.x,t.z]]);
   }
   while(path.length>1&&Math.hypot(path[0][0]-p.x,path[0][1]-p.z)<.35)path.shift();
   const [wx,wz]=path[0],err=turn(player.yaw,Math.atan2(-(wx-p.x),-(wz-p.z)));
   player.yaw+=err*Math.min(1,dt*5);player.pitch*=1-Math.min(1,dt*2);
   const a=Math.abs(err);return {forward:a<.5?1:a<1.2?.45:.12,side:0};
 }
 function step(dt,pace,move){
   if(walking&&realMove())stop();
   if(walking&&!guided&&(!allowed()||Math.hypot(player.pos.x-lastX,player.pos.z-lastZ)>1.8))stop();
   if(walking&&guided&&Math.hypot(player.pos.x-lastX,player.pos.z-lastZ)>1.8){path=null;fails=0;lastX=player.pos.x;lastZ=player.pos.z;}   // a door or the lift: plan again from here
   if(move){
     const t=walking&&guided&&allowed()?target():null;
     if(!walking||(guided&&!t)||(guided&&!allowed())){player.update(dt,pace);if(guided)here='';}
     else{
       const {x,z}=player.pos, touch=player.touchInput, input=guided?steer(dt,t):WALK;
       // This input exists only during the normal collision-aware player step.
       player.touchInput=input;
       try{player.update(dt,pace);}finally{player.touchInput=touch;}
       const distance=Math.hypot(player.pos.x-x,player.pos.z-z);lastX=player.pos.x;lastZ=player.pos.z;
       stoppedFor=input.forward>.9&&distance<dt*.22?stoppedFor+dt:0;
       if(stoppedFor>.55){if(guided&&++fails<4){path=null;stoppedFor=0;}else stop();}
     }
   }
   show();
 }
 show();return {step,stop,toggle,get active(){return walking;},get guided(){return guided;},get heading(){return guided?(target()?.label??''):'';}};
}
