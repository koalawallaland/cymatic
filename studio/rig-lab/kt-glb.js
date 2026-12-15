// Add real sparse glTF morph targets to the audited game asset without touching its
// original buffers, skin, mesh indices, material, node transforms or animation clips.
const GLB=0x46546c67,JSON_CHUNK=0x4e4f534a,BIN_CHUNK=0x004e4942;
const align4=n=>(n+3)&~3;
const encode=new TextEncoder(),decode=new TextDecoder();
export async function sha256(bytes){
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function assembleKT(source,patch){
  if(await sha256(source)!==patch.sourceSha256)
    throw Error('KT model changed: the facial patch needs to be refitted before it can be applied.');
  const view=new DataView(source);
  if(view.getUint32(0,true)!==GLB||view.getUint32(4,true)!==2||view.getUint32(16,true)!==JSON_CHUNK)throw Error('Expected GLB 2.0');
  const jsonLength=view.getUint32(12,true),binAt=20+jsonLength;
  if(view.getUint32(binAt+4,true)!==BIN_CHUNK)throw Error('Missing GLB binary chunk');
  const j=JSON.parse(decode.decode(new Uint8Array(source,20,jsonLength)));
  const input=new Uint8Array(source,binAt+8,view.getUint32(binAt,true));
  const body=j.meshes[0],primitive=body.primitives[0],count=j.accessors[primitive.attributes.POSITION].count;
  if(count!==patch.vertexCount||primitive.targets?.length)throw Error('Unexpected KT topology');
  let length=align4(input.length),parts=[];
  function bytes(array){
    const offset=length, b=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
    parts.push([offset,b]);length=align4(length+b.byteLength);
    return j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.byteLength})-1;
  }
  function accessor(array,type,componentType,cols,bounds=false){
    const a={bufferView:bytes(array),componentType,count:array.length/cols,type};
    if(bounds){a.min=Array(cols).fill(Infinity);a.max=Array(cols).fill(-Infinity);for(let i=0;i<array.length;i++){const k=i%cols;a.min[k]=Math.min(a.min[k],array[i]);a.max[k]=Math.max(a.max[k],array[i]);}}
    return j.accessors.push(a)-1;
  }
  const names=Object.keys(patch.targets);
  primitive.targets=names.map(name=>{
    const {indices,deltas}=patch.targets[name];
    if(indices.length*3!==deltas.length||indices.some((n,i)=>n<0||n>=count||i>0&&n<=indices[i-1])||!deltas.every(Number.isFinite))throw Error('Invalid facial target '+name);
    const idx=new Uint16Array(indices),values=new Float32Array(deltas);
    const min=[0,0,0],max=[0,0,0];for(let i=0;i<values.length;i++){min[i%3]=Math.min(min[i%3],values[i]);max[i%3]=Math.max(max[i%3],values[i]);}
    const a={componentType:5126,count,type:'VEC3',min,max,sparse:{count:indices.length,indices:{bufferView:bytes(idx),componentType:5123},values:{bufferView:bytes(values)}}};
    return {POSITION:j.accessors.push(a)-1};
  });
  body.weights=names.map(()=>0); body.extras={...body.extras,targetNames:names};
  // Add an independent, head-parented mouth-interior surface. This is an
  // approximation for the original baked mouth, not a modeled oral cavity.
  const mouth=patch.mouth,positions=new Float32Array(mouth.position),deltas=new Float32Array(mouth.jawOpen),colors=new Float32Array(mouth.color.flat()),indices=new Uint16Array(mouth.indices),normals=new Float32Array(positions.length);
  for(let i=2;i<normals.length;i+=3)normals[i]=1;
  const mat=j.materials.push({name:'KT mouth interior',doubleSided:true,alphaMode:'BLEND',pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:1},extensions:{KHR_materials_unlit:{}}})-1;
  j.extensionsUsed=[...new Set([...(j.extensionsUsed||[]),'KHR_materials_unlit'])];
  const mesh=j.meshes.push({name:'KT mouth insert',weights:[0],extras:{targetNames:['jawOpen']},primitives:[{attributes:{POSITION:accessor(positions,'VEC3',5126,3,true),NORMAL:accessor(normals,'VEC3',5126,3),COLOR_0:accessor(colors,'VEC4',5126,4)},indices:accessor(indices,'SCALAR',5123,1),material:mat,targets:[{POSITION:accessor(deltas,'VEC3',5126,3,true)}]}]})-1;
  const head=j.nodes.find(n=>n.name===patch.headName);if(!head)throw Error('Head bone missing');
  (head.children??=[]).push(j.nodes.push({name:'KT-mouth-interior',mesh})-1);
  j.buffers[0].byteLength=length;
  const json=encode.encode(JSON.stringify(j)),padded=align4(json.length),output=new ArrayBuffer(28+padded+length),out=new Uint8Array(output),dv=new DataView(output);
  dv.setUint32(0,GLB,true);dv.setUint32(4,2,true);dv.setUint32(8,output.byteLength,true);
  dv.setUint32(12,padded,true);dv.setUint32(16,JSON_CHUNK,true);out.fill(32,20,20+padded);out.set(json,20);
  const bin=20+padded;dv.setUint32(bin,length,true);dv.setUint32(bin+4,BIN_CHUNK,true);out.set(input,bin+8);
  for(const [offset,b] of parts)out.set(b,bin+8+offset);
  return output;
}
