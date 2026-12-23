import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const model=read('coco-beans/loona-kitty.mjs');
const playmate=read('coco-beans/playmate/index.html');
const playdate=read('coco-beans/playdate/index.html');
test('Coco Beans Playmate and Playdate use one versioned robot-cat model',()=>{
 for(const p of [playmate,playdate]){
  assert.match(p,/from '\.\.\/loona-kitty\.mjs\?v=1'/);
  assert.match(p,/roboKitty\(ROBO_COLORS\[roboCol\]\)/);
  assert.match(p,/kittyParts\(/);
  assert.match(p,/animateKitty\(/);
  assert.doesNotMatch(p,/function roboKitty\(col\)/);
 }
});
test('the shared robot has a digital face, grounded wheel pairs and articulated feline ears',()=>{
 for(const name of ['face-screen','head-shell','chassis','wheel-hub','wheel','ear','eartip','tail','eye','nose','ring'])assert.ok(model.includes("'"+name+"'"),name);
 assert.match(model,/\[\[\.139,\.109,\.082\],\[-\.237,\.15,\.094\]\]/);
 assert.match(model,/wheel\.rotation\.x\+=travel/);
 assert.match(model,/eye\.scale\.y=blink/);
 for(const color of ['lavender','mint','pink','sky'])assert.match(model,new RegExp(color+':'));
});
test('Screen Playmate still has its games, local camera teach, and status screen',()=>{
 for(const id of ['laser','talk','call','teachBtn','done','picoBtn'])assert.ok(playmate.includes(id));
 assert.match(playmate,/drawLcd\(K\.t\)/);
 assert.match(playmate,/function teachLoona\(\)/);
 assert.match(playmate,/cb-robo/);
});
