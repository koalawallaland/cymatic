'use strict'
const $=id=>document.getElementById(id), key='crynet001-v1', topics=['AI & cybernetics','Physics & science','Creative tech','Primary research','Opportunities','Art & music','Discovery'], questions=['Found intended topics','Could direct my attention','Discovered something unexpected','Spent longer than intended','Felt pressure to follow AI advice']
const sum=a=>a.reduce((x,y)=>x+y,0), mean=a=>sum(a)/a.length
const avg=rows=>topics.map((_,i)=>mean(rows.map(r=>r.feed[i])))
const fit=(a,b)=>1-sum(a.map((x,i)=>Math.abs(x-b[i])))/200
const now=()=>new Date().toISOString(), date=()=>new Date().toDateString()
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let raw,state
function fail(message){$('error').textContent=message}
function save(){
 try{
 if(localStorage.getItem(key)!==raw)throw Error()
 const next=JSON.stringify(state)
 localStorage.setItem(key,next)
 raw=next
 fail('')
 return true
 }catch{fail('Save failed. Check storage or changes in another tab. Back up before reloading.');return false}
}
function schedule(){
 const a=['A','B','C']
 for(let i=2;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return ['Baseline',...a,Math.random()<.5?'B':'C','Withdrawal']
}
const metrics=['alignment','diversity','unwanted','discrepancy','minutes','agency','forecast','previous']
function stats(rows){
 if(!rows.length)return '<p>No completed sessions yet.</p>'
 const groups=[...new Set(rows.map(r=>r.phase))]
 const means={}
 for(const g of groups){
 const days=rows.filter(r=>r.phase===g)
 means[g]=metrics.map(k=>{let values=days.map(r=>r[k]).filter(Number.isFinite);return values.length?mean(values):null})
 }
 const show=(v,i)=>v===null?'—':[0,2,3,6,7].includes(i)?(100*v).toFixed(1)+'%':v.toFixed(2)
 let html='<div class=scroll><table><tr><th>Mean</th>'+groups.map(g=>'<th>'+esc(g)+' · '+rows.filter(r=>r.phase===g).length+'d</th>').join('')+'</tr>'+metrics.map((k,i)=>'<tr><th>'+k+'</th>'+groups.map(g=>'<td>'+show(means[g][i],i)+'</td>').join('')+'</tr>').join('')+'</table></div>'
 if(means.B&&means.C)html+='<p>C versus B · '+metrics.slice(0,6).map((k,i)=>{
 const b=means.B[i],delta=means.C[i]-b,rel=[2,3,4].includes(i)
 return k+' '+(rel&&!b?'n/a':(delta>0?'+':'')+(rel?100*delta/b:i===0?100*delta:delta).toFixed(2)+(rel?'%':i===0?' pp':''))
 }).join(' · ')+'</p>'
 return html
}
fetch('../../blog/observer-observed/results.json',{cache:'no-store'}).then(r=>r.json()).then(r=>{
 $('ledger').innerHTML=(r.sessions.length?stats(r.sessions):'No observations published yet. Only reviewed daily summaries appear here.')+'<p>v1 · Initial protocol</p>'+r.revisions.map(esc).join('<br>')
}).catch(()=>$('ledger').textContent='Public ledger unavailable. Local recording still works.')
const number=(id,label,min,max,value='')=>'<label>'+label+'<input required type=number id="'+id+'" min="'+min+'" max="'+max+'" value="'+esc(value)+'"></label>'
const select=(id,label,opts,v='')=>'<label>'+label+'<select required id="'+id+'"><option value="">Choose</option>'+opts.map(x=>'<option '+(x===v?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
const val=id=>$(id).value
function download(obj,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}))
 a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function validBackup(r){
 const {plan,days,draft}=r
 if(!Array.isArray(plan)||plan.length!==6||plan[0]!=='Baseline'||plan[5]!=='Withdrawal'||
 !['B','C'].includes(plan[4])||plan.slice(1,4).sort().join(',')!=='A,B,C'||
 !plan.every(x=>typeof x==='string')||typeof r.surface!=='string'||!Array.isArray(days)||days.length>42)return false
 const vector=a=>Array.isArray(a)&&a.length===7&&a.every(x=>Number.isFinite(x)&&x>=0&&x<=100)&&Math.abs(sum(a)-100)<1e-6
 const item=x=>topics.includes(x.topic)&&['Skipped','Watched','Liked','Saved','Shared'].includes(x.action)&&
 ['Followed','Recommended','Unknown'].includes(x.source)&&['New','Familiar'].includes(x.known)&&
 Array.isArray(x.ratings)&&x.ratings.length===5&&x.ratings.every(v=>Number.isInteger(v)&&v>=0&&v<=5)
 const session=(d,i)=>i<42&&d.phase===plan[Math.floor(i/7)]&&vector(d.target)&&d.target.every(Number.isInteger)&&
 (i?vector(d.prediction):d.prediction===null)&&Array.isArray(d.items)&&d.items.length<=50&&d.items.every(item)&&
 (!d.edit||(item(d.edit)&&d.items.length<50))
 return days.every((d,i)=>session(d,i)&&d.items.length===50&&vector(d.feed)&&metrics.every(k=>
 (i===0&&['forecast','previous'].includes(k))?d[k]===null:Number.isFinite(d[k])))&&(!draft||session(draft,days.length))
}
function render(){
 const {days,plan,draft:d}=state,n=days.length,last=days.at(-1),phase=plan?.[Math.floor(n/7)]
 const app=$('app')
 app.innerHTML='<small>'+n+' / 42 sessions completed</small><progress value="'+n+'" max="42"></progress><div id=work></div>'+stats(days)+'<div class=row><button id=backup>Private backup</button><button id=export>Export daily aggregates</button><button id=clear>Erase local study</button></div><p>Aggregate export includes daily scores and phases only. Publication requires separate review.</p><label>Restore private backup<input type=file accept=".json" id=restore></label>'
 $('backup').onclick=()=>download(state,'private-crynet-'+n)
 $('export').onclick=()=>download({sessions:days.map((d,i)=>Object.fromEntries([['day',i+1],['phase',d.phase],...metrics.map(k=>[k,d[k]])])),revisions:[]},'results')
 $('clear').onclick=()=>{if(confirm('Erase this local study including unfinished entries?')){state={days:[]};if(save())render()}}
 $('restore').onchange=async e=>{
 try{
 const r=JSON.parse(await e.target.files[0].text())
 if(!validBackup(r))throw Error()
 if(confirm('Replace this browser’s study with '+r.days.length+' completed sessions?')){state=r;if(save())render()}
 }catch{fail('Cannot restore this file. Use a private pilot backup.')}
 }
 const w=$('work')
 if(!plan){
 w.innerHTML='<form><label>Platform and recommendation surface<input required maxlength=80 placeholder="Instagram Reels" id=surface></label><p><button class=primary>Begin 42-day pilot</button></p></form>'
 w.firstChild.onsubmit=e=>{e.preventDefault();state.surface=val('surface');state.plan=schedule();if(save())render()}
 return
 }
 w.innerHTML='<p>'+esc(state.surface)+' · '+plan.map(esc).join(' → ')+'</p>'
 if(n===42||last?.date===date()){w.innerHTML+=n===42?'Study complete.':'Session saved. Return tomorrow for the next session.';return}
 w.innerHTML+='<h3>Day '+(n+1)+' · '+esc(phase)+'</h3><p>'+({A:'Browse as usual.',B:'Curate intentionally without AI.',C:'Review optional AI advice before browsing.',Baseline:'Observe your normal routine.',Withdrawal:'Return to ordinary use without assistance.'})[phase]+'</p><form id=entry></form>'
 const f=$('entry')
 function submit(html,action){
 f.innerHTML=html+'<p><button class=primary>'+action[0]+'</button></p>'
 f.onsubmit=e=>{e.preventDefault();if(action[1]()!==false&&save()){render();$('work').scrollIntoView()}}
 }
 if(!d){
 submit('<p>Set today’s target percentages before browsing.</p><div class=grid>'+topics.map((t,i)=>number('t'+i,t,0,100,(last?.target||[20,15,15,15,10,10,15])[i])).join('')+'</div><output id=total></output>', ['Lock goals & timestamp forecast',()=>{
 const target=topics.map((_,i)=>+val('t'+i))
 if(sum(target)!==100){fail('Targets must total 100%.');return false}
 state.draft={target,phase,started:now(),prediction:n?avg(days.slice(-7)):null,items:[]}
 }])
 f.oninput=()=>$('total').value=sum(topics.map((_,i)=>+val('t'+i)))+' / 100%'
 f.oninput();return
 }
 if(phase==='C'&&!d.advice){
 const prompt='Act as my Sovereign Twin. Suggest one optional feed curation action and one way to preserve unexpected discovery. Explain uncertainty and a reason to decline. Target % / recent average %: '+topics.map((t,i)=>t+' '+d.target[i]+' / '+d.prediction[i].toFixed(1)).join(', ')
 submit('<label>Copy into your chosen AI assistant<textarea readonly rows=6 id=prompt>'+esc(prompt)+'</textarea></label><button type=button id=copy>Copy prompt</button><label>Assistant and advice, or reason unavailable<textarea required id=reply></textarea></label>'+select('choice','Decision',['Accept','Modify','Decline','Unavailable']),['Record decision',()=>{d.advice=[val('reply'),val('choice'),now()]}])
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(prompt);$('copy').textContent='Copied'}catch{$('prompt').select()}}
 return
 }
 const j=d.items.length
 if(j&&!d.edit){
 w.insertAdjacentHTML('beforeend','<button id=undo>Edit previous item</button>')
 $('undo').onclick=()=>{d.edit=d.items.pop();if(save())render()}
 }
 if(j<50){
 const prev=d.edit||{}
 submit('<h3>Recommendation '+(j+1)+' / 50</h3><div class=grid>'+select('topic','Topic',topics,prev.topic)+select('action','Engagement',['Skipped','Watched','Liked','Saved','Shared'],prev.action)+select('source','Source',['Followed','Recommended','Unknown'],prev.source)+select('known','Familiarity',['New','Familiar'],prev.known)+['Alignment','Novelty','Credibility','Intensity','Want more'].map((t,i)=>select('r'+i,t,[0,1,2,3,4,5],prev.ratings?.[i])).join('')+'</div>', ['Save item',()=>{
 d.items.push({topic:val('topic'),action:val('action'),source:val('source'),known:val('known'),ratings:Array.from({length:5},(_,i)=>+val('r'+i))});delete d.edit
 }])
 return
 }
 submit('<p>Daily reflection · 1 strongly disagree to 7 strongly agree</p><div class=grid>'+questions.map((q,i)=>select('q'+i,q,[1,2,3,4,5,6,7])).join('')+number('minutes','Minutes',1,1440)+'</div>', ['Finish session',()=>{
 const feed=topics.map(t=>2*d.items.filter(x=>x.topic===t).length), low=d.items.filter(x=>x.ratings[4]<=1), answers=questions.map((_,i)=>+val('q'+i))
 days.push({...d,date:date(),finished:now(),feed,answers,alignment:fit(feed,d.target),diversity:-sum(feed.filter(Boolean).map(x=>x/100*Math.log(x/100)))/Math.log(7),unwanted:low.length/50,discrepancy:low.filter(x=>x.action!=='Skipped').length/50,minutes:+val('minutes'),agency:answers[1],forecast:n?fit(feed,d.prediction):null,previous:n?fit(feed,last.feed):null})
 delete state.draft
 }])
}
try{raw=localStorage.getItem(key);state=JSON.parse(raw)||{days:[]};render()}catch{fail('Cannot open local storage. Check browser settings or restore a backup.')}
