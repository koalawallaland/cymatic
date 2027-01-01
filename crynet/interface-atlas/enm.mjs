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
export function windowRank(v,from,to){
 const w=[];for(let i=0;i+5<=v.length;i++)w.push(v.slice(i,i+5).reduce((s,x)=>s+x,0)/5);
 const loop=w[from-1];return {atLeast:w.filter(x=>x>=loop-1e-9).length,total:w.length};
}

function chart(svg,d,src,say){
 const wide=svg.parentElement.clientWidth>=560,W=wide?Math.round(svg.parentElement.clientWidth):380,L=30,R=10,H=300;
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.replaceChildren();
 const us=src==='model'?d.residues:d.crystalResidues,mine=src==='model'?d.model:d.fromCrystal;
 const obs=new Map(d.residues.map((u,i)=>[u,d.crystal[i]])),conf=new Map(d.residues.map((u,i)=>[u,d.plddt[i]]));
 const x=u=>L+(u-1)/134*(W-L-R),y=v=>252-v/100*212;
 svg.append(el('rect',{x:x(50.5),y:30,width:x(55.5)-x(50.5),height:222,fill:'#d08a12','fill-opacity':.16}));
 svg.append(el('text',{x:x(56.5),y:46,fill:INK,'font-size':14},'the loop, 51–55'));
 for(const t of [0,50,100]){svg.append(el('line',{x1:L,x2:W-R,y1:y(t),y2:y(t),stroke:GRID}));svg.append(el('text',{x:L-8,y:y(t)+4,fill:SOFT,'font-size':13,'text-anchor':'end'},t));}
 for(const u of [1,30,60,90,120])svg.append(el('text',{x:x(u),y:272,fill:SOFT,'font-size':13,'text-anchor':u===1?'start':'middle'},u));
 svg.append(el('text',{x:W-R,y:292,fill:SOFT,'font-size':13,'text-anchor':'end'},'residue number'));
 svg.append(el('text',{x:L,y:18,fill:INK,'font-size':14},'Percentile, 100 = moves most'));
 const path=(pairs,stroke,dash)=>{let s='',last=-9;for(const [u,v] of pairs){s+=(u===last+1?'L':'M')+x(u).toFixed(1)+' '+y(v).toFixed(1);last=u;}
  svg.append(el('path',Object.assign({d:s,fill:'none',stroke,'stroke-width':2.4,'stroke-linejoin':'round'},dash?{'stroke-dasharray':dash}:{})));};
 path(d.residues.map((u,i)=>[u,d.crystal[i]]),C.crystal);
 path(us.map((u,i)=>[u,mine[i]]),C.model,'5 3');
 const cur=el('line',{y1:30,y2:252,stroke:INK,'stroke-width':1,visibility:'hidden'});svg.append(cur);
 const read=u=>{const m=us.indexOf(u);say('Residue '+u+': '+(m<0?'not scored':'predicted '+ord(mine[m])+' percentile')+', crystals '+(obs.has(u)?ord(obs.get(u)):'—')+', AlphaFold confidence '+(conf.get(u)??'—')+'.');};
 const move=e=>{const b=svg.getBoundingClientRect(),u=Math.max(1,Math.min(135,Math.round(((e.clientX-b.left)/b.width*W-L)/(W-L-R)*134)+1));
  cur.setAttribute('x1',x(u));cur.setAttribute('x2',x(u));cur.setAttribute('visibility','visible');read(u);};
 svg.onpointermove=move;svg.onpointerdown=move;
}

function start(d){
 const $=id=>document.getElementById(id),say=t=>{$('enm-read').textContent=t;};
 const src=()=>document.querySelector('input[name="enm-src"]:checked').value;
 let wide=null;const draw=()=>{const w=$('enm-chart').parentElement.clientWidth;if(w===wide&&!draw.force)return;wide=w;draw.force=false;chart($('enm-chart'),d,src(),say);};
 document.querySelectorAll('input[name="enm-src"]').forEach(r=>r.addEventListener('change',()=>{draw.force=true;draw();
  const m=src()==='model';$('enm-rho').textContent=(m?d.stats.rho:d.stats.rhoFromCrystal).toFixed(2);
  $('enm-source-note').textContent=m?'Computed from AlphaFold’s coordinates, which never saw these crystals.':'The same calculation on the 6B94 crystal itself, as a control.';}));
 draw();addEventListener('resize',draw);
 // the overlap bars: how much of the real opening the softest motions account for
 const s=$('enm-modes'),n=10,w2=320,h=108;s.setAttribute('viewBox','0 0 '+w2+' '+h);
 d.overlapCumulative.slice(0,n).forEach((v,i)=>{const bw=(w2-40)/n;
  const r=el('rect',{x:20+i*bw+2,y:h-16-v*(h-48),width:bw-4,height:v*(h-48),fill:i<4?C.model:'#2f6f60',rx:3});
  r.append(el('title',{},(i+1)+' softest motion'+(i?'s':'')+': '+(v*100).toFixed(0)+'% of the real opening'));s.append(r);});
 s.append(el('text',{x:20,y:h-3,fill:SOFT,'font-size':11},'1'));s.append(el('text',{x:w2-20,y:h-3,fill:SOFT,'font-size':11,'text-anchor':'end'},'10 motions'));
 const rnd=d.stats.modes4Random*(h-48);s.append(el('line',{x1:20,x2:w2-20,y1:h-16-rnd,y2:h-16-rnd,stroke:C.flat,'stroke-width':2,'stroke-dasharray':'4 3'}));
 s.append(el('text',{x:20,y:12,fill:C.flat,'font-size':11},'dashed line: a random direction'));
}
if(typeof document!=='undefined')fetch('enm.json?v=1').then(r=>{if(!r.ok)throw Error('The flexibility data didn’t load. Reload the page to try again.');return r.json();}).then(start).catch(e=>{document.getElementById('enm-read').textContent=e.message;});
