'use strict';
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const STORAGE_KEY='cymatic-feynman-studio-v1';
const saved=(()=>{try{return JSON.parse(localStorage.getItem(STORAGE_KEY))||{};}catch{return {};}})();
const progress={completed:new Set(Array.isArray(saved.completed)?saved.completed:[]),solved:Number(saved.solved)||0};
function persist(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({completed:[...progress.completed],solved:progress.solved}));}catch{}}
function renderProgress(){
  $('progressCount').textContent=progress.completed.size;
  $('solvedCount').textContent=progress.solved;
  all('[data-path]').forEach(a=>a.classList.toggle('done',progress.completed.has(a.dataset.path)));
  all('[data-complete]').forEach(b=>{const done=progress.completed.has(b.dataset.complete);b.classList.toggle('done',done);b.textContent=done?'完成 · Lab complete ✓':b.dataset.complete==='transform'?'I can explain what changed ✓':b.dataset.complete==='network'?'I understand the signal mix ✓':'I can predict H on these states ✓';});
  if(progress.completed.has('multiply')){$('multiplyComplete').hidden=false;$('multiplyComplete').classList.add('done');$('multiplyComplete').textContent='完成 · Lab complete ✓';}
}
function completeLab(name){progress.completed.add(name);persist();renderProgress();}
all('[data-complete]').forEach(b=>b.addEventListener('click',()=>completeLab(b.dataset.complete)));
$('resetCourse').addEventListener('click',()=>{if(!confirm('Reset all Feynman Studio progress on this device?'))return;progress.completed.clear();progress.solved=0;persist();renderProgress();newChallenge();});

// Lab 01 — each output cell is the dot product of one row and one column.
const A=[[2,1],[1,3]],B=[[3,1],[4,2]],product=(a,b)=>a.map((row,r)=>b[0].map((_,c)=>row.reduce((sum,v,k)=>sum+v*b[k][c],0))),C=product(A,B);
let multiplyStep=0;
const revealed=new Set();
function drawMultiply(){
  const r=Math.floor(multiplyStep/2),c=multiplyStep%2;
  all('#matrixA button').forEach(x=>x.classList.toggle('active-row',Number(x.dataset.r)===r));
  all('#matrixB button').forEach(x=>x.classList.toggle('active-column',Number(x.dataset.c)===c));
  all('#matrixResult button').forEach((x,i)=>{x.classList.toggle('active-result',i===multiplyStep);x.classList.toggle('revealed',revealed.has(i));x.textContent=revealed.has(i)?C[Math.floor(i/2)][i%2]:'?';});
  $('multiplyStepLabel').textContent=`CELL ${multiplyStep+1} OF 4 · ROW ${r+1} × COLUMN ${c+1}`;
  $('calculation').innerHTML=`<span class="a">${A[r][0]}</span> × <span class="b">${B[0][c]}</span> + <span class="a">${A[r][1]}</span> × <span class="b">${B[1][c]}</span> = ${revealed.has(multiplyStep)?`<strong>${C[r][c]}</strong>`:'?'}`;
  $('multiplyBack').disabled=multiplyStep===0;
  $('multiplyNext').disabled=multiplyStep===3;
  $('multiplyReveal').textContent=revealed.has(multiplyStep)?'已揭曉 · Cell revealed ✓':'揭曉 · Reveal this cell';
  if(revealed.size===4)$('multiplyComplete').hidden=false;
}
$('multiplyBack').addEventListener('click',()=>{multiplyStep=Math.max(0,multiplyStep-1);drawMultiply();});
$('multiplyNext').addEventListener('click',()=>{multiplyStep=Math.min(3,multiplyStep+1);drawMultiply();});
$('multiplyReveal').addEventListener('click',()=>{revealed.add(multiplyStep);drawMultiply();if(multiplyStep<3){setTimeout(()=>{multiplyStep++;drawMultiply();},280);}});
$('multiplyComplete').addEventListener('click',()=>completeLab('multiply'));
all('#matrixResult button').forEach((b,i)=>b.addEventListener('click',()=>{multiplyStep=i;drawMultiply();}));
all('#matrixA button').forEach(b=>b.addEventListener('click',()=>{multiplyStep=Number(b.dataset.r)*2+(multiplyStep%2);drawMultiply();}));
all('#matrixB button').forEach(b=>b.addEventListener('click',()=>{multiplyStep=Math.floor(multiplyStep/2)*2+Number(b.dataset.c);drawMultiply();}));

