// KT's Model Y: a plain grey Meshy shape in, a car made of parts out. The mesh is cut exactly along traced lines (glass, lamps,
// arches, grille, driver's door), wheels come off as their own nodes, and it is turned to face -z, 4.75 m long, standing on y = 0.
//   node model_y.mjs meshy.glb model-y.glb [keep]
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {weld,simplify,quantize,prune} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';await MeshoptSimplifier.ready;
const [,,inp,out,keep='.5']=process.argv,io=new NodeIO().registerExtensions(ALL_EXTENSIONS),src=await io.read(inp);
for(const m of src.getRoot().listMeshes())for(const p of m.listPrimitives())p.setAttribute('NORMAL',null);
const raw=src.getRoot().listMeshes()[0].listPrimitives()[0];if(raw.getIndices().getCount()>6e5)await src.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.09,error:.0008}),prune());else await src.transform(weld());
const pr=src.getRoot().listMeshes()[0].listPrimitives()[0],A=pr.getAttribute('POSITION'),I=pr.getIndices().getArray(),nV=A.getCount(),P=[];for(let i=0;i<nV;i++)P.push(A.getElement(i,[]));
// ---- normals: averaged round each point but not across a sharp edge, then calmed so the paint reflects in long lines
const F=I.length/3,fn=[],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const at=Array.from({length:nV},()=>[]);for(let f=0;f<F;f++){const [a,b,c]=[I[f*3],I[f*3+1],I[f*3+2]],n=cross(sub(P[b],P[a]),sub(P[c],P[a]));fn.push(n);at[a].push(f);at[b].push(f);at[c].push(f)}
let un=fn.map(norm);const fc=fn.map((_,f)=>[0,1,2].map(q=>(P[I[f*3]][q]+P[I[f*3+1]][q]+P[I[f*3+2]][q])/3)),ar=fn.map(n=>Math.hypot(...n));
// calm: average with everything within a few centimetres that faces nearly the same way, so a dented sculpt still shines like pressed steel
for(const [rad,lim] of [[.012,.8],[.03,.9],[.05,.94],[.05,.95]]){const g=new Map(),key=(a,b,c)=>a*4e6+b*2e3+c,ix=v=>Math.floor((v+1)/rad);fc.forEach((c,f)=>{const K=key(...c.map(ix));(g.get(K)??g.set(K,[]).get(K)).push(f)});
 un=un.map((n,f)=>{const c=fc[f],[a,b,d]=c.map(ix),s=[0,0,0];for(let x=a-1;x<=a+1;x++)for(let y=b-1;y<=b+1;y++)for(let z=d-1;z<=d+1;z++)for(const h of g.get(key(x,y,z))??[]){const m=un[h];if(m[0]*n[0]+m[1]*n[1]+m[2]*n[2]<lim)continue;const q=fc[h],e=((q[0]-c[0])**2+(q[1]-c[1])**2+(q[2]-c[2])**2)/(rad*rad);if(e>1)continue;const w=ar[h]*(1-e)**2;s[0]+=m[0]*w;s[1]+=m[1]*w;s[2]+=m[2]*w}return Math.hypot(...s)?norm(s):n})}
let T=[];for(let f=0;f<F;f++){const t=[];for(let j=0;j<3;j++){const v=I[f*3+j],s=[0,0,0];for(const g of at[v])if(dot(un[g],un[f])>.8){const w=Math.hypot(...fn[g]);for(let q=0;q<3;q++)s[q]+=un[g][q]*w}t.push({p:P[v],n:norm(s)})}T.push(t)}
// ---- cutting
const lerp=(a,b,t)=>({p:a.p.map((x,i)=>x+(b.p[i]-x)*t),n:norm(a.n.map((x,i)=>x+(b.n[i]-x)*t))});
function cut(poly,proj,ok){const out=[];const E=poly.map((a,i)=>[a,poly[(i+1)%poly.length]]);
 for(const t0 of T){const c=mid(t0);if(!ok(c.p,c.n)){out.push(t0);continue}let L=[t0];
  for(const [a,b] of E){const nx=-(b[1]-a[1]),ny=b[0]-a[0],len=Math.hypot(nx,ny),x0=Math.min(a[0],b[0])-.002,x1=Math.max(a[0],b[0])+.002,y0=Math.min(a[1],b[1])-.002,y1=Math.max(a[1],b[1])+.002,N=[];
   for(const t of L){const q=t.map(v=>proj(v.p));if(Math.max(q[0][0],q[1][0],q[2][0])<x0||Math.min(q[0][0],q[1][0],q[2][0])>x1||Math.max(q[0][1],q[1][1],q[2][1])<y0||Math.min(q[0][1],q[1][1],q[2][1])>y1){N.push(t);continue}
    const d=q.map(v=>((v[0]-a[0])*nx+(v[1]-a[1])*ny)/len).map(v=>Math.abs(v)<3e-5?0:v);if(d.every(v=>v>=0)||d.every(v=>v<=0)){N.push(t);continue}
    const pos=[],neg=[];for(let i=0;i<3;i++){const j=(i+1)%3;if(d[i]>=0)pos.push(t[i]);if(d[i]<=0)neg.push(t[i]);if(d[i]*d[j]<0){const m=lerp(t[i],t[j],d[i]/(d[i]-d[j]));pos.push(m);neg.push(m)}}
    for(const g of [pos,neg])for(let i=1;i<g.length-1;i++)N.push([g[0],g[i],g[i+1]])}L=N}out.push(...L)}T=out}
