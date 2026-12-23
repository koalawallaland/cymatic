// KT was sculpted with her arms resting on her jacket, so there is no jacket under them: lift an arm and there is a hole.
// This lays a lining in the jacket's own green just inside each side, following the jacket around it, moving with her body.
//   node kt_lining.mjs in.glb out.glb
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
const [,,inp,out]=process.argv,io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read(inp),r=d.getRoot(),sk=r.listSkins()[0],J=sk.listJoints(),ib=sk.getInverseBindMatrices();
if(r.listNodes().some(n=>n.getName()==='KT_Lining')){console.log('already lined');process.exit()}
const at=n=>J.findIndex(j=>j.getName()===n),yOf=n=>-ib.getElement(at(n),[])[13],arms=new Set(['Shoulder','Elbow','Wrist','Grip'].flatMap(n=>[at(n+'L'),at(n+'R')])),buf=r.listBuffers()[0];
const node=r.listNodes().find(n=>n.getSkin()===sk&&n.getMesh()?.getName()==='Mesh_0'),p=node.getMesh().listPrimitives().find(q=>q.getAttribute('POSITION').getCount()>20000),pos=p.getAttribute('POSITION'),uv=p.getAttribute('TEXCOORD_0'),jt=p.getAttribute('JOINTS_0'),wt=p.getAttribute('WEIGHTS_0');
const NY=22,NA=26,Y0=.995,Y1=1.24,A0=-.82,A1=.85,CZ=-.045,INSET=.012,P=[],N=[],U=[],JJ=[],W=[],I=[];
for(const s of [1,-1]){
 const g=Array.from({length:NY},()=>Array(NA).fill(0));
 for(let i=0;i<pos.getCount();i++){const [x,y,z]=pos.getElement(i,[]);if(x*s<.06||y<Y0-.01||y>Y1+.01)continue;const j=jt.getElement(i,[]),w=wt.getElement(i,[]);if(j.reduce((q,b,k)=>q+(arms.has(b)?w[k]:0),0)>.15)continue;
  const a=Math.atan2(z-CZ,x*s),R=Math.hypot(x,z-CZ),v=Math.round((y-Y0)/(Y1-Y0)*(NY-1)),h=Math.round((a-A0)/(A1-A0)*(NA-1));if(v<0||h<0||v>=NY||h>=NA||R>.34)continue;g[v][h]=Math.max(g[v][h],R)}
 // where there is no jacket (or only the dress shows, further in), carry the surface over from around it
 const known=g.map((q,v)=>q.map((x,h)=>x>.17||Math.abs(A0+(A1-A0)*h/(NA-1))>.72||v<2||v>NY-4)),f=g.map((q,v)=>q.map((x,h)=>known[v][h]&&x>.17?x:.235));
 for(let n=0;n<600;n++)for(let v=0;v<NY;v++)for(let h=0;h<NA;h++)if(!(known[v][h]&&g[v][h]>.17)){const q=[[v-1,h],[v+1,h],[v,h-1],[v,h+1]].filter(([a,b])=>f[a]?.[b]!==undefined);f[v][h]=q.reduce((t,[a,b])=>t+f[a][b],0)/q.length}
 console.log(s>0?'left':'right','cells with no jacket',known.flat().filter(x=>!x).length,'of',NY*NA,'radius',Math.min(...f.flat()).toFixed(3),Math.max(...f.flat()).toFixed(3));
 const base=P.length/3,sy=yOf('Spine'),cy=yOf('Chest');
 for(let v=0;v<NY;v++)for(let h=0;h<NA;h++){const a=A0+(A1-A0)*h/(NA-1),y=Y0+(Y1-Y0)*v/(NY-1);let R=1;for(let i=-1;i<2;i++)for(let k=-1;k<2;k++)R=Math.min(R,f[v+i]?.[h+k]??1);R-=INSET;P.push(s*R*Math.cos(a),y,CZ+R*Math.sin(a));N.push(s*Math.cos(a),0,Math.sin(a));const c=Math.min(1,Math.max(0,(y-sy)/(cy-sy)));JJ.push(at('Spine'),at('Chest'),0,0);W.push(1-c,c,0,0)}
 for(let v=0;v<NY-1;v++)for(let h=0;h<NA-1;h++){if(![-1,0,1,2].some(i=>[-1,0,1,2].some(k=>known[v+i]?.[h+k]===false)))continue;const a=base+v*NA+h,b=a+1,c=a+NA,e=c+1;I.push(...(s>0?[a,c,b,b,c,e]:[a,b,c,b,e,c]))}}
// one plain spot of the jacket's own green in her painted texture
const c=[0.84836,0.06104];for(let i=0;i<P.length/3;i++)U.push(...c);
const acc=(t,A)=>d.createAccessor().setType(t).setArray(A).setBuffer(buf),prim=d.createPrimitive().setMaterial(p.getMaterial()).setIndices(acc('SCALAR',new Uint16Array(I))).setAttribute('POSITION',acc('VEC3',new Float32Array(P))).setAttribute('NORMAL',acc('VEC3',new Float32Array(N))).setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(U))).setAttribute('JOINTS_0',acc('VEC4',new Uint8Array(JJ))).setAttribute('WEIGHTS_0',acc('VEC4',new Float32Array(W)));
const n=d.createNode('KT_Lining').setMesh(d.createMesh('KT_Lining').addPrimitive(prim)).setSkin(sk),par=node.getParentNode();par?par.addChild(n):r.listScenes()[0].addChild(n);
await io.write(out,d);
