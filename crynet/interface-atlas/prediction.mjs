// The AlphaFold half of Interface Atlas: overlay viewer, loop chart, residue profile, family.
// Every number here comes from prediction.json, computed from public coordinate files.
export const COLORS={crystal:'#c264c9',model:'#14a88a',open:'#d08a12'};
const INK='#f9effb',SOFT='#d3bfdc',GRID='#4b3a58';

// A smooth curve through the C-alpha atoms. Chain breaks are left as gaps.
export function spline(ca,steps=5){
 const runs=[];let run=[];
 for(const p of ca){if(run.length&&p[0]!==run.at(-1)[0]+1){runs.push(run);run=[];}run.push(p);}
 if(run.length)runs.push(run);
 return runs.map(r=>{const out=[];for(let i=0;i<r.length-1;i++){const a=r[i-1]||r[i],b=r[i],c=r[i+1],d=r[i+2]||c;
  for(let s=0;s<steps;s++){const t=s/steps,q=[b[0]+(t<.5?0:1)];for(let k=1;k<4;k++)q.push(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t));out.push(q);}}
  out.push(r.at(-1).slice());return out;});
}
export function rotate([x,y,z],yaw,pitch){const a=x*Math.cos(yaw)-z*Math.sin(yaw),b=x*Math.sin(yaw)+z*Math.cos(yaw);return [a,y*Math.cos(pitch)-b*Math.sin(pitch),y*Math.sin(pitch)+b*Math.cos(pitch)];}
export function rmsd(a,b){const m=new Map(b.map(p=>[p[0],p]));let s=0,n=0;for(const p of a){const q=m.get(p[0]);if(!q)continue;s+=(p[1]-q[1])**2+(p[2]-q[2])**2+(p[3]-q[3])**2;n++;}return n?Math.sqrt(s/n):NaN;}
// Copies are [PDB ID, chain, His53 shift in angstroms, 1 = a ligand is in the pocket].
export function loopCounts(copies,far=5){const c={bound:0,empty:0,boundFar:0,emptyFar:0};for(const [, ,d,b] of copies){c[b?'bound':'empty']++;if(d>far)c[b?'boundFar':'emptyFar']++;}return c;}

const dim=(hex,k)=>'rgb('+[1,3,5].map((i,n)=>Math.round(parseInt(hex.slice(i,i+2),16)*k+[30,22,40][n]*(1-k))).join()+')';

// One rotatable canvas. layers() returns what to draw each time, so the switches stay simple.
export function viewer(canvas,{layers,view,label}){
 const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height,home=view().angle;let [yaw,pitch]=home,drag=null,queued=false;
 function draw(){queued=false;const v=view(),items=[],labels=[];
  const put=p=>{const q=rotate([p[0]-v.at[0],p[1]-v.at[1],p[2]-v.at[2]],yaw,pitch);return [W/2+q[0]*v.scale,H/2-q[1]*v.scale,q[2]];};
  const fade=z=>Math.max(.28,Math.min(1,.68+z/(v.depth*2)));
  g.clearRect(0,0,W,H);
  for(const L of layers()){
   for(const r of L.curves||[]){const p=r.map(q=>put(q.slice(1)));for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],z=(a[2]+b[2])/2,w=(L.width||5)*(1+z/60);
    items.push({z,draw(){g.lineCap='butt';g.strokeStyle='#120f19';g.globalAlpha=1;g.lineWidth=w+3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.lineCap='round';g.strokeStyle=dim(L.color,fade(z));g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}});}}
   for(const s of L.side||[]){const p=s[2].map(a=>put(a.slice(1)));for(const [i,j] of s[3]){const a=p[i],b=p[j],z=(a[2]+b[2])/2;items.push({z,draw(){g.lineCap='round';g.globalAlpha=1;g.strokeStyle='#120f19';g.lineWidth=8;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.globalAlpha=Math.max(.6,fade(z));g.strokeStyle=L.color;g.lineWidth=5;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();}});}
    if(L.names&&L.names.includes(s[0]))labels.push({p:p.at(-1),t:s[1]+s[0]+(s[0]===53&&L.tag?' '+L.tag:''),c:L.color});}
   for(const a of L.atoms||[]){const p=put(a.slice(3,6));items.push({z:p[2]+.4,draw(){g.globalAlpha=Math.max(.7,fade(p[2]));g.fillStyle='#120f19';g.beginPath();g.arc(p[0],p[1],(L.r||4)+1.5,0,7);g.fill();g.fillStyle=a[2]==='O'?'#ffe9a8':'#f2dc8b';g.beginPath();g.arc(p[0],p[1],L.r||4,0,7);g.fill();}});}
  }
  items.sort((a,b)=>a.z-b.z).forEach(o=>o.draw());g.globalAlpha=1;
  const k=Math.min(1.9,Math.max(1,W/(canvas.clientWidth||W)));g.font='600 '+Math.round(15*k)+'px ui-monospace,monospace';for(const l of labels){const x=Math.min(W-94*k,Math.max(6,l.p[0]+9)),y=Math.min(H-10,Math.max(44,l.p[1]-7));g.lineWidth=4;g.strokeStyle='#120f19';g.strokeText(l.t,x,y);g.fillStyle=l.c===COLORS.open?'#f5b95a':INK;g.fillText(l.t,x,y);}
  g.fillStyle=SOFT;g.font=Math.round(13*k)+'px ui-monospace,monospace';g.fillText(label(),14,12+12*k);
 }
 const ask=()=>{if(!queued){queued=true;requestAnimationFrame(draw);}};
 canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.012;if(e.pointerType==='mouse')pitch+=(e.clientY-drag[1])*.012;drag=[e.clientX,e.clientY];ask();});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{drag=null;});
 return {draw:ask,turn(a){yaw+=a;ask();},reset(){[yaw,pitch]=view().angle;ask();}};
}

