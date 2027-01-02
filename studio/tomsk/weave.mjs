import {W,H,fitted,pitch,synthesize,luma} from './model.mjs';
import {compare,spacing} from './metrics.mjs';
const $=id=>document.getElementById(id);
const original=$('source'), synthetic=$('synthetic'), composite=$('composite');
const ctx=composite.getContext('2d'), diff=ctx.createImageData(W,H);
const settings={...fitted};
const controls=Array.from(document.querySelectorAll('#tuners input'));
const modes=Array.from(document.querySelectorAll('[data-mode]'));
let mode=matchMedia('(max-width:620px)').matches?'wipe':'pair';
let reference,model,frame=0,lastGain=100;
const info={
  pair:'A is the screenshot crop. B is generated here. Time runs left to right in each chart. Higher r means closer brightness patterns.',
  wipe:'Drag across the chart to reveal the model on the right. The scores compare the complete images.',
  blend:'Drag to change the share of the synthetic image. A doubled line marks a mismatch.',
  diff:'Pink marks a brighter original, mint a brighter model. Dark pixels have similar brightness.'
};
function label(a,b){
  return '<span><b>A</b>'+a+'</span><span>'+b+'<b>B</b></span>';
}
function setView(next){
  mode=next;
  for(const button of modes)button.setAttribute('aria-pressed',button.dataset.mode===mode);
  $('pair').hidden=mode!=='pair';
  $('single').hidden=mode==='pair';
  $('mix').hidden=mode==='diff';
  $('handle').hidden=mode!=='wipe';
  composite.parentNode.style.cursor=mode==='diff'?'default':'ew-resize';
  $('labels').innerHTML=mode==='diff'?label('Brighter','Brighter'):label('Original','Synthetic');
  $('mixName').textContent=mode==='wipe'?'Divider':'Synthetic';
  $('hint').textContent=info[mode];
  $('position').value=50;
  compose();
}
function track(input){
  const pct=100*(+input.value-input.min)/(input.max-input.min);
  input.style.setProperty('--level',pct+'%');
}
function compose(){
  if(mode==='pair'||!model)return;
  const t=+$('position').value/100;
  $('amount').value=$('position').value+'%';
  track($('position'));
  $('handle').style.setProperty('--pos',t*100+'%');
  if(mode==='diff'){
    for(let i=0;i<reference.length;i++){
      const d=reference[i]-model[i], s=Math.min(1,Math.abs(d)*2.25);
      diff.data[4*i]=10+s*(d>0?245:126);
      diff.data[4*i+1]=7+s*(d>0?125:242);
      diff.data[4*i+2]=18+s*(d>0?175:204);
      diff.data[4*i+3]=255;
    }
    ctx.putImageData(diff,0,0);
    return;
  }
  ctx.drawImage(original,0,0);
  ctx.save();
  if(mode==='wipe'){
    ctx.beginPath();
    ctx.rect(Math.round(t*W),0,W,H);
    ctx.clip();
  }else ctx.globalAlpha=t;
  ctx.drawImage(synthetic,0,0);
  ctx.restore();
}
function sync(){
  for(const input of controls){
    const key=input.id;
    input.value=settings[key];
    input.previousElementSibling.value=(key==='fold'?settings[key].toFixed(2):settings[key])+
      (key==='fold'||key==='shift'?' px':'%');
    track(input);
  }
  const off=settings.harmonics===0;
  $('bypass').textContent=off?'Show folded harmonics':'Hide folded harmonics';
  $('bypass').setAttribute('aria-pressed',off);
  if(!off)lastGain=settings.harmonics;
  let path='';
  for(let x=0;x<W;x++)path+=(x?'L':'M')+(300*x/(W-1)).toFixed(2)+' '+(32-(pitch(x,settings)-49.3)*5).toFixed(2);
  $('curve').setAttribute('d',path);
  $('fill').setAttribute('d',path+'L300 64H0Z');
  if(!frame)frame=requestAnimationFrame(render);
}
function render(){
  frame=0;
  const pixels=synthesize(settings);
  synthetic.getContext('2d').putImageData(new ImageData(pixels,W,H),0,0);
  model=luma(pixels);
  const result=compare(reference,model,W,H);
  $('raw').textContent=result.correlation.toFixed(3);
  $('detail').textContent=result.detail.toFixed(3);
  $('periodB').textContent=spacing(model,W,H).toFixed(1);
  compose();
}
function exportPair(event){
  if(!reference){event.preventDefault();return}
  if(frame){cancelAnimationFrame(frame);render()}
  const canvas=document.createElement('canvas');
  canvas.width=1184;canvas.height=730;
  const g=canvas.getContext('2d');
  g.fillStyle='#0c0a13';g.fillRect(0,0,1184,730);
  g.fillStyle='#fff';g.font='italic 37px Georgia';
  g.fillText('Spectral Weave',32,46);
  g.font='16px monospace';g.fillStyle='#d6c3ff';
  g.fillText('CYMATIC STUDIO   /   ROOM 11',875,42);
  g.fillStyle='#ffc4e1';g.fillText('A   TOMSK   /   19 JUN 2023   /   SCREENSHOT CROP',32,87);
  g.fillStyle='#a3f7e5';g.fillText('B   SYNTHETIC   /   HARMONIC MODEL',608,87);
  g.drawImage(original,32,104);g.drawImage(synthetic,608,104);
  g.fillStyle='#fff';
  g.fillText('Drift '+settings.drift+'%   •   Folded harmonics '+settings.harmonics+'%   •   Fold interval '+settings.fold.toFixed(2)+' px   •   Shift '+settings.shift+' px',32,651);
  g.fillText('Image r '+$('raw').textContent+'   •   Detail r '+$('detail').textContent+'   •   Band spacing A / B   '+$('periodA').textContent+' / '+$('periodB').textContent+' px',32,677);
  g.fillStyle='#c9bed7';g.fillText('Fit to image coordinates only. The station attributed the recording anomaly to a substation fault.',32,706);
  $('save').href=canvas.toDataURL('image/png');
}
$('save').addEventListener('click',exportPair);
async function start(){
  const image=new Image();
  image.src='reference.webp';
  await image.decode();
  const source=original.getContext('2d');
  source.drawImage(image,0,0,W,H);
  reference=luma(source.getImageData(0,0,W,H).data);
  $('periodA').textContent=spacing(reference,W,H).toFixed(1);
  for(const button of modes)button.onclick=()=>setView(button.dataset.mode);
  for(const input of controls)input.oninput=()=>{settings[input.id]=+input.value;sync()};
  $('bypass').onclick=()=>{settings.harmonics=settings.harmonics?0:lastGain;sync()};
  $('reset').onclick=()=>{Object.assign(settings,fitted);$('position').value=50;sync()};
  $('position').oninput=compose;
  const plot=composite.parentNode;
  function move(event){
    if(mode==='diff')return;
    const rect=plot.getBoundingClientRect();
    $('position').value=Math.round(100*(event.clientX-rect.left)/rect.width);
    compose();
  }
  plot.onpointerdown=e=>{if(e.isPrimary&&mode!=='diff'){plot.setPointerCapture(e.pointerId);move(e)}};
  plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))move(e)};
  setView(mode);sync();
  document.querySelector('.bench').hidden=false;
  $('loading').hidden=true;
}
start().catch(()=>{$('loading').textContent='The chart could not load. Reload the page to retry.'});
