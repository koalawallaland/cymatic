// Straighten, scale and rig the Meshy deer: faces +x, feet at y=0, bones root/neck/head/4 legs with knees, a third_eye socket.
// Run on the Meshy GLB after gltf-transform weld, simplify --ratio 0.0152 --error 0.02, resize 1024 and webp: node rig_deer.mjs in.glb out.glb
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune} from '@gltf-transform/functions';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),doc=await io.read(process.argv[2]),R=doc.getRoot(),mesh=R.listMeshes()[0],prim=mesh.listPrimitives()[0];
const P=Float32Array.from(prim.getAttribute('POSITION').getArray()),N=Float32Array.from(prim.getAttribute('NORMAL').getArray()),n=P.length/3;
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const rotY=(A,i,a,cx=0,cz=0)=>{const x=A[i]-cx,z=A[i+2]-cz,c=Math.cos(a),s=Math.sin(a);A[i]=c*x+s*z+cx;A[i+2]=-s*x+c*z+cz};
// feet: 4 clusters
const foot=[];for(let i=0;i<n;i++)if(P[i*3+1]<-.88)foot.push([P[i*3],P[i*3+2]]);
let C;
C=[[.28,.02],[.08,.13],[-.42,-.28],[-.22,-.48]];
for(let k=0;k<30;k++){const S=C.map(()=>[0,0,0]);for(const f of foot){let b=0,bd=9;C.forEach((c,j)=>{const d=Math.hypot(f[0]-c[0],f[1]-c[1]);if(d<bd){bd=d;b=j}});S[b][0]+=f[0];S[b][1]+=f[1];S[b][2]++}C=S.map((s,j)=>s[2]?[s[0]/s[2],s[1]/s[2]]:C[j])}
console.log('feet',C.map(c=>c.map(v=>+v.toFixed(3))));
const F=[(C[0][0]+C[1][0])/2,(C[0][1]+C[1][1])/2],B=[(C[2][0]+C[3][0])/2,(C[2][1]+C[3][1])/2],dir=[F[0]-B[0],F[1]-B[1]];
const yaw=Math.atan2(dir[1],dir[0]);console.log('body yaw deg',yaw*57.3);           // rotate so dir -> +x
for(let i=0;i<n;i++){rotY(P,i*3,yaw);rotY(N,i*3,yaw)}
const c2=C.map(([x,z])=>{const a=[x,0,z];rotY(a,0,yaw);return[a[0],a[2]]});console.log('feet2',c2);
const headYaw=-Math.PI/2+yaw; // the head looked along +z; after turning it looks along this angle
// neck axis, from vertices in the bare neck band
let nx=0,nz=0,nc=0;for(let i=0;i<n;i++)if(P[i*3+1]>.46&&P[i*3+1]<.52){nx+=P[i*3];nz+=P[i*3+2];nc++}nx/=nc;nz/=nc;console.log('neck',nx,nz);
const a=[0,0,1];rotY(a,0,yaw);const un=Math.atan2(a[2],a[0]);console.log('head was off by',un*57.3);
const neckW=(x,y)=>x<nx-.28?0:ss(.26,.6,y+.25*Math.min(0,x-nx+.05));
for(let i=0;i<n;i++){const w=neckW(P[i*3],P[i*3+1]);rotY(P,i*3,un*w,nx,nz);rotY(N,i*3,un*w)}
// centre z on the feet, feet on floor, scale to 1.5 m
const zc=(c2[0][1]+c2[1][1]+c2[2][1]+c2[3][1])/4,xc=(c2[0][0]+c2[1][0]+c2[2][0]+c2[3][0])/4,S=1.5/1.9,y0=.952;
const tr=(x,y,z)=>[(x-xc)*S,(y+y0)*S,(z-zc)*S];
for(let i=0;i<n;i++){const t=tr(P[i*3],P[i*3+1],P[i*3+2]);P.set(t,i*3)}
const Y=y=>(y+y0)*S,feet=c2.map(([x,z])=>[(x-xc)*S,(z-zc)*S]),NX=(nx-xc)*S,NZ=(nz-zc)*S;
const J=['root','neck','head'],jp=[[0,0,0],[NX-.06,Y(.36),NZ],[NX+.03,Y(.66),NZ]];
feet.forEach(([x,z],k)=>{const front=x>0;J.push('leg'+k,'shin'+k);jp.push([front?x-.02:x+.06,Y(-.02),z*.9],[front?x-.02:x-.02,Y(-.42),z])});
const JT=new Uint16Array(n*4),W=new Float32Array(n*4);
for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],oy=y/S-y0,ox=x/S+xc;let w={};
  const nw=neckW(ox,oy),hw=nw*ss(.6,.74,oy);w[1]=nw-hw;w[2]=hw;
  let k=0,bd=9;feet.forEach(([fx,fz],q)=>{const d=((x>0)===(fx>0)?0:5)+Math.abs(z-fz);if(d<bd){bd=d;k=q}});
  const front=feet[k][0]>0;const lw=(1-nw)*(1-ss(front?-.24:-.22,front?-.02:.08,oy));const sh=lw*(1-ss(-.5,-.34,oy));w[3+k*2]=lw-sh;w[4+k*2]=sh;w[0]=1-nw-lw;
  const e=Object.entries(w).filter(q=>q[1]>1e-4).sort((p,q)=>q[1]-p[1]).slice(0,4),t=e.reduce((s,q)=>s+q[1],0);e.forEach((q,j)=>{JT[i*4+j]=+q[0];W[i*4+j]=q[1]/t})}
