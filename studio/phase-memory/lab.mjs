import {simulate,sumHz} from './model.mjs?v=phase1';
const $=id=>document.getElementById(id);
const pump=$('pump'),detune=$('detune'),seed=$('seed'),run=$('run'),status=$('status'),exportBtn=$('export');
let result=null;
const presets=[...document.querySelectorAll('[data-pump]')];
function sync(){
 $('pump-out').textContent=Number(pump.value).toFixed(1);
 $('detune-out').textContent=Number(detune.value).toFixed(3);
 for(const b of presets)b.setAttribute('aria-pressed',String(+b.dataset.pump===+pump.value&&+b.dataset.detune===+detune.value))
}
const ns='http://www.w3.org/2000/svg';
function element(parent,name,attrs,text){const e=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;parent.append(e);return e}
function chart(id,series,xmin,xmax,ymin,ymax,xticks,yticks,cut){
 const svg=$(id);svg.replaceChildren();const L=53,R=622,T=15,B=169;
 const sx=x=>L+(x-xmin)/(xmax-xmin)*(R-L),sy=y=>B-(y-ymin)/(ymax-ymin)*(B-T);
 const defs=element(svg,'defs',{}),clip=element(defs,'clipPath',{id:id+'clip'});element(clip,'rect',{x:L,y:T,width:R-L,height:B-T});
 if(cut!==undefined&&cut>=xmin&&cut<=xmax)element(svg,'rect',{x:sx(cut),y:T,width:R-sx(cut),height:B-T,fill:'#f3c8800b'});
 for(const t of xticks){element(svg,'line',{x1:sx(t),x2:sx(t),y1:T,y2:B,stroke:'#ffffff16'});element(svg,'text',{x:sx(t),y:B+20,'text-anchor':'middle'},Number(t.toFixed(2)))}
 for(const t of yticks){element(svg,'line',{x1:L,x2:R,y1:sy(t),y2:sy(t),stroke:'#ffffff20'});element(svg,'text',{x:L-7,y:sy(t)+3,'text-anchor':'end'},Math.abs(t)>=.01||t===0?Number(t.toPrecision(2)):t.toExponential(0))}
 if(cut!==undefined&&cut>=xmin&&cut<=xmax)element(svg,'line',{x1:sx(cut),x2:sx(cut),y1:T,y2:B,stroke:'#edbd82','stroke-width':1.5,'stroke-dasharray':'4 4'});
 for(const s of series){let d='',started=false;for(let i=0;i<s.x.length;i++){const x=s.x[i],y=s.y[i];if(x<xmin||x>xmax||!Number.isFinite(y))continue;d+=(started?'L':'M')+sx(x).toFixed(1)+' '+sy(y).toFixed(1);started=true}
 element(svg,'path',{d,stroke:s.color,fill:'none','stroke-width':1.7,'vector-effect':'non-scaling-stroke','clip-path':'url(#'+id+'clip)'})}
}
function render(r){
 const f=r.driveHz, peak=r.active?r.peakX.toFixed(3)+' / '+r.peakY.toFixed(3):'below gate';
 $('peaks').textContent=peak;$('memory').textContent=r.fraction===null?'—':(100*r.fraction).toFixed(2)+'%';
 const last=r.phaseWindows.at(-1);
 $('phase').textContent=last.reliable&&Math.abs(r.detune)<1e-8?(last.sum*180/Math.PI).toFixed(1)+'°':'—';
 const top=Math.max(1,...r.energy)*1.05;
 chart('energy',[{x:r.time,y:r.energy,color:'#d6c3ff'}],0,160,0,top,[0,40,80,120,140,160],[0,top/2,top],140);
 const a=r.time.map((t,i)=>t>=136&&t<=144?Math.max(Math.abs(r.x[i]),Math.abs(r.y[i])):0);const limit=Math.max(.01,...a)*1.13;
 chart('traces',[{x:r.time,y:r.x,color:'#ffc4e1'},{x:r.time,y:r.y,color:'#a3f7e5'}],136,144,-limit,limit,[136,138,140,142,144],[-limit,0,limit],140);
 const ymax=Math.max(.01,...r.spectrum.flatMap(s=>[s.x,s.y]))*1.10;
 chart('spectrum',[{x:r.spectrum.map(s=>s.hz),y:r.spectrum.map(s=>s.x),color:'#ffc4e1'},{x:r.spectrum.map(s=>s.hz),y:r.spectrum.map(s=>s.y),color:'#a3f7e5'}],.6,1.8,0,ymax,[.6,.8,1,1.2,1.4,1.6,1.8],[0,ymax/2,ymax]);
 status.textContent='Pump '+f.toFixed(3)+' Hz · '+(r.active?'Two detectable peaks.':'No sustained pair above the display gate.')+' Seed '+r.seed+'. '+(Math.abs(r.detune)>1e-8?'Phase sum omitted for detuned run.':'');
}
function calculate(){
 sync();if(!seed.checkValidity()){status.textContent='Choose a whole-number seed between 1 and 100000.';return}
 run.disabled=true;exportBtn.disabled=true;status.textContent='Integrating 40,000 time steps…';
 setTimeout(()=>{try{result=simulate({pump:+pump.value,detune:+detune.value,seed:+seed.value});render(result);exportBtn.disabled=false}catch(e){status.textContent='Model could not run: '+e.message;result=null}finally{run.disabled=false}},20)
}
for(const b of presets)b.addEventListener('click',()=>{pump.value=b.dataset.pump;detune.value=b.dataset.detune;calculate()});
for(const control of [pump,detune,seed])control.addEventListener('input',()=>{sync();status.textContent='Conditions changed. Run model to update the plots.'});
run.addEventListener('click',calculate);
exportBtn.addEventListener('click',()=>{if(!result)return;const r=result, rows=['time_s,x,y,modal_energy,drive_hz,pump_strength,seed,pump_on'];for(let i=0;i<r.time.length;i++)rows.push([r.time[i],r.x[i],r.y[i],r.energy[i],r.driveHz,r.pump,r.seed,r.time[i]<r.cut?1:0].join(',')); const url=URL.createObjectURL(new Blob([rows.join('\n')+'\n'],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='phase-memory-run.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
calculate();
