import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assembleKT,sha256} from '../studio/rig-lab/kt-glb.js';
const uri=path=>new URL(path,import.meta.url);
const file=await readFile(uri('../mall-world/models/kt.glb'));
const source=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
const patch=JSON.parse(await readFile(uri('../studio/rig-lab/kt-face-patch.json'),'utf8'));
const parse=buf=>{const d=new DataView(buf),n=d.getUint32(12,true);return {json:JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n))),bin:new Uint8Array(buf,28+n)};};
test('KT facial layer preserves the exact original game rig and animations',async()=>{
  assert.equal(await sha256(source),patch.sourceSha256);
  const before=parse(source),after=parse(await assembleKT(source,patch));
  assert.deepEqual(after.bin.slice(0,before.bin.length),before.bin);
  for(const k of ['skins','animations','textures','images'])assert.deepEqual(after.json[k],before.json[k]);
  const a=after.json.meshes[0],b=before.json.meshes[0];
  assert.deepEqual(a.primitives[0].attributes,b.primitives[0].attributes);
  assert.equal(a.primitives[0].indices,b.primitives[0].indices);
  assert.equal(a.primitives[0].material,b.primitives[0].material);
  assert.equal(a.weights.length,9);assert.equal(a.extras.targetNames.length,9);
  assert.ok(a.weights.every(x=>x===0));assert.ok(after.json.nodes.find(n=>n.name==='Head').children.length>0);
  for(const target of a.primitives[0].targets){
    const acc=after.json.accessors[target.POSITION];assert.equal(acc.count,patch.vertexCount);
    assert.ok(acc.sparse.count>0);assert.equal(acc.type,'VEC3');assert.ok(acc.min.every(Number.isFinite));
  }
  assert.deepEqual(after.json.meshes[1].extras.targetNames,['jawOpen']);
  assert.equal(after.json.meshes[1].weights[0],0);
});
test('KT patch refuses a different base asset rather than silently corrupting it',async()=>{
  const mismatched=source.slice(0);new Uint8Array(mismatched)[100]^=1;
  await assert.rejects(assembleKT(mismatched,patch),/model changed/);
});
