import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../fieldnotes/tea-qi/index.html', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../fieldnotes/tea-qi/tea-qi.css', import.meta.url), 'utf8');
const script = fs.readFileSync(new URL('../fieldnotes/tea-qi/jiufen-depth.js', import.meta.url), 'utf8');

test('depth frames retain real photographs, bilingual controls and the separate film player', () => {
  assert.match(html, /class="cover-depth-frame"><img src="tea-table.webp"/);
  assert.match(html, /class="memory-screen"><img id="memory-image"[^>]*><video id="memory-video" controls/);
  for (const id of ['cover', 'memory']) {
    assert.match(html, new RegExp('id="'+id+'-depth-controls"[^>]*hidden'));
    assert.match(html, new RegExp('id="'+id+'-depth-hint"'));
  }
  assert.match(html, /jiufen-depth\.js\?v=/);
  assert.match(css, /\.memory-screen img,\.memory-screen video\{position:absolute;inset:0;width:100%;height:100%;min-width:0;min-height:0;object-fit:contain\}/);
  for (const name of ['tea-table.webp', 'lantern-teahouse.webp', 'hill-at-night.webp']) assert.ok(script.includes(name));
});

// Lightweight interaction harness: exercise the actual script without a GPU.
function harness(prefersReducedMotion=false) {
  let draws=0, uploads=0, raf;
  const mediaListeners={};
  const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,drawArrays:()=>draws++,texImage2D:()=>uploads++},{get:(t,p)=>t[p]??(()=>({}))});
  const context=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(t,p)=>t[p]??(()=>{})});
  class Node {
    constructor(src='', width=768, height=576){
      this.src=src;this.naturalWidth=width;this.naturalHeight=height;this.complete=true;this.hidden=false;this.style={};this.events={};this.attrs={};this.children=[];
      this.classList={toggle:()=>{}};
    }
    getAttribute(k){return k==='src'?this.src:this.attrs[k];}
    setAttribute(k,v){this.attrs[k]=v;}
    removeAttribute(k){delete this.attrs[k];}
    appendChild(n){this.children.push(n);}
    getBoundingClientRect(){return {left:0,top:0,width:600,height:450};}
    addEventListener(k,fn){this.events[k]=fn;}
    getContext(kind){return kind==='webgl'?gl:context;}
  }
  const control=()=>{
    const n=new Node(), button=new Node(), hint=new Node();
    const en={}, zh={};hint.id='hint';
    button.querySelector=sel=>sel==='[lang=en]'?en:zh;
    n.querySelector=sel=>sel==='button'?button:hint;
    return {n,button,en,zh};
  };
  const cover=new Node(), gallery=new Node(), coverImg=new Node('tea-table.webp',1125,1500), galleryImg=new Node('jiufen/lantern-teahouse.webp');
  const a=control(),b=control();
  const mutations=[];
  vm.runInNewContext(script,{
    document:{querySelector:s=>({'.cover-depth-frame':cover,'.original-cover img':coverImg,'.memory-screen':gallery})[s],getElementById:s=>({'cover-depth-controls':a.n,'memory-depth-controls':b.n,'memory-image':galleryImg})[s],createElement:()=>new Node(),hidden:false},
    matchMedia:()=>({matches:prefersReducedMotion,addEventListener:(k,fn)=>mediaListeners[k]=fn}),
    MutationObserver:class{constructor(fn){this.fn=fn;}observe(n){mutations.push([n,this.fn]);}},
    ResizeObserver:class{constructor(fn){this.fn=fn;}observe(){this.fn();}},
    IntersectionObserver:class{constructor(fn){this.fn=fn;}observe(){this.fn([{isIntersecting:true}]);}},
    requestAnimationFrame:fn=>{raf=fn;},devicePixelRatio:1,console
  });
  return {cover,gallery,coverImg,galleryImg,a,b,mediaListeners,mutate(node){mutations.find(([n])=>n===node)[1]();},tick(now){raf(now);},draws:()=>draws,uploads:()=>uploads};
}

test('motion starts on the two stills, pauses together, and never overlays a selected video',()=>{
  const h=harness();
  h.tick(100);
  assert.equal(h.draws(),2);
  assert.equal(h.cover.children[0].hidden,false);
  assert.equal(h.gallery.children[0].hidden,false);
  assert.equal(h.a.button.attrs['aria-pressed'],'true');
  h.a.button.events.click();
  assert.equal(h.cover.children[0].hidden,true);
  assert.equal(h.gallery.children[0].hidden,true);
  h.tick(200); assert.equal(h.draws(),2);
  h.b.button.events.click();
  h.galleryImg.hidden=true;h.mutate(h.galleryImg);
  h.tick(300);
  assert.equal(h.gallery.children[0].hidden,true);
  assert.equal(h.b.n.hidden,true);
  assert.equal(h.draws(),3);
  h.galleryImg.hidden=false;h.galleryImg.src='jiufen/hill-at-night.webp';h.galleryImg.complete=false;
  h.mutate(h.galleryImg); h.tick(400);
  assert.equal(h.gallery.children[0].hidden,true);
  h.galleryImg.complete=true;h.galleryImg.events.load();h.tick(500);
  assert.equal(h.gallery.children[0].hidden,false);
  assert.equal(h.b.n.hidden,false);
  assert.equal(h.uploads(),6);
});

test('reduced-motion preference starts still and can be changed intentionally',()=>{
  const h=harness(true);h.tick(100);
  assert.equal(h.draws(),0);
  assert.equal(h.a.button.attrs['aria-pressed'],'false');
  h.a.button.events.click();h.tick(200);assert.equal(h.draws(),2);
  h.mediaListeners.change({matches:true});h.tick(300);
  assert.equal(h.draws(),2);
  assert.equal(h.cover.children[0].hidden,true);
});
