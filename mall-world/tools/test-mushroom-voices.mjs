// Optional actual-render regression. Serve the repository root locally, install playwright
// or set PLAYWRIGHT_MODULE to its absolute module path. Chromium can use executable via CHROMIUM.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.TRAIL_URL || 'http://127.0.0.1:8768/mall-world/unreal/mushroom-trail/';
const b = await chromium.launch({
 executablePath:process.env.CHROMIUM,
 args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']
});
try {
 const mobile=process.env.TRAIL_PHONE==='1';
 const p=await b.newPage({viewport:mobile?{width:390,height:700}:{width:600,height:412},hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference'});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  window.__trailSounds=[];
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){ window.__trailSounds.push(this.buffer.duration);return start.apply(this,args);};
 });
 await p.goto(base,{waitUntil:'domcontentloaded'});
 const input=async selector=>mobile?p.locator(selector).tap():p.locator(selector).click();
 const state=async key=>p.locator('#app').getAttribute('data-'+key);
 const counter=value=>p.waitForFunction(v=>document.querySelector('#app').dataset.cueCount===v, String(value),{timeout:90000});
 await input('#start');
 if(mobile)await input('#mix');
 if(mobile)assert.equal(await state('mix'),'pops');
 await input('#auto');
 await counter(1);
 await input('#auto');
 if(process.env.TRAIL_SCREENSHOT)await p.screenshot({path:process.env.TRAIL_SCREENSHOT});
 assert.equal(await state('cues'),'1');
 // Elapsed playback while standing won't increase the trigger count.
 await p.waitForTimeout(1600);
 assert.equal(await state('cue-count'),'1');
 await p.keyboard.down('s');
 await p.waitForTimeout(3800);
 await p.keyboard.up('s');
 await input('#auto');
 await counter(2);
 assert.equal(await state('cues'),'1','revisiting Mint must not increase notes found');
 await p.locator('#arrival:not([hidden])').waitFor({timeout:125000});
 assert.equal(await state('cues'),'3');
 assert.match(await p.locator('.heard-line').innerText(), /all three notes/);
 assert.equal(await state('cue-count'),'4');
 const sounds=await p.evaluate(()=>window.__trailSounds);
 assert.equal(sounds.length,4);
 assert.equal(sounds[0],sounds[1]);
 await input('#reset');
 assert.equal(await state('cues'),'0');
 assert.equal(await state('cue-count'),'0');
 assert.equal(await p.locator('#arrival').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('PASS '+(mobile?'touch/reduced-motion/pops':'desktop/synth')+': revisit, no duplicate collection, lounge, reset, 4 audio starts');
} finally { await b.close(); }

