import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../squish/vendor/three.module.js';
import {walkingPath,free} from '../zeptoverse/navigation.js';
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const three=new URL('../squish/vendor/three.module.js',import.meta.url).href;
const temple=data(readFileSync(new URL('../aquarium/temple.js',import.meta.url),'utf8').replace("from 'three'","from "+JSON.stringify(three)));
const src=data(readFileSync(new URL('../aquarium/scene.js',import.meta.url),'utf8').replace("from 'three'","from "+JSON.stringify(three)).replace("from './temple.js?v=shrine1'","from "+JSON.stringify(temple)));
const {buildAquarium,EXHIBITS,ARRIVAL}=await import(src);
function setup(){
 const nodes=new Map(),classes=new Set();
 class El{constructor(){this.children=[];this.open=false;this.style={};this.value='tokyo';this.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)};}
 append(...els){this.children.push(...els);for(const e of els)if(e.id)nodes.set(e.id,e);}
 setAttribute(){} addEventListener(){} showModal(){this.open=true;} close(){this.open=false;}
 querySelector(sel){return get(sel);}
 getContext(){return new Proxy({},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});}}
 const get=id=>{if(!nodes.has(id))nodes.set(id,new El());return nodes.get(id);};
 globalThis.document={createElement:()=>new El(),head:new El(),body:new El(),getElementById:get};globalThis.window={};
 return {nodes,classes,get};
}
test('real aquarium geometry has four tanks and connected walkable viewpoints; fish stay bounded and respond to feed, light and ripples',()=>{
 setup();const scene=new T.Scene(),colliders=[],a=buildAquarium({scene,colliders,quality:'low'});
 assert.equal(a.tanks.size,4);assert.equal(a.allFish.length,25);
 scene.traverse(o=>{assert.ok(o.position.toArray().every(Number.isFinite),'finite object position');if(o.isLight)assert.ok(Number.isFinite(o.intensity));});
 for(const start of [ARRIVAL,...EXHIBITS])for(const end of [ARRIVAL,...EXHIBITS]){
  assert.ok(free(end.p[0],end.p[2],colliders));assert.ok(walkingPath(start.p,end.p,colliders).length,'blocked route: '+JSON.stringify([start.p,end.p]));
 }
 const tank=a.tanks.get('moon'),before=tank.glow.color.getHex();assert.equal(a.setPalette('moon','jade'),true);assert.notEqual(tank.glow.color.getHex(),before);
 assert.ok(a.feed('moon',.1,.1));assert.equal(a.feed('moon'),false);assert.equal(tank.particles.length,5);assert.ok(tank.ripples.length);
 assert.ok(a.ripple('moon',.5,.3));assert.equal(a.ripple('moon',99,99),false);
 const orig=tank.fish[0].x;
 for(let i=0;i<240;i++)a.update(.05,i*.05);
 assert.notEqual(tank.fish[0].x,orig);assert.equal(tank.particles.length,0);assert.equal(tank.ripples.length,0);assert.equal(a.getCooldown('moon'),0);
 assert.equal(a.attune('moon').ok,false);assert.equal(a.ritual.count,0);
 for(const [id,palette] of [['moon','pearl'],['lantern','gold'],['prism','jade'],['garden','rose']]){a.setPalette(id,palette);assert.ok(a.attune(id).ok);assert.equal(a.tanks.get(id).sealMat.emissiveIntensity,1.7)}
 assert.ok(a.ritual.complete);assert.ok(a.attune('moon').already);assert.equal(a.ritual.count,4);
 assert.ok(a.group.getObjectByName('Moonwell core'));assert.ok(a.group.children.some(o=>o.isInstancedMesh));
 for(const f of a.allFish){assert.ok(Math.hypot(f.x,f.z)<=f.limit+1e-8);assert.ok(f.y>=f.minY&&f.y<=f.maxY);assert.ok(Number.isFinite(f.yaw));}
});
test('Mall World portal opens a physical gallery; station actions work and return preserves Tokyo position; preview stays unchanged',async()=>{
 const {get,classes}=setup();const game=readFileSync(new URL('../mall-world/review-engine/dream-aquarium.js',import.meta.url),'utf8').replace("from 'three'","from "+JSON.stringify(three)).replace("import {EYE} from '@mall/world';","const EYE=1.6;").replace("from '../../aquarium/scene.js?v=shrine1'","from "+JSON.stringify(src));
 // The data URL is large, but contains the actual scene module.
 const {mountAquarium}=await import(data(game));
 const scene=new T.Scene();scene.fog=new T.Fog('#fff',1,100);
 const player={pos:new T.Vector3(17,1.6,-49.1),yaw:1.2,pitch:.3,vel:new T.Vector3(),keys:new Set(),stand(){},airborne:false,frozen:false};
 const world={colliders:[],sign(){}},morning={hooks:[],say(){},alertOpen:false};let active=true,blocked=false;
 const options={scene,world,player,morning,pause:()=>{active=false;},enter:()=>{active=true;},getActive:()=>active,blocked:()=>blocked};
 const a=mountAquarium(options),hook=()=>morning.hooks[0]({dist:(x,z)=>Math.hypot(x-player.pos.x,z-player.pos.z)});
 blocked=true;assert.equal(hook(),null);blocked=false;assert.match(hook().label,/Enter Ginza/);assert.ok(hook().run());assert.ok(a.inside&&a.group.visible&&classes.has('mw-aquarium'));
 for(const e of EXHIBITS){player.pos.set(1760+e.p[0],1.6,e.p[2]);assert.match(hook().label,new RegExp(e.name));hook().run();assert.equal(get('at-dialog').open,true);get('at-feed').onclick();assert.ok(get('at-feed').disabled);get('at-ripple').onclick();get('at-light').onclick();assert.match(get('at-light').textContent,/Rose/);const n=a.ritual.count;get('at-attune').onclick();assert.equal(a.ritual.count,n+(e.id==='garden'?1:0));get('at-close').onclick();assert.ok(active);}
 a.update(.05,1,false);player.pos.set(1760,1.6,7.1);assert.match(hook().label,/Return/);assert.ok(hook().run());assert.deepEqual(player.pos.toArray(),[17,1.6,-49.1]);assert.equal(player.yaw,1.2);assert.equal(player.pitch,.3);assert.ok(!a.inside&&!a.group.visible&&!classes.has('mw-aquarium'));
 globalThis.window.MallWorldPreview=true;assert.equal(mountAquarium(options).inside,false);assert.equal(morning.hooks.length,1);
});
