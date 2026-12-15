import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {radialMap,cloakPaths,solveEikonal,contourSegments,traceRay,fft2,cymaticPhase,stereoRow} from '../works/eikonal/math.js';
test('radial transformation fixes the external boundary and excludes the inner disk',()=>{
 assert.deepEqual(radialMap(10,0,4,10),[10,0]);assert.deepEqual(radialMap(11,3,4,10),[11,3]);
 assert.ok(Math.abs(radialMap(5,0,4,10)[0]-7)<1e-10);
 for(const l of cloakPaths(26,4,10,20,15))for(const [x,y] of l.pts)assert.ok(Math.hypot(x,y)>=4-1e-10);
});
test('uniform eikonal field solves S=x and orthogonal rays',()=>{
 const w=21,h=13,t=solveEikonal(new Float64Array(w*h).fill(1),w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)assert.ok(Math.abs(t[y*w+x]-x)<1e-10);
 const seg=contourSegments(t,w,h,5.5);assert.equal(seg.length,h-1);
 for(const pair of seg)for(const p of pair)assert.equal(p[0],5.5);
 const ray=traceRay(t,w,h,6);assert.ok(ray.at(-1)[0]<.01);assert.ok(ray.every(p=>Math.abs(p[1]-6)<1e-8));
});
test('high-index strip increases optical path length',()=>{
 const w=25,h=15,n=new Float64Array(w*h).fill(1);for(let y=0;y<h;y++)for(let x=7;x<13;x++)n[y*w+x]=1.5;
 const t=solveEikonal(n,w,h);for(let y=0;y<h;y++)assert.ok(Math.abs(t[y*w+w-1]-(w-1+3))<1e-8);
});
test('FFT of a constant field has only the DC component',()=>{
 const n=16,re=new Float64Array(n*n).fill(1),im=new Float64Array(n*n);fft2(re,im,n);assert.equal(re[0],n*n);assert.ok(re.slice(1).every(v=>Math.abs(v)<1e-8));assert.ok(im.every(v=>Math.abs(v)<1e-8));assert.equal(cymaticPhase(0,0,3,5,2),2);
});
test('stereogram preserves the repeated horizontal correspondence',()=>{
 const row=stereoRow(100,20,x=>x>45?3:0,x=>x);assert.equal(row[20],row[0]);assert.equal(row[44],row[24]);assert.equal(row[60],row[43]);
});
test('lab uses archive assets, scientific labels and explicit still default',()=>{
 const html=readFileSync(new URL('../works/eikonal/index.html',import.meta.url),'utf8'),js=readFileSync(new URL('../works/eikonal/lab.js',import.meta.url),'utf8');
 assert.match(html,/optical-midi\/plates\/joey-wildstyle\.webp/);assert.match(html,/GUEST PLATE \/ JOEY/);assert.match(html,/qpl-01/);assert.match(js,/motion:false/);assert.match(html,/not a measuring instrument/);assert.match(html,/lang="zh-Hant"/);
});