// Lab 02 — draw a fixed logical grid into a responsive high-DPI canvas.
const transformPresets={
  identity:{m:[[1,0],[0,1]],words:'Nothing moves. The horizontal and vertical directions stay exactly where they began.'},
  rotate:{m:[[Math.SQRT1_2,-Math.SQRT1_2],[Math.SQRT1_2,Math.SQRT1_2]],words:'Every point turns 45° counter-clockwise without changing its distance from the center.'},
  stretch:{m:[[1.6,0],[0,.65]],words:'Space stretches sideways and compresses vertically. A square becomes a wide rectangle.'},
  shear:{m:[[1,.75],[0,1]],words:'Horizontal position borrows from vertical position. The grid leans while its horizontal lines stay level.'},
  reflect:{m:[[-1,0],[0,1]],words:'Horizontal direction flips. The picture becomes its mirror image across the vertical axis.'}
};
let transformName='identity';
const tCanvas=$('transformCanvas'),tctx=tCanvas.getContext('2d');
function fmt(n){return Math.abs(n)<.0001?'0':Math.abs(n-Math.round(n))<.0001?String(Math.round(n)):n.toFixed(2);}
function applyMatrix(m,x,y){return [m[0][0]*x+m[0][1]*y,m[1][0]*x+m[1][1]*y];}
function drawTransform(){
  const m=transformPresets[transformName].m,w=tCanvas.width,h=tCanvas.height,scale=Math.min(w,h)/7.4,cx=w/2,cy=h/2;
  const pt=(x,y)=>[cx+x*scale,cy-y*scale];
  tctx.clearRect(0,0,w,h);tctx.fillStyle='#091019';tctx.fillRect(0,0,w,h);
  const line=(a,b,color,width=1)=>{tctx.beginPath();tctx.moveTo(...a);tctx.lineTo(...b);tctx.strokeStyle=color;tctx.lineWidth=width;tctx.stroke();};
  for(let i=-4;i<=4;i++){line(pt(-4,i),pt(4,i),'#ffffff18');line(pt(i,-4),pt(i,4),'#ffffff18');}
  line(pt(-4,0),pt(4,0),'#ffffff55',2);line(pt(0,-4),pt(0,4),'#ffffff55',2);
  for(let i=-4;i<=4;i++){
    let a=applyMatrix(m,-4,i),b=applyMatrix(m,4,i);line(pt(...a),pt(...b),'#8be9ff55',1.8);
    a=applyMatrix(m,i,-4);b=applyMatrix(m,i,4);line(pt(...a),pt(...b),'#8be9ff55',1.8);
  }
  function arrow(x,y,color,label){const end=pt(x,y),start=pt(0,0),angle=Math.atan2(end[1]-start[1],end[0]-start[0]);line(start,end,color,5);tctx.beginPath();tctx.moveTo(...end);tctx.lineTo(end[0]-13*Math.cos(angle-.55),end[1]-13*Math.sin(angle-.55));tctx.lineTo(end[0]-13*Math.cos(angle+.55),end[1]-13*Math.sin(angle+.55));tctx.closePath();tctx.fillStyle=color;tctx.fill();tctx.fillStyle=color;tctx.font='700 19px ui-monospace,monospace';tctx.fillText(label,end[0]+8,end[1]-8);}
  const x=Number($('vectorX').value),y=Number($('vectorY').value),out=applyMatrix(m,x,y);
  arrow(x,y,'#ffffff77','v');arrow(out[0],out[1],'#ff86bf','Mv');
  const ex=applyMatrix(m,1,0),ey=applyMatrix(m,0,1);arrow(ex[0],ex[1],'#d8ff64','x′');arrow(ey[0],ey[1],'#8be9ff','y′');
  $('vectorXValue').textContent=x.toFixed(1);$('vectorYValue').textContent=y.toFixed(1);
  $('transformMatrix').textContent=`[ ${fmt(m[0][0])} ${fmt(m[0][1])} ; ${fmt(m[1][0])} ${fmt(m[1][1])} ]`;
  $('transformWords').textContent=`${transformPresets[transformName].words} Your vector (${x.toFixed(1)}, ${y.toFixed(1)}) becomes (${out[0].toFixed(2)}, ${out[1].toFixed(2)}).`;
}
all('[data-transform]').forEach(b=>b.addEventListener('click',()=>{transformName=b.dataset.transform;all('[data-transform]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));drawTransform();}));
['vectorX','vectorY'].forEach(id=>$(id).addEventListener('input',drawTransform));

// Lab 03 — weights are stored as output rows: [A→1, B→1, A→2, B→2].
const networkPresets={friendly:[.9,.2,.2,.9],contrast:[1,-1,-1,1],swap:[0,1,1,0]};
function networkWeights(){return all('[data-weight-input]').map(x=>Math.max(-2,Math.min(2,Number(x.value)||0)));}
function renderNetwork(){
  const a=Number($('inputA').value),b=Number($('inputB').value),w=networkWeights(),raw1=a*w[0]+b*w[1],raw2=a*w[2]+b*w[3],o1=Math.max(0,raw1),o2=Math.max(0,raw2);
  $('inputAValue').textContent=a.toFixed(2);$('inputBValue').textContent=b.toFixed(2);
  $('nodeA').style.opacity=.35+a*.65;$('nodeB').style.opacity=.35+b*.65;
  $('nodeOne').textContent=o1.toFixed(2);$('nodeTwo').textContent=o2.toFixed(2);
  all('#networkLines line').forEach((line,i)=>{const weight=w[i];line.style.stroke=weight<0?'#ff86bf':'#8be9ff';line.style.strokeWidth=String(2+Math.abs(weight)*6);line.style.opacity=String(.25+Math.abs(weight)*.35);});
  $('networkResult').textContent=`output 1 = ReLU(${a.toFixed(2)}×${w[0].toFixed(1)} + ${b.toFixed(2)}×${w[1].toFixed(1)}) = ${o1.toFixed(2)} · output 2 = ReLU(${a.toFixed(2)}×${w[2].toFixed(1)} + ${b.toFixed(2)}×${w[3].toFixed(1)}) = ${o2.toFixed(2)}`;
}
all('[data-network]').forEach(btn=>btn.addEventListener('click',()=>{const values=networkPresets[btn.dataset.network];all('[data-weight-input]').forEach((x,i)=>x.value=values[i]);all('[data-network]').forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));renderNetwork();}));
['inputA','inputB'].forEach(id=>$(id).addEventListener('input',renderNetwork));all('[data-weight-input]').forEach(x=>x.addEventListener('input',renderNetwork));

// Lab 04 — all four supplied states have real amplitudes, enough to show H exactly.
const qStates={
  zero:{amp:[1,0],label:'|0⟩',words:'Certain to measure 0. Hadamard spreads that certainty evenly across 0 and 1.'},
  one:{amp:[0,1],label:'|1⟩',words:'Certain to measure 1. Hadamard makes an even split, with a minus sign on the |1⟩ amplitude.'},
  plus:{amp:[Math.SQRT1_2,Math.SQRT1_2],label:'|+⟩',words:'An equal, in-phase superposition. Hadamard turns it into definite |0⟩.'},
  minus:{amp:[Math.SQRT1_2,-Math.SQRT1_2],label:'|−⟩',words:'An equal superposition with opposite signs. Hadamard turns it into definite |1⟩.'}
};
let qName='zero',qAmp=[1,0];
function cleanAmp(n){if(Math.abs(n)<1e-10)return 0;if(Math.abs(Math.abs(n)-1)<1e-10)return Math.sign(n);if(Math.abs(Math.abs(n)-Math.SQRT1_2)<1e-10)return Math.sign(n)*Math.SQRT1_2;return n;}
function ampLabel(n){if(n===0)return '0';if(n===1)return '1';if(n===-1)return '−1';if(Math.abs(n-Math.SQRT1_2)<1e-8)return '1/√2';if(Math.abs(n+Math.SQRT1_2)<1e-8)return '−1/√2';return n.toFixed(3);}
function stateLabel(a){const [x,y]=a;if(x===1&&y===0)return '|0⟩';if(x===0&&y===1)return '|1⟩';if(Math.abs(x-Math.SQRT1_2)<1e-8&&Math.abs(y-Math.SQRT1_2)<1e-8)return '|+⟩';if(Math.abs(x-Math.SQRT1_2)<1e-8&&Math.abs(y+Math.SQRT1_2)<1e-8)return '|−⟩';return `[${ampLabel(x)}, ${ampLabel(y)}]`;}
function renderQuantum(){
  const p0=Math.round(qAmp[0]**2*100),p1=Math.round(qAmp[1]**2*100);
  $('stateIn').textContent=qStates[qName].label;$('stateOut').textContent=stateLabel(qAmp);
  $('probZero').textContent=p0+'%';$('probOne').textContent=p1+'%';$('probZeroBar').style.width=p0+'%';$('probOneBar').style.width=p1+'%';
  $('amplitudeText').textContent=`amplitudes: [${ampLabel(qAmp[0])}, ${ampLabel(qAmp[1])}] · squares: [${p0}%, ${p1}%]`;
  $('quantumWords').textContent=qStates[qName].words;
}
all('[data-state]').forEach(btn=>btn.addEventListener('click',()=>{qName=btn.dataset.state;qAmp=[...qStates[qName].amp];all('[data-state]').forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));renderQuantum();}));
$('applyHadamard').addEventListener('click',()=>{const [a,b]=qAmp;qAmp=[cleanAmp((a+b)*Math.SQRT1_2),cleanAmp((a-b)*Math.SQRT1_2)];renderQuantum();});

