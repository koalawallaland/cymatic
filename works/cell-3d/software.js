// CPU fallback: project the same 3-D meshes into a Canvas 2D painter.
// Convex organelles use depth-sorted shaded silhouettes; open tubes and
// rings use simplified, lit triangle meshes. No assets or network required.
import * as T from '../../squish/vendor/three.module.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function hull(points){
 const p=points.filter(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)).sort((a,b)=>a.x-b.x||a.y-b.y);
 if(p.length<3)return p;
 const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const lower=[],upper=[];
 for(const v of p){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),v)<=0)lower.pop();lower.push(v);}
 for(let i=p.length-1;i>=0;i--){const v=p[i];while(upper.length>1&&cross(upper.at(-2),upper.at(-1),v)<=0)upper.pop();upper.push(v);}
 lower.pop();upper.pop();return lower.concat(upper);
}
function rgb(mat){const c=mat.color.getHexString(T.SRGBColorSpace);return [0,2,4].map(i=>parseInt(c.slice(i,i+2),16));}
function tint(c,m,add=0,a=1){return 'rgba('+c.map(k=>Math.round(clamp(k*m+add,0,255))).join(',')+','+a+')';}
function lightweight(g){
 const p=g.parameters||{};
 switch(g.type){
 case 'SphereGeometry':return new T.SphereGeometry(p.radius||1,14,10);
 case 'CapsuleGeometry':return new T.CapsuleGeometry(p.radius,p.length,6,18);
 case 'TubeGeometry':return new T.TubeGeometry(p.path,clamp(Math.ceil(p.tubularSegments/4),10,110),p.radius,6,p.closed);
 case 'TorusGeometry':return new T.TorusGeometry(p.radius,p.tube,7,36);
 case 'LatheGeometry':return new T.LatheGeometry(p.points.filter((_,i)=>i%2===0||i===p.points.length-1),32);
 default:return g;
 }
}
export class SoftwareRenderer{
 constructor(input){
  this.canvas=document.createElement('canvas');this.canvas.className='software-3d';this.canvas.setAttribute('aria-hidden','true');input.after(this.canvas);
  this.ctx=this.canvas.getContext('2d');if(!this.ctx)throw Error('Canvas 2D unavailable');
  this.cache=new WeakMap();this.w=1;this.h=1;this.ratio=1;this.software=true;
 }
 setPixelRatio(r){this.ratio=Math.min(r,1.6);}
 setSize(w,h){this.w=w;this.h=h;this.canvas.width=Math.round(w*this.ratio);this.canvas.height=Math.round(h*this.ratio);}
 setClearColor(){}
 render(scene,camera){
  const ctx=this.ctx,w=this.w,h=this.h;ctx.setTransform(this.ratio,0,0,this.ratio,0,0);ctx.clearRect(0,0,w,h);
  const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
  const items=[],shells=[];
  scene.traverse(mesh=>{
   if(!mesh.isMesh||!mesh.visible)return;
   const mat=mesh.material,base=rgb(mat),shell=mesh.renderOrder===4,alpha=mat.opacity||1;
   const convex=['SphereGeometry','CapsuleGeometry','BoxGeometry'].includes(mesh.geometry.type);
   let data=this.cache.get(mesh.geometry);
   if(!data){
    const g=lightweight(mesh.geometry);data={pos:g.attributes.position.array,index:g.index?.array||null};this.cache.set(mesh.geometry,data);
    if(g!==mesh.geometry)g.dispose();
   }
   const m=mesh.matrixWorld.elements,a=data.pos,projected=[];
   let zmean=0;
   for(let i=0;i<a.length;i+=3){
    const x=a[i],y=a[i+1],z=a[i+2];
    const u=m[0]*x+m[4]*y+m[8]*z+m[12],v=m[1]*x+m[5]*y+m[9]*z+m[13],q=m[2]*x+m[6]*y+m[10]*z+m[14];
    const fx=vp[0]*u+vp[4]*v+vp[8]*q+vp[12],fy=vp[1]*u+vp[5]*v+vp[9]*q+vp[13],fw=vp[3]*u+vp[7]*v+vp[11]*q+vp[15];
    projected.push({x:(fx/fw+1)*w*.5,y:(1-fy/fw)*h*.5,u,v,q});zmean+=q;
   }
   if(convex){
    const outline=hull(projected);
    if(outline.length<3)return;
    const cx=outline.reduce((n,p)=>n+p.x,0)/outline.length,cy=outline.reduce((n,p)=>n+p.y,0)/outline.length;
    const radius=Math.max(1,...outline.map(p=>Math.hypot(p.x-cx,p.y-cy)));
    const opacity=mat.transparent?alpha:1,selected=mat.emissiveIntensity>.10;
    const item={z:zmean/projected.length,draw(){
      ctx.beginPath();const first=outline[0],last=outline.at(-1);ctx.moveTo((first.x+last.x)/2,(first.y+last.y)/2);
      for(let i=0;i<outline.length;i++){const p=outline[i],q=outline[(i+1)%outline.length];ctx.quadraticCurveTo(p.x,p.y,(p.x+q.x)/2,(p.y+q.y)/2);}ctx.closePath();
      const grad=ctx.createRadialGradient(cx-radius*.34,cy-radius*.39,0,cx,cy,radius*1.08);
      if(shell){grad.addColorStop(0,tint(base,1,28,opacity*.22));grad.addColorStop(.58,tint(base,.9,16,opacity*.28));grad.addColorStop(.9,tint(base,1,44,opacity*.68));grad.addColorStop(1,tint(base,1,14,opacity));ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle=tint(base,1,35,clamp(opacity*1.7,.25,1));ctx.lineWidth=selected?1.9:1.2;ctx.stroke();}
      else{grad.addColorStop(0,tint(base,.74,86,opacity));grad.addColorStop(.28,tint(base,1.0,22,opacity));grad.addColorStop(.64,tint(base,.9,0,opacity));grad.addColorStop(1,tint(base,.36,8,opacity));ctx.fillStyle=grad;ctx.fill();}
    }};
    (shell?shells:items).push(item);return;
   }
   const ix=data.index,n=ix?ix.length:projected.length;
   const shades=new Map();
   for(let i=0;i<n;i+=3){
    const p=projected[ix?ix[i]:i],r=projected[ix?ix[i+1]:i+1],s=projected[ix?ix[i+2]:i+2];if(!p||!r||!s)continue;
    const ax=r.u-p.u,ay=r.v-p.v,az=r.q-p.q,bx=s.u-p.u,by=s.v-p.v,bz=s.q-p.q;
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    if(nz<0)continue;
    const len=Math.hypot(nx,ny,nz)||1;const lit=clamp((-.37*nx+.52*ny+.77*nz)/len,0,1);
    const shade=Math.round(lit*18);let fill=shades.get(shade);
    if(!fill){fill=tint(base,.40+shade/18*.65,shade/18*23,mat.transparent?alpha:1);shades.set(shade,fill);}
    items.push({z:(p.q+r.q+s.q)/3,draw(){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(r.x,r.y);ctx.lineTo(s.x,s.y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=fill;ctx.lineWidth=.55;ctx.stroke();}});
   }
  });
  items.sort((a,b)=>a.z-b.z);shells.sort((a,b)=>a.z-b.z);for(const item of items)item.draw();for(const item of shells)item.draw();
 }
}
