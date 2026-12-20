'use strict';
(() => {
const $=id=>document.getElementById(id), H=3600000, now=()=>Date.now(), NS='http://www.w3.org/2000/svg';
const localURL='data/planetary-ecg.json', rawURL='https://raw.githubusercontent.com/koalawallaland/cymatic/main/observatory/data/planetary-ecg.json';
const num=x=>x===null||x===undefined||x===''?NaN:Number(x);
const stamp=x=>{if(typeof x==='number')return x;if(typeof x!=='string')return NaN;return Date.parse(x.replace(' ','T')+(/(?:Z|[+-]\d\d:\d\d)$/.test(x)?'':'Z'))};
const age=t=>Number.isFinite(t)?Math.max(0,Math.floor((now()-t)/60000))+'m ago':'time unknown';
const time=t=>Number.isFinite(t)?new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}):'time unknown';
const fresh=(t,mins)=>Number.isFinite(t)&&now()-t<mins*60000&&t<now()+300000;
const txt=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
async function get(url){let c=new AbortController(),to=setTimeout(()=>c.abort(),13000);try{let r=await fetch(url,{cache:'no-store',signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(to)}}
// Provider snapshot is not browser-readable (no CORS); use its live widget and timestamped collector facts.
const ranges=[[5,10],[10,17],[17,24],[23,31]];
const valid=s=>Number.isFinite(stamp(s?.observedAt))&&stamp(s.observedAt)<now()+300000&&ranges.every(([lo,hi],i)=>{let v=num(s.frequencies?.['F'+(i+1)]);return v>=lo&&v<=hi});
let saved=[],sourceState='unavailable',sourceConfirmed=false,sourceCheckedAt=0;
const PULSE_MAX_AGE=75, PULSE_CHECK_MAX_AGE=45, PULSE_SLOWDOWN=10;
async function resonance(){
 const suffix='?minute='+Math.floor(now()/60000);
 const results=await Promise.allSettled([get(rawURL+suffix),get(localURL+suffix)]);
 const sets=results.map(r=>r.status==='fulfilled'&&r.value&&Array.isArray(r.value.samples)?r.value:null).filter(Boolean);
 const rows=new Map(saved.map(s=>[stamp(s.observedAt),s]));
 for(const f of sets)for(const s of f.samples.filter(valid))rows.set(stamp(s.observedAt),s);
 saved=[...rows.values()].sort((a,b)=>stamp(a.observedAt)-stamp(b.observedAt)).slice(-168);
 const latestAt=stamp(saved.at(-1)?.observedAt);
 const checked=sets.filter(f=>Number.isFinite(stamp(f.sourceCheckedAt))).sort((a,b)=>stamp(b.sourceCheckedAt)-stamp(a.sourceCheckedAt))[0];
 sourceCheckedAt=stamp(checked?.sourceCheckedAt);
 sourceConfirmed=Boolean(checked?.sourceStatus==='current'&&stamp(checked?.sourceObservedAt)===latestAt);
 sourceState=sourceConfirmed?'current':Number.isFinite(latestAt)?'cached':'unavailable';
 return saved;
}
function latest(){return saved.at(-1)}
function pulseStatus(){
 const s=latest(),t=stamp(s?.observedAt),hz=num(s?.frequencies?.F1);
 const verified=sourceConfirmed&&sourceState==='current'&&fresh(t,PULSE_MAX_AGE)&&fresh(sourceCheckedAt,PULSE_CHECK_MAX_AGE)&&Number.isFinite(hz)&&hz>=5&&hz<=10;
 return {verified,t,hz,period:verified?PULSE_SLOWDOWN/hz:null};
}
function updateHeart(){
 const h=$('earth-heart');if(!h)return;
 const {verified,t,hz,period}=pulseStatus(),was=h.dataset.pulseReady==='true';
 h.dataset.pulseReady=String(verified);
 if(verified){
  h.style.setProperty('--earth-period',period.toFixed(4)+'s');
  txt('pulse-freshness','🟢 Collector-confirmed cadence · '+age(t));
  txt('pulse-cadence',hz.toFixed(3)+' Hz ÷ 10 = one visual beat every '+period.toFixed(3)+' s · stylized trace');
 }else{
  h.style.removeProperty('--earth-period');
  txt('pulse-freshness',Number.isFinite(t)?'⚪ Pulse held · no fresh confirmed source':'⚪ Waiting for a fresh F1 reading');
  txt('pulse-cadence',Number.isFinite(t)?'Last sample '+age(t)+' · no invented motion':'Cadence follows measured F1, slowed 10× · not a raw waveform');
 }
 txt('sr-age',Number.isFinite(t)?'Tomsk · '+time(t)+' · '+age(t):'No source timestamp');
 txt('sr-feed',verified?'🟢 Current · collector checked '+age(sourceCheckedAt):Number.isFinite(t)?'🟠 Stored / unconfirmed · see provider widget':'⚪ No timestamped sample');
 if(was&&!verified){mark('sr-state','missing','Last stored reading');result('sr','missing','Schumann frequency stale or unconfirmed','');headline()}
 if(was!==verified)h.dispatchEvent(new Event('pulsechange'));
}
function showMap(){
 const s=latest(),{verified,t,period}=pulseStatus();
 txt('ecg-map-hz',s?num(s.frequencies.F1).toFixed(3)+' Hz':'— Hz');
 txt('ecg-map-age',s?(verified?'🟢 Collector-confirmed · '+age(t):'⚪ Stored / unconfirmed · '+age(t)):'⚪ Open source monitor');
 for(const icon of document.querySelectorAll('.ecg-dock-heart')){
  icon.dataset.pulseReady=String(verified);
  if(verified)icon.style.setProperty('--earth-period',period.toFixed(4)+'s');else icon.style.removeProperty('--earth-period');
 }
}
if($('ecg-map-hz')){
 const modal=$('ecg-dialog'),frame=$('ecg-frame'),btn=$('ecg-open');
 function open(e){if(!modal?.showModal)return;e.preventDefault();if(!frame.src||frame.getAttribute('src')==='about:blank')frame.src='planetary-ecg.html?embed=1';modal.showModal();}
 btn?.addEventListener('click',open);$('ecg-close')?.addEventListener('click',()=>modal.close());$('ecg-map-meter')?.addEventListener('click',open);
 const update=()=>resonance().then(showMap);update();setInterval(()=>{if(!document.hidden)update()},60000);setInterval(showMap,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});return;
}
if(new URLSearchParams(location.search).has('embed'))document.documentElement.classList.add('embed');
const el=(tag,attrs={},t)=>{let n=document.createElementNS(NS,tag);for(let [k,v]of Object.entries(attrs))n.setAttribute(k,v);if(t!==undefined)n.textContent=t;return n};
function graph(id,points,{start=now()-24*H,end=now(),lo=0,hi=9,color='#a6f4dc',bars=false,maxGap=Infinity,unit='',reference=null}={}){
 let svg=$(id);if(!svg)return;svg.replaceChildren();let x=t=>40+490*(t-start)/(end-start),y=v=>88-72*(v-lo)/(hi-lo);
 for(let i=0;i<3;i++){let v=lo+(hi-lo)*i/2,py=y(v);svg.append(el('line',{x1:40,x2:530,y1:py,y2:py,stroke:'#29434b','stroke-width':1}),el('text',{x:4,y:py+4,fill:'#9bb3b9','font-size':10},Number(v.toFixed(2))+unit))}
 for(let i=0;i<=4;i++){let t=start+(end-start)*i/4,px=x(t);svg.append(el('line',{x1:px,x2:px,y1:16,y2:88,stroke:'#1c323a'}));if(i<4)svg.append(el('text',{x:px,y:105,fill:'#9bb3b9','font-size':10},new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false})))}
 if(Number.isFinite(reference)&&reference>=lo&&reference<=hi){svg.append(el('line',{x1:40,x2:530,y1:y(reference),y2:y(reference),stroke:'#ffd27a','stroke-width':1,'stroke-dasharray':'5 5',opacity:.8}))}
 let data=points.filter(p=>Number.isFinite(p.t)&&Number.isFinite(p.v)&&p.t>=start&&p.t<=end).sort((a,b)=>a.t-b.t);
 if(!data.length){svg.append(el('text',{x:284,y:51,'text-anchor':'middle',fill:'#9bb3b9','font-size':13},'No recorded observations in this window'));return}
 if(bars){let w=Math.max(2,490/data.length-3);data.forEach(p=>svg.append(el('rect',{x:x(p.t),y:y(p.v),width:w,height:Math.max(0,88-y(p.v)),fill:color,opacity:.8,rx:1})));return}
 let path='';data.forEach((p,i)=>{path+=(i===0||p.t-data[i-1].t>maxGap?'M':'L')+x(p.t).toFixed(2)+','+y(p.v).toFixed(2)+' '});
 svg.append(el('path',{d:path,fill:'none',stroke:color,'stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round'}));if(data.length<40)data.forEach(p=>svg.append(el('circle',{cx:x(p.t),cy:y(p.v),r:2.5,fill:color})));
}
function showSR(){
 let s=latest(),t=stamp(s?.observedAt),ok=pulseStatus().verified,p=saved.at(-2),delta=s&&p?num(s.frequencies.F1)-num(p.frequencies.F1):NaN,ref=s?num(s.frequencies.F1)-7.83:NaN,b=compareBaseline(saved);
 $('fundamental').replaceChildren(document.createTextNode(s?num(s.frequencies.F1).toFixed(3)+' ':'— '));let hz=document.createElement('span');hz.textContent='Hz';$('fundamental').append(hz);
 if(ok){if(b.candidate){mark('sr-state','watch','Repeated unusual shift');result('sr','watch','Schumann frequency candidate','Two unusual same-direction departures at one station; independent confirmation needed.')}
 else{let near=Math.abs(ref)<=.35;mark('sr-state',near?'ok':'watch',near?'Near reference':'Away from reference');result('sr',near?'ok':'watch',near?'Schumann near reference':'Schumann away from reference',near?'Within 0.35 Hz of nominal; not a statistical test.':'Reference deviation warrants context, not an anomaly declaration.')}}
 else{mark('sr-state','missing',s?'Last stored reading':'No data');result('sr','missing','Schumann frequency stale or unavailable','')}
 txt('sr-age',s?'Tomsk · '+time(t)+' · '+age(t):'No source timestamp');txt('sr-change',s?(Number.isFinite(delta)?(delta>0?'↑ ':delta<0?'↓ ':'→ ')+Math.abs(delta).toFixed(3)+' Hz since '+time(stamp(p.observedAt))+' · ':'')+'Reference 7.83 Hz':'Nominal reference: 7.83 Hz');
 $('modes').replaceChildren();[7.83,14.3,20.8,27.3].forEach((ref,i)=>{let d=document.createElement('div');d.className='mode';let small=document.createElement('small');small.textContent='F'+(i+1)+' · ~'+ref;let x=document.createElement('b');x.textContent=s?num(s.frequencies['F'+(i+1)]).toFixed(3):'—';d.append(small,x);$('modes').append(d)});
 let rows=saved.map(s=>({t:stamp(s.observedAt),v:num(s.frequencies.F1)})),day=rows.filter(p=>p.t>=now()-24*H);graph('sr-chart',day,{lo:Math.min(7,...day.map(p=>p.v)),hi:Math.max(9,...day.map(p=>p.v)),maxGap:1.5*H,reference:7.83});txt('sr-points',day.length+' recorded samples · gaps retained');
 txt('baseline-title',!ok?'⚪ Current data needed':!b.ready?'⚪ Learning this station’s baseline':b.candidate?'🟡 Candidate shift · verify independently':'🟢 No repeated baseline departure');
 updateHeart();
 txt('baseline-note',!b.ready?b.n+' / 14 comparable historical samples; '+b.days+' / 5 required days. No statistical anomaly claim yet.':'Median '+b.centre.toFixed(3)+' Hz · '+b.n+' comparable samples across '+b.days+' days. '+(b.candidate?'Two consecutive values meet our exploratory review rule.':'No two consecutive same-direction outliers meet the review rule.'));
}

