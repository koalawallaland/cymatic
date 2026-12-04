import {archiveRepository,chambers,items,transfer,addSeed,normalizeState} from './archive.js?v=refuge1';
import {SANCTUARY_STATIONS,guideReply} from './sanctuary.js?v=fmprism1';
import {mount247} from './zepto247-ui.js?v=z2471';
import {DISCOVERY_ID,DISCOVERY_NAME,DISCOVERY_TEXT} from './zepto247.js?v=z2471';
import {mountPrism} from './prism-ui.js?v=fmprism1';
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const button=(label,run,cls='')=>{const b=node('button',cls,label);b.type='button';b.onclick=run;return b;};
const count=(n,word)=>n+' '+word+(n===1?'':'s');

// Shared accessible UI: the browser's archive and the 3D game's actual stations
// render exactly the same archive, with extra source-owned inventory in game.
export function mountSanctuaryPanel(root,{storage=localStorage,progress=()=>({}),gameItems=()=>[],moveGameItem=()=>false,onRest=()=>{},onReturn=()=>{},onPrismNotes=()=>{},onRelicAngle=()=>{},standalone=false}={}) {
 const repo=archiveRepository(storage);let view='guide',reply='',status='',resting=false,prism=null,relic=null;
 const stop=()=>{prism?.dispose();prism=null;relic?.dispose();relic=null;};
 root.classList.add('zv-panel');
 function show(id){if(!SANCTUARY_STATIONS.some(x=>x.id===id))return;stop();view=id;reply='';status='';render();}
 function row(item,dest,game=false){
  const r=node('div','zv-item'),icon=node('span','zv-item-icon',item.symbol||'◇'),txt=node('div','zv-item-text');
  txt.append(node('strong','',item.name),node('small','',item.description||'Preserved signature'));r.append(icon,txt);
  if(item.kind==='future'){r.append(node('span','zv-chip','READ ONLY'));return r;}
  const b=button(dest==='satchel'?'Retrieve':'Store',()=>{
   const ok=game?moveGameItem(item.id,dest):repo.change(s=>transfer(s,item.id,dest));
   status=ok?(dest==='satchel'?item.name+' returned to your satchel.':item.name+' is safely indexed.'):'That item cannot be moved right now.';
   render();
  });b.setAttribute('aria-label',b.textContent+' '+item.name);
  if(item.locked){b.disabled=true;b.textContent='Equipped';b.title='Remove from its instrument before storing.';}
  r.append(b);return r;
 }
 function group(title,list,dest,game=false,empty='Nothing here yet.'){
  const section=node('section','zv-shelf');section.append(node('h3','',title),node('span','zv-count',count(list.length,'item')));
  const l=node('div','zv-list');l.append(...(list.length?list.map(i=>row(i,dest,game)):[node('p','zv-empty',empty)]));section.append(l);return section;
 }
 function render(){
  stop();
  const station=SANCTUARY_STATIONS.find(s=>s.id===view),s=repo.read(),p=progress(),all=[...items,...s.custom];
  const head=node('header','zv-panel-head'),tt=node('div'),crumb=node('p','zv-kicker','ZEPTOVERSE · '+station.subtitle.toUpperCase());
  tt.append(crumb,node('h2','',station.title));head.append(tt,node('span','zv-station-glyph',station.glyph));root.replaceChildren(head);
  const foot=node('p','zv-status',status+(repo.persistent?'':' · Browser storage unavailable; changes are temporary.'));foot.setAttribute('role','status');foot.setAttribute('aria-live','polite');
  if(view==='vault'){
   const actual=gameItems().filter(i=>i.kind==='material');
   if(!standalone){
    root.append(node('p','zv-subtitle','These are items you actually recovered in Mall World. The vault holds their original ownership; it does not make copies.'),group('Your satchel',actual.filter(i=>i.location==='satchel'),'01',true,'Collect salvage on the walk, or find spare crystals.'),group('Stored in the vault',actual.filter(i=>i.location==='01'),'satchel',true,'Nothing stored yet.'));
   }
   root.append(node('p','zv-kicker','ARCHIVE SIGNATURES'),node('p','zv-subtitle',standalone?'These local signatures are separate from acquired game equipment.':'These are sample signatures from the archive, not mission equipment.'),group('Loose signatures',all.filter(i=>i.kind==='material'&&s.locations[i.id]==='satchel'),'01'),group('Material chamber',all.filter(i=>i.kind==='material'&&s.locations[i.id]==='01'),'satchel'));
  }else if(view==='echo'){
   const openStudy=button('Inspect Relic 247 · photon interferometer',()=>{
    openStudy.remove();
    const host=node('div');head.after(host);
    relic=mount247(host,{onAngle:onRelicAngle,saved:repo.read().custom.some(i=>i.id===DISCOVERY_ID),onPreserve:()=>{
     if(repo.read().custom.some(i=>i.id===DISCOVERY_ID))return true;
     const ok=repo.change(s=>addSeed(s,DISCOVERY_NAME,DISCOVERY_TEXT,DISCOVERY_ID));
     // Update the shelf in place, without losing the user's observations.
     if(ok&&!repo.persistent)foot.textContent='Browser storage unavailable; discovery is temporary.';
     if(ok){const saved=repo.read(),item=saved.custom.find(i=>i.id===DISCOVERY_ID),shelf=root.querySelectorAll('.zv-shelf')[1];if(shelf&&item){const allEcho=[...items,...saved.custom].filter(i=>i.kind==='echo'&&saved.locations[i.id]==='02');shelf.replaceWith(group('Memory shelf',allEcho,'satchel'));}}
     return ok;
    }});
   },'zv-primary');root.append(openStudy);
   root.append(node('p','zv-subtitle','Leave a small piece of this moment here. It will still be waiting when you return.'),group('Satchel',all.filter(i=>i.kind==='echo'&&s.locations[i.id]==='satchel'),'02'),group('Memory shelf',all.filter(i=>i.kind==='echo'&&s.locations[i.id]==='02'),'satchel'));
   const form=node('form','zv-seed');const a=node('label','','Memory name'),name=node('input'),b=node('label','','A thought to preserve'),desc=node('textarea');
   name.required=true;name.maxLength=64;name.placeholder='A light left on';desc.maxLength=240;desc.rows=3;desc.placeholder='What should still be here tomorrow?';
   a.append(name);b.append(desc);const submit=node('button','zv-primary','Preserve memory');submit.type='submit';form.append(a,b,submit);
   form.onsubmit=e=>{e.preventDefault();const id='seed-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));status=repo.change(s=>addSeed(s,name.value,desc.value,id))?'Memory preserved.':'Give the memory a name, or retrieve an existing one.';render();};root.append(form);
  }else if(view==='guide'){
   const person=node('div','zv-guide'),face=node('div','zv-koala');face.setAttribute('aria-hidden','true');face.innerHTML='<i></i><i></i><b></b><em></em>';
   const words=node('div','zv-dialogue');words.append(node('p','zv-kicker','WHITE KOALA'),node('p','zv-quote',reply||'You made it. Nothing is chasing you here. What is on your mind?'));person.append(face,words);root.append(person);
   const choices=node('div','zv-choices');
   for(const [key,label] of [['next','Where should I go next?'],['drone','What about Eyes Above?'],['vault','What should I leave here?'],['future','What is behind the sealed door?'],['rest','I need a moment.'],['prism','Teach me about the crystals.']]){
    choices.append(button(label,()=>{reply=guideReply(key,p);words.querySelector('.zv-quote').textContent=reply;}));
   }
   root.append(choices,node('p','zv-subtitle','Story guidance from the White Koala. No live AI or external messages.'));
  }else if(view==='rest'){
   root.append(node('div','zv-breathe','✧'),node('p','zv-quote','For a moment, there is nothing else you need to do.'),
    node('p','zv-subtitle',standalone?'Rest here in the surface archive. Your game’s field state is not changed by this preview.':'While you remain in the refuge, tension and Insanity ease, and your anchor recovers.'),
    button(resting?'Rest again':'Take a moment',()=>{resting=true;onRest();status=standalone?'You can stay as long as you like.':'Rest on the cushion. Your anchor is recovering.';render();},'zv-primary'));
  }else if(view==='future'){
   root.append(node('div','zv-sealed',standalone?'SIGNATURE 03 / 330 Hz · OWNER: SELENE · STATUS: NOT YET CREATED':'SIGNATURE 03 / 330 Hz · OWNER: UNRESOLVED'),node('h3','','The address is not yet complete.'),node('p','zv-quote','“You will know where to look.”'),node('p','zv-subtitle','A read-only echo. The chamber is sealed until its story has arrived.'));
  }else if(view==='prism'){
   prism=mountPrism(root,{onNotes:onPrismNotes});
  }else if(view==='return'){
   root.append(node('p','zv-quote','The door remembers where you came from.'),button(standalone?'Enter Mall World':'Return to your previous location',onReturn,'zv-primary'));
  }
  root.append(foot);
 }
 function exported(){const url=URL.createObjectURL(new Blob([JSON.stringify(repo.read(),null,2)],{type:'application/json'}));const a=node('a');a.href=url;a.download='zeptoverse-archive.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function imported(file){if(!file||file.size>200000)throw Error('Invalid archive');const raw=JSON.parse(await file.text());if(raw?.version!==1||!raw.locations||typeof raw.locations!=='object'||Array.isArray(raw.locations))throw Error('Invalid archive');repo.change(()=>normalizeState(raw));status='Archive imported.';render();}
 return {show,render,stop,exported,imported,get view(){return view;},get archive(){return repo.read();}};
}
