export const STORAGE_KEY = 'crynet.zeptoverse.v1';
export const chambers = [
  {id:'01',name:'Material chamber',kind:'material',hue:'#a0f6de',frequency:110,description:'Physical fragments, dormant tools, circuitry and salvage.'},
  {id:'02',name:'Echo chamber',kind:'echo',hue:'#d7afff',frequency:220,description:'Recorded sounds, residual impressions and memory seeds.'},
  {id:'03',name:'Future chamber',kind:'future',hue:'#ffb7d9',frequency:330,description:'Signatures indexed before their objects exist. Read-only.'}
];
export const items = [
  {id:'salvage-crystal',name:'Quartz signature',kind:'material',symbol:'◇',description:'A fragment of the archive’s crystalline substrate.'},
  {id:'radio-coil',name:'Radio coil',kind:'material',symbol:'◎',description:'An unpowered receiver component. Its pattern has been preserved.'},
  {id:'memory-seed',name:'Memory seed',kind:'echo',symbol:'✧',description:'A small echo of a room you remember.'},
  {id:'selene-message',name:'Unsent transmission',kind:'future',symbol:'☾',description:'OWNER: SELENE · TIME INDEX: unresolved. “You will know where to look.”'}
];
export function initialState(){return {version:1,locations:Object.fromEntries(items.map(i=>[i.id,i.kind==='future'?'03':'satchel'])),custom:[]};}
export function normalizeState(raw){
 const s=initialState();
 if(!raw || raw.version!==1 || typeof raw.locations!=='object' || !raw.locations) return s;
 if(Array.isArray(raw.custom))s.custom=raw.custom.filter(i=>i&&typeof i.id==='string'&&/^seed-[a-z0-9-]{1,80}$/i.test(i.id)&&typeof i.name==='string'&&i.name.trim()&&typeof i.description==='string').slice(0,100).map(i=>({id:i.id,name:i.name.slice(0,64),description:i.description.slice(0,240),kind:'echo',symbol:'✧'})).filter((i,n,a)=>a.findIndex(j=>j.id===i.id)===n);
 for(const i of [...items,...s.custom]){
  const chamber=chambers.find(c=>c.kind===i.kind);
  s.locations[i.id]=i.kind==='future'?'03':raw.locations[i.id]===chamber.id?chamber.id:'satchel';
 }
 return s;
}
export function transfer(state,id,destination){
 const item=[...items,...state.custom].find(i=>i.id===id);
 if(!item||item.kind==='future')return state;
 const chamber=chambers.find(c=>c.kind===item.kind);
 if(destination!=='satchel'&&destination!==chamber.id)return state;
 return {...state,locations:{...state.locations,[id]:destination}};
}
export function addSeed(state,name,description,id){
 name=name.trim().slice(0,64);description=description.trim().slice(0,240);
 if(!name||state.custom.length>=100||!/^seed-[a-z0-9-]{1,80}$/i.test(id)||state.custom.some(i=>i.id===id))return state;
 return {...state,custom:[...state.custom,{id,name,description,kind:'echo',symbol:'✧'}],locations:{...state.locations,[id]:'02'}};
}

// Read on every transaction, so the standalone archive and the game see each
// other's memory seeds and signatures without overwriting an older snapshot.
export function archiveRepository(storage) {
 let fallback=initialState(),persistent=true,pending=false;
 return {
  read(){
   if(pending)return fallback;
   try{const raw=storage.getItem(STORAGE_KEY);fallback=raw?normalizeState(JSON.parse(raw)):initialState();persistent=true;}catch{persistent=false;}
   return fallback;
  },
  change(mutate){
   const before=this.read(),next=mutate(before);if(next===before)return false;fallback=normalizeState(next);
   try{storage.setItem(STORAGE_KEY,JSON.stringify(fallback));pending=false;persistent=true;}catch{pending=true;persistent=false;}
   return true;
  },
  get persistent(){return persistent;}
 };
}
