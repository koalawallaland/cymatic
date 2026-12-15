export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function radialMap(x,y,a,b){
 const r=Math.hypot(x,y);
 if(r===0||r>=b||a===0)return [x,y];
 const k=(a+(b-a)*r/b)/r;return [x*k,y*k];
}
export function cloakPaths(density,a,b,halfW,halfH,angle=0){
 const lines=[],s=Math.sin(angle),c=Math.cos(angle),max=Math.hypot(halfW,halfH),step=2*max/density;
 for(let kind=0;kind<2;kind++)for(let i=0;i<density;i++){
  const off=-max+(i+.5)*step,pts=[];
  for(let j=0;j<=240;j++){
   const k=-max+2*max*j/240, x=kind===0?k:off,y=kind===0?off:k;
   pts.push(radialMap(c*x-s*y,s*x+c*y,a,b));
  }
  lines.push({kind,pts});
 }
 return lines;
}
// Fast-sweeping upwind discretization of |grad S|=n, S=0 at the left boundary.
// Distances are measured in grid cells, index is dimensionless.
export function solveEikonal(n,w,h,cycles=5){
 const t=new Float64Array(w*h).fill(Infinity);
 for(let y=0;y<h;y++)t[y*w]=0;
 for(let k=0;k<cycles;k++)for(const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
  for(let j=0;j<h;j++){const y=sy===1?j:h-1-j;
   for(let i=0;i<w;i++){const x=sx===1?i:w-1-i;if(x===0)continue;const p=y*w+x;
    const a=Math.min(t[p-1],x+1<w?t[p+1]:Infinity),b=Math.min(y?t[p-w]:Infinity,y+1<h?t[p+w]:Infinity),f=n[p];
    let v=Math.min(a,b)+f;if(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<f)v=(a+b+Math.sqrt(Math.max(0,2*f*f-(a-b)**2)))/2;
    if(v<t[p])t[p]=v;
   }
  }
 }
 return t;
}
export function contourSegments(grid,w,h,level){
 const pairs=[];
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
  const v=[grid[y*w+x],grid[y*w+x+1],grid[(y+1)*w+x+1],grid[(y+1)*w+x]],p=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],hits=[];
  for(let i=0;i<4;i++){const j=(i+1)%4;if((v[i]<level)!==(v[j]<level)){const f=(level-v[i])/(v[j]-v[i]);hits.push([p[i][0]+f*(p[j][0]-p[i][0]),p[i][1]+f*(p[j][1]-p[i][1])]);}}
  if(hits.length===2)pairs.push(hits);
  else if(hits.length===4){const center=v.reduce((a,b)=>a+b,0)/4;const flip=(center<level)===(v[0]<level);pairs.push([hits[0],hits[flip?1:3]],[hits[2],hits[flip?3:1]]);}
 }
 return pairs;
}
export function sample(grid,w,h,x,y){
 x=clamp(x,0,w-1.00001);y=clamp(y,0,h-1.00001);const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,p=j*w+i;
 return (1-v)*((1-u)*grid[p]+u*grid[p+1])+v*((1-u)*grid[p+w]+u*grid[p+w+1]);
}
export function traceRay(t,w,h,exitY){
 let x=w-1.01,y=exitY;const pts=[[x,y]];
 for(let k=0;k<w*6;k++){
  const gx=sample(t,w,h,x+.5,y)-sample(t,w,h,x-.5,y),gy=sample(t,w,h,x,y+.5)-sample(t,w,h,x,y-.5),d=Math.hypot(gx,gy);
  if(!Number.isFinite(d)||d<1e-7)break;
  x-=.42*gx/d;y-=.42*gy/d;
  if(x<=0||y<0||y>=h-1){pts.push([clamp(x,0,w-1),clamp(y,0,h-1)]);break;}pts.push([x,y]);
 }
 return pts;
}
export function fft(re,im){
 const n=re.length;
 for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
 for(let len=2;len<=n;len*=2){const a=-2*Math.PI/len;for(let i=0;i<n;i+=len)for(let j=0;j<len/2;j++){const c=Math.cos(a*j),s=Math.sin(a*j),k=i+j,l=k+len/2,r=re[l]*c-im[l]*s,m=re[l]*s+im[l]*c;re[l]=re[k]-r;im[l]=im[k]-m;re[k]+=r;im[k]+=m;}}
}
export function fft2(re,im,n){
 for(let y=0;y<n;y++){const a=re.subarray(y*n,(y+1)*n),b=im.subarray(y*n,(y+1)*n);fft(a,b);}
 const a=new Float64Array(n),b=new Float64Array(n);
 for(let x=0;x<n;x++){for(let y=0;y<n;y++){a[y]=re[y*n+x];b[y]=im[y*n+x];}fft(a,b);for(let y=0;y<n;y++){re[y*n+x]=a[y];im[y*n+x]=b[y];}}
}
export function cymaticPhase(x,y,m,n,depth){
 return depth*.5*(Math.cos(m*Math.PI*x)*Math.cos(n*Math.PI*y)+Math.cos(n*Math.PI*x)*Math.cos(m*Math.PI*y));
}
export function stereoRow(width,period,depthAt,seedAt){
 const row=new Uint16Array(width);
 for(let x=0;x<width;x++){const d=clamp(Math.round(depthAt(x)),0,period-4),p=x-period+d;row[x]=p<0?seedAt(x):row[p];}
 return row;
}
