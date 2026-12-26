// node kt_gait.mjs in.glb out.glb  — tidies KT's Walk and Run after bake.mjs (KT and Joey, 24 Dec 2026):
// feet track under her hips instead of on one line, knees point ahead, and in the run her elbows open and close and her
// chest turns against her hips. Run it once on a freshly baked model: it marks the clips.
// node kt_gait.mjs in.glb out.glb --wide  — the second pass (KT, 26 Dec 2026: from behind it still looked like the old walk): each foot
// lands further out, under its hip, and the legs stop crossing. Arms, chest and stride are left as they are. Each pass runs only once.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const [,,inp,out,flag]=process.argv,WIDE=flag==='--wide',io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder}),d=await io.read(inp),R=d.getRoot();
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],qc=q=>[-q[0],-q[1],-q[2],q[3]];
const rot=(q,v)=>qm(qm(q,[...v,0]),qc(q)).slice(0,3),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.sqrt(dot(a,a)),nrm=a=>a.map(x=>x/(len(a)||1)),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ax=(v,r)=>[...mul(nrm(v),Math.sin(r/2)),Math.cos(r/2)],between=(a,b)=>nrm([...cross(nrm(a),nrm(b)),1+dot(nrm(a),nrm(b))]),D=Math.PI/180,TAU=2*Math.PI;
const N={};R.listNodes().forEach(n=>N[n.getName()]=n);const par=n=>n.getParentNode();
const FEET=WIDE?{Walk:{base:.08,keep:.3,reach:1},Run:{base:.062,keep:.35,reach:1}}:{Walk:{base:.055,keep:.35,reach:1.08},Run:{base:.045,keep:.3,reach:1.3}},smoothLoop=(a,w=2)=>a.map((_,i)=>{let s=0,k=0;for(let j=-w;j<=w;j++){const g=w+1-Math.abs(j);s+=g*a[(i+j+a.length-1)%(a.length-1)];k+=g}return s/k});
for(const an of R.listAnimations()){const cfg=FEET[an.getName()];if(!cfg)continue;if((an.getExtras().gait||0)!==+WIDE)throw Error(WIDE?'needs the first pass, once':'already tidied');
 const ch={};for(const c of an.listChannels()){const a=c.getSampler().getOutput(),n=a.getElementSize();ch[c.getTargetNode().getName()+'.'+c.getTargetPath()]={a,v:Array.from({length:a.getCount()},(_,i)=>a.getElement(i,[]))}}
 const K=ch['HipL.rotation'].v.length,Q=(b,i)=>ch[b+'.rotation']?.v[i]??N[b].getRotation(),TT=(b,i)=>ch[b+'.translation']?.v[i]??N[b].getTranslation();
 const world=(b,i)=>{const chain=[];for(let n=N[b];n&&n.getTranslation;n=par(n))chain.unshift(n.getName());let q=[0,0,0,1],p=[0,0,0];for(const c of chain){p=add(p,rot(q,TT(c,i)));q=qm(q,Q(c,i))}return{q,p}};
 for(const [S,sg] of [['L',1],['R',-1]]){const W=Array.from({length:K},(_,i)=>({h:world('Hip'+S,i),k:world('Knee'+S,i),a:world('Ankle'+S,i),pq:world('Pelvis',i).q})),mean=W.reduce((s,w)=>s+sg*w.a.p[0],0)/K;
  const roll=smoothLoop(W.map(w=>{const want=sg*(cfg.base+cfg.keep*(sg*w.a.p[0]-mean));return Math.asin(Math.max(-.2,Math.min(.2,(want-w.a.p[0])/len(sub(w.a.p,w.h.p)))))}));
  const turn=smoothLoop(W.map((w,i)=>{const z=ax([0,0,1],roll[i]),leg=nrm(rot(z,sub(w.a.p,w.h.p))),kn=rot(z,sub(w.k.p,w.h.p)),o=sub(kn,mul(leg,dot(kn,leg))),bend=len(o),f0=[sg*.05,0,1],f=nrm(sub(f0,mul(leg,dot(f0,leg)))),u=nrm(o),g=Math.min(1,Math.max(0,(bend-.015)/.05));return Math.max(-.45,Math.min(.45,Math.atan2(dot(cross(u,f),leg),dot(u,f))))*g*.85}));
  W.forEach((w,i)=>{const z=ax([0,0,1],roll[i]),leg=nrm(rot(z,sub(w.a.p,w.h.p))),fix=qm(ax(leg,turn[i]),z),hipW=qm(fix,w.h.q);ch['Hip'+S+'.rotation'].v[i]=qm(qc(w.pq),hipW);
   const A=ch['Ankle'+S+'.rotation'];if(A){const knW=qm(fix,w.k.q),want=qm(ax([0,1,0],turn[i]*.5),w.a.q);A.v[i]=qm(qc(knW),want)}});   // the sole stays flat to the ground
  console.log(an.getName(),S,'ankle mean',(mean*100).toFixed(1),'cm ->',cfg.base*100,'roll',(Math.max(...roll.map(Math.abs))/D).toFixed(1),'knee turn',(Math.max(...turn.map(Math.abs))/D).toFixed(1))}
 // a longer reach: the planted foot covers more ground each stride, so it keeps up with the pace the game moves her at
 {const low=()=>{let m=9;for(let i=0;i<K;i++)for(const S of 'LR')m=Math.min(m,world('Ankle'+S,i).p[1]);return m},l0=low();for(const S of 'LR'){const W=Array.from({length:K},(_,i)=>({h:world('Hip'+S,i),k:world('Knee'+S,i),a:world('Ankle'+S,i),pq:world('Pelvis',i).q})),an_=W.map(w=>{const v=sub(w.a.p,w.h.p);return Math.atan2(v[2],-v[1])}),m=an_.slice(0,-1).reduce((s,x)=>s+x,0)/(K-1);
  W.forEach((w,i)=>{const x=ax([1,0,0],-(cfg.reach-1)*(an_[i]-m));ch['Hip'+S+'.rotation'].v[i]=qm(qc(w.pq),qm(x,w.h.q));const A=ch['Ankle'+S+'.rotation'];if(A)A.v[i]=qm(qc(qm(x,w.k.q)),w.a.q)})}
  const drop=l0-low();for(const p of ch['Pelvis.translation'].v)p[1]+=drop}
 if(an.getName()==='Run'&&!WIDE){
  const twist=i=>-9*D*Math.cos(TAU*(i/(K-1)-.12)),chestV=ch['Chest.rotation'],neckV=ch['Neck.rotation'];
  for(let i=0;i<K;i++){const y=ax([0,1,0],twist(i));if(chestV)chestV.v[i]=qm(chestV.v[i],y);if(neckV)neckV.v[i]=qm(qc(y),neckV.v[i])}
  for(const [S,sd,k] of [['L',1,-1],['R',-1,.95]]){const dirU=N['Elbow'+S].getTranslation(),dirF=N['Wrist'+S].getTranslation(),pr=[];
   for(let i=0;i<K;i++){const ph=i/(K-1),c=t=>Math.cos(TAU*(t)),s=k*c(ph-.12),sl=k*c(ph-.19);   // s: 1 = this arm all the way forward
    const p=(-16+34*s+3*c(2*(ph-.12)))*D,q=(84+17*sl+11*(c(2*(ph-.17))))*D,outA=(20-5*s)*D,tuck=(9+4*sl)*D;   // the elbow closes in front, opens as the hand passes her hip, and closes a little again behind
    const u=nrm([sd*Math.tan(outA),-Math.cos(p),Math.sin(p)]),hinge=nrm(cross(u,[-sd*Math.sin(tuck),0,Math.cos(tuck)])),fore=nrm(add(mul(u,Math.cos(q)),mul(cross(hinge,u),Math.sin(q))));
    const A=between(dirU,u),B=between(rot(A,dirF),fore);ch['Shoulder'+S+'.rotation'].v[i]=A;ch['Elbow'+S+'.rotation'].v[i]=qm(qc(A),qm(B,A));if(ch['Wrist'+S+'.rotation'])ch['Wrist'+S+'.rotation'].v[i]=ax([1,0,0],(-4-13*k*c(ph-.27))*D)}}}
 for(const {a,v} of Object.values(ch)){for(let i=0;i<v.length;i++){if(v[i].length===4&&i&&dot(v[i],v[i-1])<0)v[i]=mul(v[i],-1);a.setElement(i,v[i])}}
 an.setExtras({...an.getExtras(),gait:1+WIDE})}
await io.write(out,d);
