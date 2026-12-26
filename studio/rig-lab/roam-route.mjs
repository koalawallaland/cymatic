// The destination picker is the source of truth. Registration is not a visit.
export function route(districts){
 const stops=new Map();
 function put(id,label,type='world',arg=''){
  if(!stops.has(id))stops.set(id,{id,label,type,arg})
 }
 put('dive','The way down','dive');
 put('condo','Morning on Wilshire');
 put('goldfish','Kingyo Hall · 8F');
 put('aquarium','Ginza · Lantern Tide','room','tokyo');
 put('roof','Condo rooftop','room','condo');
 put('balcony','The Balcony','room','condo');
 put('refuge','Zeptoverse · Refuge','room','condo');
 put('atrium','Atrium');
 put('trail','Mushroom Trail','performance');
 put('angel','Angel Machine','performance');
 put('night','Night Run','performance');
 put('backrooms','Backrooms','performance');
 for(const [id,label] of Object.entries(districts)){
  if(id!=='backrooms')put('district:'+id,label,'district',id)
 }
 function discover(options){
  for(const {value,text} of options){
   if(value&&!value.startsWith('page:'))put(value,text);
   else if(value.startsWith('page:district.html?')){
    const a=new URLSearchParams(value.split('?')[1]).get('a');
    if(a)put('district:'+a,text.split(' · ').at(-1),'district',a)
   }
  }
 }
 function next(id,history){
  const items=[...stops.values()],index=items.findIndex(s=>s.id===id);
  const list=items.slice(index+1).concat(items.slice(0,index+1));
  return list.find(s=>!history.some(p=>p.id===s.id))||list[0]
 }
 return {stops,next,discover}
}
export function diveBeat(t){
 if(t>=52)return 'The atrium just keeps going down';
 if(t>=45)return 'I passed the glowing rings';
 if(t>=24)return 'Jellyfish everywhere';
 if(t>=20)return 'I’m riding a whale shark';
 return 'I walked through the arches'
}
export function observation(game,doc,heard=true){
 const said=doc.getElementById('said');
 if(heard&&said?.style.opacity==='1'&&said.textContent.trim())return said.textContent.trim();
 if(game.kingyo?.inside&&game.kingyo.ready)return game.kingyo.label;
 if(game.aquarium?.inside)return 'I found Lantern Tide';
 if(game.refuge?.inside)return 'I stepped inside the refuge';
 const zone=doc.getElementById('zone')?.textContent.trim();
 return zone?'The sign reads “'+zone+'”':''
}
// A comment gets a quiet gap. A visitor's question always takes priority.
export function narrator(send,clock=()=>performance.now()){
 let last=-Infinity;
 return (text,reply=false)=>{
  const now=clock();
  if(!text||(!reply&&now-last<14000))return false;
  last=now;send(text.slice(0,145));return true
 }
}
// The dive opens with a card test that waits for a person. KT's tour uses the page's own Skip the test button.
export function passGate(dive,skip){
 const waiting=!!dive.gate&&!dive.gate.G.done&&!dive.S.on;
 if(waiting)skip.click();
 return waiting
}
