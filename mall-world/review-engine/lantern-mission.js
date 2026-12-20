export const PAD=[119,414];
export const SIGNALS=[
  {x:125,y:130,hz:110,label:'Florist',read:'A single low note. The florist beacon is running on its own cell.'},
  {x:458,y:395,hz:330,label:'Hotel sign',read:'A single high note. The hotel sign is pulling too much from the lane.'},
  {x:535,y:151,hz:220,label:'Lantern Lane relay',read:'Two middle notes. Relay logged. Bring the scout back to the balcony.'}
];
const match=(p,s,r=38)=>Math.hypot(p.x-s.x,p.y-s.y)<r;
export const startLane=()=>({phase:'ready',x:PAD[0],y:PAD[1],charge:100,hz:110,found:false,sign:true,attempt:0,walk:'Boba lifts his head. Across Wilshire, none of the windows answer.'});
export function laneInput(s,a){
  if(a==='launch'&&s.phase==='ready')return {...s,phase:'air',walk:'Scout away. Change bands to compare signals, then follow the strongest peak.'};
  if(a==='recall'&&s.phase==='air')return {...startLane(),walk:'Scout returned. Partial scans aren’t logged. Launch again when you’re ready.'};
  if(a==='restart')return startLane();
  if(s.phase==='air'){
    if([110,220,330].includes(a))return {...s,hz:a,walk:'Listening on '+a+' Hz. Fly toward the stronger arcs.'};
    if(a==='scan'){
      const signal=SIGNALS.find(t=>match(s,t));
      if(!signal)return {...s,walk:'No source in range. Compare bands or fly nearer the signal center.'};
      if(s.hz!==signal.hz)return {...s,walk:'Something is here, but this band is weak. Try another band.'};
      return {...s,found:s.found||signal.hz===220,walk:signal.read};
    }
    if(a==='land'&&Math.hypot(s.x-PAD[0],s.y-PAD[1])<35)return s.found?
      {...s,phase:'board',walk:'Scout docked. The relay’s solar reserve reads 3 bars. Try the lane, or shed the unused hotel sign first.'}:
      {...startLane(),walk:'Scout docked without a relay scan. The recording had two middle notes.'};
  }
  if(s.phase==='board'){
    if(a==='sign')return {...s,sign:!s.sign,walk:s.sign?'Hotel sign is off. Two bars for the homes, with one left in reserve.':'Hotel sign is back on. There isn’t enough reserve to run both branches.'};
    if(a==='send')return s.sign?{...s,attempt:s.attempt+1,walk:'The relay tripped: the sign and homes want five bars, but the reserve has three. Switch off the sign and retry.'}:{...s,phase:'lit',walk:'One amber window opens in the dark. The reply comes over the radio: “We see you.”'};
  }
  return s;
}
export function flyLane(s,dx,dy,dt){
  if(s.phase!=='air'||(!dx&&!dy))return s;
  const k=Math.min(.06,Math.max(0,dt)),len=Math.max(1,Math.hypot(dx,dy));
  const x=Math.max(32,Math.min(602,s.x+dx/len*k*145)),y=Math.max(35,Math.min(463,s.y+dy/len*k*145));
  const charge=s.charge-Math.hypot(x-s.x,y-s.y)*.059;
  return charge<5?{...startLane(),walk:'Reserve low. Scout recalled itself. Pick a shorter route.'}:{...s,x,y,charge};
}
// Follow the band the player selected; never tune or solve the relay board for them.
export function laneAutoDestination(s){
  if(s.phase!=='air')return null;
  return s.found?{x:PAD[0],y:PAD[1]}:SIGNALS.find(t=>t.hz===s.hz)??null;
}
const strength=s=>Math.max(0,1-Math.hypot(s.x-SIGNALS.find(t=>t.hz===s.hz).x,s.y-SIGNALS.find(t=>t.hz===s.hz).y)/590);

