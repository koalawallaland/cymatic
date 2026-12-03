import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../squish/vendor/three.module.js';
const root=new URL('../',import.meta.url);
const src=p=>readFileSync(new URL(p,root),'utf8');
const engine=p=>'mall-world/review-engine/'+p;
const load=async p=>import('data:text/javascript,'+encodeURIComponent(src(engine(p)).replace(/from 'three'/g,'from '+JSON.stringify(new URL('squish/vendor/three.module.js',root).href))));
test('Boba: proportional geometry, contact with the floor, all poses finite',async()=>{
 const {buildBoba}=await load('dream-boba.js');
 const parent=new T.Group(),rig=buildBoba(parent,(color,extra)=>new T.MeshStandardMaterial({color,...extra}));
 const measure=()=>{parent.updateMatrixWorld(true);return new T.Box3().setFromObject(parent);};
 let b=measure();assert.ok(b.max.y<.9 && b.max.y>.65);assert.ok(Math.abs(b.min.y)<.025);
 for(const t of [{sit:1,lie:0,ears:1,walk:0},{sit:0,lie:1,ears:0,walk:0},{sit:0,lie:0,sniff:1,walk:1}]){
  for(let i=0;i<180;i++)rig.set(t).update(1/60,i/60);
  b=measure();assert.ok(b.min.toArray().concat(b.max.toArray()).every(Number.isFinite));
  assert.ok(b.min.y>-.075,'pose must not bury paws significantly: '+JSON.stringify(t)+' '+b.min.y);
  assert.ok(b.max.y<.95);
 }
});
test('one real keycap, no duplicate CSS-generated E',()=>{
 const morning=src(engine('dream-morning.js')),modes=src(engine('dream-modes.js'));
 assert.match(morning,/document.createElement\('kbd'\)/);
 assert.match(morning,/!mobile && !act.wait/);
 assert.doesNotMatch(morning,/['"]E · ['"]\s*\)/);
 assert.doesNotMatch(modes,/::before\{content:'E'/);
 assert.match(modes,/#use kbd/);
});
test('pixel memory uses finer levels and less Bayer strength while retaining pixel mode',async()=>{
 const {createPixelDream}=await load('pd-pixel.js');
 const oldW=globalThis.innerWidth,oldH=globalThis.innerHeight;
 globalThis.innerWidth=1600;globalThis.innerHeight=1000;
 try {
  let rt=null,quad=null;
  const r={capabilities:{isWebGL2:false},extensions:{has:()=>false},setRenderTarget(t){if(t)rt=t},render(s){quad=s}};
  const scene=new T.Scene(),cam=new T.Camera(),pixel=createPixelDream(r,scene,cam);
  pixel.render();assert.equal(rt.width,534);assert.equal(rt.height,334); // three CSS pixels per texel
  const shader=quad.children[0].material.fragmentShader;
  assert.match(shader,/\(t-.5\)\*\.20/);assert.match(shader,/lum\*12\./);assert.match(shader,/mix\(base,mix\(c,keep,\.48\),\.62\)/);
  pixel.enabled=false;pixel.render();assert.equal(quad,scene);
 }finally{globalThis.innerWidth=oldW;globalThis.innerHeight=oldH;}
});