const mid=t=>({p:[0,1,2].map(i=>(t[0].p[i]+t[1].p[i]+t[2].p[i])/3),n:norm([0,1,2].map(i=>t[0].n[i]+t[1].n[i]+t[2].n[i]))});
const inside=(poly,[x,y])=>{let r=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)r=!r}return r};
// ---- the lines, traced from straight-on views (pixels to model units)
const S=.0022222,side=a=>a.map(([x,y])=>[(x-1350)*S,(325-y)*S]),top=a=>a.map(([x,y])=>[(x-450)*S,(y-975)*S]),face=a=>a.map(([x,y])=>[(x-450)*.001,(325-y)*.001-.02]),flip=a=>a.map(([x,y])=>[-x,y]).reverse();
const XY=p=>[p[0],p[1]],XZ=p=>[p[0],p[2]],ZY=p=>[p[2],p[1]],Wf=[-.593,-.191],Wr=[.551,-.191],ring=(c,r,n=48)=>Array.from({length:n},(_,i)=>[c[0]+Math.cos(i/n*6.28319)*r,c[1]+Math.sin(i/n*6.28319)*r]);
const DLO=side([[1197,274],[1218,256],[1240,240],[1265,225],[1290,212],[1315,202],[1340,195],[1375,189],[1410,187],[1450,188],[1490,192],[1525,197],[1560,205],[1600,216],[1628,228],[1615,238],[1595,246],[1560,255],[1490,260],[1420,264],[1300,270]]);
const ROOF=top([[222,975],[223,930],[230,890],[247,852],[290,853],[340,862],[410,871],[520,874],[680,875],[800,874],[822,878],[832,888],[838,930],[838,1020],[832,1062],[822,1072],[800,1077],[680,1076],[520,1076],[410,1080],[340,1088],[290,1096],[247,1097],[230,1060],[223,1020]]);
const GRILLE=face([[222,518],[240,498],[262,480],[640,480],[662,498],[680,518]]),VENT=face([[105,432],[178,437],[196,447],[166,455],[108,455]]),HEAD=face([[121,262],[150,264],[182,272],[215,298],[243,326],[205,338],[160,333],[119,320]]);
const TAIL=face([[115,194],[160,205],[230,213],[300,221],[308,238],[296,262],[146,263],[117,247]]),TAILIN=face([[128,207],[165,213],[230,220],[312,229],[316,239],[306,252],[146,253],[129,243]]);
const DOOR=side([[1173,416],[1175,330],[1178,300],[1181,284],[1194,275],[1215,257],[1238,239],[1263,223],[1289,209],[1314,199],[1339,192],[1375,186],[1408,184],[1399,225],[1389,266],[1387,330],[1386,416]]);
const sideOK=(p,n)=>Math.abs(n[2])>.4&&Math.abs(p[2])>.2&&Math.abs(p[2])<.372,topOK=(p,n)=>n[1]>.25&&p[1]>.03&&Math.abs(p[2])<.33,frontOK=p=>p[0]<-.5,backOK=p=>p[0]>.74,archOK=p=>Math.abs(p[2])>.2;
const R=.2105;for(const [poly,proj,ok] of [[DLO,XY,sideOK],[ROOF,XZ,topOK],[ring(Wf,R),XY,archOK],[ring(Wr,R),XY,archOK],[GRILLE,ZY,p=>p[0]<-.8],[VENT,ZY,frontOK],[flip(VENT),ZY,frontOK],[HEAD,ZY,frontOK],[flip(HEAD),ZY,frontOK],[TAIL,ZY,backOK],[flip(TAIL),ZY,backOK],[TAILIN,ZY,backOK],[flip(TAILIN),ZY,backOK],[DOOR,XY,p=>p[2]>.2],[[[-2,-.24],[-2,.9],[2,.9],[2,-.24]],XY,()=>true]])cut(poly,proj,ok);
const wheelOf=t=>{for(const [c,k] of [[Wf,'Front'],[Wr,'Rear']])if(t.every(v=>Math.hypot(v.p[0]-c[0],v.p[1]-c[1])<.1585&&Math.abs(v.p[2])>.258))return k+(t[0].p[2]>0?'L':'R');return null};
const k=4.75/1.9024,G=p=>[-p[2]*k,(p[1]+.34587)*k,p[0]*k],N3=n=>[-n[2],n[1],n[0]],C={};for(const [c,s] of [[Wf,'Front'],[Wr,'Rear']])for(const [z,h] of [[.328,'L'],[-.328,'R']])C['Wheel'+s+h]=G([c[0],c[1],z]);C.door=[-.91,0,-.96];C.body=[0,0,0];
const bag={},put=(g,m,t)=>{const b=bag[g+'|'+m]??={P:[],N:[]};for(const v of t){const p=G(v.p),n=N3(v.n);b.P.push(p[0]-C[g][0],p[1]-C[g][1],p[2]-C[g][2]);b.N.push(...n)}};
for(const t of T){const {p,n}=mid(t),w=wheelOf(t);if(w){const c=w.startsWith('F')?Wf:Wr,r=Math.hypot(p[0]-c[0],p[1]-c[1]);if(w==='FrontL')put('WheelFrontL',r>.1185?'tyre':Math.abs(p[2])<.315?'disc':'rim',t);continue}
 const mirror=Math.abs(p[2])>.372&&p[1]>.05,side2=sideOK(p,n);let m='paint';
 if(mirror)m=n[0]>.8?'glass':'paint';else if(side2&&inside(DLO,XY(p)))m='glass';else if(topOK(p,n)&&inside(ROOF,XZ(p)))m='glass';
 else if(archOK(p)&&(inside(ring(Wf,R),XY(p))||inside(ring(Wr,R),XY(p))))m='trim';else if(p[1]<-.24||(p[0]<-.86&&p[1]<-.225)||(p[0]>.72&&p[1]<-.19-.012*(1-Math.min(1,Math.abs(p[2])/.35))))m='trim';
 else if(p[0]<-.8&&inside(GRILLE,ZY(p)))m='trim';else if(frontOK(p)&&(inside(VENT,ZY(p))||inside(flip(VENT),ZY(p))))m='trim';else if(frontOK(p)&&(inside(HEAD,ZY(p))||inside(flip(HEAD),ZY(p))))m='head';
 else if(backOK(p)&&(inside(TAILIN,ZY(p))||inside(flip(TAILIN),ZY(p))))m='lens';else if(backOK(p)&&(inside(TAIL,ZY(p))||inside(flip(TAIL),ZY(p))))m='tail';
 put(p[2]>.2&&inside(DOOR,XY(p))&&(mirror||p[2]>.24)?'door':'body',m,t)}
