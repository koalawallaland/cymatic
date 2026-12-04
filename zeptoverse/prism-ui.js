import {FIFTHS,NOTES,noteColor,noteHz,pairInfo,toggleNote,LESSONS} from './prism.js?v=prism1';
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const btn=(label,fn,cls='')=>{const x=el('button',cls,label);x.type='button';x.onclick=fn;return x;};
const svg=(tag,attrs,parent)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(parent)parent.append(n);return n;};
const xy=i=>({x:100+76*Math.sin(i*Math.PI/6),y:100-76*Math.cos(i*Math.PI/6)});
// Short, original oscillator demonstrations. No ambient music running alongside it.
// Throttle active oscillators and tear them down on close/visibility/selection.
export function makePrismVoice(){
 let ac=null,voices=[],generation=0;
 function stop(){generation++;for(const {osc,gain} of voices){try{const t=ac.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(0,t,.018);osc.stop(t+.10);}catch{}}voices=[];}
 async function play(notes,arpeggio=false){stop();const id=generation;if(!notes.length)return false;
  try{const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return false;ac??=new C();if(ac.state!=='running')await ac.resume();if(id!==generation||ac.state!=='running')return false;
   const t=ac.currentTime+.035;
   notes.forEach((n,i)=>{
    const start=t+(arpeggio?i*.28:0),end=start+(arpeggio?1.1:2.4);
    const osc=ac.createOscillator(),gain=ac.createGain();osc.type='sine';osc.frequency.value=noteHz(n);
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.095/Math.sqrt(notes.length),start+.11);gain.gain.exponentialRampToValueAtTime(.0001,end);
    osc.connect(gain);gain.connect(ac.destination);osc.start(start);osc.stop(end+.03);const v={osc,gain};voices.push(v);osc.onended=()=>{osc.disconnect();gain.disconnect();voices=voices.filter(x=>x!==v);};
   });return true;
  }catch{return false;}
 }
 const hidden=()=>{if(document.hidden)stop();};document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',stop);
 return {play,stop,dispose(){stop();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',stop);if(ac)ac.close().catch(()=>{});}};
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
export function mountPrism(root,{voice,onNotes=()=>{}}){
 let notes=[0,7],lesson=1,resolved=false;const own=el('div','zv-prism');root.append(own);
 own.append(el('p','zv-subtitle','A small instrument for hearing harmony and seeing its colors. Select up to four notes, then listen.'));
 const stage=el('div','zv-prism-stage');own.append(stage);const paint=prismArt(stage);
 const read=el('div','zv-prism-read');stage.append(read);
 const controls=el('div','zv-prism-action'),status=el('p','zv-status');status.setAttribute('role','status');own.append(controls);
 const pitches=()=>notes.map(n=>lesson===4&&!resolved&&n===11?-1:n);
 const hear=async arpeggio=>{status.textContent=notes.length?'Listening…':'Select a note first.';if(notes.length&&!await voice.play(pitches(),arpeggio))status.textContent='Sound is unavailable or was interrupted. You can still explore the colors.';};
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
 function update(){voice.stop();paint(notes);onNotes(notes.slice());status.textContent='';read.replaceChildren();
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
 return {stop:()=>voice.stop()};
}
