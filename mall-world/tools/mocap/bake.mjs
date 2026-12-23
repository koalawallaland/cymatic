// node bake.mjs in.glb clips.json rig.json out.glb hipBone legLength  — replaces the model's clips
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune} from '@gltf-transform/functions';import fs from 'fs';
const [,,inp,cj,rj,out,hipName,legs]=process.argv,io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read(inp),r=d.getRoot(),C=JSON.parse(fs.readFileSync(cj)),leg=+legs;
for(const a of r.listAnimations()){a.listChannels().forEach(c=>c.dispose());a.listSamplers().forEach(s=>s.dispose());a.dispose()}
const N={};r.listNodes().forEach(n=>N[n.getName()]=n);const buf=r.listBuffers()[0],acc=(a,t)=>d.createAccessor().setType(t).setArray(new Float32Array(a)).setBuffer(buf);
for(const [name,c] of Object.entries(C)){const an=d.createAnimation(name),T=acc(c.times,'SCALAR');an.setExtras({stride:+(c.stride*leg).toFixed(4)});
 const ch=(node,path,arr,t)=>{const s=d.createAnimationSampler().setInput(T).setOutput(acc(arr.flat(),t)).setInterpolation('LINEAR');an.addSampler(s).addChannel(d.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s))};
 for(const [b,q] of Object.entries(c.rot))ch(N[b],'rotation',q,'VEC4');
 const h=N[hipName],p0=h.getTranslation(),S=+(process.argv[8]||1);ch(h,'translation',c.hip.map(v=>[p0[0]+v[0]*leg*S,p0[1]+(v[1]-c.restHip)*leg*S,p0[2]+v[2]*leg*S]),'VEC3');
 console.log(name,c.times.length,'keys',c.times.at(-1)+'s stride',(c.stride*leg).toFixed(2)+'m')}
await d.transform(prune());await io.write(out,d);
