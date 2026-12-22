import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const loader=readFileSync(new URL('../mall-world/kt-visit.html',import.meta.url),'utf8').split('<script type="module">')[1].split('</script>')[0];
async function run(page,blocked=false){
 const globals={URL,URLSearchParams,location:new URL('https://example.org/mall-world/kt-visit.html?page='+page+'&era=limbo'),window:{},
 localStorage:{getItem(k){if(blocked)throw Error();assert.equal(k,'mw-unlock');return null}},
 history:{replaceState(a,b,url){globals.path=url}},
 document:{open(){},write(s){globals.result=s},close(){},getElementById(){return {}}},
 fetch:async path=>({ok:true,text:async()=>path})};
 await runInNewContext('(async()=>{'+loader+'})()',globals);return globals
}
test('frames only load allowlisted games with scratch saves, including denied storage',async()=>{
 for(const page of ['index.html','dive.html','district.html','angel-machine.html','reaper-chase.html','backrooms.html','unreal/mushroom-trail/index.html','hillsdale.html']){
  const g=await run(page,true);assert.equal(g.result,'./'+page);
  assert.notEqual(g.localStorage,g.window.localStorage);g.window.localStorage.setItem('test','abc');assert.equal(g.window.sessionStorage.getItem('test'),null)
 }
 assert.equal((await run('../other.html')).window.visitFailed,true);
 assert.equal((await run('index.html')).window.localStorage.getItem('mw-opening'),'limbo')
});
test('roam does not run the shared progress backup and restore harness',()=>{
 const main=readFileSync(new URL('../studio/rig-lab/roam.js',import.meta.url),'utf8');
 assert.doesNotMatch(main,/haru-plays\.html|haruStage|setAside\(/)
})
