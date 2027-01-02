import { setup, field, conditions, shuffle } from './fields.mjs?v=fields1';
import { protocol } from './protocol.mjs?v=fields1';
import { mask } from './measure.mjs?v=fields1';
import { score } from './score.mjs?v=fields1';

const $=id=>document.getElementById(id);
const codes=['A','B','C'], percent=x=>(100*x).toFixed(1)+'%';
const time=$('elapsed'), seedInput=$('field-seed'), reveal=$('reveal');
const state=$('field-state'), toggle=$('view-mask');
let trial, prediction=null, open=false, masked=false;
const plates=codes.map((code,i)=>{
  const button=document.createElement('button'), canvas=document.createElement('canvas');
  const tag=document.createElement('b'), name=document.createElement('span');
  canvas.width=canvas.height=320;
  canvas.setAttribute('aria-hidden','true');
  tag.textContent=code;
  button.type='button';
  button.append(canvas,tag,name);
  $('plates').append(button);
  button.onclick=()=>{
    if(open || !trial) return;
    prediction=prediction===i?null:i;
    plates.forEach((p,j)=>p.button.setAttribute('aria-pressed',String(j===prediction)));
    state.textContent=prediction===null?'Prediction cleared.':'Your prediction is '+code+' at cutoff. Reveal when ready.';
  };
  return {button,canvas,name};
});

// Magnitude is shown relative to the common RMS. The mask view is pixel exact.
const stops=[[7,7,17],[42,24,76],[110,66,133],[240,149,196],[163,247,229],[254,252,224]];
function paint(canvas, f, rms){
  const ctx=canvas.getContext('2d'), w=canvas.width, pixels=ctx.createImageData(w,w);
  const selected=masked?mask(f):null;
  for(let y=0;y<w;y++) for(let x=0;x<w;x++){
    const u=(x+.5)*64/w, v=(y+.5)*64/w;
    const index=4*(y*w+x);
    if(masked){
      const on=selected[64*Math.floor(v)+Math.floor(u)];
      pixels.data.set(on?[163,247,229,255]:[16,11,28,255],index);
      continue;
    }
    const a=Math.floor(u-.5), b=Math.floor(v-.5), sx=u-.5-a, sy=v-.5-b;
    const top=(b&63)*64, bottom=((b+1)&63)*64;
    const l=a&63, r=(a+1)&63;
    const z=((f[top+l]*(1-sx)+f[top+r]*sx)*(1-sy)
      +(f[bottom+l]*(1-sx)+f[bottom+r]*sx)*sy)/rms;
    const t=Math.min(4.999,Math.max(0,1.42+1.43*Math.asinh(z)));
    const i=Math.floor(t), k=t-i;
    const line=1-.22*Math.max(0,1-12*Math.abs(z*1.7-Math.round(z*1.7)));
    for(let c=0;c<3;c++) pixels.data[index+c]=line*((1-k)*stops[i][c]+k*stops[i+1][c]);
    pixels.data[index+3]=255;
  }
  ctx.putImageData(pixels,0,0);
}
function draw(){
  if(!trial) return;
  const t=+time.value,e=trial.energy[t]/trial.energy[0];
  $('stamp').textContent=t?'+'+t+' s':'0 s';
  plates.forEach((p,i)=>paint(p.canvas,trial.cards[i].frames[t],Math.sqrt(e)));
  $('field-note').textContent='Seed '+trial.seed+' · '+percent(e)+' of cutoff energy · '+
    (masked?'Mint marks the highest 410 sites. Opposite edges meet.':
      'Relative amplitude from dark troughs to pale peaks. Brightness follows the shared scale.');
}
function run(seed){
  if(!Number.isInteger(seed)||seed<1||seed>100000){
    state.textContent='Use a whole-number seed from 1 to 100000. The displayed run has not changed.';return;
  }
  try{
    const model=setup(seed);
    const cards=shuffle().map(arm=>{
      const frames=protocol.times.map(t=>field(model,arm,t));
      return {arm,frames,scores:score(frames)};
    });
    trial={seed,cards,energy:model.energy};
  }catch(err){state.textContent='Run failed. '+err.message;return;}
  open=false; prediction=null; time.value=0;seedInput.value=seed;
  $('findings').hidden=true;
  $('scores').replaceChildren();
  plates.forEach(p=>{
    p.name.textContent=''; p.name.hidden=true;
    p.button.disabled=false;p.button.setAttribute('aria-pressed','false');
  });
  reveal.disabled=false;
  state.textContent='Scores locked · Labels hidden';
  draw();
}
function show(){
  if(!trial || open) return;
  open=true;
  reveal.disabled=true;
  const values=trial.cards.map(c=>c.scores);
  plates.forEach((p,i)=>{
    p.name.hidden=false;
    p.name.textContent=conditions[trial.cards[i].arm];
    p.button.disabled=true;
  });
  const max=Math.max(...values.map(r=>r.largest));
  const winners=codes.filter((_,i)=>values[i].largest===max);
  state.textContent=(prediction===null?'':('You picked '+codes[prediction]+'. '))+
    'Largest patch at cutoff · '+winners.join(' & ')+' ('+percent(max)+')';
  $('score-caption').textContent='Seed '+trial.seed+' · '+trial.cards.map((c,i)=>codes[i]+' '+conditions[c.arm]).join('  /  ');
  for(const [label,key,format] of [
    ['Largest patch','largest',percent],['Branches','branches',String],
    ['Box slope','dimension',x=>x.toFixed(3)],['Overlap +10 s','persistence',percent],
    ['Best return','recurrence',percent],['Return time','peakTime',x=>'+'+x+' s']]){
    const row=document.createElement('tr'), heading=document.createElement('th');
    heading.scope='row'; heading.textContent=label; row.append(heading);
    values.forEach(v=>{const td=document.createElement('td');td.textContent=format(v[key]);row.append(td);});
    $('scores').append(row);
  }
  $('score-note').textContent='Patch, branches and box slope use the cutoff frame. Best return compares the cutoff with +2 through +20 s. Scrubbing changes the images only.';
  $('findings').hidden=false;
}
time.oninput=draw;
toggle.onclick=()=>{masked=!masked;toggle.setAttribute('aria-pressed',String(masked));draw();};
$('next-field').onclick=()=>run(1+crypto.getRandomValues(new Uint32Array(1))[0]%100000);
$('apply-field').onclick=()=>run(seedInput.valueAsNumber);
seedInput.onkeydown=e=>{if(e.key==='Enter')run(seedInput.valueAsNumber);};
reveal.onclick=show;
$('save-field').onclick=()=>{
  if(!open) return;
  const data={protocol,seed:trial.seed,prediction:codes[prediction]??null,
    energy:trial.energy,fields:trial.cards.map(({arm,scores},i)=>({code:codes[i],condition:conditions[arm],...scores}))};
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  link.download='phase-fields-'+trial.seed+'.json'; link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
run(1);
