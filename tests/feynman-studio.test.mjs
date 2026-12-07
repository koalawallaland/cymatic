import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

const page=readFileSync(new URL('../feynman-studio/index.html',import.meta.url),'utf8');
const scriptUrl=new URL('../feynman-studio/studio.js',import.meta.url);
const script=readFileSync(scriptUrl,'utf8');
const home=readFileSync(new URL('../home.html',import.meta.url),'utf8');

test('Feynman Studio ships all four interactive matrix labs',()=>{
  for(const id of ['multiply','transform','network','quantum','mastery'])assert.match(page,new RegExp(`id="${id}"`));
  assert.match(page,/2×3|>2<\/button>/);
  assert.match(script,/const A=\[\[2,1\],\[1,3\]\],B=\[\[3,1\],\[4,2\]\]/);
  assert.match(script,/Hadamard/);
  assert.match(script,/localStorage\.setItem/);
});

test('Feynman Studio assets exist, JavaScript parses and the desk links to it',()=>{
  for(const file of ['index.html','studio.css','studio.js'])assert.equal(existsSync(new URL(`../feynman-studio/${file}`,import.meta.url)),true,file);
  const checked=spawnSync(process.execPath,['--check',scriptUrl.pathname],{encoding:'utf8'});
  assert.equal(checked.status,0,checked.stderr);
  assert.match(page,/studio\.css\?v=1/);
  assert.match(page,/studio\.js\?v=1/);
  assert.match(home,/feynman-studio\//);
  assert.match(home,/feynman-notebook/);
});

test('Feynman Studio has accessible feedback and reduced-motion behavior',()=>{
  assert.match(page,/aria-live="polite"/);
  assert.match(page,/Skip to lesson/);
  assert.equal((page.match(/pattern="-\?\[0-9\]\*"/g)||[]).length,4,'all challenge cells accept signed integers on mobile');
  assert.match(script,/#matrixA button/);
  assert.match(script,/#matrixB button/);
  assert.match(readFileSync(new URL('../feynman-studio/studio.css',import.meta.url),'utf8'),/prefers-reduced-motion/);
  assert.doesNotMatch(script,/fetch\(|https?:\/\//);
});
