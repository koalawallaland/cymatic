// Illustrative behavior only, not a calibrated population model.
export const species = [
 {id:'bear',emoji:'✿',name:'Water bear',latin:'Tardigrada · schematic',kind:'MICROANIMAL',about:'Eight short legs with tiny claws help a tardigrade crawl through films of water and moss. Feeding varies by species; some eat algae and others hunt small animals.',detail:'Look for four leg pairs, body folds and the front-facing mouth.',r:66},
 {id:'rotifer',emoji:'❋',name:'Rotifer',latin:'Rotifera · schematic',kind:'MICROANIMAL',about:'A ciliated crown creates water currents for feeding and movement. Many rotifers eat suspended algae or tiny particles; some are predators themselves.',detail:'Look for the beating corona, internal mastax and narrow foot.',r:48},
 {id:'ciliate',emoji:'◌',name:'Ciliate',latin:'Paramecium-like protist',kind:'SINGLE-CELLED EUKARYOTE',about:'A ciliate uses many tiny beating hairs to swim and bring food toward its oral groove. It is one cell, not a miniature animal.',detail:'Look for cilia, a nucleus and the contractile vacuole.',r:34},
 {id:'algae',emoji:'✳',name:'Green algae',latin:'Filamentous algae · schematic',kind:'PHOTOSYNTHETIC ORGANISM',about:'Green algae convert light into chemical energy and can form long chains of cells. They provide food and habitat for many freshwater organisms.',detail:'Look for cellular partitions and green chloroplast-like structures.',r:40}
];
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function makeSlide(){
 const seed=[['bear',-125,-45,.25],['rotifer',120,55,2.4],['ciliate',-30,150,1],['ciliate',70,-150,-.8],['algae',-170,135,-.7],['algae',145,-110,.4],['algae',30,35,1.6]];
 return {time:0,encounter:false,contact:false,food:[],objects:seed.map(([type,x,y,a],id)=>({id,type,x,y,a,phase:id*2.39})),event:''};
}
export function step(s,dt,current=0.2){
 dt=Number.isFinite(dt)?clamp(dt,0,.075):0;current=Number.isFinite(current)?clamp(current,0,1):0;s.time+=dt;const bear=s.objects.find(o=>o.type==='bear'),rot=s.objects.find(o=>o.type==='rotifer');
 for(const o of s.objects){
  if(o.type==='algae')continue;
  let speed=o.type==='bear'?12:o.type==='rotifer'?23:34;
  if(s.encounter&&(o===bear||o===rot)){
   const d=Math.hypot(rot.x-bear.x,rot.y-bear.y);
   if(d<105){if(!s.contact){s.event='Contact observed · in nature, some predatory tardigrades can feed on rotifers. This illustrative encounter ends here.';s.contact=true;}s.encounter=false;}
   else if(o===bear){o.a=Math.atan2(rot.y-o.y,rot.x-o.x);speed=50;}
   else {speed=8;o.a=Math.atan2(rot.y-bear.y,rot.x-bear.x)+.25;}
  }else{o.a+=Math.sin(s.time*.9+o.phase)*dt*.7;}
  o.x+=(Math.cos(o.a)*speed+current*22)*dt;o.y+=(Math.sin(o.a)*speed+Math.sin(s.time*.5+o.phase)*current*10)*dt;
  if(Math.hypot(o.x,o.y)>200){o.a=Math.atan2(-o.y,-o.x);const k=200/Math.hypot(o.x,o.y);o.x*=k;o.y*=k;}
 }
 for(const p of s.food){p.x+=current*11*dt;p.y+=Math.sin(p.y*.07+s.time)*dt*3;if(p.x>218)p.x=-218;}
}
export function startEncounter(s){const b=s.objects.find(o=>o.type==='bear'),r=s.objects.find(o=>o.type==='rotifer');Object.assign(b,{x:-110,y:-20,a:0});Object.assign(r,{x:100,y:8,a:0});s.encounter=true;s.contact=false;s.event='Pursuit demonstration · watch the water bear approach the rotifer.';}