const NS='http://www.w3.org/2000/svg';
function el(tag,attrs={},text){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;return e;}

// Every crystal copy as one dot: how far its His53 sits from where it is in 6B94 chain A.
function loopChart(svg,d,say){
 const small=svg.parentElement.clientWidth<560,W=small?380:Math.max(560,Math.round(svg.parentElement.clientWidth)),H=352,L=10,R=12,x=v=>L+v/16*(W-L-R),rows=[{b:1,y:116,t:'Ligand in the pocket'},{b:0,y:266,t:'No ligand in the pocket'}];svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.replaceChildren();
 for(let t=0;t<=15;t+=5){svg.append(el('line',{x1:x(t),x2:x(t),y1:30,y2:318,stroke:GRID}));svg.append(el('text',{x:x(t),y:340,fill:SOFT,'font-size':13,'text-anchor':t===0?'start':'middle'},t+(t===15?' Å':'')));}
 const af=d.stats.afHis53Shift;svg.append(el('line',{x1:x(af),x2:x(af),y1:10,y2:318,stroke:COLORS.model,'stroke-width':2.5,'stroke-dasharray':'6 4'}));svg.append(el('text',{x:x(af)+9,y:20,fill:INK,'font-size':14,'font-weight':600},'AlphaFold’s position'));
 for(const row of rows){const pts=d.copies.filter(c=>c[3]===row.b),placed=[];svg.append(el('text',{x:x(2.5),y:row.y+(row.b?5:-24),fill:INK,'font-size':small?13:15},row.t+' · '+pts.length));
  for(const c of pts){let n=0,y;const px=x(c[2]);do{y=row.y+(n%2?1:-1)*Math.ceil(n/2)*2.75;n++;}while(placed.some(q=>Math.hypot(q[0]-px,q[1]-y)<5.5)&&n<120);placed.push([px,y]);
   const far=c[2]>5,o=el('circle',{cx:px,cy:y,r:far?5:3,fill:far?COLORS.open:COLORS.crystal,stroke:'#1f172a','stroke-width':.8});const msg=c[0]+' chain '+c[1]+': '+c[2].toFixed(1)+' Å';o.append(el('title',{},msg));o.addEventListener('pointerenter',()=>say(msg+(c[3]?', ligand present.':', no ligand.')));svg.append(o);}}
 svg.append(el('text',{x:x(16)-4,y:298,fill:INK,'font-size':small?13:14,'text-anchor':'end'},'swung open'));
}