export function mountLaneMission(host,{onFinish=()=>{}, restored=false}={}){
  let s=restored?{...startLane(),phase:'lit',sign:false,walk:'There’s still a lamp in the window. “We see you.”'}:startLane(), audio=null, raf=0, last=0, dirty=true, waypoint=null, auto=false;
  const keys=new Set(), touches=new Map();
  host.classList.add('lane-stage');
  host.innerHTML=`<style>
  .lane-stage{--mint:#b9eacd;--lilac:#d2bae4;--dim:#c7b7d2;--gold:#ffe1a1;color:#f9eef6;font:14px/1.45 system-ui,sans-serif}
  .lane-stage *{box-sizing:border-box}.lane-stage [hidden]{display:none!important}
  .lane-stage canvas{position:static;inset:auto;width:100%;height:auto;display:block;background:#251e3c;border:1px solid #9a7dac;border-radius:14px}
  .lane-stage h2{margin:.12em 0 .29em;font:500 clamp(33px,6vw,54px)/1 Georgia,serif;letter-spacing:-.035em}
  .lane-stage h3{margin:0 0 7px;font-size:16px}.lane-stage p{margin:0 0 9px}
  .lane-stage .lane-code{letter-spacing:.14em;text-transform:uppercase;color:var(--mint);font:700 11px/1.5 ui-monospace,monospace;letter-spacing:.14em}
  .lane-stage .lane-viewport{position:relative}.lane-stage .lane-overlay{position:absolute;top:9px;left:9px;color:#f0dbff;background:#151122e8;border:1px solid #785f8e;border-radius:6px;padding:3px 6px;font:10px/1.4 ui-monospace,monospace;pointer-events:none}
  .lane-stage button{min-height:43px;cursor:pointer;padding:7px 11px;border:1px solid #a185b6;color:#fff1fa;background:#47334f;border-radius:8px;font:inherit}
  .lane-stage button:hover{background:#5e4568}.lane-stage button:focus-visible{outline:3px solid var(--mint);outline-offset:2px}
  .lane-stage button[disabled]{opacity:.55;cursor:default}.lane-stage button[aria-pressed=true],.lane-stage .lane-main{background:#253a33;border-color:#9acaad;color:#e8ffee}
  .lane-stage .lane-status{padding:9px 11px;margin:9px 0;border-left:2px solid #b6d8bd;background:#2e233b;min-height:53px}
  .lane-stage .lane-console{display:grid;gap:8px;grid-template-columns:auto 1fr}
  .lane-stage .lane-pad{display:grid;grid-template-columns:repeat(3,43px);grid-template-rows:repeat(2,44px);gap:3px;align-self:end}
  .lane-stage .lane-pad button{padding:0;touch-action:none;font-size:18px}.lane-stage .lane-pad [data-move=n]{grid-column:2}.lane-stage .lane-pad [data-move=w]{grid-row:2;grid-column:1}.lane-stage .lane-pad [data-move=s]{grid-row:2;grid-column:2}.lane-stage .lane-pad [data-move=e]{grid-row:2;grid-column:3}
  .lane-stage .lane-buttons{display:flex;flex-wrap:wrap;gap:5px}.lane-stage .lane-bands button{min-width:47px;padding:5px}
  .lane-stage .lane-buttons+.lane-buttons{margin-top:5px}.lane-stage .lane-readings{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0;color:var(--dim);font:11px/1.45 ui-monospace,monospace}
  .lane-stage .lane-readings span{border:1px solid #776084;border-radius:5px;padding:3px 5px}.lane-stage .lane-note{font-size:12px;color:var(--dim);margin-top:7px}
  .lane-stage .lane-load{display:grid;grid-template-columns:1fr auto;gap:6px 13px;background:#2b2137;border:1px solid #705680;border-radius:9px;padding:10px;margin:8px 0}
  @media(max-width:425px){.lane-stage{font-size:13px}.lane-stage .lane-console{grid-template-columns:1fr}.lane-stage .lane-pad{grid-row:2;justify-self:center}.lane-stage .lane-buttons{justify-content:center}}
  </style>
  <div class="lane-code">Mall World · Eyes Above / 001</div><h2>Lantern Lane</h2>
  <div class="lane-viewport"><canvas width="900" height="560" role="img" aria-label="Isometric view of dark buildings on Lantern Lane"></canvas><span class="lane-overlay" data-camera>BALCONY / WILSHIRE</span></div>
  <div class="lane-readings"><span>GRID · DOWN</span><span data-battery>SCOUT · 100%</span><span data-signal hidden></span><span data-auto-note hidden>AUTO-FLY</span></div>
  <p class="lane-status" role="status" data-copy></p>
  <section data-only="ready"><div class="lane-buttons"><button class="lane-main" data-action="launch">Launch from the balcony</button><button data-action="auto" aria-pressed="false">Auto-fly</button><button data-action="listen">Hear scout recording</button></div><p class="lane-note">Tag the relay matching the recording, then fly the scout home. The recording has two middle notes.</p></section>
  <section data-only="air" class="lane-console">
    <div class="lane-pad" aria-label="Steer the scout"><button data-move="n" aria-label="Fly north">↑</button><button data-move="w" aria-label="Fly west">←</button><button data-move="s" aria-label="Fly south">↓</button><button data-move="e" aria-label="Fly east">→</button></div>
    <div><div class="lane-buttons lane-bands" aria-label="Radio bands"><button data-action="110">110 Hz</button><button data-action="220">220 Hz</button><button data-action="330">330 Hz</button></div><div class="lane-buttons"><button class="lane-main" data-action="scan">Scan</button><button data-action="land">Land</button><button data-action="recall">Recall</button><button data-action="auto" aria-pressed="false">Auto-fly</button></div><p class="lane-note">Tap the map or hold arrows / WASD to steer. Auto-fly follows your selected band; choose a band and scan yourself.</p></div>
  </section>
  <section data-only="board"><h3>Lantern Lane · relay board</h3><div class="lane-load"><span>Shared solar reserve</span><strong>3 bars</strong><span>Homes · essential circuit</span><strong>2 bars</strong><span>Unused hotel sign</span><strong data-sign>3 bars</strong><span>Total load</span><strong data-draw>5 / 3</strong></div><div class="lane-buttons"><button data-action="sign" aria-pressed="true">Switch off hotel sign</button><button class="lane-main" data-action="send">Bring the lane online</button></div></section>
  <section data-only="lit"><h3>One window online</h3><p>Lantern Lane has limited backup. The main grid is still down.</p><button data-action="restart">Replay the outage</button></section>
  <p class="lane-note">Fictional flight and grid. The Schumann-inspired radio motif locates the relay. The shared battery powers the window.</p>`;
  const q=x=>host.querySelector(x), cn=q('canvas'), g=cn.getContext('2d'), chunks=[...host.querySelectorAll('[data-only]')];
  const iso=(x,y,z=0)=>[410+x*.63-y*.70,50+x*.39+y*.42-z];
  function poly(pts,fill,stroke){
    g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke();}
  }
  const floor=(x,y,w,h,c)=>poly([iso(x,y),iso(x+w,y),iso(x+w,y+h),iso(x,y+h)],c);
  const roofs=['#58435e','#5e4a63','#4b4167','#71506b','#47425a'];
  const rows=[];
  for(let j=0;j<6;j++)for(let i=0;i<8;i++){
    const x=33+i*74,y=43+j*72;
    if(Math.abs(y-145)<41||Math.abs(y-398)<31||Math.abs(x-313)<55)continue;
    if(Math.hypot(x-119,y-414)<70)continue;
    rows.push([x,y,42+(i*13+j*7)%18,37+(i*7+j*11)%17,23+(i*29+j*19)%53,(i+j*3)%5]);
  }
  rows.push([486,182,79,51,47,3]);rows.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
  function building([x,y,w,d,h,k]){
    const a=iso(x,y,h),b=iso(x+w,y,h),c=iso(x+w,y+d,h),e=iso(x,y+d,h);
    poly([iso(x,y+d),iso(x+w,y+d),c,e],'#31263d','#292334');
    poly([iso(x+w,y),iso(x+w,y+d),c,b],'#3f2f49','#2d263a');
    poly([a,b,c,e],roofs[k],'#9580a1');
    const neighbor=x===486, on=neighbor&&s.phase==='lit';
    for(let i=13;i<w-5;i+=15)for(let j=14;j<h-5;j+=16){
      const lit=on&&i===28&&j===30,p=iso(x+i,y+d+.05,j);
      if(lit){
        const glow=g.createRadialGradient(p[0],p[1],0,p[0],p[1],34);glow.addColorStop(0,'#ffbd74aa');glow.addColorStop(1,'#ffbd7400');g.fillStyle=glow;g.fillRect(p[0]-35,p[1]-35,70,70);
      }
      poly([iso(x+i,y+d+.06,j),iso(x+i+8,y+d+.06,j),iso(x+i+8,y+d+.06,j-10),iso(x+i,y+d+.06,j-10)],lit?'#ffda8b':'#211c31');
    }
    if(x===486||k===3){
      for(let i=4;i<36;i+=14)poly([iso(x+i,y+7,h+.4),iso(x+i+11,y+7,h+.4),iso(x+i+11,y+24,h+.4),iso(x+i,y+24,h+.4)],'#283957','#7c8ba7');
    }
  }
  function strip(text,x,y,c='#ded4f3'){
    g.font='700 13px monospace';const w=g.measureText(text).width+15;g.fillStyle='#171324e8';g.fillRect(x-5,y-15,w,21);g.fillStyle=c;g.fillText(text,x+2,y);
  }
  function ring(x,y,r,c){
    const p=iso(x,y);g.beginPath();g.ellipse(...p,r,r*.55,0,0,2*Math.PI);g.strokeStyle=c;g.lineWidth=2;g.stroke();
  }
  function draw(){
    const sky=g.createLinearGradient(0,0,0,555);sky.addColorStop(0,'#22223e');sky.addColorStop(.56,'#55405f');sky.addColorStop(1,'#1d2335');g.fillStyle=sky;g.fillRect(0,0,900,560);
    g.fillStyle='#e8ced4';g.beginPath();g.arc(760,84,22,0,7);g.fill();
    g.fillStyle='#dbb7ce88';for(let i=0;i<43;i++)g.fillRect((i*149)%900,(i*53)%175,1+(i%2),1);
    floor(11,20,617,465,'#44354d');floor(20,114,602,76,'#212134');floor(20,365,602,67,'#252438');floor(269,20,87,465,'#27273b');
    for(let x=28;x<618;x+=30){floor(x,150,16,1.4,'#7f6985');floor(x,396,16,1.4,'#70607d');}
    for(let y=26;y<475;y+=30)floor(311,y,1.4,15,'#716783');
    rows.forEach(building);
    const hd=iso(...PAD);
    ring(...PAD,23,'#ebbbe2');ring(...PAD,31,'#b588aa');strip('BALCONY',hd[0]-44,hd[1]+38,'#ffcae8');
    if(s.phase==='air'){
      const hint=SIGNALS.find(o=>o.hz===s.hz);
      for(const r of [20,38,57])ring(hint.x,hint.y,r,s.found&&s.hz===220?'#b6f0ce':'#ad9bbab8');
      const sp=iso(hint.x,hint.y);strip(s.found&&s.hz===220?'RELAY LOGGED':s.hz+' Hz',sp[0]-22,sp[1]-23,s.found?'#b6f0ce':'#eecdef');
      if(waypoint)ring(waypoint.x,waypoint.y,10,'#dcbded');
      const [x,y]=iso(s.x,s.y,14);
      ring(s.x,s.y,11,'#e6f1d0');g.fillStyle='#d0f7d7';g.beginPath();g.arc(x,y,7,0,7);g.fill();
      g.strokeStyle='#c6f4d7';g.lineWidth=2;g.strokeRect(x-10,y-4,20,8);
    }
    if(s.phase==='lit'){const [x,y]=iso(514,236,45);strip('ONE WINDOW · ONLINE',x+45,y-8,'#ffde9d');}
  }
  function play(notes){
    try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio??=new A();audio.resume().catch(()=>{});
      notes.forEach((hz,i)=>{const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+.035+i*.23;o.frequency.value=hz;o.connect(v);v.connect(audio.destination);v.gain.setValueAtTime(.001,t);v.gain.exponentialRampToValueAtTime(.095,t+.035);v.gain.exponentialRampToValueAtTime(.001,t+.165);o.start(t);o.stop(t+.18);});
    }catch{}
  }
  function paintAuto(){
    q('[data-auto-note]').hidden=!auto;
    for(const b of host.querySelectorAll('[data-action=auto]')){
      const label=auto?'Stop auto-fly':'Auto-fly';
      if(b.textContent!==label)b.textContent=label;
      b.setAttribute('aria-pressed',String(auto));
    }
  }
  function stopAuto(){if(auto){auto=false;waypoint=null;paintAuto();}}
  function toggleAuto(){
    if(auto){stopAuto();return;}
    if(s.phase==='ready')act('launch');
    if(s.phase!=='air')return;
    auto=true;waypoint=null;keys.clear();touches.clear();paintAuto();
    q('[data-only=air] [data-action=auto]').focus({preventScroll:true});
  }
  function render(){
    paintAuto();
    q('[data-copy]').textContent=s.walk;
    for(const chunk of chunks)chunk.hidden=chunk.dataset.only!==s.phase;
    q('[data-camera]').textContent={ready:'BALCONY / WILSHIRE',air:'EYES ABOVE / SCOUT CAM',board:'BALCONY / RELAY LINK',lit:'BALCONY / LANTERN LANE'}[s.phase];
    q('[data-sign]').textContent=s.sign?'3 bars':'Off';
    q('[data-draw]').textContent=(s.sign?5:2)+' / 3';
    q('[data-action="sign"]').textContent=s.sign?'Switch off hotel sign':'Restore hotel sign';
    q('[data-action="sign"]').setAttribute('aria-pressed',s.sign);
    for(const hz of [110,220,330])q('[data-action="'+hz+'"]').setAttribute('aria-pressed',hz===s.hz);
    q('[data-signal]').hidden=s.phase!=='air';
    if(s.phase==='lit')cn.setAttribute('aria-label','One amber window is lit across Lantern Lane');
    else cn.setAttribute('aria-label','Isometric view of dark buildings on Lantern Lane');
    draw();dirty=true;
  }
  function act(a){
    if(a==='auto'){toggleAuto();return;}
    if(a==='listen'){play([220,220]);return;}
    if(!isNaN(Number(a))){a=Number(a);play([a]);}
    const prior=s.phase;s=laneInput(s,a);
    if(a==='scan'&&s.found)play([220,220]);
    if(prior!==s.phase&&s.phase==='lit'){play([110,220,330]);onFinish();}
    if(prior!==s.phase){stopAuto();keys.clear();touches.clear();waypoint=null;}
    render();
    if(prior!==s.phase)q('[data-only="'+s.phase+'"] button')?.focus({preventScroll:true});
  }
  for(const b of host.querySelectorAll('[data-action]'))b.onclick=()=>act(b.dataset.action);
  const directions={ArrowUp:'n',w:'n',ArrowDown:'s',s:'s',ArrowLeft:'w',a:'w',ArrowRight:'e',d:'e'};
  function keyDown(e){
    if(s.phase!=='air'||e.altKey||e.metaKey||e.ctrlKey)return;
    const k=e.key.length===1?e.key.toLowerCase():e.key;
    if(directions[k]){e.preventDefault();e.stopPropagation();stopAuto();keys.add(k);waypoint=null;}
    if(k===' '||k==='l'){e.preventDefault();e.stopPropagation();if(!e.repeat)act(k===' '?'scan':'land');}
  }
  const keyUp=e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key), clear=()=>{stopAuto();keys.clear();touches.clear();};
  // Scope play controls to the mission. The containing game never acquires these keys.
  host.addEventListener('keydown',keyDown);
  host.addEventListener('keyup',keyUp);
  const leave=e=>{if(!host.contains(e.relatedTarget))clear();};
  host.addEventListener('focusout',leave);
  window.addEventListener('blur',clear);
  const visibility=()=>{if(document.hidden)clear();};
  document.addEventListener('visibilitychange',visibility);
  cn.onclick=e=>{
    if(s.phase!=='air')return;
    stopAuto();
    const r=cn.getBoundingClientRect(), a=(e.clientX-r.left)*900/r.width-410, b=(e.clientY-r.top)*560/r.height-50, det=.63*.42+.70*.39;
    waypoint={x:Math.max(32,Math.min(602,(.42*a+.70*b)/det)),y:Math.max(35,Math.min(463,(.63*b-.39*a)/det))};
    dirty=true;
  };
  for(const b of host.querySelectorAll('[data-move]')){
    const end=e=>touches.delete(e.pointerId);
    b.onpointerdown=e=>{e.preventDefault();stopAuto();b.focus({preventScroll:true});b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.move);waypoint=null;};
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=end;
    b.onclick=e=>{if(e.detail===0&&s.phase==='air'){stopAuto();const d=b.dataset.move;s=flyLane(s,+(d==='e')-+(d==='w'),+(d==='s')-+(d==='n'),.06);dirty=true;}};
  }
  function tick(t){
    const dt=(t-(last||t))/1000;last=t;
    if(s.phase==='air'){
      const dirs=new Set([...keys].map(k=>directions[k]).concat([...touches.values()]));
      let dx=+dirs.has('e')-+dirs.has('w'),dy=+dirs.has('s')-+dirs.has('n');
      const target=auto?laneAutoDestination(s):waypoint;
      if(!dirs.size&&target){
        dx=target.x-s.x;dy=target.y-s.y;const d=Math.hypot(dx,dy);
        if(d<3){
          if(!auto){waypoint=null;dirty=true;}
          else if(s.found){act('land');}
          dx=dy=0;
        }
        else {const m=Math.max(d,Math.min(.06,dt)*145);dx/=m;dy/=m;}
      }
      const previous=s.phase,next=flyLane(s,dx,dy,dt);
      if(next!==s){s=next;dirty=true;}
      if(s.phase!==previous){clear();waypoint=null;render();q('[data-action="launch"]').focus({preventScroll:true});}
    }
    if(dirty){
      q('[data-battery]').textContent='SCOUT · '+Math.ceil(s.charge)+'%';
      q('[data-signal]').textContent=s.hz+' HZ · '+Math.round(strength(s)*100)+'% SIGNAL'+(s.found?' · RELAY LOGGED':'');
      q('[data-action="land"]').disabled=Math.hypot(s.x-PAD[0],s.y-PAD[1])>=35;
      draw();dirty=false;
    }
    raf=requestAnimationFrame(tick);
  }
  render();raf=requestAnimationFrame(tick);
  return {destroy(){cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',clear);host.removeEventListener('keydown',keyDown);host.removeEventListener('keyup',keyUp);host.removeEventListener('focusout',leave);audio?.close().catch(()=>{});}};
}
