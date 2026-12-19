/* Cymatic Research / local-only shared record format, v1.
   No uploads, no background microphone access, no raw audio. */
(function(root){
'use strict';
const KEY='cymatic-research-v1', VERSION=1, MAX_SESSIONS=20, MAX_RECORDS=240;
const KINDS=['measurement','synthetic','model','setting','mixed','observation'];
const SOURCES=['lux','oracle','field','eikonal','research','qpl','geometry','perception','bentov','viewing'];
const nm=(v,fallback='')=>typeof v==='string'?v.trim().slice(0,240):fallback;
const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const id=()=>root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const clock=()=>new Date().toISOString();
function clean(value,depth=0){
 if(depth>8)return null;
 if(value===null||typeof value==='boolean')return value;
 if(typeof value==='number')return num(value);
 if(typeof value==='string')return value.slice(0,4000);
 if(Array.isArray(value))return value.slice(0,500).map(v=>clean(v,depth+1));
 if(value&&typeof value==='object'){
  const o=Object.create(null);
  for(const [k,v] of Object.entries(value).slice(0,100))if(!['__proto__','prototype','constructor'].includes(k))o[k.slice(0,100)]=clean(v,depth+1);
  return o;
 }
 return null;
}
function reference(v){
 if(!v||num(v.hz)===null||v.hz<55||v.hz>1700)return null;
 return {hz:Math.round(v.hz*100)/100, harmonics:Math.max(1,Math.min(8,Math.round(num(v.harmonics)||3))),
  kind:['manual','synthetic','estimated'].includes(v.kind)?v.kind:'manual', source:nm(v.source,'manual'), method:nm(v.method,'Chosen numerical reference'), recordId:nm(v.recordId), at:nm(v.at)||clock()};
}
function modes(hz,harmonics=3){
 const m=Math.max(1,Math.min(9,Math.round(1+2*Math.log2(Math.max(55,hz)/80))));
 const n=Math.max(2,Math.min(10,m+1+(Math.round(harmonics)%2)));
 return {m,n,depth:58};
}
function metrics(v){
 const out=Object.create(null);if(!v||typeof v!=='object')return out;
 for(const [k,m] of Object.entries(v).slice(0,48)){
  if(!m||num(m.value)===null||!nm(m.unit)||!nm(m.method)||['__proto__','constructor','prototype'].includes(k))continue;
  out[k.slice(0,70)]={value:m.value,unit:nm(m.unit),method:nm(m.method)};
 }return out;
}
function record(v){
 if(!v||!SOURCES.includes(v.source)||!KINDS.includes(v.kind))throw Error('Unknown source or evidence class.');
 const r={id:nm(v.id)||id(),at:nm(v.at)||clock(),source:v.source,kind:v.kind,title:nm(v.title,'Untitled capture'),note:nm(v.note),reference:reference(v.reference),metrics:metrics(v.metrics),params:clean(v.params)||{}};
 if(JSON.stringify(r).length>95000)throw Error('Capture exceeds 95 KB. Export original instrument data instead.');
 return r;
}
function blank(title='Research session',uid=id()){return {id:uid,title:nm(title,'Research session')||'Research session',created:clock(),updated:clock(),reference:null,protocol:{hypothesis:'',control:'',endpoint:'',notes:''},records:[]}}
function initial(){let s=blank('Research session','research-local');return {version:VERSION,active:s.id,sessions:[s]}}
function normalizeSession(v,newId=false){
 if(!v||!Array.isArray(v.records)||v.records.length>MAX_RECORDS)throw Error('Invalid or oversized session.');
 const s=blank(v.title,newId?id():nm(v.id)||id());s.created=nm(v.created)||clock();s.updated=nm(v.updated)||clock();
 s.reference=reference(v.reference);for(const k of Object.keys(s.protocol))s.protocol[k]=typeof v.protocol?.[k]==='string'?v.protocol[k].slice(0,4000):'';
 const ids=new Set();s.records=v.records.map(record).filter(r=>{if(ids.has(r.id))return false;ids.add(r.id);return true});return s;
}
function read(){
 const raw=root.localStorage.getItem(KEY);if(!raw)return initial();
 const v=JSON.parse(raw);if(v.version!==VERSION||!Array.isArray(v.sessions)||!v.sessions.length||v.sessions.length>MAX_SESSIONS)throw Error('Local archive cannot be read. Existing storage was not overwritten.');
 const sessions=v.sessions.map(s=>normalizeSession(s));return {version:VERSION,active:sessions.some(s=>s.id===v.active)?v.active:sessions[0].id,sessions};
}
function write(v){
 const json=JSON.stringify(v);if(json.length>3600000)throw Error('Local archive is full. Export a backup before starting another session.');
 root.localStorage.setItem(KEY,json);
 if(typeof root.dispatchEvent==='function'&&typeof root.CustomEvent==='function')root.dispatchEvent(new root.CustomEvent('cymatic-research-change'));
 return v;
}
function change(fn){const v=read();fn(v);return write(v)}
function active(v=read()){return v.sessions.find(s=>s.id===v.active)}
function newSession(title){return change(v=>{if(v.sessions.length>=MAX_SESSIONS)throw Error('20-session limit reached. Export and remove an unused session first.');const s=blank(title);v.sessions.unshift(s);v.active=s.id})}
function selectSession(uid){return change(v=>{if(!v.sessions.some(s=>s.id===uid))throw Error('Session not found.');v.active=uid})}
function rename(title){return change(v=>{const s=active(v);s.title=nm(title)||s.title;s.updated=clock()})}
function setProtocol(protocol){return change(v=>{const s=active(v);for(const k of Object.keys(s.protocol))if(typeof protocol[k]==='string')s.protocol[k]=protocol[k].slice(0,4000);s.updated=clock()})}
function setReference(ref){const r=reference(ref);if(!r)throw Error('A reference must be 55–1700 Hz.');return change(v=>{const s=active(v);s.reference=r;s.updated=clock()})}
function clearReference(){return change(v=>{const s=active(v);s.reference=null;s.updated=clock()})}
function capture(data){return change(v=>{const s=active(v);if(s.records.length>=MAX_RECORDS)throw Error('240-capture limit reached. Start a new session.');const r=record({...data,reference:data.reference??s.reference});s.records.unshift(r);s.updated=clock()})}
function removeRecord(uid){return change(v=>{const s=active(v);s.records=s.records.filter(r=>r.id!==uid);s.updated=clock()})}
function removeSession(uid){return change(v=>{v.sessions=v.sessions.filter(s=>s.id!==uid);if(!v.sessions.length)v.sessions.push(blank());if(!v.sessions.some(s=>s.id===v.active))v.active=v.sessions[0].id})}
function archive(){return {format:'cymatic-research',version:VERSION,exported:clock(),...read()}}
function importArchive(data){
 if(!data||data.format!=='cymatic-research'||data.version!==VERSION||!Array.isArray(data.sessions)||!data.sessions.length||data.sessions.length>MAX_SESSIONS)throw Error('Choose a valid Cymatic Research v1 JSON archive.');
 const incoming=data.sessions.map(s=>normalizeSession(s,true));return change(v=>{if(v.sessions.length+incoming.length>MAX_SESSIONS)throw Error('Import would exceed the 20-session limit.');v.sessions.unshift(...incoming);v.active=incoming[0].id})
}
function common(a,b){
 if(!a||!b)return [];
 return Object.entries(a.metrics).filter(([k,x])=>b.metrics[k]?.unit===x.unit&&b.metrics[k]?.method===x.method).map(([k,x])=>({key:k,unit:x.unit,method:x.method,a:x.value,b:b.metrics[k].value,delta:b.metrics[k].value-x.value}))
}
function download(name,obj){const u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function mount({source,rootId='researchDock',capture:getCapture,apply,getReference,applyLabel='Apply reference',captureLabel='Capture observation',referenceLabel='Use current reference'}){
 const parent=document.getElementById(rootId);if(!parent)return;
 const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a};
 const hub=el('a','cr-home','↖ Research room');hub.href='../research/';
 const label=el('span','cr-title','Research session');const ref=el('span','cr-ref','No reference');const row=el('div','cr-actions');
 const make=(name,fn)=>{const b=el('button','cr-button',name);b.type='button';b.addEventListener('click',()=>{try{const msg=fn();status.textContent=msg||'Saved locally.';refresh()}catch(e){status.textContent=e.message||'Local storage failed.'}});row.append(b);return b};
 const status=el('p','cr-status','Capture explicitly; no media is uploaded.');status.setAttribute('role','status');
 let applyBtn;
 if(apply)applyBtn=make(applyLabel,()=>{const r=active().reference;if(!r)throw Error('Set a shared reference in the research room first.');return apply(r)});
 if(getReference)make(referenceLabel,()=>{const r=getReference();setReference(r);return 'Shared reference set: '+r.hz.toFixed(1)+' Hz.'});
 make(captureLabel,()=>{const result=getCapture();capture({...result,source});return 'Captured in '+active().title+' · '+active().records.length+' records.'});
 const top=el('div','cr-top');top.append(hub,label,ref);parent.replaceChildren(top,row,status);parent.classList.add('cr-dock');
 function refresh(){try{const s=active();label.textContent=s.title;ref.textContent=s.reference?s.reference.hz+' Hz · '+s.reference.kind:'No shared reference';if(applyBtn)applyBtn.disabled=!s.reference}catch(e){label.textContent='Local archive unavailable';ref.textContent='';status.textContent=e.message;if(applyBtn)applyBtn.disabled=true}}
 root.addEventListener('storage',e=>{if(e.key===KEY)refresh()});root.addEventListener('cymatic-research-change',refresh);refresh();
}
root.CymaticResearch=Object.freeze({KEY,VERSION,KINDS,SOURCES,read,active,newSession,selectSession,rename,setProtocol,setReference,clearReference,capture,removeRecord,removeSession,archive,importArchive,reference,modes,common,download,mount});
})(globalThis);