// Two small charts on one residue axis: distance on top, AlphaFold's own confidence below.
function profileChart(svg,d,say){
 const small=svg.parentElement.clientWidth<560,W=small?380:Math.max(560,Math.round(svg.parentElement.clientWidth)),L=30,R=10,x=u=>L+(u-1)/134*(W-L-R),y=v=>170-v/3.2*140,yc=v=>300-(v-40)/60*84;svg.setAttribute('viewBox','0 0 '+W+' 342');svg.replaceChildren();
 svg.append(el('rect',{x:x(50.5),y:30,width:x(55.5)-x(50.5),height:270,fill:'#d08a12','fill-opacity':.16}));svg.append(el('text',{x:x(56.5),y:60,fill:INK,'font-size':14},'the loop, 51–55'));
 for(const t of [0,1,2,3]){svg.append(el('line',{x1:L,x2:W-R,y1:y(t),y2:y(t),stroke:GRID}));svg.append(el('text',{x:L-8,y:y(t)+4,fill:SOFT,'font-size':13,'text-anchor':'end'},t));}
 for(const t of [50,70,90]){svg.append(el('line',{x1:L,x2:W-R,y1:yc(t),y2:yc(t),stroke:GRID}));svg.append(el('text',{x:L-8,y:yc(t)+4,fill:SOFT,'font-size':13,'text-anchor':'end'},t));}
 for(const u of [1,30,60,90,120])svg.append(el('text',{x:x(u),y:320,fill:SOFT,'font-size':13,'text-anchor':u===1?'start':'middle'},u));svg.append(el('text',{x:W-R,y:338,fill:SOFT,'font-size':13,'text-anchor':'end'},'residue number'));
 const line=(m,f)=>{let s='',last=-9;for(const [u,v] of m){s+=(u===last+1?'L':'M')+x(u).toFixed(1)+' '+f(v).toFixed(1);last=u;}return s;},ent=o=>Object.entries(o).map(([u,v])=>[+u,v]);
 svg.append(el('path',{d:line(ent(d.spread),y),fill:'none',stroke:COLORS.crystal,'stroke-width':2.4,'stroke-linejoin':'round'}));
 svg.append(el('path',{d:line(ent(d.deviation),y),fill:'none',stroke:COLORS.model,'stroke-width':2.4,'stroke-dasharray':'5 3'}));
 svg.append(el('path',{d:line(d.plddt.map((v,i)=>[i+1,v]),yc),fill:'none',stroke:COLORS.model,'stroke-width':2.4}));
 svg.append(el('text',{x:L,y:18,fill:INK,'font-size':14},'Distance, in Å'));svg.append(el('text',{x:L,y:204,fill:INK,'font-size':14},'AlphaFold’s confidence (pLDDT, 0–100)'));
 const cur=el('line',{y1:30,y2:300,stroke:INK,'stroke-width':1,visibility:'hidden'});svg.append(cur);
 svg.onpointermove=e=>{const b=svg.getBoundingClientRect(),u=Math.max(1,Math.min(135,Math.round(((e.clientX-b.left)/b.width*W-L)/(W-L-R)*134)+1));cur.setAttribute('x1',x(u));cur.setAttribute('x2',x(u));cur.setAttribute('visibility','visible');const s=d.spread[u],v=d.deviation[u];say('Residue '+u+': '+(s==null?'not resolved in every copy':'crystals spread '+s.toFixed(2)+' Å, prediction '+v.toFixed(2)+' Å off their average')+', confidence '+d.plddt[u-1].toFixed(0)+'.');};
}

