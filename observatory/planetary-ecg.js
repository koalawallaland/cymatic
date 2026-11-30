'use strict';
(() => {
const $=id=>document.getElementById(id), H=3600000, now=()=>Date.now(), NS='http://www.w3.org/2000/svg';
const localURL='data/planetary-ecg.json', rawURL='https://raw.githubusercontent.com/koalawallaland/cymatic/main/observatory/data/planetary-ecg.json';
const num=x=>x===null||x===undefined||x===''?NaN:Number(x);
const stamp=x=>{if(typeof x==='number')return x;if(typeof x!=='string')return NaN;return Date.parse(x.replace(' ','T')+(/(?:Z|[+-]\d\d:\d\d)$/.test(x)?'':'Z'))};
const age=t=>Number.isFinite(t)?Math.max(0,Math.floor((now()-t)/60000))+'m ago':'time unknown';
const time=t=>Number.isFinite(t)?new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}):'time unknown';
const fresh=(t,mins)=>Number.isFinite(t)&&now()-t<mins*60000&&t<now()+300000;
const txt=(id,t)=>{if($(id))$(id).textContent=t};
async function get(url){let c=new AbortController(),to=setTimeout(()=>c.abort(),13000);try{let r=await fetch(url,{cache:'no-store',signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(to)}}
const current='https://schumann.today/api/public/snapshot';
function fromDirect(d){const match=/^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2})$/.exec(d?.timestamp);if(!match)return null;return {sourceStatus:d.data_current===true?'current':'last available',samples:[{observedAt:match[3]+'-'+match[2]+'-'+match[1]+'T'+match[4]+':'+match[5]+':00Z',frequencies:d.frequencies}]}}
const ranges=[[5,10],[10,17],[17,24],[23,31]];
const valid=s=>Number.isFinite(stamp(s?.observedAt))&&stamp(s.observedAt)<now()+300000&&ranges.every(([lo,hi],i)=>{let v=num(s.frequencies?.['F'+(i+1)]);return v>=lo&&v<=hi});
let saved=[],sourceState='unavailable';
async function resonance(){let results=await Promise.allSettled([get(rawURL),get(localURL),get(current).then(fromDirect)]);let found=results.filter(r=>r.status==='fulfilled'&&r.value&&Array.isArray(r.value.samples)).map(r=>r.value);let rows=new Map(saved.map(s=>[stamp(s.observedAt),s]));let best=-Infinity;for(const f of found){for(const s of f.samples.filter(valid)){let t=stamp(s.observedAt);rows.set(t,s);if(t>best){best=t;sourceState=f.sourceStatus}}}if(!found.length)sourceState='unavailable';saved=[...rows.values()].sort((a,b)=>stamp(a.observedAt)-stamp(b.observedAt)).slice(-168);return saved}
function latest(){return saved.at(-1)}
function showMap(){let s=latest(),t=stamp(s?.observedAt);txt('ecg-map-hz',s?num(s.frequencies.F1).toFixed(3)+' Hz':'— Hz');txt('ecg-map-age',s?(sourceState==='current'&&fresh(t,150)?age(t):'Last stored · '+age(t)):'Open source monitor');}
if($('ecg-map-hz')){
 const modal=$('ecg-dialog'),frame=$('ecg-frame'),btn=$('ecg-open');
 function open(e){if(!modal?.showModal)return;e.preventDefault();if(!frame.src||frame.getAttribute('src')==='about:blank')frame.src='planetary-ecg.html?embed=1';modal.showModal();}
 btn?.addEventListener('click',open);$('ecg-close')?.addEventListener('click',()=>modal.close());$('ecg-map-meter')?.addEventListener('click',open);
 const update=()=>resonance().then(showMap);update();setInterval(()=>{if(!document.hidden)update()},300000);return;
}
if(new URLSearchParams(location.search).has('embed'))document.documentElement.classList.add('embed');
const el=(tag,attrs={},t)=>{let n=document.createElementNS(NS,tag);for(let [k,v]of Object.entries(attrs))n.setAttribute(k,v);if(t!==undefined)n.textContent=t;return n};
function graph(id,points,{start=now()-24*H,end=now(),lo=0,hi=9,color='#a6f4dc',bars=false,maxGap=Infinity,unit=''}={}){
 let svg=$(id);if(!svg)return;svg.replaceChildren();let x=t=>40+490*(t-start)/(end-start),y=v=>88-72*(v-lo)/(hi-lo);
 for(let i=0;i<3;i++){let v=lo+(hi-lo)*i/2,py=y(v);svg.append(el('line',{x1:40,x2:530,y1:py,y2:py,stroke:'#29434b','stroke-width':1}),el('text',{x:4,y:py+4,fill:'#9bb3b9','font-size':10},Number(v.toFixed(2))+unit))}
 for(let i=0;i<=4;i++){let t=start+(end-start)*i/4,px=x(t);svg.append(el('line',{x1:px,x2:px,y1:16,y2:88,stroke:'#1c323a'}));if(i<4)svg.append(el('text',{x:px,y:105,fill:'#9bb3b9','font-size':10},new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false})))}
 let data=points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.v)&&p.t>=start&&p.t<=end).sort((a,b)=>a.t-b.t);
 if(!data.length){svg.append(el('text',{x:284,y:51,'text-anchor':'middle',fill:'#9bb3b9','font-size':13},'No recorded observations in this window'));return}
 if(bars){let w=Math.max(2,490/data.length-3);data.forEach(p=>svg.append(el('rect',{x:x(p.t),y:y(p.v),width:w,height:Math.max(0,88-y(p.v)),fill:color,opacity:.8,rx:1})));return}
 let path='';data.forEach((p,i)=>{path+=(i===0||p.t-data[i-1].t>maxGap?'M':'L')+x(p.t).toFixed(2)+','+y(p.v).toFixed(2)+' '});
 svg.append(el('path',{d:path,fill:'none',stroke:color,'stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round'}));if(data.length<40)data.forEach(p=>svg.append(el('circle',{cx:x(p.t),cy:y(p.v),r:2.5,fill:color})));
}
function showSR(){let s=latest(),t=stamp(s?.observedAt),ok=sourceState==='current'&&fresh(t,150);$('fundamental').replaceChildren(document.createTextNode(s?num(s.frequencies.F1).toFixed(3)+' ':'— '));let hz=document.createElement('span');hz.textContent='Hz';$('fundamental').append(hz);let state=$('sr-state');state.textContent=ok?'Recent digitized observation':s?'Last stored observation · not verified live':'No verified observation';state.classList.toggle('ok',ok);txt('sr-age',s?'Tomsk · '+time(t)+' · '+age(t):'No current source timestamp');$('modes').replaceChildren();[7.83,14.3,20.8,27.3].forEach((ref,i)=>{let d=document.createElement('div');d.className='mode';let small=document.createElement('small');small.textContent='F'+(i+1)+' / '+ref;let b=document.createElement('b');b.textContent=s?num(s.frequencies['F'+(i+1)]).toFixed(3):'—';d.append(small,b);$('modes').append(d)});let rows=saved.map(s=>({t:stamp(s.observedAt),v:num(s.frequencies.F1)}));let day=rows.filter(p=>p.t>=now()-24*H);let lo=Math.min(7, ...day.map(p=>p.v)),hi=Math.max(9,...day.map(p=>p.v));graph('sr-chart',day,{lo,hi,maxGap:2.5*H});txt('sr-points',day.length+' sourced sample'+(day.length===1?'':'s')+' · gaps retained')}
const noaa='https://services.swpc.noaa.gov';
const point=(r,k)=>({t:stamp(r.time_tag),v:num(r[k])});
const last=arr=>arr.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.v)).sort((a,b)=>a.t-b.t).at(-1);
function sourceLine(id,p,mins){txt(id,p?time(p.t)+' · '+(fresh(p.t,mins)?age(p.t):'STALE'):'Unavailable · no valid sample')}
async function kp(){try{let rows=(await get(noaa+'/products/noaa-planetary-k-index.json')).map(r=>point(r,'Kp')).filter(p=>p.v>=0&&p.v<=9);let p=last(rows);txt('kp-value',p?p.v.toFixed(2)+' Kp':'—');sourceLine('kp-time',p,240);graph('kp-chart',rows,{lo:0,hi:9,color:'#c5a7ff',maxGap:4*H})}catch{txt('kp-time','Unavailable · retry scheduled')}}
function xclass(v){if(!(v>0))return '—';let unit=v>=1e-4?['X',1e-4]:v>=1e-5?['M',1e-5]:v>=1e-6?['C',1e-6]:v>=1e-7?['B',1e-7]:['A',1e-8];return unit[0]+(v/unit[1]).toFixed(1)}
async function solar(){try{let rows=(await get(noaa+'/json/goes/primary/xrays-6-hour.json')).filter(r=>r.energy==='0.1-0.8nm').map(r=>point(r,'flux')).filter(p=>p.v>0),p=last(rows);txt('x-value',p?xclass(p.v):'—');sourceLine('x-time',p,30);let plotted=rows.map(p=>({t:p.t,v:Math.log10(p.v)}));graph('x-chart',plotted,{start:now()-6*H,lo:Math.min(-8,...plotted.map(p=>p.v)),hi:Math.max(-4,...plotted.map(p=>p.v)),color:'#ffd27a',maxGap:10*60000})}catch{txt('x-time','Unavailable · retry scheduled')};let r=await Promise.allSettled([get(noaa+'/products/summary/solar-wind-speed.json'),get(noaa+'/products/summary/solar-wind-mag-field.json')]);let w=r[0].status==='fulfilled'&&Array.isArray(r[0].value)?last(r[0].value.map(v=>point(v,'proton_speed'))):null,b=r[1].status==='fulfilled'&&Array.isArray(r[1].value)?last(r[1].value.map(v=>point(v,'bz_gsm'))):null;txt('wind-value',w?w.v.toFixed(0)+' km/s':'—');txt('bz-value',b?b.v.toFixed(1)+' nT':'—');txt('wind-time','Wind: '+(w?(fresh(w.t,45)?age(w.t):'stale'):'unavailable')+' · Bz: '+(b?(fresh(b.t,45)?age(b.t):'stale'):'unavailable'))}
async function quakes(){try{let d=await get('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson'),end=now(),start=end-24*H,t=Number(d.metadata?.generated);if(!Array.isArray(d.features)||!Number.isFinite(t))throw Error();let bins=Array.from({length:24},(_,i)=>({t:start+i*H,v:0})),rows=d.features.filter(f=>f.properties?.type==='earthquake'&&Number(f.properties?.time)>=now()-24*H);for(let f of rows){let i=Math.floor((f.properties.time-start)/H);if(i>=0&&i<24)bins[i].v++}txt('q-value',rows.length+' events');sourceLine('q-time',{t},20);graph('q-chart',bins,{start,end,lo:0,hi:Math.max(4,...bins.map(p=>p.v)),bars:true,color:'#ff879e'})}catch{txt('q-time','Unavailable · retry scheduled')}}
let loading=false;async function refresh(){if(loading)return;loading=true;$('refresh').disabled=true;txt('checked','Checking sources…');await Promise.allSettled([resonance().then(showSR),kp(),solar(),quakes()]);txt('checked','Last checked: '+time(now())+' · auto-refresh every 5 min; embedded source every minute.');$('refresh').disabled=false;loading=false}
$('refresh').addEventListener('click',refresh);refresh();setInterval(()=>{if(!document.hidden)refresh()},300000);
})();
