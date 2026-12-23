// CarConcept (CC BY 4.0, Khronos; from Unity Fan's public-domain car) -> the neighbour's car: logos, plate and small parts off,
// joined into body + four wheels, car faces -z, sits on y=0.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune,dedup,flatten,join,weld,simplify,meshopt,quantize} from '@gltf-transform/functions';import {MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';
const [,,inp,out,ratio,lite]=process.argv;await MeshoptSimplifier.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});const d=await io.read(inp),r=d.getRoot();
const drop=/Wiper|Pedal|Emblem|License|Handle[LR]|HoodInterior|HoodUnder|DashColumn|Engine|BrakePad/;
for(const n of r.listNodes())if(drop.test(n.getName())&&!/Door/.test(n.getName())){for(const c of n.listChildren())c.dispose();n.dispose()}
const M={},mk=(k,c,rough,metal)=>M[k]??=d.createMaterial(k).setBaseColorFactor([...c,1]).setRoughnessFactor(rough).setMetallicFactor(metal);
mk('paint',[.6,.5,.9],.3,.5);mk('trim',[.02,.018,.03],.35,.6);mk('dark',[.012,.012,.016],.8,.1);mk('glass',[.02,.02,.035],.05,.3);mk('seat',[.35,.08,.2],.7,0);mk('chrome',[.8,.78,.85],.25,1);mk('rim',[.55,.53,.62],.28,1);mk('tyre',[.018,.018,.022],.85,0);mk('disc',[.3,.3,.32],.4,1);mk('head',[1,1,1],.4,0);mk('tail',[1,.1,.15],.4,0);mk('turn',[1,.5,.1],.4,0);mk('caliper',[.7,.15,.4],.4,.3);
const map=n=>/^Paint 1/.test(n)?'paint':/^Paint 2/.test(n)?'trim':/Glass/.test(n)?'glass':/Interior 3/.test(n)?'seat':/Interior|Panel|Floormat|Mechanical|Dashboard|^$/.test(n)?'dark':/Hardware|Mirror/.test(n)?'chrome':/^Rim/.test(n)?'rim':/^Tire/.test(n)?'tyre':/Disc/.test(n)?'disc':/^Brake$/.test(n)?'caliper':/Headlight/.test(n)?'head':/Brakelight/.test(n)?'tail':/Signal/.test(n)?'turn':'dark';
for(const e of r.listExtensionsUsed())e.dispose();
for(const m of r.listMeshes())for(const p of m.listPrimitives()){p.setMaterial(M[map(p.getMaterial()?.getName()??'')]);for(const s of p.listSemantics())if(!/POSITION|NORMAL/.test(s))p.setAttribute(s,null)}
if(lite){for(const n of r.listNodes())if(/Interior|BrakePad|BrakeDisc|Gasket|Underside$/.test(n.getName())&&n.getMesh())n.setMesh(null)}
// flip to face -z: an outer node turned half way round, wheels kept as named nodes with their own centre
const sc=r.listScenes()[0],V={},wm=n=>n.getWorldMatrix(),mul=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const wheels=r.listNodes().filter(n=>/^Wheel(Front|Rear)[LR]$/.test(n.getName())),up=n=>{for(let q=n;q;q=q.getParentNode())if(wheels.includes(q))return q;return null};
const parts={};for(const w of wheels)parts[w.getName()]=mul(wm(w),[0,0,0]);
const buf=r.listBuffers()[0],bag={};let ymin=1e9;
for(const n of r.listNodes()){const m=n.getMesh();if(!m)continue;const W=wm(n),w=up(n),key0=w?w.getName():'body',c=w?parts[key0]:[0,0,0],det=W[0]*(W[5]*W[10]-W[6]*W[9])-W[4]*(W[1]*W[10]-W[2]*W[9])+W[8]*(W[1]*W[6]-W[2]*W[5]);
 for(const p of m.listPrimitives()){const mat=p.getMaterial().getName(),k=key0+'|'+mat,b=bag[k]??={P:[],N:[],I:[]},P=p.getAttribute('POSITION'),Nn=p.getAttribute('NORMAL'),I=p.getIndices(),o=b.P.length/3;
  for(let i=0;i<P.getCount();i++){const a=mul(W,P.getElement(i,[])),q=Nn.getElement(i,[]),nn=[W[0]*q[0]+W[4]*q[1]+W[8]*q[2],W[1]*q[0]+W[5]*q[1]+W[9]*q[2],W[2]*q[0]+W[6]*q[1]+W[10]*q[2]],l=Math.hypot(...nn)||1;ymin=Math.min(ymin,a[1]);b.P.push(-(a[0]-c[0]),a[1]-c[1],-(a[2]-c[2]));b.N.push(-nn[0]/l,nn[1]/l,-nn[2]/l)}
  const n3=I?I.getCount():P.getCount();for(let i=0;i<n3;i+=3){const t=[0,1,2].map(j=>o+(I?I.getScalar(i+j):i+j));if(det<0)t.reverse();b.I.push(...t)}}}
for(const c of sc.listChildren())sc.removeChild(c);const old=r.listMeshes();
const G={};for(const k in bag){const [g,mat]=k.split('|'),b=bag[k],node=G[g]??=(()=>{const n=d.createNode(g),c=parts[g];if(c)n.setTranslation([-c[0],c[1]-ymin,-c[2]]);else n.setTranslation([0,-ymin,0]);n.setMesh(d.createMesh(g));sc.addChild(n);return n})();
 node.getMesh().addPrimitive(d.createPrimitive().setMaterial(M[mat]).setAttribute('POSITION',d.createAccessor().setType('VEC3').setArray(new Float32Array(b.P)).setBuffer(buf)).setAttribute('NORMAL',d.createAccessor().setType('VEC3').setArray(new Float32Array(b.N)).setBuffer(buf)).setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(b.I)).setBuffer(buf)))}
for(const m of old)m.dispose();
await d.transform(prune(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:+ratio,error:lite?.012:.002}),dedup(),prune());
const cnt={};for(const m of r.listMeshes())for(const p of m.listPrimitives())cnt[m.getName()+'|'+p.getMaterial().getName()]=p.getIndices().getCount()/3|0;console.log(cnt,'total',Object.values(cnt).reduce((a,b)=>a+b),'ymin',ymin,Object.fromEntries(Object.entries(G).map(([k,n])=>[k,n.getTranslation().map(x=>+x.toFixed(2))])));
await d.transform(quantize());await io.write(out,d);
