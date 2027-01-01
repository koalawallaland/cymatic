export function rms(values){return Math.sqrt(values.reduce((a,x)=>a+x*x,0)/values.length);}
export function geometrySummary(reference,model,cutoff=4){
 const byId=new Map(reference.residues.map(r=>[r[0],r]));
 const rows=model.rows.map(r=>{const ref=byId.get(r[0]);return {id:r[0],residue:ref[1],error:Math.hypot(r[1]-ref[2],r[2]-ref[3],r[3]-ref[4]),refDistance:ref[5],modelDistance:r[5],plddt:r[6]};});
 const contacts=rows.filter(r=>r.refDistance<=cutoff);
 return {rmsd:rms(rows.map(r=>r.error)),pocketRmsd:rms(contacts.map(r=>r.error)),contacts,rows,shared:contacts.filter(r=>r.modelDistance<=cutoff).length};
}
export function comparisonCsv(reference,model){
 const rows=geometrySummary(reference,model).rows;
 return ['uniprot_residue,amino_acid,ca_deviation_A_rounded_trace,reference_min_heavy_atom_distance_A,comparison_min_distance_to_fixed_reference_ligand_A,plddt',...rows.map(r=>[r.id,r.residue,r.error.toFixed(3),r.refDistance.toFixed(3),r.modelDistance.toFixed(3),r.plddt===null?'':r.plddt].join(','))].join('\n')+'\n';
}
const fmt=n=>Number(n).toFixed(3)+' Å';
function init(ref,data){
 const $=s=>document.getElementById(s);const canvas=$('overlay-fold'),g=canvas.getContext('2d'),profile=$('deviation-profile'),p=profile.getContext('2d');
 const map=new Map(ref.residues.map(r=>[r[0],r])),pocket=new Set(data.referenceContacts);let model=data.models[0],selected=72,yaw=.52,pitch=.48,drag=null;
 function rebuildSelect(){
  const opts=model.rows.map(r=>{const o=document.createElement('option');o.value=r[0];o.textContent=map.get(r[0])[1]+r[0]+(pocket.has(r[0])?' · crystal contact':'');return o;});
  $('residue-select').replaceChildren(...opts);if(!model.rows.some(r=>r[0]===selected))selected=72;$('residue-select').value=selected;
 }
 function readout(){
  $('ov-matched').textContent=model.matched;$('ov-rmsd').textContent=fmt(model.rmsd);$('ov-pocket').textContent=fmt(model.pocketRmsd);$('ov-med').textContent=fmt(model.medianDeviation);$('overlay-legend').textContent=model.id;
  let s='Largest Cα displacement: '+map.get(model.maxResidue)[1]+model.maxResidue+' ('+fmt(model.maxDeviation)+').';
  if(model.meanPlddt!==undefined)s+=' Mean pLDDT '+model.meanPlddt.toFixed(2)+' across 135 model residues; 130 above 90. Residue 1 is absent from the crystal reference.';
  else if(model.missingReference.length)s+=' Missing resolved residue: '+model.missingReference.join(', ')+'. No pLDDT for experimental chains.';
  else s+=' Experimental chain, not a prediction; no pLDDT.';
  $('ov-summary').textContent=s;
  $('confidence-label').hidden=model.kind!=='prediction';
  $('profile-caption').textContent=model.kind==='prediction'?'Cα deviation and model local confidence. Gold dots mark the eight reference contact residues.':'Cα deviation in the selected experimental chain. Gold dots mark reference contacts; no pLDDT for a crystal.';
  $('contact-summary').textContent=model.sharedContacts.length+' of '+pocket.size+' crystal-defined residues are still within 4 Å of the fixed experimental ligand in this aligned structure.'+(model.measuredContacts?' Its own measured ligand has '+model.measuredContacts.length+' contacts at 4 Å.':'')+' This is comparison geometry, not a prediction of binding.';
 }
 function probe(){
  const row=model.rows.find(r=>r[0]===selected),base=map.get(selected);if(!row||!base)return;
  $('residue-probe').textContent=base[1]+selected+' · UniProt\nCα displacement: '+fmt(row[4])+'\nReference heavy-atom distance: '+fmt(base[5])+'\nComparison to fixed ligand: '+fmt(row[5])+'\npLDDT: '+(row[6]===null?'Not applicable':row[6].toFixed(2))+(pocket.has(selected)?'\nCrystal contact at 4 Å':'');
  const tr=[];
  for(const id of data.referenceContacts){const r=model.rows.find(x=>x[0]===id),b=map.get(id);const rowEl=document.createElement('tr');if(id===selected)rowEl.classList.add('active');const cell=document.createElement('td'),button=document.createElement('button');button.type='button';button.textContent=b[1]+id;button.addEventListener('click',()=>select(id));cell.append(button);rowEl.append(cell);for(const v of [fmt(b[5]),r?fmt(r[5]):'—',r?fmt(r[4]):'—',r&&r[6]!==null?r[6].toFixed(2):'—']){const td=document.createElement('td');td.textContent=v;rowEl.append(td);}tr.push(rowEl);}
  $('pocket-table').replaceChildren(...tr);
 }
 function draw(){
  const W=canvas.width,H=canvas.height,zoom=$('zoom-site').checked,origin=zoom?map.get(selected).slice(2,5):[0,0,0],scale=zoom?18:10.4;
  const project=(x,y,z)=>{x-=origin[0];y-=origin[1];z-=origin[2];const a=x*Math.cos(yaw)-z*Math.sin(yaw),b=x*Math.sin(yaw)+z*Math.cos(yaw);return [W/2+a*scale,H/2-(y*Math.cos(pitch)-b*Math.sin(pitch))*scale,y*Math.sin(pitch)+b*Math.cos(pitch)];};
  g.lineCap='butt';g.shadowBlur=0;g.clearRect(0,0,W,H);g.strokeStyle='#473450';g.lineWidth=.7;for(let x=0;x<W;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}for(let y=0;y<H;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
  const refPts=ref.residues.map(r=>({id:r[0],p:project(r[2],r[3],r[4])}));const comp=model.rows.map(r=>({id:r[0],p:project(r[1],r[2],r[3])}));const compmap=new Map(comp.map(r=>[r.id,r.p]));const items=[];
  function trace(pts,color,visible){if(!visible)return;for(let i=1;i<pts.length;i++){if(pts[i].id!==pts[i-1].id+1)continue;const a=pts[i-1].p,b=pts[i].p;items.push({z:(a[2]+b[2])/2,show(){g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineWidth=3.4;g.lineCap='round';g.strokeStyle=color;g.stroke();}});}for(const pt of pts){items.push({z:pt.p[2]+.01,show(){g.beginPath();g.arc(pt.p[0],pt.p[1],pt.id===selected?6:pocket.has(pt.id)?3.8:1.7,0,2*Math.PI);g.fillStyle=pt.id===selected?'#a3e9d5':color;g.fill();}});}}
  trace(refPts,'rgba(237,181,227,.85)',$('show-ref').checked);trace(comp,'rgba(140,183,250,.92)',$('show-model').checked);
  if($('show-vectors').checked&&$('show-ref').checked&&$('show-model').checked)for(const r of refPts){const b=compmap.get(r.id);if(!b)continue;items.push({z:(r.p[2]+b[2])/2,show(){g.beginPath();g.moveTo(r.p[0],r.p[1]);g.lineTo(b[0],b[1]);g.strokeStyle=r.id===selected?'#a3e9d5':'rgba(255,214,139,.56)';g.lineWidth=r.id===selected?2:1;g.stroke();}});}
  if($('show-ligand').checked)for(const l of ref.ligand){const pt=project(l[3],l[4],l[5]);items.push({z:pt[2],show(){g.beginPath();g.arc(pt[0],pt[1],4.4,0,Math.PI*2);g.fillStyle=l[2]==='O'?'#ffc59a':'#f0dc9b';g.fill();}});}
  items.sort((a,b)=>a.z-b.z).forEach(o=>o.show());g.fillStyle='#dfc7e7';g.font='13px monospace';g.fillText('6B94 A  /  '+model.id,14,23);
 }
 function chart(){
  const targetW=Math.max(280,Math.round(profile.clientWidth)),targetH=Math.max(150,Math.round(profile.clientHeight));if(profile.width!==targetW)profile.width=targetW;if(profile.height!==targetH)profile.height=targetH;
  const W=profile.width,H=profile.height,left=40,right=W-32,top=24,bottom=H-30,high=Math.max(1,Math.ceil(model.maxDeviation));
  const xx=i=>left+(i-2)/133*(right-left),yy=v=>bottom-(v/high)*(bottom-top),cy=v=>bottom-(v/100)*(bottom-top);
  p.lineCap='butt';p.clearRect(0,0,W,H);p.font='12px monospace';p.textAlign='right';for(let i=0;i<=4;i++){let v=high*i/4,y=yy(v);p.strokeStyle='#604669';p.lineWidth=.7;p.beginPath();p.moveTo(left,y);p.lineTo(right,y);p.stroke();p.fillStyle='#d4bfde';p.fillText(v.toFixed(1),left-5,y+3);}
  p.fillStyle='#d4bfde';p.textAlign='left';p.fillText('Å',12,15);p.textAlign='center';for(const id of (W<450?[2,35,70,105,135]:[2,25,50,75,100,125,135]))p.fillText(String(id),xx(id),H-12);
  p.beginPath();let prev=null;for(const row of model.rows){let x=xx(row[0]),y=yy(row[4]);if(prev===null||row[0]!==prev+1)p.moveTo(x,y);else p.lineTo(x,y);prev=row[0];}p.strokeStyle='#9abdfa';p.lineWidth=2;p.stroke();
  if(model.kind==='prediction'&&$('show-confidence').checked){p.setLineDash([5,4]);p.strokeStyle='#a3e9d5';p.beginPath();model.rows.forEach((r,i)=>i?p.lineTo(xx(r[0]),cy(r[6])):p.moveTo(xx(r[0]),cy(r[6])));p.stroke();p.setLineDash([]);p.fillStyle='#a3e9d5';p.textAlign='left';p.fillText('100',right+4,top+4);p.fillText('0',right+4,bottom+4);}
  for(const row of model.rows)if(pocket.has(row[0])){p.beginPath();p.arc(xx(row[0]),yy(row[4]),3.5,0,2*Math.PI);p.fillStyle='#f0dc9b';p.fill();}
  p.strokeStyle='#a3e9d5';p.lineWidth=1;p.beginPath();p.moveTo(xx(selected),top);p.lineTo(xx(selected),bottom);p.stroke();
 }
 function select(id){if(!model.rows.some(r=>r[0]===Number(id)))return;selected=Number(id);$('residue-select').value=selected;probe();draw();chart();}
 $('structure-select').addEventListener('change',()=>{model=data.models[Number($('structure-select').value)];rebuildSelect();readout();probe();draw();chart();});
 $('residue-select').addEventListener('change',()=>select($('residue-select').value));$('show-confidence').addEventListener('change',chart);
 for(const id of ['show-ref','show-model','show-ligand','show-vectors','zoom-site'])$(id).addEventListener('change',draw);
 document.querySelectorAll('[data-orbit]').forEach(b=>b.addEventListener('click',()=>{yaw+=Number(b.dataset.orbit)*.35;draw();}));$('overlay-reset').addEventListener('click',()=>{yaw=.52;pitch=.48;$('zoom-site').checked=false;draw();});
 canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.012;pitch+=(e.clientY-drag[1])*.012;drag=[e.clientX,e.clientY];draw();});for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{drag=null;});
 profile.addEventListener('click',e=>{const rect=profile.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*profile.width,id=2+(x-40)/(profile.width-32-40)*133;const closest=model.rows.reduce((a,b)=>Math.abs(a[0]-id)<Math.abs(b[0]-id)?a:b);select(closest[0]);});
 $('export-comparison').addEventListener('click',()=>{const blob=new Blob([comparisonCsv(ref,model)],{type:'text/csv'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='crynet-'+model.id.replaceAll(' ','-')+'-geometry.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);});
 rebuildSelect();readout();probe();draw();chart();if(typeof ResizeObserver!=='undefined')new ResizeObserver(chart).observe(profile);
}
if(typeof document!=='undefined')Promise.all(['reference.json','structure-comparison.json'].map(f=>fetch(f).then(r=>{if(!r.ok)throw Error('Could not load '+f);return r.json();}))).then(([ref,d])=>init(ref,d)).catch(e=>{document.getElementById('ov-summary').textContent=e.message;});