const findings={sr:null,kp:null,x:null,q:null,wind:null,bz:null};
function mark(id,tone,label){let e=$(id);if(!e)return;e.className='status '+tone;e.textContent=({ok:'🟢 ',watch:'🟡 ',event:'🔴 ',missing:'⚪ '}[tone]||'')+label}
function result(k,tone,title,detail){findings[k]={tone,title,detail}}
function headline(){let xs=Object.values(findings).filter(Boolean),events=xs.filter(s=>s.tone==='event'),watch=xs.filter(s=>s.tone==='watch'),missing=xs.filter(s=>s.tone==='missing');let f=events[0]||watch[0],box=$('headline-box');box.dataset.tone=events.length?'event':watch.length||missing.length?'watch':'neutral';txt('headline',f?f.title:missing.length?'Some instruments need a new reading':'No significant thresholds crossed in the available feeds');let msgs=xs.filter(x=>x!==f&&(x.tone==='event'||x.tone==='watch')).map(x=>x.title);let parts=[f?.detail,...msgs];if(missing.length)parts.push('⚪ '+missing.map(x=>x.title).join(' · '));if(xs.length<6)parts.push('Checking remaining instruments');if(!f&&!missing.length&&xs.length===6)parts.push('This does not rule out unmeasured anomalies.');txt('headline-detail',parts.filter(Boolean).join(' • '))}
const median=a=>{let b=[...a].sort((x,y)=>x-y),n=b.length;return n%2?b[n>>1]:(b[n/2-1]+b[n/2])/2};
function compareBaseline(all){let recent=all.slice(-2),hist=all.slice(0,-2),ref=recent.at(-1);if(!ref)return{ready:false,n:0,days:0};let t=stamp(ref.observedAt),hr=new Date(t).getUTCHours(),match=hist.filter(s=>{let dt=stamp(s.observedAt);let h=new Date(dt).getUTCHours();return Math.min(Math.abs(h-hr),24-Math.abs(h-hr))<=2&&t-dt<=14*24*H&&t-dt>=0});let days=new Set(match.map(s=>new Date(stamp(s.observedAt)).toISOString().slice(0,10))).size;
 if(match.length<14||days<5)return{ready:false,n:match.length,days};
 let values=match.map(s=>num(s.frequencies.F1)),centre=median(values),mad=median(values.map(v=>Math.abs(v-centre))),spread=Math.max(.1,1.4826*mad);let diff=recent.map(s=>num(s.frequencies.F1)-centre),gap=stamp(recent[1]?.observedAt)-stamp(recent[0]?.observedAt);let candidate=diff.length===2&&gap>0&&gap<=3*H&&diff.every(v=>Math.abs(v)>3*spread)&&Math.sign(diff[0])===Math.sign(diff[1]);return{ready:true,candidate,n:match.length,days,centre,spread}
}

