// Use the original four controllers with private frames. Never run the shared-save
// test harness here. Its directions and QA prompts aren't things KT witnessed.
export async function perform(id,win,alive,report){
 const {SCENES}=await import('../../mall-world/haru-plays.js?v=haru16');
 const scene=SCENES[id],start=performance.now(),listeners=new Set();
 const check=()=>{if(!alive())throw Error('Stopped')};
 const ran=()=>(performance.now()-start)/1000;
 const sleep=async seconds=>{await new Promise(r=>setTimeout(r,seconds*1000));check()};
 check();
 await scene.play({
  win,$:s=>win.document.querySelector(s),ran,sleep,
  async until(f,seconds){
   const end=ran()+seconds;
   while(ran()<end){check();let value;try{value=f()}catch{}if(value)return value;await sleep(.12)}
   throw Error('Scene did not respond')
  },
  onWords(f){listeners.add(f);return ()=>listeners.delete(f)},
  cue(){setTimeout(()=>{if(alive())for(const hear of listeners)hear('flash')},280);return {sent:true}},
  async ask(){await sleep(1.2);return null},
  check(i,ok){if(ok&&alive()&&scene.checks[i])report(scene.checks[i])},
  slow:()=>1.5,tell(){},once(){},beat(){},face(){},rule(){},helped(){}
 })
}
