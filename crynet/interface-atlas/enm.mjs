// Section 07: can the predicted shape itself tell you which parts move?
// A Gaussian network model over the AlphaFold coordinates, scored against 80 crystal copies.
// Every number is read from enm.json, which the analysis wrote.
const NS='http://www.w3.org/2000/svg',INK='#f9effb',SOFT='#d3bfdc',GRID='#4b3a58';
const C={model:'#14a88a',crystal:'#c264c9',flat:'#d08a12'};
const ord=n=>{n=Math.round(n);const t=n%10,h=n%100;return n+(t===1&&h!==11?'st':t===2&&h!==12?'nd':t===3&&h!==13?'rd':'th');};
const el=(t,a={},x)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(x!=null)e.textContent=x;return e;};

// Spearman's rank correlation, with ties shared — the same statistic the analysis reports.
export function spearman(a,b){
 const rank=v=>{const n=v.length,o=[...v.keys()].sort((i,j)=>v[i]-v[j]),r=Array(n);
  for(let i=0;i<n;){let j=i;while(j+1<n&&v[o[j+1]]===v[o[i]])j++;const m=(i+j)/2;for(let k=i;k<=j;k++)r[o[k]]=m;i=j+1;}return r;};
 const x=rank(a),y=rank(b),n=x.length,mx=x.reduce((s,v)=>s+v,0)/n,my=y.reduce((s,v)=>s+v,0)/n;
 let p=0,sx=0,sy=0;for(let i=0;i<n;i++){const u=x[i]-mx,w=y[i]-my;p+=u*w;sx+=u*u;sy+=w*w;}
 return p/Math.sqrt(sx*sy);
}
// Which 5-residue windows are at least as mobile as the loop — the page's null comparison.
export function windowRank(v,from){
 const w=[];for(let i=0;i+5<=v.length;i++)w.push(v.slice(i,i+5).reduce((s,x)=>s+x,0)/5);
 const loop=w[from-1];return {atLeast:w.filter(x=>x>=loop-1e-9).length,total:w.length};
}

function chart(svg,d,src2,say){
 const wide=svg.parentElement.clientWidth>=560,W=wide?Math.round(svg.parentElement.clientWidth):380,L=30,R=10,H=300;
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.replaceChildren();
 const us=src2==='model'?d.residues:d.crystalResidues,mine=src2==='model'?d.model:d.fromCrystal;
 const obs=new Map(d.residues.map((u,i)=>[u,d.crystal[i]])),conf=new Map(d.residues.map((u,i)=>[u,d.plddt[i]]));
 const x=u=>L+(u-1)/134*(W-L-R),y=v=>252-v/100*192;
 svg.append(el('rect',{x:x(50.5),y:56,width:x(55.5)-x(50.5),height:196,fill:'#d08a12','fill-opacity':.16}));
 svg.append(el('text',{x:x(56.5),y:46,fill:INK,'font-size':14},'the loop, 51–55'));
 for(const t of [0,50,100]){svg.append(el('line',{x1:L,x2:W-R,y1:y(t),y2:y(t),stroke:GRID}));svg.append(el('text',{x:L-8,y:y(t)+4,fill:SOFT,'font-size':13,'text-anchor':'end'},t));}
 for(const u of [1,30,60,90,120])svg.append(el('text',{x:x(u),y:272,fill:SOFT,'font-size':13,'text-anchor':u===1?'start':'middle'},u));
 svg.append(el('text',{x:W-R,y:292,fill:SOFT,'font-size':13,'text-anchor':'end'},'residue number'));
 svg.append(el('text',{x:L,y:18,fill:INK,'font-size':14},'Percentile, 100 = moves most'));
 const path=(pairs,stroke,dash)=>{let s='',last=-9;for(const [u,v] of pairs){s+=(u===last+1?'L':'M')+x(u).toFixed(1)+' '+y(v).toFixed(1);last=u;}
  svg.append(el('path',Object.assign({d:s,fill:'none',stroke,'stroke-width':wide?2.4:1.6,'stroke-linejoin':'round'},dash?{'stroke-dasharray':dash}:{})));};
 path(d.residues.map((u,i)=>[u,d.crystal[i]]),C.crystal);
 path(us.map((u,i)=>[u,mine[i]]),C.model,'5 3');
 const cur=el('line',{y1:56,y2:252,stroke:INK,'stroke-width':1,visibility:'hidden'});svg.append(cur);
 const read=u=>{at=u;const m=us.indexOf(u);say('Residue '+u+': '+(m<0?'not scored':(src2==='model'?'predicted ':'springs put it ')+ord(mine[m])+' percentile')+', crystals '+(obs.has(u)?ord(obs.get(u)):'—')+', AlphaFold confidence '+(conf.get(u)??'—')+'.');};
 svg.setAttribute('tabindex','0');let at=53;
 const move=e=>{const b=svg.getBoundingClientRect(),u=Math.max(1,Math.min(135,Math.round(((e.clientX-b.left)/b.width*W-L)/(W-L-R)*134)+1));
  cur.setAttribute('x1',x(u));cur.setAttribute('x2',x(u));cur.setAttribute('visibility','visible');read(u);};
 svg.onpointermove=move;svg.onpointerdown=move;
 svg.onkeydown=ev=>{const k={ArrowLeft:-1,ArrowRight:1,Home:-999,End:999}[ev.key];if(k===undefined)return;ev.preventDefault();const first=cur.getAttribute('visibility')==='hidden';at=k===-999?1:k===999?135:first?at:Math.max(1,Math.min(135,at+k));cur.setAttribute('x1',x(at));cur.setAttribute('x2',x(at));cur.setAttribute('visibility','visible');read(at);};
}

