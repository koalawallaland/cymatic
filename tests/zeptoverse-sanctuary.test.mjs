import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../squish/vendor/three.module.js';
import {archiveRepository,addSeed,transfer,STORAGE_KEY} from '../zeptoverse/archive.js';
import {SANCTUARY_STATIONS,refugeAvailable,moveOwned,normalizeStowed,guideReply} from '../zeptoverse/sanctuary.js';
import {arrival,views,free,walkingPath} from '../zeptoverse/navigation.js';
import {chooseMusic,musicDirector} from '../mall-world/review-engine/dream-music.js';

function memory(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};}
test('same-origin archive reads latest writes from either view; failed persistence is not silently lost',()=>{
 const storage=memory(),a=archiveRepository(storage),b=archiveRepository(storage);
 a.change(s=>addSeed(s,'Morning','the first light','seed-morning'));
 b.change(s=>transfer(s,'radio-coil','01'));
 const saved=a.read();assert.equal(saved.custom[0].name,'Morning');assert.equal(saved.locations['radio-coil'],'01');
 storage.setItem=()=>{throw Error('storage full')};
 a.change(s=>addSeed(s,'Second','local fallback','seed-fallback'));
 assert.equal(a.persistent,false);assert.equal(a.read().custom.length,2);
 assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).custom.length,1);
});
test('owned item transfer is one location only, rejects nonexistent objects and other chambers',()=>{
 const owned=['Airframe','ESC','Camera'];
 assert.deepEqual(normalizeStowed(owned,['ESC','ESC','fake']),['ESC']);
 let stored=moveOwned(owned,[],'ESC','01');assert.deepEqual(stored,['ESC']);
 stored=moveOwned(owned,stored,'ESC','01');assert.deepEqual(stored,['ESC']);
 assert.equal(moveOwned(owned,stored,'fake','01'),null);
 assert.equal(moveOwned(owned,stored,'ESC','03'),null);
 assert.deepEqual(moveOwned(owned,stored,'ESC','satchel'),[]);
});
test('threshold is a limbo refuge, never a preview or elevator/descent shortcut',()=>{
 const base={phase:'limbo'};assert.equal(refugeAvailable(base),true);
 for(const patch of [{preview:true},{phase:'day'},{phase:'event'},{alertOpen:true},{driving:true},{depth:'cab'},{depth:'lower'},{movingLift:true}])assert.equal(refugeAvailable({...base,...patch}),false);
});
test('guide follows actual quest path and inventory, no premature owner reveal',()=>{
 const p={connected:true,phase:'limbo'};
 assert.match(guideReply('next',{...p,step:'contact'}),/radio/);
 assert.match(guideReply('next',{...p,step:'parts',quietPath:true}),/poisoned patch/);
 assert.match(guideReply('next',{...p,step:'parts',quietPath:false}),/three power parts/);
 assert.match(guideReply('next',{...p,step:'powered',quietPath:true,healed:1}),/elevator/);
 assert.match(guideReply('drone',{...p,droneCount:10,storedDrone:3}),/3 are safe/);
 assert.match(guideReply('drone',{...p,droneCount:4}),/4 of ten/);
 assert.doesNotMatch(guideReply('future',p),/Selene|future self/);
});
test('sanctuary ambience owns music exclusively; hidden or paused room is silent',()=>{
 const base={active:true,visible:true,refuge:true,phase:'limbo',radio:true,pixel:true,depth:'lower'};
 assert.equal(chooseMusic(base),'sanctuary');
 for(const patch of [{dialog:true,radioPanel:true},{visible:false},{active:false}])assert.equal(chooseMusic({...base,...patch}),null);
 const log=[],d=musicDirector({chip:on=>log.push(['chip',on]),sanctuary:on=>log.push(['sanctuary',on])});
 d.update('chip');d.update('sanctuary');d.silence();
 assert.deepEqual(log,[['chip',true],['chip',false],['sanctuary',true],['sanctuary',false]]);
});