// third eye socket: forehead vertex nearest the centre line between eyes and ears
let hx0=9,hx1=-9;for(let i=0;i<n;i++)if(P[i*3+1]>Y(.55)){hx0=Math.min(hx0,P[i*3]);hx1=Math.max(hx1,P[i*3])}
let nose=[0,0,-9];for(let i=0;i<n;i++)if(P[i*3+1]>Y(.5)&&P[i*3]>nose[2])nose=[P[i*3+1],P[i*3+2],P[i*3]];
let best=-9,bi=0;const tx=nose[2]-(+process.argv[4]||.135);for(let i=0;i<n;i++){if(Math.abs(P[i*3+2]-nose[1])<.022&&Math.abs(P[i*3]-tx)<.02&&P[i*3+1]>best){best=P[i*3+1];bi=i}}
const ex=P[bi*3],ey=P[bi*3+1],ez=nose[1];console.log('nose',nose,'eye',ex,ey,ez,'normal',N.slice(bi*3,bi*3+3));
const A=(arr,type)=>doc.createAccessor().setType(type).setArray(arr).setBuffer(R.listBuffers()[0]);
prim.setAttribute('POSITION',A(P,'VEC3')).setAttribute('NORMAL',A(N,'VEC3')).setAttribute('JOINTS_0',A(JT,'VEC4')).setAttribute('WEIGHTS_0',A(W,'VEC4'));
const nodes=J.map((nm,i)=>doc.createNode(nm)),par=[-1,0,1,0,3,0,5,0,7,0,9];
nodes.forEach((nd,i)=>{const p=par[i]<0?[0,0,0]:jp[par[i]];nd.setTranslation(jp[i].map((v,k)=>v-p[k]));if(par[i]>=0)nodes[par[i]].addChild(nd)});
const eye=doc.createNode('third_eye').setTranslation([ex-jp[2][0],ey-jp[2][1],ez-jp[2][2]]);nodes[2].addChild(eye);
// +z of the socket points out of the forehead, +y up the slope
let nn=[N[bi*3],N[bi*3+1],0];const l=Math.hypot(...nn);const phi=Math.atan2(nn[1]/l,nn[0]/l);
const q1=[0,Math.SQRT1_2,0,Math.SQRT1_2],q2=[0,0,Math.sin(phi/2),Math.cos(phi/2)];const m=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
eye.setRotation(m(q2,q1));
const ib=new Float32Array(J.length*16);jp.forEach((p,i)=>ib.set([1,0,0,0,0,1,0,0,0,0,1,0,-p[0],-p[1],-p[2],1],i*16));
const skin=doc.createSkin('deer').setInverseBindMatrices(A(ib,'MAT4')).setSkeleton(nodes[0]);nodes.forEach(nd=>skin.addJoint(nd));
const mn=R.listNodes().find(x=>x.getMesh());mn.setName('deer').setSkin(skin);R.listScenes()[0].addChild(nodes[0]);
R.listMaterials()[0].setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(.75);
await doc.transform(prune({keepLeaves:true}));await io.write(process.argv[3],doc);console.log('tris',prim.getIndices().getCount()/3);
