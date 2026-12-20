import {FIFTHS,NOTES,noteColor,noteHz,pairInfo,toggleNote,LESSONS} from './prism.js?v=prism1';
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const btn=(label,fn,cls='')=>{const x=el('button',cls,label);x.type='button';x.onclick=fn;return x;};
const svg=(tag,attrs,parent)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(parent)parent.append(n);return n;};
const xy=i=>({x:100+76*Math.sin(i*Math.PI/6),y:100-76*Math.cos(i*Math.PI/6)});
// Embed the existing first-party software instrument: no duplicate synth or
// external hardware. The frame shares the actual FM-1 worklet and presets.
export function attachFM1(root,onHeld=()=>{}){
 const frame=el('iframe','zv-fm1');frame.title='Built-in FM-1 synthesizer · playable keyboard';
 frame.src=new URL('../fm1/?embed=prism&v=fmprism1',import.meta.url).href;frame.setAttribute('allow','autoplay');
 let api=null,observer=null,disposed=false;
 frame.addEventListener('load',()=>{
  if(disposed)return;
  try{
   api=frame.contentWindow.FM1Prism;
   if(!api)return;
   api.listen(onHeld);
   const main=frame.contentDocument.querySelector('main');
   const resize=()=>{if(!disposed&&main)frame.style.height=Math.ceil(main.getBoundingClientRect().height+4)+'px';};
   resize();if(typeof ResizeObserver==='function'&&main){observer=new ResizeObserver(resize);observer.observe(main);}
  }catch{api=null;}
 });
 root.append(frame);
 const stop=()=>api?.stop();
 const hidden=()=>{if(document.hidden)stop();};document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',stop);
 return {async play(notes,arpeggio=false){if(disposed||!api)return false;return api.play(notes,arpeggio);},stop,
  dispose(){if(disposed)return;disposed=true;stop();api?.listen(null);observer?.disconnect();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',stop);frame.remove();api=null;}
 };
}
// A glass studies illustration rendered as facets and colored internal light paths.
function prismArt(parent){
 const s=svg('svg',{viewBox:'0 0 480 250','aria-hidden':'true',class:'zv-prism-glass'},parent);
 const defs=svg('defs',{},s);const g=svg('radialGradient',{id:'prism-halo'},defs);svg('stop',{offset:0,'stop-color':'#9b77cc','stop-opacity':.3},g);svg('stop',{offset:1,'stop-color':'#17172b','stop-opacity':0},g);
 const gl=svg('filter',{id:'prism-glow',x:'-50%',y:'-50%',width:'200%',height:'200%'},defs);svg('feGaussianBlur',{stdDeviation:'2.4'},gl);
 svg('ellipse',{cx:240,cy:130,rx:230,ry:145,fill:'url(#prism-halo)'},s);
 svg('ellipse',{cx:244,cy:222,rx:188,ry:20,fill:'#151222',stroke:'#b9acd4','stroke-opacity':.25},s);
 const pieces=[];
 for(const [i,[x,y,h,w,tilt]] of [[0,[117,216,141,57,-12]],[1,[203,220,184,66,-5]],[2,[297,220,209,69,8]],[3,[377,216,129,49,19]]]){
  const c=svg('g',{transform:'translate('+x+' '+y+') rotate('+tilt+')'},s);
  const points=[[-w*.42,0],[-w*.64,-h*.71],[0,-h],[w*.65,-h*.72],[w*.42,0],[0,9]];
  const shape=points.map(p=>p.join(',')).join(' '),body=svg('polygon',{points:shape,fill:'#d2c4fa','fill-opacity':.065,stroke:'#dfe4ff','stroke-opacity':.75,'stroke-width':1.4},c);
  svg('polygon',{points:[points[0],points[1],points[2],[0,-h*.72],points[5]].map(p=>p.join(',')).join(' '),fill:'#b8caff','fill-opacity':.08,stroke:'#e5dcff','stroke-opacity':.45},c);
  svg('path',{d:'M0 9 V'+(-h*.72)+' L'+(-w*.64)+' '+(-h*.71)+' M0 '+(-h*.72)+' L'+(w*.65)+' '+(-h*.72)+' M0 '+(-h*.72)+' V'+(-h),fill:'none',stroke:'#f8e9ff','stroke-opacity':.54},c);
  const lines=[];for(let j=0;j<15;j++){
   const a=(j*7%13)/13,b=(j*11%17)/17,xx=(a-.5)*w*.92,yy=-h*(.08+b*.6),ex=(b-.5)*w*.8,ey=-h*(.55+a*.28);
   const d='M'+xx+' '+yy+' L'+ex+' '+ey+' L'+((j%3-1)*w*.15)+' '+(-h*(.19+b*.33));
   const glow=svg('path',{d,fill:'none','stroke-width':3.4,'stroke-linecap':'round',filter:'url(#prism-glow)',opacity:.42},c);
   const line=svg('path',{d,fill:'none','stroke-width':.85,'stroke-linecap':'round',opacity:.78},c);lines.push([line,glow]);
  }
  pieces.push({body,lines});
 }
 return notes=>{const palette=notes.length?notes.map(noteColor):['#62607e'];for(const [i,p] of pieces.entries()){p.body.setAttribute('stroke',palette[i%palette.length]);p.body.setAttribute('fill',palette[i%palette.length]);p.body.setAttribute('fill-opacity',notes.length?.13:.035);p.lines.forEach((pair,j)=>pair.forEach((line,k)=>{line.setAttribute('stroke',palette[(i+j)%palette.length]);line.setAttribute('opacity',notes.length?(k?.42:.8):.15);}));}};
}
export function mountPrism(root,{onNotes=()=>{}}={}){
 let notes=[0,7],lesson=1,resolved=false;const own=el('div','zv-prism');root.append(own);
 own.append(el('p','zv-subtitle','Play our built-in FM-1 with your fingertips, or select a chord on the wheel. Every player has the complete instrument here — no purchase, MIDI cable or external keyboard needed.'));
 const stage=el('div','zv-prism-stage');own.append(stage);const paint=prismArt(stage);
 const read=el('div','zv-prism-read');stage.append(read);
 const live=el('p','zv-prism-live','FM-1 · Ready for a note');live.setAttribute('aria-live','off');stage.append(live);
 const fm=el('section','zv-fm1-wrap');own.append(fm);fm.append(el('p','zv-kicker','BUILT-IN FM-1 · FREE PLAY'),el('p','zv-subtitle','Power on, then tap the pink synth or its large touch keys. The crystal colors follow its sounding pitches. Use the wheel below for guided lessons.'));
 let lastLive=[],voice;
 voice=attachFM1(fm,({notes:keys,mode})=>{
  if(!Array.isArray(keys))return;
  const pcs=[...new Set(keys.map(n=>((n%12)+12)%12))];
  if(keys.length){lastLive=pcs;paint(pcs);onNotes(pcs);live.textContent='FM-1 · '+keys.map(n=>NOTES[((n%12)+12)%12].split(' / ')[0]+(Math.floor(n/12)-1)+' · '+noteHz(n-60).toFixed(1)+' Hz').join(' / ');}
  else {live.textContent=lastLive.length?'FM-1 · Last notes held in light':'FM-1 · Ready for a note';if(mode==='lesson'){paint(notes);onNotes(notes);}}
  for(const [n,b] of noteButtons)b.dataset.sounding=String(pcs.includes(n));
 });
 const controls=el('div','zv-prism-action'),status=el('p','zv-status');status.setAttribute('role','status');own.append(controls);
 const pitches=()=>notes.map(n=>lesson===4&&!resolved&&n===11?-1:n);
 const hear=async arpeggio=>{status.textContent=notes.length?'Playing the FM-1…':'Select a note first.';if(notes.length&&!await voice.play(pitches(),arpeggio))status.textContent='Power on the built-in FM-1 above first. If your browser blocks audio, the color study still works.';};
 controls.append(btn('▶ Hear chord',()=>hear(false),'zv-primary'),btn('Arpeggiate',()=>hear(true)),btn('Silence',()=>{voice.stop();status.textContent='Sound stopped.';}),btn('Clear',()=>{lesson=-1;notes=[];update();}));
 const split=el('div','zv-prism-split');own.append(split);
 const wheel=el('div','zv-wheel');split.append(wheel);const net=svg('svg',{viewBox:'0 0 200 200','aria-hidden':'true'},wheel);svg('circle',{cx:100,cy:100,r:76,fill:'none',stroke:'#786c92','stroke-width':.8},net);const wires=svg('g',{},net);
 const noteButtons=FIFTHS.map((n,i)=>{const p=xy(i),b=btn(NOTES[n].split(' / ')[0],()=>{lesson=-1;notes=toggleNote(notes,n);update();},'zv-fifth');b.style.left=p.x/2+'%';b.style.top=p.y/2+'%';b.style.setProperty('--note',noteColor(n));b.setAttribute('aria-label','Select '+NOTES[n]);wheel.append(b);return [n,b];});
 const info=el('div','zv-prism-info');split.append(info);const interval=el('div','zv-prism-intervals');info.append(el('p','zv-kicker','INTERVAL STUDY'),interval);
 const text=el('p','zv-subtitle');info.append(text);
 const lessons=el('div','zv-prism-lessons');own.append(el('p','zv-kicker','WHITE KOALA · HARMONY LESSON'),lessons);
 const lessonButtons=LESSONS.map((l,i)=>{const b=btn((i+1)+' · '+l.name,()=>{lesson=i;resolved=false;notes=l.notes.slice();update();});lessons.append(b);return b;});
 const lessonText=el('p','zv-quote');own.append(lessonText);const resolve=btn('Resolve to C + E',()=>{resolved=true;notes=LESSONS[4].resolve.slice();update();hear(false);});own.append(resolve,status);
 own.append(el('p','zv-subtitle','Color is an artistic mapping of pitch class by fifths, not a measurement of optical wavelength or a universal synesthesia experience. Inspired by Foxlight Labs’ Synesthesia Box (Part 2). No flashing effects.'));
 function update(){voice.stop();lastLive=[];live.textContent='FM-1 · Selected harmony';paint(notes);onNotes(notes.slice());status.textContent='';read.replaceChildren();
  for(const [i,n] of notes.entries()){const hz=noteHz(pitches()[i]);const chip=el('span','',NOTES[n]+' · '+hz.toFixed(1)+' Hz');chip.style.setProperty('--note',noteColor(n));read.append(chip);}
  if(!notes.length)read.append(el('span','','Silent · choose a note'));
  wires.replaceChildren();const pairs=pairInfo(notes);
  for(const p of pairs){const a=xy(FIFTHS.indexOf(p.a)),b=xy(FIFTHS.indexOf(p.b));svg('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:noteColor(p.a),'stroke-opacity':.85,'stroke-width':2},wires);}
  for(const [n,b] of noteButtons){b.setAttribute('aria-pressed',String(notes.includes(n)));}
  interval.replaceChildren(...(pairs.length?pairs.map(p=>el('p','',NOTES[p.a].split(' / ')[0]+' → '+NOTES[p.b].split(' / ')[0]+' · '+p.name+' · '+p.distance+' wheel step'+(p.distance===1?'':'s'))):[el('p','',notes.length?'One pitch class':'No notes selected')]));
  text.textContent='Neighboring colors represent nearby positions on the circle of fifths. Contrast illustrates distance, not a numerical measure of musical tension.';
  for(const [i,b] of lessonButtons.entries())b.setAttribute('aria-pressed',String(i===lesson));
  lessonText.textContent=lesson===4&&resolved?'Resolved: B moved up to C; F moved down to E. The colors settle into their new positions.':lesson>=0?LESSONS[lesson].text:'Experiment with your own combinations. Try a fifth, a triad, or an opposite pair.';
  resolve.hidden=lesson!==4;
 }
 update();
 return {stop:()=>voice.stop(),dispose:()=>voice.dispose()};
}
