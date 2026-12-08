// Opt-in hold-forward accessibility control. The regular Player still owns
// direction, speed, surfaces, collisions, and all interactions.
const MOVE=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space']);
const WALK=Object.freeze({forward:1,side:0});
const motion=(stick)=>stick&&Math.hypot(stick.forward,stick.side)>.12;
export function mountAutoWalk({player,canWalk}){
 let walking=false, stoppedFor=0,lastX=0,lastZ=0;
 const button=document.createElement('button');
 button.id='auto-walk';button.type='button';button.hidden=true;
 button.title='Auto-walk (Y). Look to steer. Move or jump to stop.';
 button.setAttribute('aria-keyshortcuts','Y');
 const style=document.createElement('style');
 style.textContent=`
 #auto-walk{position:fixed;z-index:12;right:max(12px,env(safe-area-inset-right));bottom:calc(max(20px,env(safe-area-inset-bottom)) + 65px);max-width:42vw;min-height:44px;padding:7px 12px;border:1px solid #d7a8cc;border-radius:10px;background:#261b32ed;color:#fff2fa;font:650 14px system-ui;cursor:pointer}
 #auto-walk[hidden],body.mw-flight #auto-walk{display:none!important}
 #auto-walk[aria-pressed="true"]{background:#f2c7e2;color:#23152d}
 #auto-walk:focus-visible{outline:3px solid #fff0aa;outline-offset:3px}
 @media(pointer:coarse){#auto-walk{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 172px)}}
 `;
 document.head.append(style);document.body.append(button);
 const allowed=()=>player.locked&&!player.frozen&&!player.seat&&!document.hidden&&document.activeElement?.tagName!=='SELECT'&&canWalk();
 const realMove=()=>motion(player.touchInput)||motion(player.padInput)||[...MOVE].some(k=>player.keys.has(k));
 function show(){
   button.hidden=!allowed();
   const state=String(walking);
   if(button.getAttribute('aria-pressed')!==state){
     button.setAttribute('aria-pressed',state);
     button.textContent=walking?'Stop auto-walk':'Auto-walk';
   }
 }
 function stop(){
   if(walking){walking=false;stoppedFor=0;player.vel.x=player.vel.z=0;}
   show();
 }
 function toggle(){
   if(walking){stop();return false;}
   if(!allowed()||realMove())return false;
   walking=true;stoppedFor=0;lastX=player.pos.x;lastZ=player.pos.z;show();return true;
 }
 button.addEventListener('click',e=>{toggle();if(e.detail>0)button.blur();});button.addEventListener('pointerdown',e=>e.stopPropagation());
 addEventListener('keydown',e=>{
   if(e.code==='KeyY'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.target.matches?.('input,textarea,select,button,[contenteditable]')&&allowed()){
     e.preventDefault();toggle();
   } else if(walking&&(MOVE.has(e.code)||e.code==='Escape'))stop();
 },true);
 addEventListener('blur',stop);addEventListener('pagehide',stop);
 addEventListener('mallworld:sit',stop);
 document.getElementById('move')?.addEventListener('pointerdown',stop);
 function step(dt,pace,move){
   if(walking&&(!allowed()||realMove()||Math.hypot(player.pos.x-lastX,player.pos.z-lastZ)>1.8))stop();
   if(move){
     if(!walking){player.update(dt,pace);}
     else{
       const {x,z}=player.pos, touch=player.touchInput;
       // This input exists only during the normal collision-aware player step.
       player.touchInput=WALK;
       try{player.update(dt,pace);}finally{player.touchInput=touch;}
       const distance=Math.hypot(player.pos.x-x,player.pos.z-z);lastX=player.pos.x;lastZ=player.pos.z;
       stoppedFor=distance<dt*.22?stoppedFor+dt:0;
       if(stoppedFor>.55)stop();
     }
   }
   show();
 }
 show();return {step,stop,toggle,get active(){return walking;}};
}
