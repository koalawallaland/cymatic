// Measurements are fetched from Cymatic's existing source snapshots. This
// module never invents a reading, trusts a cached 'current' flag indefinitely,
// or treats display animation as the sampling rate.
export const ROOMS=[
 {name:'Wind garden.',tag:'THE ATMOSPHERE',short:'AIR',desc:'A garden of filaments shaped by the marine wind.',source:'NOAA NDBC · buoy 46025',url:'https://www.ndbc.noaa.gov/station_page.php?station=46025',mapping:'Wind speed controls the flow of filaments; reported wind direction rotates their field. Color is artistic.',scent:'Imagined scent cue · salt air, pale grass. No scent hardware.',palette:['#baff96','#4fe2ae','#4d95e2','#12293f']},
 {name:'Pelagic room.',tag:'THE OCEAN',short:'WATER',desc:'Waves recede into luminous sheets of marine blue.',source:'NOAA NDBC · buoy 46221',url:'https://www.ndbc.noaa.gov/station_page.php?station=46221',mapping:'Significant wave height controls the artwork’s amplitude; dominant wave period controls its oscillation rhythm. These are stylized waves, not a sea-state forecast.',scent:'Imagined scent cue · cold ocean, wet stone. No scent hardware.',palette:['#b9f8ff','#79bfff','#9272ff','#173352']},
 {name:'Seismic garden.',tag:'THE SOLID EARTH',short:'EARTH',desc:'Contours and branching lines trace a station spectrum.',source:'Cymatic station waveform archive',url:'../desk/index.html',mapping:'Relative power across the stored spectrum shapes the contour rings. Raw counts are not ground displacement or earthquake magnitude.',scent:'Imagined scent cue · warm soil, mineral dust. No scent hardware.',palette:['#ffe4a8','#f8a593','#b56ac5','#492546']},
 {name:'Ionosphere.',tag:'THE ELECTROMAGNETIC FIELD',short:'FIELD',desc:'Harmonic rosettes respond to recorded Schumann modes.',source:'Schumann Monitor / Tomsk SOS70 · digitized',url:'../observatory/planetary-ecg.html',mapping:'The four reported frequency modes determine rosette spacing. They are electromagnetic resonances, not a literal heartbeat. No live frequency is synthesized when the source is missing.',scent:'Imagined scent cue · violet light, rain on glass. No scent hardware.',palette:['#fff5bb','#cdb5ff','#e583c7','#362654']}
];
const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const fmt=(v,d=1)=>num(v)===null?'—':v.toFixed(d);
const H=3600000;
export function classify(t,ok,now,maxAge=2*H){
 const stamp=Date.parse(t);
 if(!Number.isFinite(stamp)||stamp>now+300000)return 'offline';
 return ok&&now-stamp<=maxAge?'fresh':'stale';
}
function packet(id,t,ok,now,headline,metrics,params,maxAge){
 const state=classify(t,ok,now,maxAge);
 return state==='offline'?empty(id):{id,state,t,headline,metrics,params};
}
export function empty(id){return {id,state:'offline',t:null,headline:'—',metrics:[],params:null}}
export function parseCoastal(d,now=Date.now()){
 const wind=d?.feeds?.ndbc46025,ocean=d?.feeds?.ndbc46221;
 const w=wind?.values||{},o=ocean?.values||{};
 const speed=num(w.WSPD?.value),dir=num(w.WDIR?.value),height=num(o.WVHT?.value),period=num(o.DPD?.value);
 return [
 speed===null||speed<0||dir===null||dir<0||dir>360?empty(0):packet(0,wind.observed,wind.status==='ok',now,fmt(speed)+' m/s',[['Wind speed',fmt(speed)+' m/s'],['Wind direction',fmt(dir,0)+'° true (from)']],{speed,dir}),
 height===null||height<0||period===null||period<=0?empty(1):packet(1,ocean.observed,ocean.status==='ok',now,fmt(height)+' m',[['Significant wave height',fmt(height)+' m'],['Dominant period',fmt(period)+' s'],['Water temperature',fmt(o.WTMP?.value)+' °C']],{height,period})
 ];
}
export function parseSeismic(d,now=Date.now()){
 const a=d?.cities?.['Beverly Hills'],hz=num(a?.dominant_hz),rms=num(a?.rms_counts);
 if(!a||hz===null||hz<0||rms===null||rms<0)return empty(2);
 const spectrum=(Array.isArray(a.spectrum)?a.spectrum:[]).filter(x=>num(x.hz)!==null&&num(x.power)!==null&&x.power>=0).slice(0,40);
 return packet(2,a.sample_time,a.status==='measured',now,fmt(hz,3)+' Hz',[['Station',a.station||'unknown'],['Dominant frequency',fmt(hz,4)+' Hz'],['RMS',fmt(rms,1)+' raw counts'],['Spectrum bins',String(spectrum.length)]],{hz,rms,spectrum},90*60000);
}
export function parseSchumann(d,now=Date.now()){
 const samples=Array.isArray(d?.samples)?d.samples:[],latest=samples.filter(s=>s&&Number.isFinite(Date.parse(s.observedAt))).sort((a,b)=>Date.parse(b.observedAt)-Date.parse(a.observedAt))[0];
 const f=latest?.frequencies,frequencies=['F1','F2','F3','F4'].map(k=>num(f?.[k]));
 if(!latest||frequencies.some(x=>x===null||x<=0))return empty(3);
 const confirmed=d.sourceStatus==='current'&&Date.parse(d.sourceObservedAt)===Date.parse(latest.observedAt)&&Number.isFinite(Date.parse(d.sourceCheckedAt))&&now-Date.parse(d.sourceCheckedAt)<=2*H&&Date.parse(d.sourceCheckedAt)<=now+300000;
 return packet(3,latest.observedAt,confirmed,now,fmt(frequencies[0],3)+' Hz',frequencies.map((v,i)=>['F'+(i+1),fmt(v,3)+' Hz']),{frequencies});
}
export async function fetchRooms(get=fetch,now=Date.now()){
 const paths=['../observatory/coastal-data.json','../data/city-waveforms.json','../observatory/data/planetary-ecg.json'];
 const r=await Promise.allSettled(paths.map(async p=>{const res=await get(p,{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('Source unavailable');return res.json()}));
 const safe=(n,parse,fallback)=>{try{return r[n].status==='fulfilled'?parse(r[n].value,now):fallback}catch{return fallback}};
 return [...safe(0,parseCoastal,[empty(0),empty(1)]),safe(1,parseSeismic,empty(2)),safe(2,parseSchumann,empty(3))];
}
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export const roomAt=z=>clamp(Math.floor(z/7),0,3);
export function advance(cam,keys,dt){
 const f=Number(keys.has('forward'))-Number(keys.has('back')),s=Number(keys.has('right'))-Number(keys.has('left'));
 const d=Math.hypot(f,s)||1,step=2.6*clamp(dt,0,.1)/d;
 return {x:clamp(cam.x+step*(f*Math.sin(cam.yaw)+s*Math.cos(cam.yaw)),-3.05,3.05),z:clamp(cam.z+step*(f*Math.cos(cam.yaw)-s*Math.sin(cam.yaw)),.7,28.1),yaw:cam.yaw,pitch:cam.pitch};
}
