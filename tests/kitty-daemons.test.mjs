import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../squish/vendor/three.module.js';
import {FAMILIARS,makeCat,companionTarget,readVisibility,saveVisibility} from '../familiars/cats.js';
test('both named guardian cats have separate finite geometry and quiet poses',()=>{
  for(const spec of FAMILIARS){
    const cat=makeCat(THREE,spec);
    assert.equal(cat.group.name,'kitty-daemon-'+spec.id);
    cat.animate(1000,true);
    assert.equal(cat.model.position.y,0);
    const box=new THREE.Box3().setFromObject(cat.group);
    assert.ok(box.max.y>.85&&box.max.y<1.2);
    assert.ok(box.min.y>=-1e-8);
  }
});
test('companions stay beside each other in front of player, avoiding solid walls',()=>{
  const player={pos:new THREE.Vector3(0,1.6,16),yaw:0},camera={aspect:.55};
  const a=companionTarget(player,camera,0),b=companionTarget(player,camera,1);
  assert.ok(a[0]<0&&b[0]>0&&a[1]<16&&b[1]<16);
  assert.equal(companionTarget(player,camera,0,[{minX:-3,maxX:3,minZ:10,maxZ:17}]),null);
});
test('visibility defaults on, persists, and tolerates disabled storage',()=>{
  const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  assert.equal(readVisibility(storage),true);saveVisibility(false,storage);assert.equal(readVisibility(storage),false);
  saveVisibility(true,storage);assert.equal(readVisibility(storage),true);
  assert.equal(readVisibility({getItem(){throw new Error('blocked')}}),true);
});
test('Lenore on the left is entirely black; Ponyo on the right has only a small white chest patch',()=>{
  assert.deepEqual(FAMILIARS.map(f=>f.id),['lenore','ponyo']);
  for(const f of FAMILIARS){
    assert.equal(f.color,0x17161a);
    const cat=makeCat(THREE,f);
    assert.equal(!!cat.group.getObjectByName('white-chest-patch'),f.id==='ponyo');
    assert.equal(!!cat.group.getObjectByName('white-chest-tuft'),f.id==='ponyo');
  }
});
