export function portStates(filter=false){return {8000:'open',8001:'closed',8443:filter?'filtered':'closed'};}
export function shuffled(s){const a=[...s];let seed=7129;for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a.join('');}
export function alignLocal(a,b){
 const n=a.length,m=b.length, H=Array.from({length:n+1},()=>new Int32Array(m+1)), T=Array.from({length:n+1},()=>new Uint8Array(m+1));let best=0,bi=0,bj=0;
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const d=H[i-1][j-1]+(a[i-1]===b[j-1]?2:-1),u=H[i-1][j]-2,l=H[i][j-1]-2,v=Math.max(0,d,u,l);H[i][j]=v;T[i][j]=v===0?0:v===d?1:v===u?2:3;if(v>best){best=v;bi=i;bj=j;}}
 let i=bi,j=bj,x='',y='';while(i>0&&j>0&&H[i][j]>0){const t=T[i][j];if(t===1){x=a[--i]+x;y=b[--j]+y;}else if(t===2){x=a[--i]+x;y='-'+y;}else if(t===3){x='-'+x;y=b[--j]+y;}else break;}
 let matches=0;for(let k=0;k<x.length;k++)if(x[k]===y[k])matches++;
 return {score:best,x,y,matches,identity:x.length?matches/x.length:0,coverage:n?x.replaceAll('-','').length/n:0,startA:i+1,endA:bi,startB:j+1,endB:bj};
}
export function contactsAt(data,cutoff){return data.residues.filter(r=>r[5]<=cutoff).sort((a,b)=>a[5]-b[5]);}
function start(data){
 const $=id=>document.getElementById(id);let observed=false;
 function renderPorts(){for(const [port,state] of Object.entries(portStates($('filter').checked))){const el=$('port-'+port);el.textContent=observed?state:'?';el.dataset.state=observed?state:'';}$('port-status').textContent=observed?($('filter').checked?'One port open, one closed, one filtered. No reply does not establish the hidden state.':'One open service, two closed ports.'): 'No observation yet.';}
 $('reveal').addEventListener('click',()=>{observed=true;renderPorts();});$('filter').addEventListener('change',()=>{observed=false;renderPorts();});$('reset-ports').addEventListener('click',()=>{$('filter').checked=false;observed=false;renderPorts();});
 const seq=data.sequenceHuman; $('human').value=seq;
 function subject(){return $('compare').value==='self'?seq:$('compare').value==='shuffled'?shuffled(data.sequenceMouse):data.sequenceMouse;}
 function resetAlign(){$('subject').value=subject();for(const id of ['score','identity','coverage'])$(id).textContent='—';$('alignment').textContent='No alignment yet.';$('align-status').textContent='Choose a comparison and run the alignment.';}
 $('compare').addEventListener('change',resetAlign);resetAlign();
 $('align').addEventListener('click',()=>{const r=alignLocal(seq,subject());$('score').textContent=r.score;$('identity').textContent=(r.identity*100).toFixed(1)+'%';$('coverage').textContent=(r.coverage*100).toFixed(1)+'%';$('align-status').textContent=r.x.length? r.matches+' identical positions in '+r.x.length+' columns; human '+r.startA+'–'+r.endA+', subject '+r.startB+'–'+r.endB+'.':'No positive local alignment.';const lines=[];for(let i=0;i<r.x.length;i+=36){let a=r.x.slice(i,i+36),b=r.y.slice(i,i+36);lines.push('Human   '+a,'        '+[...a].map((c,j)=>c===b[j]?'|':' ').join(''),'Subject '+b,'');}$('alignment').textContent=lines.join('\n')||'No positive local alignment.';});
 $('copy-seq').addEventListener('click',async()=>{const fasta='>P09382 human galectin-1 public reference\n'+seq+'\n';try{await navigator.clipboard.writeText(fasta);$('align-status').textContent='Public FASTA copied.';}catch{$('human').focus();$('human').select();$('align-status').textContent='Sequence selected. Copy it using your device.';}});
 const canvas=$('fold'),g=canvas.getContext('2d');let yaw=.52,pitch=.48,drag=null;const sc=10.1,W=canvas.width,H=canvas.height;
 function project(x,y,z){const a=x*Math.cos(yaw)-z*Math.sin(yaw),b=x*Math.sin(yaw)+z*Math.cos(yaw),c=y*Math.cos(pitch)-b*Math.sin(pitch),d=y*Math.sin(pitch)+b*Math.cos(pitch);return [W/2+a*sc,H/2-c*sc,d];}
 function render(){
  const cutoff=Number($('cutoff').value),contacts=contactsAt(data,cutoff),ids=new Set(contacts.map(r=>r[0]));$('angstrom').value=cutoff.toFixed(1)+' Å';$('contacts').textContent=contacts.length;$('contact-list').replaceChildren(...contacts.map(r=>{const s=document.createElement('span');s.textContent=r[1]+r[0]+' · '+r[5].toFixed(2)+' Å';return s;}));if(!contacts.length)$('contact-list').textContent='No residues at this threshold.';
  g.lineCap='butt';g.shadowBlur=0;g.clearRect(0,0,W,H);g.strokeStyle='#473450';g.lineWidth=.7;for(let i=0;i<W;i+=30){g.beginPath();g.moveTo(i,0);g.lineTo(i,H);g.stroke();}for(let i=0;i<H;i+=30){g.beginPath();g.moveTo(0,i);g.lineTo(W,i);g.stroke();}
  const points=data.residues.map(r=>({p:project(r[2],r[3],r[4]),contact:ids.has(r[0])}));let items=[];
  for(let k=1;k<points.length;k++){if(data.residues[k][0]!==data.residues[k-1][0]+1)continue;let a=points[k-1].p,b=points[k].p;items.push({z:(a[2]+b[2])/2,draw(){g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineWidth=4;g.lineCap='round';g.strokeStyle='rgba(231,185,237,.68)';g.stroke();}});}
  for(const pt of points)items.push({z:pt.p[2],draw(){const p=pt.p;g.beginPath();g.arc(p[0],p[1],pt.contact?5.1:2.7,0,2*Math.PI);g.fillStyle=pt.contact?'#a3e9d5':'#dfb4eb';if(pt.contact){g.shadowBlur=7;g.shadowColor='#a3e9d5';}g.fill();g.shadowBlur=0;}});
  for(const l of data.ligand){const p=project(l[3],l[4],l[5]);items.push({z:p[2],draw(){g.beginPath();g.arc(p[0],p[1],l[2]==='O'?4.8:4,0,Math.PI*2);g.fillStyle=l[2]==='O'?'#ffca9c':'#f2dc8b';g.shadowBlur=7;g.shadowColor='#ffeab5';g.fill();g.shadowBlur=0;}});}
  items.sort((a,b)=>a.z-b.z).forEach(o=>o.draw());g.fillStyle='#d3bedc';g.font='12px monospace';g.fillText('6B94  /  CHAIN A + LACTULOSE C',14,22);
 }
 canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.012;pitch+=(e.clientY-drag[1])*.012;drag=[e.clientX,e.clientY];render();});for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{drag=null;});
 document.querySelectorAll('[data-rotate]').forEach(b=>b.addEventListener('click',()=>{yaw+=Number(b.dataset.rotate)*.35;render();}));$('reset-view').addEventListener('click',()=>{yaw=.52;pitch=.48;render();});$('cutoff').addEventListener('input',render);render();
}
if(typeof document!=='undefined')fetch('reference.json').then(r=>{if(!r.ok)throw Error('Reference data unavailable');return r.json();}).then(start).catch(e=>{document.getElementById('align-status').textContent=e.message;document.getElementById('port-status').textContent=e.message;document.getElementById('contact-list').textContent=e.message;});
