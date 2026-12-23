// Plays Sonny's recorded lines and listens to them, so her mouth can follow.
const key=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^(s.charCodeAt(i)&255),16777619);return(h>>>0).toString(16).padStart(8,'0')};
export function createVoice(){
 let ac,an,td,fd,src=null,done=null,fake=0,on=true,speaking=false;const packs={},bufs=new Map,names=['talk','play','learn','num'];
 const load=n=>packs[n]??=fetch(`./voice-${n}.json?v=2`).then(r=>r.ok?r.json():{}).catch(()=>({}));
 const unlock=()=>{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();an=ac.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=.3;an.connect(ac.destination);td=new Float32Array(1024);fd=new Uint8Array(512)}return ac.resume()};
 async function clip(text){const k=key(text);if(bufs.has(k))return bufs.get(k);for(const n of names){const p=await load(n);if(p[k]){const b=Uint8Array.from(atob(p[k]),c=>c.charCodeAt(0)).buffer,d=await new Promise((y,e)=>ac.decodeAudioData(b,y,e));bufs.set(k,d);if(bufs.size>24)bufs.delete(bufs.keys().next().value);return d}}return null}
 function stop(){speaking=false;fake=0;try{src?.stop()}catch{}src=null;try{speechSynthesis.cancel()}catch{}const d=done;done=null;d?.()}
 const quiet=(text,res)=>{fake=1;const t=setTimeout(()=>{if(done===d)stop()},900+text.length*58),d=()=>{clearTimeout(t);res()};done=d};
 let run=0;
 return{unlock,load,stop,get speaking(){return speaking},get on(){return on},set on(v){on=v;if(!v)stop()},
  async say(text){stop();const me=++run;speaking=true;let b=null;if(on&&ac)b=await clip(text).catch(()=>null);if(me!==run)return false;
   await new Promise(res=>{if(b){src=ac.createBufferSource();src.buffer=b;src.connect(an);const q=src;src.onended=()=>{if(src===q&&done===res){done=null;src=null;speaking=false;res()}};done=res;src.start()}
    else if(on&&window.speechSynthesis){fake=1;const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.pitch=1.35;u.rate=1;const v=speechSynthesis.getVoices().filter(v=>/^en/.test(v.lang)&&v.localService);if(!v.length&&speechSynthesis.getVoices().length){quiet(text,res);return}u.voice=v.find(v=>/samantha|ava|zoe|allison|jenny|aria/i.test(v.name))||v[0]||null;const t=setTimeout(()=>{if(done===d)stop()},2500+text.length*110),d=()=>{clearTimeout(t);res()};done=d;u.onend=u.onerror=()=>{if(done===d)stop()};speechSynthesis.speak(u)}
    else quiet(text,res)});
   if(me===run){speaking=false;fake=0}return me===run},
  heard(t){if(!speaking)return[0,0];if(fake)return[Math.max(0,.45+.4*Math.sin(t*17)+.2*Math.sin(t*7.3)),.5+.5*Math.sin(t*5)];if(!src)return[0,0];
   an.getFloatTimeDomainData(td);let s=0;for(const x of td)s+=x*x;const r=Math.sqrt(s/td.length);an.getByteFrequencyData(fd);const b=ac.sampleRate/1024,q=(a,z)=>{let v=0;for(let i=a/b|0;i<z/b;i++)v+=fd[i];return v/((z-a)/b)};return[Math.min(1,Math.max(0,r*7.5-.06)),Math.min(1,Math.max(0,1.15-q(1600,3400)/Math.max(q(250,900),1)*1.5))]}}}
