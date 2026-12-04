// First-person viewpoints are in the same world coordinates as the refuge.
export const arrival={p:[0,2,7.1],look:[0,1.8,-4]};
export const views={
 vault:{p:[-4.6,1.75,.15],look:[-5.4,1.65,-2.3],hit:[-5.4,1.55,-2.3,2.9,3.2,1.2],action:'Open vault'},
 echo:{p:[4.6,1.75,.15],look:[5.4,1.65,-2.3],hit:[5.4,1.55,-2.3,2.9,3.2,1.2],action:'Open library'},
 guide:{p:[0,1.45,-3.7],look:[0,.87,-5.9],hit:[0,.82,-5.9,1.5,1.6,1.3],action:'Talk to White Koala'},
 prism:{p:[-4.1,1.55,2.3],look:[-4.2,1.35,4.6],hit:[-4.2,1.3,4.6,2.9,2.7,1.65],action:'Play FM-1'},
 rest:{p:[3.1,1.7,1.7],look:[4.7,.7,3.85],hit:[4.7,.65,3.85,2.7,1.4,1.7],action:'Take a moment'},
 future:{p:[-3.75,1.7,-5.15],look:[-4.5,1.65,-7.95],hit:[-4.5,1.5,-7.95,2.15,3.1,.45],action:'Inspect chamber'},
 return:{p:[0,1.7,5],look:[0,1.5,7.95],hit:[0,1.5,7.95,2.15,3.1,.45],action:'Return to Mall World'}
};
export function free(x,z,colliders,pad=.27){
 return x>-7.1&&x<7.1&&z>-7.65&&z<7.65&&!colliders.some(b=>x>b.minX-pad&&x<b.maxX+pad&&z>b.minZ-pad&&z<b.maxZ+pad);
}
function clear(a,b,c){const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.1);for(let i=1;i<=n;i++)if(!free(a[0]+(b[0]-a[0])*i/n,a[2]+(b[2]-a[2])*i/n,c))return false;return true;}
// A short grid search with line-of-sight shortcutting keeps walking camera
// movement out of furniture; direct paths are preferred where possible.
export function walkingPath(start,end,c){
 if(!free(end[0],end[2],c))return [];
 if(clear(start,end,c))return [end];
 const step=.4,toCell=p=>[Math.round(p[0]/step),Math.round(p[2]/step)],toPoint=([x,z])=>[x*step,end[1],z*step],key=([x,z])=>x+','+z;
 const a=toCell(start),b=toCell(end),open=[{cell:a,cost:0,f:0,path:[]}],best=new Map([[key(a),0]]);
 while(open.length){
  open.sort((x,y)=>x.f-y.f);const n=open.shift(),p=toPoint(n.cell);
  if(n.path.length&&clear(p,end,c)){
   const raw=[...n.path.map(toPoint),end],out=[];let at=start;
   for(let i=0;i<raw.length;){let k=raw.length-1;while(k>i&&!clear(at,raw[k],c))k--;if(!clear(at,raw[k],c))return [];out.push(raw[k]);at=raw[k];i=k+1;}return out;
  }
  for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]]){
   const next=[n.cell[0]+dx,n.cell[1]+dz],q=toPoint(next),k=key(next),cost=n.cost+Math.hypot(dx,dz);
   if(cost>=(best.get(k)??Infinity)||!free(q[0],q[2],c)||!clear(n.path.length?p:start,q,c))continue;
   best.set(k,cost);open.push({cell:next,cost,f:cost+Math.hypot(next[0]-b[0],next[1]-b[1]),path:[...n.path,next]});
  }
 }
 return [];
}
