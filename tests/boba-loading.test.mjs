import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../furby-hub/'+f,import.meta.url),'utf8');
test('one Boba shows while he loads: a poster of him, then the live one',()=>{
 const html=read('index.html');
 for(const id of ['boba-fallback','boba-ar-fallback'])assert.match(html,new RegExp(`id="${id}" src="boba-poster\\.webp"`));
 assert.match(read('boba-chat.mjs'),/await rig\.ready;fallback\.hidden=true/);
 assert.match(read('boba-ar.mjs'),/await r\.ready;/);
 assert.match(read('boba-samoyed-3d.mjs'),/style\.visibility='hidden';/);
});
test('Furby Hub never blurs the live scenes behind its cards and labels',()=>{
 assert.doesNotMatch(read('index.html').replace(/\/\*.*?\*\//gs,''),/backdrop-filter/);
});