// Run the real Three.js room constructor and travel hooks without WebGL. The
// geometry, doors and colliders are still real; only browser UI is stubbed.
test('physical refuge opens, stations respond, return preserves surface position and no preview access',async()=>{
 const three=new URL('../squish/vendor/three.module.js',import.meta.url).href;
 const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
 const room=data(readFileSync(new URL('../zeptoverse/room.js',import.meta.url),'utf8').replace("from 'three'","from "+JSON.stringify(three)).replace("from './prism.js?v=room2'","from "+JSON.stringify(new URL('../zeptoverse/prism.js',import.meta.url).href)));
 const models=data(readFileSync(new URL('../mall-world/review-engine/dream-models.js',import.meta.url),'utf8').replace("from 'three'","from "+JSON.stringify(three)).replace("import {modelSlot} from '@mall/dream-glb';","const modelSlot=()=>{};"));
 const source=readFileSync(new URL('../mall-world/review-engine/dream-zeptoverse.js',import.meta.url),'utf8')
  .replace("from 'three'","from "+JSON.stringify(new URL('../squish/vendor/three.module.js',import.meta.url).href))
  .replace("import {EYE} from '@mall/world';","const EYE=1.6;")
  .replace("from '../../zeptoverse/sanctuary.js?v=room2'","from "+JSON.stringify(new URL('../zeptoverse/sanctuary.js',import.meta.url).href))
  .replace("from '../../zeptoverse/room.js?v=z2471'","from "+JSON.stringify(room))
  .replace("from '@mall/dream-models'","from "+JSON.stringify(models))
  .replace("import {mountSanctuaryPanel} from '../../zeptoverse/sanctuary-ui.js?v=z2471';","const mountSanctuaryPanel=(root,opts)=>({show(id){root.station=id;root.opts=opts;}});");
 const {mountZeptoverse}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 const nodes=new Map(),classes=new Set();
 class El{constructor(tag){this.tagName=tag;this.hidden=false;this.children=[];this.style={};this.open=false;this.value='condo';this.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)};}
  append(...els){this.children.push(...els);for(const e of els){if(e.id)nodes.set(e.id,e);}}
  setAttribute(){} addEventListener(){} showModal(){this.open=true;} close(){this.open=false;}
  querySelector(sel){if(!nodes.has(sel))nodes.set(sel,new El('div'));return nodes.get(sel);}
  getContext(){return new Proxy({},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});}}
 globalThis.document={createElement:tag=>new El(tag),head:new El('head'),body:new El('body'),getElementById:id=>{if(!nodes.has(id))nodes.set(id,new El('div'));return nodes.get(id);},querySelector:()=>null};
 globalThis.window={};globalThis.localStorage=memory();globalThis.addEventListener=()=>{};
 const scene=new T.Scene();scene.fog=new T.Fog('#fff',1,100);const world={colliders:[]};
 const player={pos:new T.Vector3(864.05,1.6,1.85),yaw:1.2,pitch:.3,vel:new T.Vector3(),keys:new Set(),stand(){if(this.seat){this.pos.set(this.seat.exit[0],1.6,this.seat.exit[1]);this.seat=null;}},sit(s){this.seat=s;this.pos.set(s.x,1.6,s.z);},airborne:false,frozen:false};
 let active=true;const morning={phase:'day',alertOpen:false,hooks:[],say(){},sound:{stopMusic(){},get ctx(){return null;}}};
 const depths={where:()=>'',riding:false,falling:false};const experience={archiveItems:[]},crystals={archiveItems:[]};
 const options={scene,world,player,morning,experience,crystals,depths,coast:{driving:false},pause:()=>{active=false;},enter:()=>{active=true;},getActive:()=>active,getProgress:()=>({}),mobile:false};
 const refuge=mountZeptoverse(options);
 const hook=()=>morning.hooks[0]({dist:(x,z)=>Math.hypot(player.pos.x-x,player.pos.z-z),home:player.pos.x<878});
 assert.equal(hook(),null);morning.phase='limbo';assert.equal(refuge.enter(),false);
 assert.match(hook().label,/Enter Zeptoverse/);assert.equal(hook().run(),true);assert.equal(refuge.inside,true);
 const origin=1720;assert.equal(player.pos.x,origin);assert.ok(refuge.group.visible);assert.equal(localStorage.getItem('mw-refuge-discovered-v1'),'1');
 assert.ok(world.colliders.some(c=>c.minX<origin-7.9&&c.maxX>origin-8.1&&c.minZ<-8&&c.maxZ>8));
 // The public walkthrough uses the same geometry; all station-to-station
 // routes must resolve without intersecting the furniture or outer walls.
 const local=world.colliders.map(c=>({...c,minX:c.minX-origin,maxX:c.maxX-origin}));
 for(const a of [arrival,...Object.values(views)])for(const b of [arrival,...Object.values(views)]){
  assert.ok(free(b.p[0],b.p[2],local),'blocked viewpoint '+JSON.stringify(b.p));
  const path=walkingPath(a.p,b.p,local);assert.ok(path.length,'unreachable viewpoint '+JSON.stringify(a.p)+' → '+JSON.stringify(b.p));
  assert.deepEqual(path.at(-1),b.p);
 }

 for(const id of ['vault','echo','guide','future','prism']){const s=SANCTUARY_STATIONS.find(s=>s.id===id);player.pos.set(origin+s.x,1.6,s.z);assert.ok(hook().label);hook().run();assert.equal(nodes.get('#zv-content').station,id);if(id==='echo'){const relic=refuge.group.getObjectByName('Relic 247 · photon interferometer'),axis=refuge.group.getObjectByName('Relic 247 · molecular axis');assert.ok(relic&&axis);nodes.get('#zv-content').opts.onRelicAngle(90);assert.equal(axis.rotation.y,-Math.PI/2);}if(id==='prism'){const organ=refuge.group.getObjectByName('Prism organ');assert.ok(organ);const rays=[];organ.traverse(o=>{if(o.isLine&&o.material.opacity===.88)rays.push(o.material)});assert.ok(rays.length>=60);nodes.get('#zv-content').opts.onPrismNotes([0,6]);assert.notEqual(rays[0].color.getHex(),rays[1].color.getHex());}nodes.get('zv-dialog').close();active=true;}
 const seat=SANCTUARY_STATIONS.find(s=>s.id==='rest');player.pos.set(origin+seat.x,1.6,seat.z-1.3);hook().run();assert.equal(player.seat.id,'zv-cushion');hook().run();assert.equal(player.seat,null);
 const ret=SANCTUARY_STATIONS.find(s=>s.id==='return');player.pos.set(origin+ret.x,1.6,ret.z);hook().run();
 assert.equal(refuge.inside,false);assert.equal(refuge.group.visible,false);assert.deepEqual(player.pos.toArray(),[864.05,1.6,1.85]);assert.equal(player.yaw,1.2);assert.equal(player.pitch,.3);
 // Having discovered it, the player can visit remotely but never from the lower floor.
 depths.where=()=> 'lower';assert.equal(refuge.enter(),false);depths.where=()=>'';assert.equal(refuge.enter(),true);assert.equal(refuge.leave(),true);
 globalThis.window.MallWorldPreview={};const prev=mountZeptoverse(options);assert.equal(prev.enter(false,true),false);
 delete globalThis.document;delete globalThis.window;delete globalThis.localStorage;delete globalThis.addEventListener;
});
