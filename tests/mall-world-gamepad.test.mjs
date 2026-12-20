import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPadReader,stick} from '../mall-world/review-engine/gamepad.js';
test('standard stick dead zone and diagonal normalization',()=>{
 assert.deepEqual(stick([.1,-.08],0),[0,0]);
 assert.equal(stick([0,-1],0)[1],-1);
 const [x,y]=stick([1,1],0);
 assert.ok(Math.abs(Math.hypot(x,y)-1)<1e-8);
});
test('one press edge per button, release/reconnect and unsupported devices',()=>{
 const a={connected:true,index:2,mapping:'standard',axes:[.1,-1,0,.5],buttons:[{pressed:true}]};
 let pads=[{index:1,connected:true,mapping:''},null,a];
 const read=createPadReader(()=>pads);
 const first=read();
 assert.ok(first.forward>.98&&first.lookY>0&&first.used);
 assert.deepEqual(first.edge,[true]);
 assert.deepEqual(read().edge,[false]);
 a.buttons[0].pressed=false;
 assert.deepEqual(read().edge,[false]);
 a.buttons[0].pressed=true;
 assert.deepEqual(read().edge,[true]);
 pads=[];
 assert.equal(read(),null);
 pads=[a];
 assert.deepEqual(read().edge,[true]);
});
