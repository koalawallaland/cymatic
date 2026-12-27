import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('Sonny has a direct native floor AR asset and a separate browser street/VR experience',()=>{
 const page=readFileSync('sonny/index.html','utf8');
 assert.match(page,/<a id="walk-floor-launch" rel="ar" href="assets\/sonny-boba-floor\.usdz\?v=2"[^>]*><img [^>]+><\/a>/);
 assert.match(page,/appleMobile=.*navigator\.maxTouchPoints>1/);
 assert.match(page,/link\.hidden=false/);assert.match(page,/🌷 Street walk/);
 const asset=readFileSync('sonny/assets/sonny-boba-floor.usdz');
 assert.equal(asset.readUInt32LE(0),0x04034b50);
 assert.ok(asset.includes(Buffer.from('sonny-boba.usdc')));
 assert.ok(asset.includes(Buffer.from('sonny_0.jpg')));
 assert.ok(asset.includes(Buffer.from('base.jpg')));
 assert.ok(asset.length<12*1024*1024);
});