function start(d){
 const $=id=>document.getElementById(id),say=t=>{$('enm-read').textContent=t;};
 const src=()=>document.querySelector('input[name="enm-src"]:checked').value;
 let wide=null;const draw=force=>{const w=$('enm-chart').parentElement.clientWidth;if(w===wide&&!force)return;wide=w;chart($('enm-chart'),d,src(),say);};
 // Everything the control affects is set here, and this runs on load too: a browser that
 // restores the radio after a reload must not leave the numbers describing the other run.
 const sync=force=>{const m=src()==='model',us2=m?d.residues:d.crystalResidues,arr=m?d.model:d.fromCrystal,mv=arr[us2.indexOf(53)];
  const n=d.stats.scored,rank=1+arr.filter(v=>v>mv).length;
  const rr=(m?d.stats.rho:d.stats.rhoFromCrystal).toFixed(2);for(const id of ['enm-rho','enm-rho2'])$(id).textContent=rr;
  $('enm-his').textContent=rank===1?'most mobile':ord(rank)+' of '+n;
  $('enm-his2').textContent=rank===1?'first of all '+n:ord(rank)+' of '+n;
  $('enm-which').textContent=m?'AlphaFold’s prediction':'the 6B94 crystal';
  $('enm-source-note').textContent=m?'Computed from AlphaFold’s coordinates alone — no crystal went into the calculation.':'The same calculation on the 6B94 crystal itself, as a control.';
  $('enm-chart').setAttribute('aria-label','Two lines along the 135 residues, both as percentiles among the '+n+' scored residues, for '+(m?'the AlphaFold prediction':'the 6B94 crystal')+'. They peak together at the loop around residue 53.');
  draw(force);};
 document.querySelectorAll('input[name="enm-src"]').forEach(el=>el.addEventListener('change',()=>sync(true)));
 sync(true);addEventListener('resize',()=>draw(false));
}
if(typeof document!=='undefined')fetch('enm.json?v=2').then(r=>{if(!r.ok)throw Error('http');return r.json();}).then(start).catch(()=>{document.getElementById('enm-read').textContent='The flexibility data didn’t load. Reload the page to try again.';});