const noaa='https://services.swpc.noaa.gov';
const point=(r,k)=>({t:stamp(r.time_tag),v:num(r[k])});
const last=arr=>arr.filter(p=>Number.isFinite(p.t)&&p.t<=now()+300000&&Number.isFinite(p.v)).sort((a,b)=>a.t-b.t).at(-1);
const feeds={}, feedNames={kp:'NOAA Kp',x:'NOAA GOES',q:'USGS catalog',wind:'NOAA wind',bz:'NOAA magnetic field'};
function sourceLine(id,p,mins){const key=id.replace('-time','');feeds[key]={t:p.t,mins,checked:now(),connected:true};updateSourceClocks()}
function feedError(key){feeds[key]={...(feeds[key]||{}),connected:false};updateSourceClocks()}
function updateSourceClocks(){
 let count=pulseStatus().verified?1:0;
 for(const [key,name]of Object.entries(feedNames)){
  let f=feeds[key];if(!f)continue;
  let ok=f.connected&&fresh(f.checked,3)&&fresh(f.t,f.mins);
  if(ok)count++;
  txt(key+'-time',Number.isFinite(f.t)?time(f.t)+' · '+age(f.t):'No observation yet');
  txt(key+'-feed',ok?'🟢 Current · '+name:!f.connected?'⚪ Feed unavailable · '+name:'🟠 Stale / disconnected · '+name);
  let el=$(key+'-feed');if(el){el.dataset.current=String(ok);el.closest('.metric')?.classList.toggle('feed-stale',!ok)}
  if(!ok){mark(key+'-status','missing',Number.isFinite(f.t)?'Last recorded reading':'No current reading');result(key,'missing',name+' stale or unavailable','')}
 }
 txt('live-count',count+' / 6 instruments current · auto-check every minute');
 if($('headline-box'))headline();
}
async function kp(){try{let rows=(await get(noaa+'/json/planetary_k_index_1m.json')).map(r=>point(r,'estimated_kp')).filter(p=>p.v>=0&&p.v<=9),p=last(rows);if(!p)throw Error();let peak=Math.max(...rows.filter(r=>r.t>=now()-6*H).map(r=>r.v)),ok=fresh(p.t,10);txt('kp-value',p.v.toFixed(2)+' Kp');sourceLine('kp-time',p,10);txt('kp-peak',(Number.isFinite(peak)?'6h peak '+peak.toFixed(2)+' · ':'')+'Storm threshold 5');let tone=p.v>=5?'event':p.v>=3?'watch':'ok';mark('kp-status',ok?tone:'missing',ok?(p.v>=5?'Geomagnetic storm':p.v>=3?'More active':'Quiet'):'Stale estimate');if(ok)result('kp',tone,p.v>=5?'Geomagnetic storm (Kp '+p.v.toFixed(2)+')':p.v>=3?'Geomagnetic activity elevated':'Magnetic field quiet','NOAA storm threshold Kp 5.');else result('kp','missing','Kp estimate stale','');if(Number.isFinite(peak)&&peak>=5&&ok&&p.v<5)result('kp','watch','Storm threshold reached in last 6h','6h peak Kp '+peak.toFixed(2)+', latest '+p.v.toFixed(2));graph('kp-chart',rows,{start:now()-6*H,lo:0,hi:9,color:'#c5a7ff',maxGap:10*60000,reference:5})}catch{feedError('kp');mark('kp-status','missing','No current estimate');result('kp','missing','Kp unavailable','')}}
function xclass(v){if(!(v>0))return '—';let unit=v>=1e-4?['X',1e-4]:v>=1e-5?['M',1e-5]:v>=1e-6?['C',1e-6]:v>=1e-7?['B',1e-7]:['A',1e-8];return unit[0]+(v/unit[1]).toFixed(1)}
async function solar(){try{let rows=(await get(noaa+'/json/goes/primary/xrays-6-hour.json')).filter(r=>r.energy==='0.1-0.8nm').map(r=>point(r,'flux')).filter(p=>p.v>0),p=last(rows);if(!p)throw Error();let peak=Math.max(...rows.map(r=>r.v)),ok=fresh(p.t,10);txt('x-value',xclass(p.v));txt('x-flux',p.v.toExponential(3)+' W/m²');sourceLine('x-time',p,10);txt('x-peak','6h peak '+xclass(peak)+' · M/X warrant review');let tone=p.v>=1e-5?'event':p.v>=1e-6?'watch':'ok';mark('x-status',ok?tone:'missing',ok?(p.v>=1e-4?'X-level flux':p.v>=1e-5?'M-level flux':p.v>=1e-6?'C-level flux':'Low X-ray flux'):'Stale reading');if(ok)result('x',tone,tone==='event'?'Strong solar X-ray flux ('+xclass(p.v)+')':tone==='watch'?'Solar X-rays at C level':'Low solar X-ray flux','6h peak '+xclass(peak)+'. Flux level is not a detected-flare designation.');else result('x','missing','Solar X-ray sample stale','');if(ok&&peak>=1e-5&&p.v<1e-5)result('x','watch','M/X-level solar flux in last 6h','Peak '+xclass(peak)+', latest '+xclass(p.v));let plotted=rows.map(p=>({t:p.t,v:Math.log10(p.v)}));graph('x-chart',plotted,{start:now()-6*H,lo:Math.min(-8,...plotted.map(p=>p.v)),hi:Math.max(-4,...plotted.map(p=>p.v)),color:'#ffd27a',maxGap:10*60000})}catch{feedError('x');mark('x-status','missing','No current reading');result('x','missing','Solar X-rays unavailable','')}
}
function summaryPoint(d,key){return last((Array.isArray(d)?d:[d]).filter(Boolean).map(r=>point(r,key)))}
async function wind(){
 try{let p=summaryPoint(await get(noaa+'/products/summary/solar-wind-speed.json'),'proton_speed');if(!p||p.v<=0)throw Error();
 let ok=fresh(p.t,15),fast=p.v>=600;txt('wind-value',p.v.toFixed(0)+' km/s');sourceLine('wind-time',p,15);
 mark('wind-status',ok?(fast?'watch':'ok'):'missing',ok?(fast?'Fast solar wind':'Below fast-wind threshold'):'Stale reading');result('wind',ok?(fast?'watch':'ok'):'missing',ok?(fast?'Fast solar wind':'Solar wind below review threshold'):'Solar wind stale','Review cue: ≥600 km/s, not a storm alert.');
 }catch{feedError('wind')}
}
async function magnetic(){
 try{let d=await get(noaa+'/products/summary/solar-wind-mag-field.json'),b=summaryPoint(d,'bz_gsm'),bt=summaryPoint(d,'bt');if(!b)throw Error();let ok=fresh(b.t,15),south=b.v<=-10;
 txt('bz-value',(b.v>0?'+':'')+b.v.toFixed(1)+' nT');txt('bt-value',bt&&bt.t===b.t?bt.v.toFixed(1)+' nT':'—');sourceLine('bz-time',b,15);
 txt('bz-note',b.v<0?'Southward field':b.v>0?'Northward field':'Near zero north–south component');
 mark('bz-status',ok?(south?'watch':'ok'):'missing',ok?(south?'Strong southward Bz':'No strong southward Bz'):'Stale reading');result('bz',ok?(south?'watch':'ok'):'missing',ok?(south?'Strong southward Bz':'No strong southward field'):'Magnetic field sample stale','Review cue: Bz ≤−10 nT; not a storm alert.');
 }catch{feedError('bz')}
}
async function quakes(){try{let d=await get('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson'),end=now(),start=end-24*H,t=num(d.metadata?.generated);if(!Array.isArray(d.features)||!Number.isFinite(t))throw Error();let bins=Array.from({length:24},(_,i)=>({t:start+i*H,v:0})),rows=d.features.filter(f=>f.properties?.type==='earthquake'&&num(f.properties?.time)>=start&&num(f.properties?.time)<=end+300000);for(let f of rows){let i=Math.floor((f.properties.time-start)/H);if(i>=0&&i<24)bins[i].v++}let ranked=rows.filter(f=>Number.isFinite(num(f.properties.mag))).sort((a,b)=>num(b.properties.mag)-num(a.properties.mag)),top=ranked[0]?.properties,mag=num(top?.mag),ok=fresh(t,10);txt('q-value',rows.length);txt('q-big',top?'M'+mag.toFixed(1):'—');txt('q-place',top?top.place+' · '+time(num(top.time)):'No magnitude in current catalog');let link=$('q-event');link.classList.add('hidden');try{let u=new URL(top?.url);if(u.protocol==='https:'&&u.hostname==='earthquake.usgs.gov'){link.href=u.href;link.classList.remove('hidden')}}catch{}
 sourceLine('q-time',{t},10);let tone=mag>=7?'event':mag>=6?'watch':mag>=5?'watch':'ok';mark('q-status',!ok?'missing':!top?'missing':tone,!ok?'Stale catalog':!top?'No magnitude':mag>=7?'Major earthquake':mag>=6?'Strong earthquake':mag>=5?'Notable earthquake':'Below M5 in catalog');if(!ok||!top)result('q','missing','Seismic catalog stale or missing magnitude','');else result('q',tone,'M'+mag.toFixed(1)+' earthquake · '+top.place,'Strongest reported event in past 24 hours · '+time(num(top.time))+'; '+rows.filter(f=>num(f.properties.mag)>=4.5).length+' M4.5+ events worldwide.');graph('q-chart',bins,{start,end,lo:0,hi:Math.max(4,...bins.map(p=>p.v)),bars:true,color:'#ff879e'})}catch{feedError('q');mark('q-status','missing','Catalog unavailable');result('q','missing','USGS quake catalog unavailable','')}}
let loading=false;async function refresh(){if(loading)return;loading=true;$('refresh').disabled=true;txt('checked','Checking sources…');await Promise.allSettled([resonance().then(showSR),kp(),solar(),wind(),magnetic(),quakes()].map(p=>p.finally(headline)));updateSourceClocks();txt('checked','Last browser check: '+time(now())+' · source observations have independent timestamps.');$('refresh').disabled=false;loading=false}
$('refresh').addEventListener('click',refresh);refresh();setInterval(()=>{if(!document.hidden)refresh()},60000);setInterval(()=>{updateHeart();updateSourceClocks()},15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateHeart();refresh()}});
})();
