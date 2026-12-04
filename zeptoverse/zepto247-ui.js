import {lightDelay,LANDMARKS,captureAngle,completeStudy} from './zepto247.js?v=z2471';
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
const btn=(label,fn,cls='')=>{const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;};
const format=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(1);
export function mount247(root,{onAngle=()=>{},onPreserve=()=>false,saved=false}={}){
 let angle=45,captured=[];
 const study=el('section','zv-247'),heading=el('div','zv-247-heading');
 heading.append(el('p','zv-kicker','RELIC 247 / PHOTON INTERFEROMETER'),el('h3','','The interval between'),el('p','zv-subtitle','Turn the molecule beneath the beam. Record 0°, 90° and 180° to preserve your discovery in the Echo Library.'));
 study.append(heading);
 const stage=el('div','zv-247-stage');
 // A scaled, static optical diagram. The physical shelf relic follows the same angle.
 stage.innerHTML=`<svg viewBox="0 0 380 295" role="img" aria-label="Interactive diagram of two hydrogen centers and their relative electron-wave phase">
 <defs>
 <radialGradient id="z247-pearl" cx=".25" cy=".2" r=".85"><stop stop-color="#fffdf2"/><stop offset=".32" stop-color="#d5eef0"/><stop offset=".67" stop-color="#ac9bdc"/><stop offset="1" stop-color="#6b668e"/></radialGradient>
 <linearGradient id="z247-metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d9bc9e"/><stop offset=".4" stop-color="#c5e5df"/><stop offset=".68" stop-color="#9981b2"/><stop offset="1" stop-color="#efcfd8"/></linearGradient>
 </defs>
 <g fill="none" stroke="#716b89" opacity=".5"><circle cx="190" cy="91" r="69"/><circle cx="190" cy="91" r="77"/><path d="M190 11V171M110 91H270" stroke-dasharray="3 5"/></g>
 <g font-family="monospace" font-size="10" fill="#c3eedf"><text x="12" y="29">800 eV X-RAY</text><path d="M12 91 H365 M355 86 L365 91 L355 96" fill="none" stroke="#c3eedf" stroke-width="1.4" stroke-dasharray="5 4"/><text x="190" y="179" text-anchor="middle">H₂ · 0.74 Å · NOT TO SCALE</text></g>
 <g data-molecule><path d="M138 91H242" stroke="url(#z247-metal)" stroke-width="10" stroke-linecap="round"/><circle cx="138" cy="91" r="20" fill="url(#z247-pearl)" stroke="#c3eedf" stroke-width="1.3"/><circle cx="242" cy="91" r="20" fill="url(#z247-pearl)" stroke="#e5b9e6" stroke-width="1.3"/><circle cx="138" cy="91" r="6" fill="#fff9ed"/><circle cx="242" cy="91" r="6" fill="#fff9ed"/></g>
 <g data-projection stroke="#d9bc9e" stroke-width="1.2" fill="none"><path data-a stroke-dasharray="3 4"/><path data-b stroke-dasharray="3 4"/><path data-span/></g>
 <g font-family="monospace" font-size="10" fill="#cec7db"><text x="12" y="197">PHASE COMPARISON · ILLUSTRATIVE</text><text x="12" y="284" fill="#bde9d8">— A</text><text x="72" y="284" fill="#edbfe9">— B</text><text x="132" y="284" fill="#eaddb3">— sum / 2</text></g>
 <path d="M12 239H368" stroke="#79708b" stroke-dasharray="3 4"/>
 <path data-wave-a fill="none" stroke="#bde9d8" stroke-width="1.5"/><path data-wave-b fill="none" stroke="#edbfe9" stroke-width="1.5"/><path data-wave-sum fill="none" stroke="#eaddb3" stroke-width="2" stroke-dasharray="4 4"/>
 </svg>`;
 study.append(stage);
 const meters=el('div','zv-247-meters'),delay=el('strong'),phase=el('strong'),m1=el('div'),m2=el('div');
 m1.append(el('small','','Projected delay'),delay,el('span','','zeptoseconds (10⁻²¹ s)'));m2.append(el('small','','Photon phase shift'),phase,el('span','','radians'));meters.append(m1,m2);study.append(meters);
 const label=el('label','zv-247-label'),val=el('output','','45°'),slider=el('input');slider.type='range';slider.min='0';slider.max='180';slider.step='1';slider.value='45';slider.setAttribute('aria-label','Molecule angle in degrees');label.append(el('span','','Rotate molecule'),val);study.append(label,slider);
 const presets=el('div','zv-247-buttons');for(const a of LANDMARKS)presets.append(btn(a+'°',()=>{slider.value=String(a);update();}));study.append(presets);
 const marks=el('div','zv-247-marks'),read=el('p','zv-subtitle'),status=el('p','zv-status');status.setAttribute('role','status');study.append(read,marks);
 const capture=btn('Record this orientation',()=>{captured=captureAngle(captured,angle);update();},'zv-primary');
 const preserve=btn(saved?'Echo preserved':'Preserve the 247 echo',()=>{saved=onPreserve();status.textContent=saved?'Discovery preserved in your memory shelf.':'Archive is full or unavailable. Your observations are still here.';update();});
 study.append(capture,preserve,status);
 const details=el('details','zv-247-science');details.append(el('summary','','Real science · What did they measure?'),el('p','','In 2020, researchers used single-photon double ionization of molecular hydrogen at PETRA III. The photon’s finite travel time across the molecule shifts the relative phase of electron waves emitted from its two centers. Their interference reveals the delay; this was not a stopwatch measurement.'),el('p','','Geometric model: τ = R cos θ / c. For R ≈ 0.74 Å the maximum magnitude is about 247 zs. The phase displayed is 2π Eτ/h for an 800 eV photon. The curves illustrate this relative phase only; they are not measured electron distributions. Negative means the order reverses, not time travel.'),el('p','','The relic and memory are fictional Zeptoverse lore. The experiment did not discover a hidden dimension.'));
 const source=el('a','','Grundmann et al. · Science (2020) ↗');source.href='https://doi.org/10.1126/science.abb9318';source.target='_blank';source.rel='noopener noreferrer';details.append(source);study.append(details);root.append(study);
 function update(){
  angle=Number(slider.value);val.textContent=angle+'°';const d=lightDelay(angle);delay.textContent=format(d.zs);phase.textContent=(d.phase>0?'+':d.phase<0?'−':'')+Math.abs(d.phase).toFixed(3);
  stage.querySelector('[data-molecule]').setAttribute('transform','rotate('+angle+' 190 91)');
  const x=52*Math.cos(angle*Math.PI/180),y=52*Math.sin(angle*Math.PI/180),a=190-x,b=190+x;
  stage.querySelector('[data-a]').setAttribute('d',`M${a} ${91-y} V151`);stage.querySelector('[data-b]').setAttribute('d',`M${b} ${91+y} V151`);stage.querySelector('[data-span]').setAttribute('d',`M${a} 147 V155 M${a} 151 H${b} M${b} 147 V155`);
  for(const [name,fn] of [['a',t=>Math.sin(t)],['b',t=>Math.sin(t+d.phase)],['sum',t=>(Math.sin(t)+Math.sin(t+d.phase))/2]]){
   let path='';for(let i=0;i<=180;i++){const x=12+i*356/180,y=239-23*fn(i/180*Math.PI*6);path+=(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)+' ';}stage.querySelector('[data-wave-'+name+']').setAttribute('d',path);
  }
  marks.replaceChildren(...LANDMARKS.map(a=>el('span',captured.includes(a)?'observed':'',a+'° '+(captured.includes(a)?'✓':'·'))));
  read.textContent=angle===90?'Both centers have the same projection along the beam.':angle<90?'Center A leads center B.':'Reverse orientation: center B leads center A.';
  capture.disabled=!LANDMARKS.includes(angle)||captured.includes(angle);preserve.disabled=saved||!completeStudy(captured);preserve.textContent=saved?'Echo preserved':'Preserve the 247 echo';
  onAngle(angle);
 }
 slider.oninput=update;update();
 return {dispose(){study.remove();}};
}
