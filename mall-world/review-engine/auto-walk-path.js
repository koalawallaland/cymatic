// On-foot path finder for Mall World's guided Auto-walk: grid A* over the collider boxes (player radius as margin),
// then line-of-sight string pulling so the walker gets a few waypoints. Pure logic: no three.js, no DOM.
// clearLine() lets callers skip planning entirely when the straight way is already open.
const SQ2=Math.SQRT2,NB=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const gap=(c,x,z)=>Math.hypot(Math.max(c.minX-x,0,x-c.maxX),Math.max(c.minZ-z,0,z-c.maxZ));
export function clearLine(colliders,a,b,radius=.45){
 const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.12));
 for(let s=0;s<=n;s++){const x=a[0]+(b[0]-a[0])*s/n,z=a[1]+(b[1]-a[1])*s/n;if(colliders.some(c=>gap(c,x,z)<radius))return false}
 return true;
}
function heap(){const k=[],v=[];return{size:()=>k.length,push(key,val){k.push(key);v.push(val);let i=k.length-1;while(i>0){const p=(i-1)>>1;if(k[p]<=key)break;k[i]=k[p];v[i]=v[p];i=p}k[i]=key;v[i]=val},
 pop(){const top=v[0],lk=k.pop(),lv=v.pop();if(k.length){let i=0;const n=k.length;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&k[c+1]<k[c])c++;if(k[c]>=lk)break;k[i]=k[c];v[i]=v[c];i=c}k[i]=lk;v[i]=lv}return top}}}
export function findPath(colliders,from,to,opts={}){
 const R=opts.radius??.45,S=opts.cell??.25,P=opts.pad??6,M=opts.maxCells??90000;
 const x0=Math.min(from[0],to[0])-P,z0=Math.min(from[1],to[1])-P;
 const W=Math.ceil((Math.abs(to[0]-from[0])+2*P)/S)+1,D=Math.ceil((Math.abs(to[1]-from[1])+2*P)/S)+1;
 if(W*D>M)return null;
 const X1=x0+(W-1)*S,Z1=z0+(D-1)*S,cs=colliders.filter(c=>c.maxX>=x0-R&&c.minX<=X1+R&&c.maxZ>=z0-R&&c.minZ<=Z1+R);
 const blk=new Uint8Array(W*D);
 for(let j=0;j<D;j++)for(let i=0;i<W;i++){const x=x0+i*S,z=z0+j*S;blk[j*W+i]=cs.some(c=>gap(c,x,z)<R)?1:0}
 const cell=p=>[Math.min(W-1,Math.max(0,Math.round((p[0]-x0)/S))),Math.min(D-1,Math.max(0,Math.round((p[1]-z0)/S)))];
 const cpt=k=>{const i=k%W;return[x0+i*S,z0+(k-i)/W*S]};
 const nearest=p=>{const[si,sj]=cell(p),seen=new Uint8Array(W*D),q=[sj*W+si];seen[q[0]]=1;
  for(let h=0;h<q.length;h++){const k=q[h];if(!blk[k])return k;const i=k%W,j=(k-i)/W;
   for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b;if(u<0||v<0||u>=W||v>=D)continue;const m=v*W+u;if(!seen[m]){seen[m]=1;q.push(m)}}}
  return -1};
 const[si,sj]=cell(from),[gi,gj]=cell(to),g0=gj*W+gi;
 const s=blk[sj*W+si]?nearest(from):sj*W+si,g=blk[g0]?nearest(to):g0;
 if(s<0||g<0)return null;
 const goalPt=g===g0?to:cpt(g),gx=g%W,gz=(g-gx)/W;
 const hf=k=>{const i=k%W,j=(k-i)/W,dx=Math.abs(i-gx),dz=Math.abs(j-gz);return S*(Math.max(dx,dz)+(SQ2-1)*Math.min(dx,dz))};
 const gs=new Float64Array(W*D).fill(Infinity),par=new Int32Array(W*D).fill(-1),done=new Uint8Array(W*D),hp=heap();
 gs[s]=0;hp.push(hf(s),s);let found=false;
 while(hp.size()){const k=hp.pop();if(done[k])continue;if(k===g){found=true;break}done[k]=1;
  const i=k%W,j=(k-i)/W;
  for(const[a,b]of NB){const u=i+a,v=j+b;if(u<0||v<0||u>=W||v>=D)continue;const m=v*W+u;if(blk[m]||done[m])continue;
   if(a&&b&&(blk[j*W+u]||blk[v*W+i]))continue;
   const ng=gs[k]+(a&&b?S*SQ2:S);if(ng<gs[m]){gs[m]=ng;par[m]=k;hp.push(ng+hf(m),m)}}}
 if(!found)return null;
 const cells=[];for(let k=g;k>=0;k=par[k])cells.unshift(k);
 const seq=[from,...cells.map(cpt)];seq[seq.length-1]=goalPt;
 const los=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(S/4)));
  for(let t=0;t<=n;t++){const[i,j]=cell([a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n]);if(blk[j*W+i])return false}return true};
 const out=[];let an=0;
 for(let i=2;i<seq.length;i++)if(!los(seq[an],seq[i])){out.push(seq[i-1]);an=i-1}
 out.push(seq[seq.length-1]);
 return out;
}