const d=new Document(),buf=d.createBuffer(),sc=d.createScene(),nodes={},mats={};
for(const key in bag){const [g,m]=key.split('|'),b=bag[key];const node=nodes[g]??=(()=>{const n=d.createNode(g==='door'?'driver-door':g).setTranslation(C[g]).setMesh(d.createMesh(g));sc.addChild(n);return n})();
 node.getMesh().addPrimitive(d.createPrimitive().setMaterial(mats[m]??=d.createMaterial(m)).setAttribute('POSITION',d.createAccessor().setType('VEC3').setArray(new Float32Array(b.P)).setBuffer(buf)).setAttribute('NORMAL',d.createAccessor().setType('VEC3').setArray(new Float32Array(b.N)).setBuffer(buf)))}
for(const [g,c] of Object.entries(C))if(/Wheel/.test(g)&&!nodes[g])sc.addChild(d.createNode(g).setTranslation(c));   // empty nodes: where the other three wheels go
await d.transform(weld());for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const n=p.getMaterial().getName(),wheel=m.getName().startsWith('W'),A=p.getAttribute('POSITION').getArray(),X=p.getIndices().getArray(),want=Math.floor(X.length*(wheel?.3:n==='trim'?.3:+keep)/3)*3;const [ni]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(X),A,3,p.getAttribute('NORMAL').getArray(),3,[.6,.6,.6],null,want,wheel?.03:.006,wheel?[]:['LockBorder']);p.setIndices(d.createAccessor().setType('SCALAR').setArray(ni).setBuffer(buf))}
const cnt={};let sum=0;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const c=p.getIndices().getCount()/3;cnt[m.getName()+'|'+p.getMaterial().getName()]=c;sum+=c}console.log(cnt,'total',sum);await d.transform(quantize({quantizeNormal:10,quantizePosition:14}));await io.write(out,d);
