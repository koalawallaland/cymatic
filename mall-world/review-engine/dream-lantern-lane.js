// Fictional microgrid controls. The field is a clue, never a source of power.
export const LANTERN_KEY='mw-lantern-lane-v1';
export const lanternStart=()=>({step:'listen',message:'The main grid is dark. Find the relay signature in the scout recording.'});
export const lanternAvailable=({phase,step,survey})=>phase==='limbo'&&step==='powered'&&survey===true;
export function lanternAction(state,action){
  if(state.step==='listen'&&['110','220','330'].includes(action)){
    if(action!=='220')return {...state,message:action==='110'?'One low note. That is the radio carrier; the relay repeats two higher notes.':'One high note. That is the elevator echo; try the middle frequency twice.'};
    return {step:'isolate',message:'Two middle notes. Relay found. The failed feeder is still connected to Lantern Lane.'};
  }
  if(state.step==='isolate'&&action==='isolate')return {step:'share',message:'Lantern Lane is separate from the failed feeder. Its shared solar battery still has a little charge.'};
  if(state.step==='share'&&action==='share')return {step:'lit',message:'Across the street, somebody turns on a lamp. A note comes back: “We see you.”'};
  return state;
}
export function lanternSaved(storage){
  try{const result=JSON.parse(storage?.getItem(LANTERN_KEY)||'null');return result?.version===1&&result?.restored===true;}catch{return false;}
}
export function mountLanternPanel(host,{storage=null,sound=null,onRestore=()=>{},preview=false}={}){
  const end={step:'lit',message:'Across the street, somebody turns on a lamp. A note comes back: “We see you.”'};
  let state=lanternSaved(storage)?end:lanternStart(), audio=null;
  host.innerHTML=`<style>
  .ll{--ink:#fff2e9;--muted:#dcc9df;--mint:#b9e6ca;font:15px/1.45 system-ui,sans-serif;color:var(--ink);text-align:left}
  .ll p{margin:.7em 0}.ll h2{font:500 clamp(32px,7vw,55px)/1 Georgia,serif;margin:.12em 0 .25em;letter-spacing:-.04em}
  .ll .ll-kicker{color:var(--mint);font:700 11px/1.4 ui-monospace,monospace;letter-spacing:.17em;text-transform:uppercase}
  .ll svg{display:block;width:100%;height:auto;border:1px solid #937598;border-radius:14px;background:#211928;margin:15px 0}
  .ll .ll-window{fill:#252233;transition:fill .75s}.ll .ll-glow{opacity:0;transition:opacity 1.2s}
  .ll[data-step=lit] .ll-window{fill:#ffdf94}.ll[data-step=lit] .ll-glow{opacity:1}
  .ll .ll-readout{display:flex;flex-wrap:wrap;gap:.5em;font:12px/1.5 ui-monospace,monospace;color:var(--muted)}
  .ll .ll-readout span{padding:4px 8px;border:1px solid #735d80;border-radius:7px}
  .ll .ll-heading{color:var(--mint);font-weight:700}.ll .ll-message{min-height:3em;color:var(--ink)}
  .ll button{min-height:44px;border:1px solid #b197be;border-radius:9px;background:#493551;color:var(--ink);padding:8px 13px;font:inherit;cursor:pointer}
  .ll button:focus-visible{outline:3px solid var(--mint);outline-offset:2px}.ll button:hover{background:#62496a}
  .ll .ll-actions{display:flex;flex-wrap:wrap;gap:8px}.ll [hidden]{display:none!important}
  .ll footer{color:var(--muted);font-size:12px;margin-top:14px}
  @media(prefers-reduced-motion:reduce){.ll .ll-window,.ll .ll-glow{transition:none}}
  </style>
  <section class="ll">
  <div class="ll-kicker">Eyes Above / 001 · Balcony station${preview?' · Playable preview':''}</div>
  <h2>Lantern Lane</h2>
  <p>After the quake, your place has backup power. Across the street, every window is still dark.</p>
  <svg viewBox="0 0 600 228" role="img" aria-label="View across Lantern Lane from the balcony">
    <defs><linearGradient id="ll-sky" x2="0" y2="1"><stop stop-color="#292846"/><stop offset="1" stop-color="#906076"/></linearGradient><radialGradient id="ll-warm"><stop stop-color="#ffd396" stop-opacity=".58"/><stop offset="1" stop-color="#ffbd80" stop-opacity="0"/></radialGradient></defs>
    <path fill="url(#ll-sky)" d="M0 0h600v228H0z"/><circle cx="473" cy="42" r="16" fill="#f2d9d4"/>
    <path fill="#4a3c58" d="M0 133h30V98h54v17h41V80h39v36h36V96h48v31h61V78h62v41h28V93h44v35h45V91h50v27h62v110H0z"/>
    <path fill="#222034" d="M43 195V99h139v96m34 0V72h170v123m37 0V109h163v86"/><path fill="#343049" d="M216 91l20-26h148l21 26z"/><path fill="#272e4a" stroke="#504f69" d="M249 68l10-14h40l-8 14zm48 0l9-14h40l-8 14z"/>
    <path fill="#30293e" d="M67 123h30v32H67zm55 0h30v32h-30zm126-13h31v34h-31zm93 0h31v34h-31zm109 20h35v33h-35zm63 0h35v33h-35z"/>
    <ellipse class="ll-glow" cx="307" cy="129" rx="80" ry="57" fill="url(#ll-warm)"/>
    <path class="ll-window" stroke="#756078" stroke-width="2" d="M291 109h34v38h-34z"/><path stroke="#6c5365" stroke-width="2" d="M308 109v38m-17-18h34"/>
    <path fill="#151723" d="M0 188h600v40H0z"/><path stroke="#816679" stroke-width="2" stroke-dasharray="20 17" d="M0 201h600"/><path stroke="#252235" stroke-width="8" d="M0 217h600m-565 0v11m134-11v11m134-11v11m134-11v11m134-11v11"/>
    <path fill="#201d2d" d="M2 226q-5-39 35-62-3 27-19 36 4-10 29-8-9 15-27 20l-6 14z"/>
  </svg>
  <div class="ll-readout"><span>MAIN GRID · OFFLINE</span><span>FIELD MOTIF · 7.83 HZ</span><span data-branch></span></div>
  <p class="ll-heading" data-stage></p><p class="ll-message" data-message role="status"></p>
  <div class="ll-actions" data-show="listen">
    <button data-play>Hear the scout recording</button><button data-ll="110">110 Hz · Low</button><button data-ll="220">220 Hz · Middle</button><button data-ll="330">330 Hz · High</button>
  </div>
  <div class="ll-actions" data-show="isolate"><button data-ll="isolate">Isolate Lantern Lane</button></div>
  <div class="ll-actions" data-show="share"><button data-ll="share">Share the solar reserve</button></div>
  ${preview?'<div class="ll-actions" data-show="lit"><button data-replay>Replay the outage</button></div>':''}
  <footer>Fictional relay interface. The Schumann motif helps you find the signal. Stored solar energy powers the light.</footer>
  </section>`;
  const q=s=>host.querySelector(s), scene=q('.ll'), buttons=[...host.querySelectorAll('[data-show]')];
  function render(){
    scene.dataset.step=state.step;
    q('[data-stage]').textContent={listen:'01 / Match the relay · Scout transcript: two middle notes.',isolate:'02 / Separate the lane from the failed grid.',share:'03 / Give the shared circuit a little light.',lit:'THE BLOCK IS ONLINE'}[state.step];
    q('[data-message]').textContent=state.message;
    q('[data-branch]').textContent=state.step==='lit'?'LANTERN LANE · 1 WINDOW LIT':'LANTERN LANE · DARK';
    q('svg').setAttribute('aria-label',state.step==='lit'?'One amber window is lit across Lantern Lane.':'All windows across Lantern Lane are dark.');
    for(const b of buttons)b.hidden=b.dataset.show!==state.step;
  }
  function play(notes){
    try{
      if(sound){notes.forEach((hz,i)=>sound.tone(hz,sound.now+.04+i*.24,.17,.033,'sine'));return;}
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      audio??=new AC();audio.resume().catch(()=>{});const now=audio.currentTime;
      notes.forEach((hz,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=now+.04+i*.24;o.frequency.value=hz;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.start(t);o.stop(t+.19);});
    }catch{}
  }
  q('[data-play]').onclick=()=>play([220,220]);
  const focusStage=()=>{const b=q('[data-show="'+state.step+'"] button');if(b)b.focus();else{const h=q('[data-stage]');h.tabIndex=-1;h.focus();}};
  for(const b of host.querySelectorAll('[data-ll]'))b.onclick=()=>{
    const old=state.step;state=lanternAction(state,b.dataset.ll);
    if(old==='listen')play([Number(b.dataset.ll)]);
    if(old!=='lit'&&state.step==='lit'){
      try{storage?.setItem(LANTERN_KEY,JSON.stringify({version:1,restored:true}));}catch{}
      play([110,220,330]);onRestore();
    }
    render();if(old!==state.step)focusStage();
  };
  if(preview)q('[data-replay]').onclick=()=>{state=lanternStart();render();focusStage();};
  render();
  return {get restored(){return state.step==='lit';}};
}
