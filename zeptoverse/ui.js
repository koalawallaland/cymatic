import {STORAGE_KEY,chambers,items,initialState,normalizeState,transfer,addSeed} from './archive.js';
let state=initialState(), chamber=chambers[0], persistent=true;
const $=id=>document.getElementById(id);
try{const raw=localStorage.getItem(STORAGE_KEY);if(raw)state=normalizeState(JSON.parse(raw));}catch{persistent=false;}
const status=(msg)=>{$('status').textContent=msg+(persistent?'':' · Browser storage unavailable; export to keep changes.');};
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));persistent=true;}catch{persistent=false;}}
function node(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;}
function object(item,from){
 const card=node('div','object'),symbol=node('span','object-symbol',item.symbol),body=node('div','object-text');
 body.append(node('strong','',item.name),node('small','',item.description||'An uncatalogued impression.'));
 card.append(symbol,body);
 if(item.kind==='future'){card.append(node('span','chip','READ ONLY'));return card;}
 const btn=node('button','',from==='satchel'?'Deposit':'Retrieve');btn.type='button';if(from==='satchel' && item.kind!==chamber.kind){btn.disabled=true;btn.textContent='Other chamber';}
 btn.setAttribute('aria-label',btn.textContent+' '+item.name);
 btn.addEventListener('click',()=>{const next=transfer(state,item.id,from==='satchel'?chamber.id:'satchel');if(next===state)return;state=next;save();render();status(item.name+(from==='satchel'?' preserved in '+chamber.name:' retrieved to satchel')+'.');});
 card.append(btn);return card;
}
function render(){
 document.documentElement.style.setProperty('--crystal',chamber.hue);$('depth').textContent=chamber.id[1];
 $('scene-address').textContent='ZV / '+chamber.id+' / '+chamber.frequency+' Hz';$('scene-name').textContent=chamber.name;$('scene-description').textContent=chamber.description;$('chamber-glyph').textContent=({material:'◇',echo:'✧',future:'☾'})[chamber.kind];
 $('content-title').textContent=chamber.name;$('archive-caption').textContent=chamber.kind==='future'?'This signature cannot be changed or retrieved yet.':'Deposited signatures remain available when you return.';
 const nav=$('chambers');nav.replaceChildren();for(const c of chambers){const button=node('button');button.type='button';button.setAttribute('aria-pressed',String(c.id===chamber.id));button.append(node('span','address','DEPTH '+c.id+' / '+c.frequency+' Hz'),node('span','name',c.name));button.addEventListener('click',()=>{chamber=c;render();nav.querySelector('[aria-pressed=true]').focus();status('Descended to '+c.name+'.');});nav.append(button);}
 const all=[...items,...state.custom],satchel=all.filter(i=>state.locations[i.id]==='satchel'),stored=all.filter(i=>state.locations[i.id]===chamber.id);
 $('satchel-count').textContent='('+satchel.length+')';$('archive-count').textContent=stored.length+' SIGNATURE'+(stored.length!==1?'S':'');
 for(const [id,list,from] of [['satchel-list',satchel,'satchel'],['archive-list',stored,'archive']]){$(id).replaceChildren(...(list.length?list.map(i=>object(i,from)):[node('div','empty',from==='satchel'?'Satchel empty. Retrieve a signature.':'No signatures indexed yet.')]));}
 $('seed-form').hidden=chamber.kind!=='echo';
}
$('seed-form').addEventListener('submit',e=>{e.preventDefault();const id='seed-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));const next=addSeed(state,$('seed-name').value,$('seed-description').value,id);if(next===state){status('Memory seed could not be preserved. Check name and archive limit.');return;}state=next;save();e.target.reset();render();status('Memory seed preserved in Echo chamber.');});
$('export').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=node('a');a.href=url;a.download='zeptoverse-archive.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Archive exported.');});
$('import').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>200000)throw Error();const raw=JSON.parse(await file.text());if(raw?.version!==1||!raw.locations||typeof raw.locations!=='object'||Array.isArray(raw.locations))throw Error();if(!window.confirm('Replace this browser’s current archive with the imported archive?'))return;state=normalizeState(raw);save();render();status('Archive imported.');}catch{status('Could not import: choose a valid Zeptoverse archive JSON.');}});
render();status('Local archive ready.');
