import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const read = name => readFileSync(new URL('../observatory/' + name, import.meta.url), 'utf8');
const records = JSON.parse(read('w4tchers.json'));
const source = read('w4tchers.js');
test('W4TCHERS has a pair of prompts for each city record', () => {
  const keys = records.map(r => r.city + '/' + r.date);
  assert.equal(new Set(keys).size, keys.length);
  for (const key of keys) assert.ok(source.includes("'" + key + "'"), key);
});

const run = promisify(execFile);
test('W4TCHERS manifesto, city filters and reading modes in Chrome', async t => {
  try { await run('google-chrome', ['--version']); }
  catch { return t.skip('Chrome unavailable'); }
  const files = new Map(['echo.css','echo.js','w4tchers.js','w4tchers.json','echo-reports.json','vendor/leaflet/leaflet.css','vendor/leaflet/leaflet.js','map.js','planetary-ecg.js'].map(p => ['/'+p, read(p)]));
  const page = read('map.html').replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="default-src \'self\' data: \'unsafe-inline\' blob:">');
  const server = createServer((req,res) => {
    const path = req.url.split('?')[0];
    const type = path.endsWith('.png') ? 'image/png' : path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html';
    res.writeHead(files.has(path) ? 200 : 404, {'Content-Type':type+'; charset=utf-8'});
    res.end(files.get(path));
  });
  const dir = mkdtempSync(join(tmpdir(),'atlas-'));
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  try {
    for (const width of [375,1280]) {
      files.set('/',page.replace('</body>',`<script type="module">
        const wait = () => new Promise(done=>setTimeout(done,50));
        const get = id => document.getElementById(id);
        const panel = get('w4-panel');
        const check = ok => { if (!ok || panel.scrollWidth > panel.clientWidth+1) throw Error('view failed'); };
        try {
          for(let i=0;i<40&&!panel.open;i++) await wait();
          check(panel.open);
          get('w4-manifesto-tab').click();
          check(!get('w4-manifesto').hidden);
          get('w4-read').click();
          for(let i=0;i<40&&!get('w4-list').childElementCount;i++) await wait();
          for(const city of panel.querySelectorAll('[data-city]')){
            city.click();
            const count = ${JSON.stringify(records.map(r=>r.city))}.filter(c=>city.dataset.city==='all'||city.dataset.city===c).length;
            for(const lens of ['sousveillance','equiveillance','original']){
              panel.querySelector('[data-lens="'+lens+'"]').click();
              check(get('w4-list').querySelectorAll('article a').length===count);
              check(get('w4-list').querySelectorAll('article p').length===count*(lens==='original'?2:3));
            }
          }
          get('w4-echo-tab').click();
          check(!get('w4-echo').hidden);
          get('w4-manifesto-tab').click();
          document.title='atlas-passed';
        } catch(e){document.title='atlas-failed '+e.message;}
      </script></body>`));
      const url = 'http://127.0.0.1:'+server.address().port+'/#w4tchers';
      const args = ['--headless','--disable-gpu','--no-sandbox','--user-data-dir='+dir,'--window-size='+width+',840','--virtual-time-budget=5000'];
      await run('google-chrome',[...args,'--screenshot='+dir+'/view.png',url],{timeout:20000});
      files.set("/shot.png",readFileSync(dir+"/view.png"));
      files.set("/preview",'<img src="/shot.png" onload="let c=document.createElement(&quot;canvas&quot;);c.width=Math.min(660,this.width);c.height=this.height*c.width/this.width;c.getContext(&quot;2d&quot;).drawImage(this,0,0,c.width,c.height);document.title=c.toDataURL(&quot;image/jpeg&quot;,0.65)">');
      const shot=await run("google-chrome",[...args,"--dump-dom",url.split("#")[0]+"preview"],{timeout:20000});
      const data=shot.stdout.split("base64,")[1]?.split("<")[0]||"";
      for(let i=0;i<data.length;i+=3000) console.log("ATLAS"+width+"IMG"+data.slice(i,i+3000)+"ENDIMG");
      const {stdout} = await run('google-chrome',[...args,'--dump-dom',url],{timeout:20000,maxBuffer:4000000});
      assert.equal(stdout.match(/<title>(.*?)<\/title>/)?.[1],'atlas-passed',width+' px '+stdout.match(/<title>(.*?)<\/title>/)?.[1]);
    }
  } finally {
    server.close();
    rmSync(dir,{recursive:true,force:true});
  }
});
