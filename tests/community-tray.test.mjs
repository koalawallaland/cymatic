// The Community Tray: every finished cast is kept, counted, and can be rebuilt in 3D (KT, 8 Dec 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createHandler,validDesign} from '../supabase/functions/community-keycaps/handler.mjs';

const sql=name=>readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8');
const db=new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key);`);
for(const m of ['202611060001_shared_wall.sql','20261127161835_community_keycaps.sql','202612090001_community_tray_auto.sql'])await db.exec(await sql(m));
const users=Array.from({length:4},(_,i)=>`00000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`);
for(const id of users)await db.query('insert into auth.users values($1)',[id]);
const tokens=new Map(users.map((id,i)=>[`visitor-${i}`,id])),origin='https://koalawallaland.github.io';
const fakeFetch=async(url,options)=>{
  if(url.endsWith('/auth/v1/user')){const id=tokens.get(options.headers.Authorization?.slice(7));return Response.json(id?{id}:{error:'Invalid JWT'},{status:id?200:401});}
  const args=JSON.parse(options.body),name=url.split('/').at(-1),params=Object.keys(args).map((key,i)=>`${key}=>$${i+1}`).join(',');
  const value=(await db.query(`select public.${name}(${params}) as value`,Object.values(args))).rows[0].value;
  return Response.json(typeof value==='bigint'?Number(value):value);
};
const handler=createHandler({url:'https://project.example',serviceKey:'server-only',anonKey:'public-key',fetcher:fakeFetch});
const get=async(q='')=>{const r=await handler(new Request('https://fn.example/community-keycaps'+q,{headers:{origin}}));return [r.status,await r.json()]};
const post=async(who,body)=>{const r=await handler(new Request('https://fn.example/community-keycaps',{method:'POST',headers:{origin,'content-type':'application/json',authorization:'Bearer visitor-'+who},body:JSON.stringify(body)}));return [r.status,await r.json()]};
const tex=c=>c.repeat(192);

test('an empty tray counts zero, not a made-up number',async()=>{
  assert.deepEqual(await get('?count=1'),[200,{total:0}]);
  const [,feed]=await get();assert.equal(feed.total,0);assert.deepEqual(feed.caps,[]);
});
test('a finished cast is saved with its mold and the counter follows the real rows',async()=>{
  const [s1,a]=await post(0,{action:'submit',texture:tex('a'),design:'custard'});assert.equal(s1,200);assert.equal(a.existing,false);
  const [s2,b]=await post(1,{action:'submit',texture:tex('b')});assert.equal(s2,200);
  assert.deepEqual(await get('?count=1'),[200,{total:2}]);
  const [,feed]=await get();assert.equal(feed.total,2);
  assert.equal(feed.caps.find(c=>c.id===a.id).design,'custard');assert.equal(feed.caps.find(c=>c.id===b.id).design,null);
  assert.equal(Number((await db.query(`select count(*) n from public.community_keycaps where status='public'`)).rows[0].n),2);
});
test('saving the same cast twice keeps one, so the counter cannot be inflated by repeats',async()=>{
  const [,again]=await post(0,{action:'submit',texture:tex('a'),design:'custard'});assert.equal(again.existing,true);
  assert.deepEqual(await get('?count=1'),[200,{total:2}]);
});
test('a withdrawn cast leaves the count',async()=>{
  const [,c]=await post(2,{action:'submit',texture:tex('c'),design:'egg'});assert.deepEqual(await get('?count=1'),[200,{total:3}]);
  assert.equal((await post(2,{action:'withdraw',id:c.id}))[0],200);assert.deepEqual(await get('?count=1'),[200,{total:2}]);
});
test('only colours and a mold id are accepted: no names, no free text',async()=>{
  assert.equal((await post(3,{action:'submit',texture:tex('d'),name:'my cap'}))[0],400);
  assert.equal((await post(3,{action:'submit',texture:tex('d'),design:'Hello world!'}))[0],400);
  assert.equal((await post(3,{action:'submit',texture:tex('d'),design:'<b>'}))[0],400);
  assert.equal(validDesign('pawsakura'),true);assert.equal(validDesign('x'),false);
  assert.deepEqual(await get('?count=1'),[200,{total:2}]);
});
test('no sign-up: saving needs only the anonymous visitor session, and nothing at all to look',async()=>{
  const r=await handler(new Request('https://fn.example/community-keycaps',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({action:'submit',texture:tex('e')})}));
  assert.equal(r.status,401);assert.equal((await get())[0],200);
});
test('the pages wire it up: bench and classic lab save by themselves, the tray shows 3D and the live count',async()=>{
  const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
  const [bench,lab,page,gallery,counter,api,cap3d]=await Promise.all(['lab/bench/index.html','lab/index.html','community-caps/index.html','community-caps/gallery.js','community-caps/counter.js','community-caps/api.js','community-caps/cap3d.js'].map(read));
  assert.match(bench,/keepInTray\(\)/);assert.match(bench,/autoSave\(texture, d\.id\)/);assert.match(bench,/mountCounter\(/);
  assert.match(lab,/m\.autoSave\(tx\)/);assert.match(lab,/mountCounter\(/);
  assert.match(page,/id="viewer-canvas"/);assert.match(gallery,/View in 3D/);assert.match(gallery,/mountCounter\(/);
  assert.match(counter,/from '\.\/api\.js\?v=tray1'/);assert.doesNotMatch(counter,/Math\.random|setInterval/);   // the digits only ever come from count()
  assert.match(api,/\?count=1/);
  // a name typed at the bench never reaches the tray
  assert.doesNotMatch(bench.slice(bench.indexOf('function keepInTray'),bench.indexOf('function toKeyboard')),/capName/);
  // every mold the bench offers has a short id the tray accepts
  for(const id of [...cap3d.matchAll(/\{ id: '([a-z]+)'/g)].map(m=>m[1]))assert.equal(validDesign(id),true,id);
});
test('caps have a real underside: hollow, with a Topre or an MX cruciform stem, on the bench and in the tray',async()=>{
  const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
  const [cap3d,bench,gallery,page]=await Promise.all(['community-caps/cap3d.js','lab/bench/index.html','community-caps/gallery.js','community-caps/index.html'].map(read));
  assert.match(cap3d,/export const STEMS = \{ topre: 'Topre', mx: 'MX cruciform' \}/);assert.match(cap3d,/export function makeStem\(/);
  assert.match(cap3d,/4\.1 \* MM/);   // the cruciform slot is drawn to the real 4.1 mm cross
  assert.match(cap3d,/addUnderside\(c, d,/);
  assert.match(bench,/id: 'stemBtn'/);assert.match(bench,/stem: stemKind\(\)/);
  assert.match(page,/id="viewer-flip"/);assert.match(page,/id="viewer-stem"/);assert.match(gallery,/viewer\.setStem\(k\)/);
});
