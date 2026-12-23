// Offline browser smoke test. Use a small deterministic game frame to check the actual
// Roam controls, cross-frame load, save isolation, memory and scene transition.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {existsSync} from 'node:fs';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const chrome=['/usr/bin/google-chrome','/usr/bin/chromium-browser'].find(existsSync);
const app='/studio/rig-lab/';
const files=new Set(['roam.html','roam.js','roam-memory.mjs','roam-route.mjs','roam-performances.mjs'].map(p=>app+p));
files.add('/mall-world/kt-visit.html');files.add('/mall-world/district-data.js');
const fixture=`<!doctype html><title>Visit</title>
<button id="enter">Enter</button><select id="destination"><option value="atrium">Atrium</option><option value="fixture">Quiet room</option></select>
<div id="zone">Atrium</div><script>
localStorage.setItem("test-slot","inside");
window.__t={player:{pos:{x:0,z:0},yaw:0,keys:new Set()},morning:{phase:"day"}};
document.querySelector('select').onchange=e=>document.getElementById('zone').textContent=e.target.selectedOptions[0].text;
</script>`;
const check=`<script type="module">
const get=id=>document.getElementById(id), menu=get('places');
localStorage.setItem('test-slot','outside');
const log=get('log');
let step=0;
setInterval(()=>{
 if(step===0&&menu.options.length){
  step++; menu.value='atrium';get('begin').click()
 }else if(step===1&&get('count').textContent.includes('1 place')){
  step++;menu.value='fixture';menu.dispatchEvent(new Event('change'))
 }else if(step===2&&get('count').textContent.includes('2 places')){
  step++;get('ask').value='Where did we start?';document.querySelector('form').requestSubmit();
  const ok=log.lastChild.textContent.includes('Atrium')&&localStorage.getItem('test-slot')==='outside';
  get('stop').click();
  if(ok&&!log.childElementCount&&!document.querySelector('iframe'))document.body.dataset.result='roam-ok'
 }
},100);
</script>`;
for(const width of [390,1366])test('Roam UI and scratch frame at '+width,{skip:!chrome,timeout:40000},async t=>{
 const server=createServer(async(req,res)=>{
  try{
   const p=new URL(req.url,'http://localhost').pathname;
   if(p==='/mall-world/index.html'){res.setHeader('Content-Type','text/html');return res.end(fixture)}
   if(!files.has(p)){res.writeHead(404);return res.end()}
   let s=await readFile(new URL('..'+p,import.meta.url),'utf8');
   if(p.endsWith('roam.html'))s+=check;
   res.setHeader('Content-Type',p.endsWith('.html')?'text/html':'text/javascript');res.end(s)
  }catch{res.writeHead(500);res.end()}
 });
 const profile=await mkdtemp(join(tmpdir(),'kt-roam-'));
 t.after(async()=>{server.close();server.closeAllConnections();await rm(profile,{recursive:true,force:true,maxRetries:3})});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const {stdout}=await promisify(execFile)(chrome,['--headless','--disable-gpu','--disable-background-networking','--no-first-run','--user-data-dir='+profile,'--window-size='+width+',850','--virtual-time-budget=20000','--dump-dom','http://127.0.0.1:'+server.address().port+app+'roam.html'],{timeout:30000});
 assert.ok(stdout.includes('data-result="roam-ok"'),stdout.match(/id="(?:state|count|log)"[^>]*>[^<]*/g)?.join(' '))
});