function start(d,ref){
 const $=id=>document.getElementById(id),curves={closed:spline(d.closed.ca),model:spline(d.af.ca),open:spline(d.open.ca)},lig=ref.ligand;
 const at=[1,2,3].map(k=>d.closed.ca.reduce((s,p)=>s+p[k],0)/d.closed.ca.length),pocketAt=[0,1,2].map(k=>lig.reduce((s,l)=>s+l[3+k],0)/lig.length),h=d.open.ca.find(p=>p[0]===53),swingAt=pocketAt.map((v,i)=>(v+h[i+1])/2);
 const on=id=>$(id).checked,pocket=()=>$('view-pocket').checked;
 const v1=viewer($('loop-view'),{label:()=>pocket()?'SUGAR POCKET':'WHOLE PROTEIN',
  view:()=>pocket()?{at:on('loop-open')?swingAt:pocketAt,scale:on('loop-open')?15:20,depth:16,angle:[2.75,.35]}:{at,scale:10.4,depth:22,angle:[.52,.48]},
  layers:()=>{const p=pocket(),out=[],add=(k,c,src,names)=>out.push({tag:on('loop-open')?(k==='open'?'open':'closed'):'',curves:curves[k],color:c,width:p?4:5,side:p?src.side.filter(s=>[53,69].includes(s[0])):[],names:p?names:null});
   if(on('loop-crystal'))add('closed',COLORS.crystal,d.closed,[53,69]);if(on('loop-open'))add('open',COLORS.open,d.open,[53]);if(on('loop-model'))add('model',COLORS.model,d.af,on('loop-crystal')?[]:[53,69]);
   out.push({atoms:lig,r:p?7:4.4});return out;}});
 for(const id of ['loop-crystal','loop-model','loop-open'])$(id).addEventListener('change',v1.draw);
 for(const id of ['view-whole','view-pocket'])$(id).addEventListener('change',()=>{v1.reset();});
 document.querySelectorAll('[data-turn]').forEach(b=>b.addEventListener('click',()=>v1.turn(Number(b.dataset.turn)*.35)));$('loop-reset').addEventListener('click',v1.reset);v1.draw();
 let wide=null;const charts=()=>{const w=$('loop-chart').parentElement.clientWidth>=560;const n=w?$('loop-chart').parentElement.clientWidth:0;if(n===wide)return;wide=n;loopChart($('loop-chart'),d,t=>{$('loop-read').textContent=t;});profileChart($('profile-chart'),d,t=>{$('profile-read').textContent=t;});};charts();addEventListener('resize',charts);

 const sel=$('galectin');sel.replaceChildren(...d.family.map((m,i)=>{const o=document.createElement('option');o.value=i;o.textContent=m.name+(m.part?', '+m.part:'');return o;}));sel.value=d.family.findIndex(m=>m.name==='Galectin-16');
 const fam=()=>d.family[sel.value],cur=new Map(),curve=m=>{if(!cur.has(m))cur.set(m,spline(m.ca.map((p,i)=>[i,...p])));return cur.get(m);};
 const v2=viewer($('family-view'),{label:()=>'GALECTIN-1  +  '+fam().name.toUpperCase(),view:()=>({at,scale:10.4,depth:22,angle:[.52,.48]}),layers:()=>[{curves:curves.closed,color:COLORS.crystal,width:5},{curves:curve(fam()),color:COLORS.model,width:5}]});
 function pick(){const m=fam();$('fam-id').textContent=m.identity.toFixed(0)+'%';$('fam-tm').textContent=m.tm.toFixed(2);$('fam-note').textContent=m.name+(m.part?' ('+m.part+')':'')+', UniProt '+m.acc+', residues '+m.from+'–'+m.to+'. Average confidence '+m.plddt.toFixed(0)+'.';document.querySelectorAll('#fam-table tbody tr').forEach((r,i)=>r.classList.toggle('on',i===Number(sel.value)));v2.draw();}
 const KEY=['H','N','R','H','N','W','E','R'];$('fam-table').querySelector('tbody').replaceChildren(...d.family.map(m=>{const tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=m.name.replace('Galectin-','Gal-')+(m.part?m.part.startsWith('N')?' N':' C':'');tr.append(th);m.pocket.forEach((p,i)=>{const td=document.createElement('td');td.textContent=p[0]==='-'?'–':p[0];if(p[0]===KEY[i])td.className='same';td.title=p==='-'?'No matching residue':p;tr.append(td);});return tr;}));
 sel.addEventListener('change',pick);document.querySelectorAll('[data-fturn]').forEach(b=>b.addEventListener('click',()=>v2.turn(Number(b.dataset.fturn)*.35)));pick();
}
if(typeof document!=='undefined')Promise.all(['prediction.json?v=1','reference.json'].map(u=>fetch(u).then(r=>{if(!r.ok)throw Error('The structure data didn’t load. Reload the page to try again.');return r.json();}))).then(a=>start(...a)).catch(e=>{for(const id of ['overlay-read','loop-read','profile-read','fam-note'])document.getElementById(id).textContent=e.message;});