// Feynman check — small integers keep arithmetic visible rather than tedious.
let challenge=null,challengeSolved=false;
function randomInt(min,max){const span=max-min+1;if(globalThis.crypto?.getRandomValues){const a=new Uint32Array(1),limit=Math.floor(4294967296/span)*span;do crypto.getRandomValues(a);while(a[0]>=limit);return min+a[0]%span;}return min+Math.floor(Math.random()*span);}
function makeMatrix(){return [[randomInt(-2,4),randomInt(-2,4)],[randomInt(-2,4),randomInt(-2,4)]];}
function matrixMarkup(m){return `<div class="matrix">${m.flat().map(n=>`<span>${n}</span>`).join('')}</div>`;}
function newChallenge(){
  const a=makeMatrix(),b=makeMatrix();challenge={a,b,c:product(a,b)};challengeSolved=false;
  $('challengeEquation').innerHTML=`${matrixMarkup(a)}<span class="operator">×</span>${matrixMarkup(b)}<span class="operator">=</span><span class="operator">?</span>`;
  all('.answer-matrix input').forEach(x=>{x.value='';x.removeAttribute('aria-invalid');});
  $('challengeFeedback').className='feedback';$('challengeFeedback').textContent='Take it one cell at a time.';
}
$('checkChallenge').addEventListener('click',()=>{
  const inputs=all('.answer-matrix input'),values=inputs.map(x=>x.value.trim()===''?NaN:Number(x.value)),answer=challenge.c.flat(),correct=values.every((v,i)=>v===answer[i]);
  inputs.forEach((x,i)=>x.setAttribute('aria-invalid',String(values[i]!==answer[i])));
  if(correct){
    $('challengeFeedback').className='feedback good';$('challengeFeedback').textContent='Yes. Four row-column conversations, all correct. Teach it to somebody imaginary.';
    if(!challengeSolved){challengeSolved=true;progress.solved++;persist();renderProgress();}
  }else{
    const first=values.findIndex((v,i)=>v!==answer[i]),r=Math.floor(first/2),c=first%2;
    $('challengeFeedback').className='feedback bad';$('challengeFeedback').textContent=`Recheck row ${r+1} × column ${c+1}: ${challenge.a[r][0]}×${challenge.b[0][c]} + ${challenge.a[r][1]}×${challenge.b[1][c]}.`;
    inputs[first]?.focus();
  }
});
$('newChallenge').addEventListener('click',newChallenge);

drawMultiply();drawTransform();renderNetwork();renderQuantum();renderProgress();newChallenge();
